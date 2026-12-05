/* eslint-disable */
/* global WebImporter */
/**
 * hero-banner parser (source: .search-hero).
 * Row 1: background poster image (lives in the sibling .search-hero-background
 * of the enclosing section; the video src is a blob: URL and cannot be imported).
 * Row 2: title (H1).
 */
export default function parse(element, { document }) {
  const cells = [];

  const section = element.closest('.search-hero-container, .section') || element.parentElement;
  const poster = (section && section.querySelector('img.search-hero-poster'))
    || element.querySelector('img.search-hero-poster');
  if (poster && !/^data:/.test(poster.getAttribute('src') || '')) {
    const img = document.createElement('img');
    img.src = poster.getAttribute('src');
    img.alt = poster.getAttribute('alt') || '';
    cells.push([img]);
    // Remove the source background so it does not leak into default content.
    const bg = poster.closest('.search-hero-background');
    if (bg) bg.remove(); else poster.remove();
  } else {
    cells.push(['']);
  }

  const content = [];
  const heading = element.querySelector('.search-hero-heading, h1, h2');
  if (heading) {
    const h1 = document.createElement('h1');
    h1.textContent = heading.textContent.trim();
    content.push(h1);
  }
  cells.push([content]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-banner', cells });
  element.replaceWith(block);
}
