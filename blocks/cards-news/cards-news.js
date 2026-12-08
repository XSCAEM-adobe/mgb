import { createOptimizedPicture } from '../../scripts/aem.js';

/*
 * cards-news: horizontally sliding news cards with prev/next controls.
 * One row per card: | image | date, title link (heading), summary |
 */
function cardStep(track) {
  const card = track.querySelector('li');
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
}

function updateControls(track, prev, next, counter) {
  const max = track.scrollWidth - track.clientWidth - 1;
  prev.disabled = track.scrollLeft <= 0;
  next.disabled = track.scrollLeft >= max;
  const total = track.children.length;
  const current = Math.min(total, Math.round(track.scrollLeft / cardStep(track)) + 1);
  counter.textContent = `${current}/${total}`;
}

function scrollByCard(track, direction) {
  track.scrollBy({ left: direction * cardStep(track), behavior: 'smooth' });
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-news-track';
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-news-card';
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) {
        div.className = 'cards-news-card-image';
      } else {
        div.className = 'cards-news-card-body';
        const first = div.firstElementChild;
        // A short leading paragraph before the heading is the date line.
        if (first && first.tagName === 'P' && first.nextElementSibling?.matches('h1, h2, h3, h4, h5, h6')) {
          first.classList.add('cards-news-card-date');
        }
      }
    });
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });

  const controls = document.createElement('div');
  controls.className = 'cards-news-controls';
  const counter = document.createElement('span');
  counter.className = 'cards-news-counter';
  counter.setAttribute('aria-hidden', 'true');
  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'cards-news-prev';
  prev.setAttribute('aria-label', 'Previous slide');
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'cards-news-next';
  next.setAttribute('aria-label', 'Next slide');
  controls.append(counter, prev, next);

  prev.addEventListener('click', () => scrollByCard(ul, -1));
  next.addEventListener('click', () => scrollByCard(ul, 1));
  ul.addEventListener('scroll', () => updateControls(ul, prev, next, counter), { passive: true });

  block.replaceChildren(controls, ul);
  requestAnimationFrame(() => updateControls(ul, prev, next, counter));
}
