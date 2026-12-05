import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  /* change to ul, li */
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) div.className = 'cards-promo-card-image';
      else div.className = 'cards-promo-card-body';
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
  /* keep the title's last word and its chevron together */
  ul.querySelectorAll('h2 a, h3 a, h4 a').forEach((a) => {
    const text = a.lastChild;
    if (!text || text.nodeType !== Node.TEXT_NODE) return;
    const match = text.textContent.match(/^([\s\S]*?)(\S+)\s*$/);
    if (!match) return;
    const [, head, lastWord] = match;
    const end = document.createElement('span');
    end.className = 'cards-promo-title-end';
    end.textContent = lastWord;
    text.textContent = head;
    a.append(end);
  });
  block.textContent = '';
  block.append(ul);
}
