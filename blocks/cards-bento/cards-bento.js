import { createOptimizedPicture } from '../../scripts/aem.js';

/*
 * cards-bento: mixed-size grid of stat, photo and text tiles. One row per tile.
 *  - photo tile: a single cell holding only an image
 *  - text tile with icon: an image/icon cell + a text cell (rendered wide)
 *  - stat/text tile: a single text cell (bold value + label + optional link)
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-bento-tile';
    while (row.firstElementChild) li.append(row.firstElementChild);

    const cells = [...li.children];
    let hasImageCell = false;
    let hasBodyCell = false;
    cells.forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) {
        div.className = 'cards-bento-tile-image';
        hasImageCell = true;
      } else if (div.textContent.trim() || div.children.length) {
        div.className = 'cards-bento-tile-body';
        hasBodyCell = true;
      } else {
        div.remove();
      }
    });

    if (hasImageCell && !hasBodyCell) li.classList.add('cards-bento-tile-photo');
    else if (hasImageCell && hasBodyCell) li.classList.add('cards-bento-tile-wide');
    else li.classList.add('cards-bento-tile-text');
    if (li.querySelector('a[href]')) li.classList.add('cards-bento-tile-linked');

    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });

  block.replaceChildren(ul);
}
