/*
 * columns-services: intro text + CTA in the first cell, a list of service links
 * in the second cell rendered as a multi-column link grid.
 */
export default function decorate(block) {
  const cols = [...(block.firstElementChild?.children || [])];
  block.classList.add(`columns-services-${cols.length}-cols`);

  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const list = col.querySelector(':scope > ul, :scope > ol');
      const links = col.querySelectorAll('a[href]');
      const onlyLinks = links.length > 1
        && [...col.children].every((child) => child.querySelector('a[href]') || child.matches('ul, ol'));
      if (list || onlyLinks) {
        col.classList.add('columns-services-links');
        if (list) list.classList.add('columns-services-link-list');
      } else {
        col.classList.add('columns-services-text');
      }
    });
  });
}
