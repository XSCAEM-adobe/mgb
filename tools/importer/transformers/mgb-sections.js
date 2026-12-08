/* eslint-disable */
/* global WebImporter */

/**
 * Mass General Brigham sections transformer.
 * beforeTransform: insert <hr> section breaks (and style markers) while the
 * original section elements still exist.
 * afterTransform: add Section Metadata blocks for styled sections.
 */
const MARKER = 'data-excat-section-id';

function findSection(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (const sel of selectors) {
    if (!sel) continue;
    const el = root.querySelector(sel);
    if (el) return el;
  }
  return null;
}

export default function transform(hookName, element, payload) {
  const sections = payload && payload.template && payload.template.sections;
  if (!sections || sections.length < 2) return;
  const doc = element.ownerDocument || document;

  if (hookName === 'beforeTransform') {
    // Templates can list sections that only some pages have, so the first section on
    // this page (in document order) gets a break only when it carries a style: that
    // break is just a marker for afterTransform, which removes it again so the page
    // doesn't start with an empty section.
    const found = sections.map((s) => findSection(element, s)).filter(Boolean);
    const first = found.find((el) => !found.some((o) => o !== el
      && (o.compareDocumentPosition(el) & 4))); // 4 = DOCUMENT_POSITION_FOLLOWING
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = findSection(element, section);
      if (!el) continue;
      if (el !== first || section.style) {
        const hr = doc.createElement('hr');
        if (section.style) hr.setAttribute(MARKER, section.id);
        if (el === first) hr.setAttribute(`${MARKER}-first`, '');
        el.before(hr);
      }
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
      if (section.style) {
        const meta = WebImporter.Blocks.createBlock(doc, {
          name: 'Section Metadata',
          cells: { style: section.style },
        });
        if (marker) {
          // Section content runs from this marker to the next <hr>.
          let end = marker;
          while (end.nextElementSibling && end.nextElementSibling.tagName !== 'HR') {
            end = end.nextElementSibling;
          }
          end.after(meta);
        } else {
          const el = findSection(element, section);
          if (el) el.after(meta);
        }
      }
      if (marker) {
        if (marker.hasAttribute(`${MARKER}-first`)) marker.remove();
        else marker.removeAttribute(MARKER);
      }
    }
  }
}
