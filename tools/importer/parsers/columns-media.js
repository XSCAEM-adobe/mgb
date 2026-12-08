/* eslint-disable */
/* global WebImporter */
/**
 * columns-media parser (source: .media-content).
 * One row, two cells: heading + paragraph(s) + CTA | image only.
 * Secondary (outlined) source CTAs are wrapped in <em> so EDS renders
 * a.button.secondary; primary CTAs in <strong>.
 */
function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function buildCta(document, src) {
  const a = document.createElement('a');
  a.href = src.getAttribute('href');
  a.textContent = clean(src.textContent);
  const title = src.getAttribute('title');
  if (title) a.title = title;
  const p = document.createElement('p');
  if (src.classList.contains('secondary')) {
    const em = document.createElement('em');
    em.append(a);
    p.append(em);
  } else if (src.classList.contains('primary')) {
    const strong = document.createElement('strong');
    strong.append(a);
    p.append(strong);
  } else {
    p.append(a);
  }
  return p;
}

export default function parse(element, { document }) {
  const text = [];
  const textEl = element.querySelector('.media-content-content') || element;
  textEl.querySelectorAll('h1, h2, h3, h4, h5, h6, p').forEach((el) => {
    if (el.closest('.cta-wrapper')) return;
    const isHeading = /^H\d$/.test(el.tagName);
    const n = document.createElement(isHeading ? 'h2' : 'p');
    n.textContent = clean(el.textContent);
    if (n.textContent) text.push(n);
  });
  textEl.querySelectorAll('.cta-wrapper a[href]').forEach((cta) => {
    if (clean(cta.textContent)) text.push(buildCta(document, cta));
  });

  const media = [];
  const mediaEl = element.querySelector('.media-content-media');
  const img = mediaEl && mediaEl.querySelector('img');
  if (img && img.getAttribute('src')) {
    const n = document.createElement('img');
    n.src = img.getAttribute('src');
    n.alt = img.getAttribute('alt') || '';
    media.push(n);
  }

  const cells = [[text, media]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-media', cells });
  element.replaceWith(block);
}
