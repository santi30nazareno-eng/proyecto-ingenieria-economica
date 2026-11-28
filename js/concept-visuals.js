(function (root) {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function flow(items) {
    return `<ol class="concept-flow">${items.map(([label, value]) =>
      `<li><span>${escape(label)}</span><strong>${escape(value)}</strong></li>`).join('')}</ol>`;
  }

  function bars(items) {
    const max = Math.max(...items.map(item => item[2]));
    return `<ul class="concept-bars">${items.map(([label, value, amount]) =>
      `<li><div class="concept-bar-track" aria-hidden="true"><i style="--bar-height:${100 * amount / max}%"></i></div>
        <strong>${escape(value)}</strong><span>${escape(label)}</span></li>`).join('')}</ul>`;
  }

  function comparison(rows) {
    return `<dl class="concept-compare">${rows.map(([label, value]) =>
      `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
  }

  const components = { flow, bars, compare: comparison };
  function render(topicId, index) {
    const visual = root.ConceptContent[topicId]?.[index];
    if (!visual) return '';
    return `<figure class="concept-visual concept-visual-${visual.kind}">
      ${components[visual.kind](visual.items || visual.rows)}
      <figcaption>${escape(visual.caption)}</figcaption>
    </figure>`;
  }

  root.ConceptVisuals = { render };
})(window);
