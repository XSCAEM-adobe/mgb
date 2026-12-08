/* eslint-disable */
/* global WebImporter */

import searchTabbedParser from './parsers/search-tabbed.js';
import cardsLinkGridParser from './parsers/cards-link-grid.js';
import columnsMediaParser from './parsers/columns-media.js';
import columnsIntroParser from './parsers/columns-intro.js';
import searchResultsParser from './parsers/search-results.js';
import cleanupTransformer from './transformers/mgb-cleanup.js';
import sectionsTransformer from './transformers/mgb-sections.js';

const PAGE_TEMPLATE = {
  "name": "search",
  "urls": [
    "https://www.massgeneralbrigham.org/en/search/doctors",
    "https://www.massgeneralbrigham.org/en/search/results"
  ],
  "representativeUrl": "https://www.massgeneralbrigham.org/en/search/doctors",
  "description": "Mass General Brigham search pages: dark title band, tabbed search panel, then either doctor-finder landing content (statement, resource grid, media, Patient Gateway callout) or the faceted search results UI",
  "blocks": [
    {
      "name": "search-tabbed",
      "instances": [
        ".search-dialog"
      ]
    },
    {
      "name": "cards-link-grid",
      "instances": [
        ".wayfinding-grid nav ul"
      ]
    },
    {
      "name": "columns-media",
      "instances": [
        ".media-content"
      ]
    },
    {
      "name": "columns-intro",
      "instances": [
        ".callout-container .callout"
      ]
    },
    {
      "name": "search-results",
      "instances": [
        ".search-filters-container .search-results"
      ]
    }
  ],
  "urlPattern": "/en/search/*",
  "sections": [
    {
      "id": "s1",
      "name": "Page title band",
      "selector": [
        ".search-hero-container"
      ],
      "style": "dark",
      "blocks": [],
      "defaultContent": [
        ".search-hero-container h1"
      ]
    },
    {
      "id": "s2",
      "name": "Tabbed search panel",
      "selector": [
        ".search-dialog-container"
      ],
      "style": null,
      "blocks": [
        "search-tabbed"
      ],
      "defaultContent": []
    },
    {
      "id": "s3",
      "name": "Trusted Expert Care statement",
      "selector": [
        ".brand-statement-container"
      ],
      "style": "centered",
      "blocks": [],
      "defaultContent": [
        ".brand-statement h2",
        ".brand-stat-description p",
        ".brand-statement .cta-button"
      ]
    },
    {
      "id": "s4",
      "name": "Patient Resources",
      "selector": [
        ".wayfinding-grid-container"
      ],
      "style": "centered",
      "blocks": [
        "cards-link-grid"
      ],
      "defaultContent": [
        ".wayfinding-grid h2",
        ".wayfinding-grid > div p"
      ]
    },
    {
      "id": "s5",
      "name": "Services and Treatments",
      "selector": [
        ".media-content-container"
      ],
      "style": null,
      "blocks": [
        "columns-media"
      ],
      "defaultContent": []
    },
    {
      "id": "s6",
      "name": "Access Patient Gateway",
      "selector": [
        ".callout-container"
      ],
      "style": "light-teal",
      "blocks": [
        "columns-intro"
      ],
      "defaultContent": []
    },
    {
      "id": "s7",
      "name": "Search results",
      "selector": [
        ".search-filters-container"
      ],
      "style": null,
      "blocks": [
        "search-results"
      ],
      "defaultContent": []
    }
  ]
};

const parsers = {
  'search-tabbed': searchTabbedParser,
  'cards-link-grid': cardsLinkGridParser,
  'columns-media': columnsMediaParser,
  'columns-intro': columnsIntroParser,
  'search-results': searchResultsParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections ({sitename}-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    WebImporter.rules.createMetadata(main, document);
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
