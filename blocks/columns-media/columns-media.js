/*
 * columns-media: open (no card) text | image media layout.
 * Authored: one row, cell 1 = heading + paragraph + CTA, cell 2 = image.
 * The image cell may come first to put the image on the left.
 */
import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  const cols = [...(block.firstElementChild?.children || [])];
  block.classList.add(`columns-media-${cols.length}-cols`);

  [...block.children].forEach((row) => {
    row.classList.add('columns-media-row');
    [...row.children].forEach((col, i) => {
      const pic = col.querySelector('picture');
      const imageOnly = pic && col.textContent.trim() === '';
      col.classList.add(imageOnly ? 'columns-media-img-col' : 'columns-media-text-col');
      if (imageOnly && i === 0) row.classList.add('columns-media-image-first');
    });
  });

  block.querySelectorAll('.columns-media-img-col picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimizedPic = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimizedPic.querySelector('img'));
    img.closest('picture').replaceWith(optimizedPic);
  });
}
