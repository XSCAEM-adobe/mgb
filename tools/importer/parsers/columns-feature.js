/* eslint-disable */
/* global WebImporter */
/**
 * columns-feature parser (source: .featured-banner).
 * One row, two cells: badge image | heading + body + CTA.
 */
function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  let imageCell = '';
  const src = element.querySelector('.featured-banner-image img');
  if (src && !/^data:/.test(src.getAttribute('src') || '')) {
    const img = document.createElement('img');
    img.src = src.getAttribute('src');
    img.alt = src.getAttribute('alt') || '';
    imageCell = img;
  }

  const text = [];
  const textEl = element.querySelector('.featured-banner-text') || element;
  textEl.querySelectorAll('h1, h2, h3, h4, h5, h6, p').forEach((el) => {
    if (el.closest('.cta-wrapper')) return;
    const isHeading = /^H\d$/.test(el.tagName);
    const n = document.createElement(isHeading ? 'h2' : 'p');
    n.textContent = clean(el.textContent);
    if (n.textContent) text.push(n);
  });
  textEl.querySelectorAll('.cta-wrapper a[href]').forEach((cta) => {
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = cta.getAttribute('href');
    a.textContent = clean(cta.textContent);
    if (cta.getAttribute('title')) a.title = cta.getAttribute('title');
    p.append(a);
    text.push(p);
  });

  const cells = [[imageCell, text]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-feature', cells });
  element.replaceWith(block);
}
