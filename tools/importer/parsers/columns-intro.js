/* eslint-disable */
/* global WebImporter */
/**
 * columns-intro parser (source: .callout-container .callout).
 * One row, two cells: [eyebrow paragraph +] heading | paragraph + CTA link(s).
 * Used on the homepage (eyebrow + tertiary text link) and /en/search/doctors
 * (no eyebrow; primary + secondary CTAs).
 */
function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const left = [];
  const leftEl = element.querySelector('.callout-left');
  if (leftEl) {
    leftEl.querySelectorAll('p, h1, h2, h3, h4, h5, h6').forEach((el) => {
      const isHeading = /^H\d$/.test(el.tagName);
      const n = document.createElement(isHeading ? 'h2' : 'p');
      n.textContent = clean(el.textContent);
      if (n.textContent) left.push(n);
    });
  }

  const right = [];
  const rightEl = element.querySelector('.callout-right');
  if (rightEl) {
    rightEl.querySelectorAll('p').forEach((p) => {
      if (p.closest('.cta-wrapper')) return;
      const n = document.createElement('p');
      n.textContent = clean(p.textContent);
      if (n.textContent) right.push(n);
    });
    // Tertiary (text link) CTAs stay plain links; primary -> <strong>,
    // secondary (outlined) -> <em> so EDS renders a.button.primary/secondary.
    rightEl.querySelectorAll('.cta-wrapper a[href]').forEach((cta) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = cta.getAttribute('href');
      // drop icon spans / inline SVG (their <title> is not part of the label)
      const label = cta.cloneNode(true);
      label.querySelectorAll('.icon, svg, img').forEach((n) => n.remove());
      a.textContent = clean(label.textContent);
      if (!a.textContent) return;
      const title = cta.getAttribute('title');
      if (title) a.title = title;
      let wrapper = null;
      if (cta.classList.contains('primary')) wrapper = document.createElement('strong');
      else if (cta.classList.contains('secondary')) wrapper = document.createElement('em');
      if (wrapper) {
        wrapper.append(a);
        p.append(wrapper);
      } else {
        p.append(a);
      }
      right.push(p);
    });
  }

  const cells = [[left, right]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-intro', cells });
  element.replaceWith(block);
}
