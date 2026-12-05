/* eslint-disable */
/* global WebImporter */
/**
 * cards-bento parser (source: .modular-card-grid).
 * One row per tile, in document order:
 *  - media card     -> single image cell (photo tile)
 *  - statement card -> icon cell + text cell (wide tile)
 *  - info card      -> single text cell: bold stat value + label + optional link
 */
function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function copyImg(document, src) {
  const img = document.createElement('img');
  img.src = src.getAttribute('src');
  img.alt = src.getAttribute('alt') || '';
  return img;
}

export default function parse(element, { document }) {
  const cells = [];

  element.querySelectorAll('li.modular-card-grid-card').forEach((card) => {
    if (card.classList.contains('modular-card-grid-media-card')) {
      const src = card.querySelector('img');
      if (src && src.getAttribute('src')) cells.push([copyImg(document, src)]);
      return;
    }

    if (card.classList.contains('modular-card-grid-statement-card')) {
      const icon = card.querySelector('.modular-card-grid-statement-icon img');
      const text = [];
      card.querySelectorAll('.modular-card-grid-statement-text p').forEach((p) => {
        const n = document.createElement('p');
        n.textContent = clean(p.textContent);
        if (n.textContent) text.push(n);
      });
      if (icon && icon.getAttribute('src')) {
        cells.push([copyImg(document, icon), text]);
      } else {
        cells.push([text]);
      }
      return;
    }

    // info / stat card
    const body = [];
    const title = card.querySelector('.modular-card-grid-card-title');
    if (title) {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = clean(title.textContent);
      p.append(strong);
      body.push(p);
    }
    card.querySelectorAll('.modular-card-grid-card-description p').forEach((d) => {
      const p = document.createElement('p');
      p.textContent = clean(d.textContent);
      if (p.textContent) body.push(p);
    });
    const link = card.querySelector('a.modular-card-grid-card-link-wrapper[href]');
    const cta = card.querySelector('.modular-card-grid-card-cta');
    if (link) {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = link.getAttribute('href');
      a.textContent = clean(cta ? cta.textContent : '') || clean(title ? title.textContent : '');
      p.append(a);
      body.push(p);
    }
    if (body.length) cells.push([body]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-bento', cells });
  element.replaceWith(block);
}
