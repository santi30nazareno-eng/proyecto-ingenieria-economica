/* Evaluate the formula subset used by the workbook templates without executing JS source. */
(function (root) {
  'use strict';

  const tokenPattern = /\s*("(?:[^"]|"")*"|\$?[A-Z]+\$?[1-9]\d*|(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?|[A-Z_][A-Z_0-9.]*|>=|<=|<>|[+\-*/^=><(),:])/iy;
  const refPattern = /^\$?([A-Z]{1,3})\$?([1-9]\d*)$/i;
  const priorities = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '+': 2, '-': 2, '*': 3, '/': 3, '^': 4 };
  const blank = Symbol('blank');

  class FormulaError extends Error {
    constructor(code) {
      super(code);
      this.code = code;
    }
  }

  function fail(code) { throw new FormulaError(code); }

  function address(ref) {
    const match = refPattern.exec(ref);
    if (!match) fail('#REF!');
    const column = [...match[1].toUpperCase()].reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0);
    const row = Number(match[2]);
    if (column > 16384 || row > 1048576) fail('#REF!');
    return [row - 1, column - 1];
  }

  function parse(expression) {
    const source = expression.trim().replace(/^=/, '');
    let offset = 0;
    let token;
    function next() {
      if (offset >= source.length) { token = ''; return; }
      tokenPattern.lastIndex = offset;
      const match = tokenPattern.exec(source);
      if (!match) fail('#VALUE!');
      token = match[1];
      offset = tokenPattern.lastIndex;
    }
    function take(expected) {
      if (token !== expected) fail('#VALUE!');
      next();
    }
    function primary() {
      const head = token;
      if (head === '') fail('#VALUE!');
      next();
      if (head === '(') {
        const result = binary();
        take(')');
        return result;
      }
      if (head === '+' || head === '-') return { type: 'unary', op: head, value: primary() };
      if (head.startsWith('"')) return { type: 'value', value: head.slice(1, -1).replace(/""/g, '"') };
      if (/^[\d.]/.test(head)) return { type: 'value', value: Number(head) };
      if (refPattern.test(head)) {
        if (token !== ':') return { type: 'ref', value: address(head) };
        next();
        const last = address(token);
        next();
        return { type: 'range', first: address(head), last };
      }
      if (/^[A-Z_]/i.test(head)) {
        const name = head.toUpperCase();
        if (name === 'TRUE' || name === 'FALSE') return { type: 'value', value: name === 'TRUE' };
        take('(');
        const args = [];
        if (token !== ')') {
          args.push(binary());
          while (token === ',') { next(); args.push(binary()); }
        }
        take(')');
        return { type: 'function', name, args };
      }
      fail('#VALUE!');
    }
    function binary(minimum = 1) {
      let expression = primary();
      while (priorities[token] >= minimum) {
        const op = token;
        next();
        expression = { type: 'binary', op, left: expression, right: binary(priorities[op] + 1) };
      }
      return expression;
    }
    next();
    const result = binary();
    if (token) fail('#VALUE!');
    return result;
  }

  function number(value) {
    if (value === blank) return 0;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'boolean') return Number(value);
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
    fail('#VALUE!');
  }

  function comparable(value, other) {
    if (value === blank) return typeof other === 'string' ? '' : typeof other === 'boolean' ? false : 0;
    if (typeof value === 'string') return value.toUpperCase();
    return value;
  }

  function compare(left, right) {
    const a = comparable(left, right);
    const b = comparable(right, left);
    if (typeof a !== typeof b) {
      const order = { number: 0, string: 1, boolean: 2 };
      return order[typeof a] - order[typeof b];
    }
    return a === b ? 0 : a < b ? -1 : 1;
  }

  function arithmetic(op, a, b) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    if (op === '/') {
      if (b === 0) fail('#DIV/0!');
      return a / b;
    }
    if (a === 0 && b < 0) fail('#DIV/0!');
    if (a === 0 && b === 0) fail('#NUM!');
    return a ** b;
  }

  function operation(op, left, right) {
    if (priorities[op] > 1) return arithmetic(op, number(left), number(right));
    const ordering = compare(left, right);
    if (op === '=') return ordering === 0;
    if (op === '<>') return ordering !== 0;
    if (op === '<') return ordering < 0;
    if (op === '>') return ordering > 0;
    if (op === '<=') return ordering <= 0;
    return ordering >= 0;
  }

  function rangeValues(range, getCell) {
    const [top, left] = range.first.map((start, index) => Math.min(start, range.last[index]));
    const [bottom, right] = range.first.map((start, index) => Math.max(start, range.last[index]));
    if ((bottom - top + 1) * (right - left + 1) > 10000) fail('#REF!');
    const values = [];
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) values.push(getCell(row, col));
    }
    return values;
  }

  function rounded(n, digits, up) {
    const factor = 10 ** Math.trunc(digits);
    const scaled = Math.abs(n) * factor;
    if (!Number.isFinite(scaled) || factor === 0) fail('#NUM!');
    const result = up
      ? Math.ceil(scaled)
      : Math.round(scaled + Number.EPSILON * Math.max(scaled, 1));
    return Math.sign(n) * result / factor;
  }

  function evaluate(tree, getCell) {
    const evaluateNode = node => evaluate(node, getCell);
    switch (tree.type) {
      case 'value': return tree.value;
      case 'ref': return getCell(...tree.value);
      case 'unary': return (tree.op === '-' ? -1 : 1) * number(evaluateNode(tree.value));
      case 'binary': return operation(tree.op, evaluateNode(tree.left), evaluateNode(tree.right));
      case 'function': return call(tree.name, tree.args, evaluateNode, getCell);
      default: return fail('#VALUE!');
    }
  }

  function call(name, args, run, getCell) {
    if (name === 'IF') {
      if (args.length !== 3) fail('#VALUE!');
      return run(args[number(run(args[0])) ? 1 : 2]);
    }
    if (name === 'NA') fail('#N/A');
    if (name === 'SUMIF') {
      if (args.length !== 3 || args[0].type !== 'range' || args[2].type !== 'range') fail('#VALUE!');
      const criteria = rangeValues(args[0], getCell);
      const expected = run(args[1]);
      const targets = rangeValues(args[2], (row, column) => [row, column]);
      return criteria.reduce((sum, value, index) => {
        if (compare(value, expected) !== 0 || !targets[index]) return sum;
        const target = getCell(...targets[index]);
        return typeof target === 'number' ? sum + target : sum;
      }, 0);
    }
    if (name === 'SUM' || name === 'COUNT' || name === 'MAX') {
      const nums = args.flatMap(arg => arg.type === 'range' ? rangeValues(arg, getCell) : [run(arg)])
        .filter(value => typeof value === 'number');
      if (name === 'COUNT') return nums.length;
      if (name === 'MAX') return nums.length ? Math.max(...nums) : 0;
      return nums.reduce((sum, value) => sum + value, 0);
    }
    if (name === 'ROUND' || name === 'ROUNDUP') {
      if (args.length !== 2) fail('#VALUE!');
      return rounded(number(run(args[0])), number(run(args[1])), name === 'ROUNDUP');
    }
    if (name === 'LN' || name === 'ABS') {
      if (args.length !== 1) fail('#VALUE!');
      const value = number(run(args[0]));
      if (name === 'ABS') return Math.abs(value);
      if (value <= 0) fail('#NUM!');
      return Math.log(value);
    }
    fail('#NAME?');
  }

  function recalculate(rows) {
    const cache = new Map();
    const pending = new Set();
    function getCell(row, column) {
      const key = row * 16384 + column;
      if (cache.has(key)) {
        const value = cache.get(key);
        if (value instanceof FormulaError) throw value;
        return value;
      }
      if (pending.has(key)) fail('#REF!');
      const cell = rows[row]?.[column];
      if (!cell?.f) return (cell && typeof cell === 'object' ? cell.value : cell) ?? blank;
      pending.add(key);
      try {
        const computed = evaluate(parse(cell.f), getCell);
        const value = computed === blank ? 0 : computed;
        if (typeof value === 'number' && !Number.isFinite(value)) fail('#NUM!');
        cache.set(key, value);
        return value;
      } catch (error) {
        const failure = error instanceof FormulaError ? error : new FormulaError('#VALUE!');
        cache.set(key, failure);
        throw failure;
      } finally {
        pending.delete(key);
      }
    }
    return rows.map((line, row) => line.map((cell, column) => {
      if (!cell || typeof cell !== 'object') return cell;
      const copy = { ...cell };
      if (Array.isArray(copy.options)) copy.options = copy.options.slice();
      if (!copy.f) return copy;
      delete copy.error;
      try { copy.v = getCell(row, column); }
      catch (error) { copy.v = null; copy.error = error.code; }
      return copy;
    }));
  }

  root.SheetEngine = { recalculate };
  if (typeof module !== 'undefined') module.exports = root.SheetEngine;
})(typeof window !== 'undefined' ? window : globalThis);
