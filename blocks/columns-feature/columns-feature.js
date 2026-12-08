/*
 * columns-feature: inset banner with a badge/image cell beside a text cell
 * (heading, body, CTA).
 */
export default function decorate(block) {
  const cols = [...(block.firstElementChild?.children || [])];
  block.classList.add(`columns-feature-${cols.length}-cols`);

  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      const onlyPicture = pic && [...col.children].every((child) => child.querySelector('picture') || child.tagName === 'PICTURE');
      col.classList.add(onlyPicture ? 'columns-feature-img-col' : 'columns-feature-text-col');
    });
  });
}
