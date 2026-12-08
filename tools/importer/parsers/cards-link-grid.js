/* eslint-disable */
/* global WebImporter */
/**
 * cards-link-grid parser (source: .wayfinding-grid nav ul).
 * One row per tile, one cell: the tile label as a link.
 * Chevron icons (inline SVG / data: img) are dropped.
 */
function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const cells = [];

  [...element.querySelectorAll(':scope > li')].forEach((li) => {
    const src = li.querySelector('a[href]');
    const label = clean((src || li).textContent);
    if (!label) return;
    let content;
    if (src) {
      content = document.createElement('a');
      content.href = src.getAttribute('href');
      content.textContent = label;
    } else {
      content = document.createElement('p');
      content.textContent = label;
    }
    cells.push([content]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-link-grid', cells });
  element.replaceWith(block);
}
