/*
 * cards-link-grid: link-only tiles joined into one bordered grid.
 * Authored: one row per tile; one cell with the tile label as a link
 * (an optional leading image cell is kept, as in the base cards block).
 */
import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) div.className = 'cards-link-grid-card-image';
      else div.className = 'cards-link-grid-card-body';
    });
    // the whole tile is the link: drop button decoration added by decorateButtons
    li.querySelectorAll('a.button').forEach((a) => {
      a.classList.remove('button', 'primary', 'secondary');
      const container = a.closest('.button-container');
      if (container) container.classList.remove('button-container');
    });
    // keep the trailing chevron on the last word's line (source span.grid-item-span)
    li.querySelectorAll('.cards-link-grid-card-body a').forEach((a) => {
      const textNodes = [];
      const walker = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) textNodes.push(walker.currentNode);
      const last = textNodes.reverse().find((n) => n.textContent.trim());
      if (!last) return;
      const text = last.textContent.replace(/\s+$/, '');
      const idx = text.search(/\S+$/);
      const span = document.createElement('span');
      span.className = 'cards-link-grid-last-word';
      span.textContent = text.slice(idx);
      last.textContent = text.slice(0, idx);
      last.after(span);
    });
    ul.append(li);
  });
  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimizedPic = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimizedPic.querySelector('img'));
    img.closest('picture').replaceWith(optimizedPic);
  });
  block.textContent = '';
  block.append(ul);
}
