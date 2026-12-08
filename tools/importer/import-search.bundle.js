/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-search.js
  var import_search_exports = {};
  __export(import_search_exports, {
    default: () => import_search_default
  });

  // tools/importer/parsers/search-tabbed.js
  var RESULTS_PAGES = {
    all: "/en/search/results",
    doctors: "/en/search/doctors",
    locations: "https://www.massgeneralbrigham.org/en/search/locations"
  };
  function clean(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse(element, { document: document2 }) {
    const cells = [];
    const tabs = [...element.querySelectorAll('[id*="-tab-"]')];
    const panels = [...element.querySelectorAll('[id*="-panel-"]')].filter((p) => !/-input-/.test(p.id));
    tabs.forEach((tab, i) => {
      const label = clean(tab.textContent);
      const panel = panels[i];
      const content = [];
      if (panel) {
        const h = panel.querySelector("h1, h2, h3, h4, h5, h6");
        if (h) {
          const heading = document2.createElement("h3");
          heading.textContent = clean(h.textContent);
          content.push(heading);
        }
        const ul = document2.createElement("ul");
        panel.querySelectorAll("label").forEach((lbl) => {
          const li = document2.createElement("li");
          li.append(document2.createTextNode(clean(lbl.textContent)));
          const nearMe = lbl.parentElement && lbl.parentElement.querySelector(".near-me-button");
          if (nearMe) {
            li.append(document2.createTextNode(" "));
            const em = document2.createElement("em");
            em.textContent = clean(nearMe.textContent);
            li.append(em);
          }
          ul.append(li);
        });
        if (ul.children.length) content.push(ul);
      }
      const key = label.toLowerCase().split(" ")[0];
      const href = RESULTS_PAGES[key];
      let linkCell = "";
      if (href) {
        const a = document2.createElement("a");
        a.href = href;
        a.textContent = label;
        linkCell = a;
      }
      cells.push([label, content, linkCell]);
    });
    const submit = element.querySelector('.cta-button, button[type="submit"]');
    const submitLabel = clean(submit && submit.textContent);
    if (submitLabel) cells.push([submitLabel]);
    const block = WebImporter.Blocks.createBlock(document2, { name: "search-tabbed", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-link-grid.js
  function clean2(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse2(element, { document: document2 }) {
    const cells = [];
    [...element.querySelectorAll(":scope > li")].forEach((li) => {
      const src = li.querySelector("a[href]");
      const label = clean2((src || li).textContent);
      if (!label) return;
      let content;
      if (src) {
        content = document2.createElement("a");
        content.href = src.getAttribute("href");
        content.textContent = label;
      } else {
        content = document2.createElement("p");
        content.textContent = label;
      }
      cells.push([content]);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "cards-link-grid", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-media.js
  function clean3(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function buildCta(document2, src) {
    const a = document2.createElement("a");
    a.href = src.getAttribute("href");
    a.textContent = clean3(src.textContent);
    const title = src.getAttribute("title");
    if (title) a.title = title;
    const p = document2.createElement("p");
    if (src.classList.contains("secondary")) {
      const em = document2.createElement("em");
      em.append(a);
      p.append(em);
    } else if (src.classList.contains("primary")) {
      const strong = document2.createElement("strong");
      strong.append(a);
      p.append(strong);
    } else {
      p.append(a);
    }
    return p;
  }
  function parse3(element, { document: document2 }) {
    const text = [];
    const textEl = element.querySelector(".media-content-content") || element;
    textEl.querySelectorAll("h1, h2, h3, h4, h5, h6, p").forEach((el) => {
      if (el.closest(".cta-wrapper")) return;
      const isHeading = /^H\d$/.test(el.tagName);
      const n = document2.createElement(isHeading ? "h2" : "p");
      n.textContent = clean3(el.textContent);
      if (n.textContent) text.push(n);
    });
    textEl.querySelectorAll(".cta-wrapper a[href]").forEach((cta) => {
      if (clean3(cta.textContent)) text.push(buildCta(document2, cta));
    });
    const media = [];
    const mediaEl = element.querySelector(".media-content-media");
    const img = mediaEl && mediaEl.querySelector("img");
    if (img && img.getAttribute("src")) {
      const n = document2.createElement("img");
      n.src = img.getAttribute("src");
      n.alt = img.getAttribute("alt") || "";
      media.push(n);
    }
    const cells = [[text, media]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "columns-media", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-intro.js
  function clean4(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse4(element, { document: document2 }) {
    const left = [];
    const leftEl = element.querySelector(".callout-left");
    if (leftEl) {
      leftEl.querySelectorAll("p, h1, h2, h3, h4, h5, h6").forEach((el) => {
        const isHeading = /^H\d$/.test(el.tagName);
        const n = document2.createElement(isHeading ? "h2" : "p");
        n.textContent = clean4(el.textContent);
        if (n.textContent) left.push(n);
      });
    }
    const right = [];
    const rightEl = element.querySelector(".callout-right");
    if (rightEl) {
      rightEl.querySelectorAll("p").forEach((p) => {
        if (p.closest(".cta-wrapper")) return;
        const n = document2.createElement("p");
        n.textContent = clean4(p.textContent);
        if (n.textContent) right.push(n);
      });
      rightEl.querySelectorAll(".cta-wrapper a[href]").forEach((cta) => {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = cta.getAttribute("href");
        const label = cta.cloneNode(true);
        label.querySelectorAll(".icon, svg, img").forEach((n) => n.remove());
        a.textContent = clean4(label.textContent);
        if (!a.textContent) return;
        const title = cta.getAttribute("title");
        if (title) a.title = title;
        let wrapper = null;
        if (cta.classList.contains("primary")) wrapper = document2.createElement("strong");
        else if (cta.classList.contains("secondary")) wrapper = document2.createElement("em");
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
    const block = WebImporter.Blocks.createBlock(document2, { name: "columns-intro", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/search-results.js
  var CONFIG = [
    ["Query parameter", "q"],
    ["Results summary", 'Showing {start} - {end} of {total} results for "{query}"'],
    ["Sort label", "Sort by"],
    ["Sort options", ["Best Match = relevance", "A-Z = title"]],
    ["Filter heading", "Narrow By Category"],
    ["Facet pill label", "Category"],
    ["Facet values", [
      "Provider = Doctor",
      "Health And Wellness = Health Article",
      "Health Wellness = Patient Story"
    ]],
    ["Clear filters label", "Clear filters"],
    ["Items per page label", "Items per page"],
    ["Items per page options", "10, 50, 100"],
    ["Pagination labels", "Previous | Next"],
    ["No results heading", "Filter Results"],
    ["No filters message", "No filters available"],
    ["No results message", "No matches found"],
    ["Mobile filter labels", "Filter | Filters | Show {count} results"]
  ];
  function parse5(element, { document: document2 }) {
    const cells = CONFIG.map(([key, value]) => {
      if (!Array.isArray(value)) return [key, value];
      return [key, value.map((line) => {
        const p = document2.createElement("p");
        p.textContent = line;
        return p;
      })];
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "search-results", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/mgb-cleanup.js
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      WebImporter.DOMUtils.remove(element, [
        ".skip-links",
        ".cookie-banner",
        "header.header-wrapper",
        "nav#nav",
        "footer.footer-wrapper",
        ".cta-bar-wrapper",
        // "Find a doctor / Find a location" strip (migrated separately)
        ".nav-menu-overlay",
        ".nav-mobile-overlay",
        ".language-dropdown-overlay",
        // video.js player chrome inside the hero background video
        ".vjs-modal-dialog",
        ".vjs-control-bar",
        ".vjs-loading-spinner",
        ".vjs-big-play-button",
        ".vjs-text-track-display",
        ".vjs-title-bar"
      ]);
      element.querySelectorAll(".news-and-stories-block").forEach((block) => {
        [...block.children].forEach((child) => {
          if (!child.classList.contains("news-and-stories-dynamic-wrapper")) {
            child.remove();
          }
        });
      });
      WebImporter.DOMUtils.remove(element, [".news-and-stories-related-footer"]);
      WebImporter.DOMUtils.remove(element, [
        ".breadcrumbs-wrapper",
        ".social-bar-wrapper",
        ".utility-nav-wrapper",
        ".nav-menu-panel"
      ]);
      WebImporter.DOMUtils.remove(element, [
        ".search-filters-container .search-filters",
        // Empty, JS-rendered content-type tab strip (no authorable content).
        ".search-content-type"
      ]);
      element.querySelectorAll(".search-filters-container .search-results").forEach((block) => {
        WebImporter.DOMUtils.remove(block, [
          ".sort-by",
          ".pagination-container",
          ".site-result-tile",
          '[class*="skeleton"]',
          '[class*="loading"]',
          '[class*="spinner"]'
        ]);
        block.querySelectorAll(".search-results-content").forEach((content) => {
          content.replaceChildren();
        });
      });
      WebImporter.DOMUtils.remove(element, ["template", "dialog"]);
    }
    if (hookName === "afterTransform") {
      WebImporter.DOMUtils.remove(element, [
        "script",
        "style",
        "noscript",
        "link",
        "iframe",
        "source"
      ]);
      element.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach((attr) => {
          if (/^(data-(?!excat-section-id)|onclick|onload|aria-)/.test(attr.name)) {
            el.removeAttribute(attr.name);
          }
        });
      });
      const MIGRATED_PATHS = ["/", "/en/search/doctors", "/en/search/results"];
      element.querySelectorAll("a[href]").forEach((a) => {
        let url;
        try {
          url = new URL(a.getAttribute("href"));
        } catch (e) {
          return;
        }
        if (!/^(www\.)?massgeneralbrigham\.org$/.test(url.hostname)) return;
        const path = url.pathname.replace(/\.html$/, "").replace(/(.)\/$/, "$1");
        if (MIGRATED_PATHS.includes(path)) a.setAttribute("href", `${path}${url.search}${url.hash}`);
      });
      const doc = element.ownerDocument || payload && payload.document;
      const fixAssetUrl = (value) => {
        let url;
        try {
          url = new URL(value);
        } catch (e) {
          return value;
        }
        if (url.hostname !== "assets.massgeneralbrigham.org" || !url.pathname.startsWith("/adobe/assets/urn:")) return value;
        const parts = url.pathname.split("/");
        const file = parts[parts.length - 1];
        const assetName = url.searchParams.get("assetname");
        if (/\.(avif|webp)$/i.test(file)) {
          parts[parts.length - 1] = assetName && /\.(jpe?g|png|gif)$/i.test(assetName) ? assetName : file.replace(/\.(avif|webp)$/i, ".jpg");
          url.pathname = parts.join("/");
        }
        url.searchParams.delete("format");
        return url.toString();
      };
      element.querySelectorAll("img[src]").forEach((img) => {
        img.setAttribute("src", fixAssetUrl(img.getAttribute("src")));
      });
      if (doc) {
        doc.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"], meta[property="og:image:secure_url"]').forEach((meta) => {
          if (meta.getAttribute("content")) meta.setAttribute("content", fixAssetUrl(meta.getAttribute("content")));
        });
      }
    }
  }

  // tools/importer/transformers/mgb-sections.js
  var MARKER = "data-excat-section-id";
  function findSection(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      if (!sel) continue;
      const el = root.querySelector(sel);
      if (el) return el;
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const sections = payload && payload.template && payload.template.sections;
    if (!sections || sections.length < 2) return;
    const doc = element.ownerDocument || document;
    if (hookName === "beforeTransform") {
      const found = sections.map((s) => findSection(element, s)).filter(Boolean);
      const first = found.find((el) => !found.some((o) => o !== el && o.compareDocumentPosition(el) & 4));
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSection(element, section);
        if (!el) continue;
        if (el !== first || section.style) {
          const hr = doc.createElement("hr");
          if (section.style) hr.setAttribute(MARKER, section.id);
          if (el === first) hr.setAttribute(`${MARKER}-first`, "");
          el.before(hr);
        }
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
        if (section.style) {
          const meta = WebImporter.Blocks.createBlock(doc, {
            name: "Section Metadata",
            cells: { style: section.style }
          });
          if (marker) {
            let end = marker;
            while (end.nextElementSibling && end.nextElementSibling.tagName !== "HR") {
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

  // tools/importer/import-search.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "search-tabbed": parse,
    "cards-link-grid": parse2,
    "columns-media": parse3,
    "columns-intro": parse4,
    "search-results": parse5
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document2, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document2.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document: document2, params } = payload;
    executeTransformers("beforeTransform", document2.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document2, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document2.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_search_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document: document2, url, params } = payload;
      const main = document2.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document2.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document: document2, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document2.createElement("hr"));
      WebImporter.rules.createMetadata(main, document2);
      WebImporter.rules.transformBackgroundImages(main, document2);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document2);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document2.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_search_exports);
})();
