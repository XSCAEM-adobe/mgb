/*
 * columns-intro: eyebrow + large heading in the first cell, supporting
 * paragraph + text link in the second cell.
 */
export default function decorate(block) {
  const cols = [...(block.firstElementChild?.children || [])];
  block.classList.add(`columns-intro-${cols.length}-cols`);

  [...block.children].forEach((row) => {
    [...row.children].forEach((col, i) => {
      col.classList.add(i === 0 ? 'columns-intro-heading' : 'columns-intro-body');
      // A paragraph immediately before the first heading is the eyebrow.
      const heading = col.querySelector('h1, h2, h3, h4, h5, h6');
      const prev = heading?.previousElementSibling;
      if (prev && prev.tagName === 'P') prev.classList.add('columns-intro-eyebrow');
    });
  });
}
