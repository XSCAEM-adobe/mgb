/* eslint-disable */
/* global WebImporter */
/**
 * columns-services parser (source: .services-specialties-care).
 * One row, two cells: heading + description + CTA | list of service links.
 */
function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const left = [];
  const leftEl = element.querySelector('.ssc-left');
  if (leftEl) {
    const h = leftEl.querySelector('h1, h2, h3, h4, h5, h6');
    if (h) {
      const h2 = document.createElement('h2');
      h2.textContent = clean(h.textContent);
      left.push(h2);
    }
    leftEl.querySelectorAll('.ssc-description p').forEach((p) => {
      const np = document.createElement('p');
      np.textContent = clean(p.textContent);
      if (np.textContent) left.push(np);
    });
    leftEl.querySelectorAll('.cta-wrapper a[href]').forEach((cta) => {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      const a = document.createElement('a');
      a.href = cta.getAttribute('href');
      a.textContent = clean(cta.textContent);
      strong.append(a);
      p.append(strong);
      left.push(p);
    });
  }

  const ul = document.createElement('ul');
  element.querySelectorAll('.ssc-list-item a[href]').forEach((link) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = link.getAttribute('href');
    a.textContent = clean(link.textContent);
    li.append(a);
    ul.append(li);
  });

  const cells = [[left, ul.children.length ? ul : '']];
  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-services', cells });
  element.replaceWith(block);
}
