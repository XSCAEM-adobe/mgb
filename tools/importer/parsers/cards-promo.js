/* eslint-disable */
/* global WebImporter */
/**
 * cards-promo parser (source: .news-and-stories-featured-container).
 * One row per featured card: image | title (heading with story link) + summary.
 */
function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const cells = [];

  element.querySelectorAll('.news-and-stories-featured-card').forEach((card) => {
    const href = card.getAttribute('href');

    let imageCell = '';
    const src = card.querySelector('.card-media img');
    if (src && !/^data:/.test(src.getAttribute('src') || '')) {
      const img = document.createElement('img');
      img.src = src.getAttribute('src');
      img.alt = src.getAttribute('alt') || '';
      imageCell = img;
    }

    const body = [];
    const headline = card.querySelector('.card-headline');
    if (headline) {
      const h = document.createElement('h3');
      const title = clean(headline.textContent);
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = title;
        h.append(a);
      } else {
        h.textContent = title;
      }
      body.push(h);
    }
    const desc = card.querySelector('.card-desc');
    if (desc) {
      const p = document.createElement('p');
      p.textContent = clean(desc.textContent);
      body.push(p);
    }

    cells.push([imageCell, body]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-promo', cells });
  element.replaceWith(block);
}
