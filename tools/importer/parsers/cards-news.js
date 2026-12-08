/* eslint-disable */
/* global WebImporter */
/**
 * cards-news parser (source: .news-and-stories-slider).
 * One row per slide: image | date paragraph + heading with story link + summary.
 * Slider controls/counter are dropped.
 */
function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const cells = [];

  element.querySelectorAll('.slider-slide').forEach((slide) => {
    const link = slide.querySelector('a[href]');
    const href = link ? link.getAttribute('href') : null;

    let imageCell = '';
    const src = slide.querySelector('figure > img, img');
    if (src && !/^data:/.test(src.getAttribute('src') || '')) {
      const img = document.createElement('img');
      img.src = src.getAttribute('src');
      img.alt = src.getAttribute('alt') || '';
      imageCell = img;
    }

    const body = [];
    const caption = slide.querySelector('figcaption') || slide;
    // The date sits in the caption's wrapper div before the headline. On the live page it is
    // a <span>, but the importer unwraps spans, leaving a bare text node: collect the text of
    // the wrapper's direct children (elements or text) that come before the headline,
    // skipping the tag list (ol.cluster).
    const wrapper = caption.querySelector(':scope > div') || caption;
    const dateParts = [];
    for (const node of [...wrapper.childNodes]) {
      if (node.nodeType === 1 && /^(H[1-6]|P)$/.test(node.tagName)) break;
      if (node.nodeType === 1 && /^(OL|UL|IMG|PICTURE|SVG)$/i.test(node.tagName)) continue;
      const t = clean(node.textContent);
      if (t) dateParts.push(t);
    }
    const dateText = clean(dateParts.join(' '));
    if (dateText) {
      const p = document.createElement('p');
      p.textContent = dateText;
      body.push(p);
    }
    const headline = caption.querySelector('h1, h2, h3, h4, h5, h6');
    if (headline) {
      const h = document.createElement('h3');
      const title = clean(headline.textContent);
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = title;
        h.append(a);
      } else {
        h.textContent = title;
      }
      body.push(h);
    }
    const summary = caption.querySelector('p');
    if (summary) {
      const p = document.createElement('p');
      p.textContent = clean(summary.textContent);
      body.push(p);
    }

    if (imageCell || body.length) cells.push([imageCell, body]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-news', cells });
  element.replaceWith(block);
}
