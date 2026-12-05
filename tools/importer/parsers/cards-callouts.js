/* eslint-disable */
/* global WebImporter */
/**
 * cards-callouts parser (source: .get-care-callout).
 * One single-cell row per callout card: the label as a link
 * (the trailing arrow is a decorative data: URI icon and is dropped).
 */
export default function parse(element, { document }) {
  const cells = [];

  element.querySelectorAll('a.get-care-callout-card').forEach((card) => {
    const titleEl = card.querySelector('.get-care-callout-card-title') || card;
    const text = titleEl.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return;
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = card.getAttribute('href');
    a.textContent = text;
    p.append(a);
    cells.push([p]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-callouts', cells });
  element.replaceWith(block);
}
