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

  // tools/importer/import-home.js
  var import_home_exports = {};
  __export(import_home_exports, {
    default: () => import_home_default
  });

  // tools/importer/parsers/hero-banner.js
  function parse(element, { document: document2 }) {
    const cells = [];
    const section = element.closest(".search-hero-container, .section") || element.parentElement;
    const poster = section && section.querySelector("img.search-hero-poster") || element.querySelector("img.search-hero-poster");
    if (poster && !/^data:/.test(poster.getAttribute("src") || "")) {
      const img = document2.createElement("img");
      img.src = poster.getAttribute("src");
      img.alt = poster.getAttribute("alt") || "";
      cells.push([img]);
      const bg = poster.closest(".search-hero-background");
      if (bg) bg.remove();
      else poster.remove();
    } else {
      cells.push([""]);
    }
    const content = [];
    const heading = element.querySelector(".search-hero-heading, h1, h2");
    if (heading) {
      const h1 = document2.createElement("h1");
      h1.textContent = heading.textContent.trim();
      content.push(h1);
    }
    cells.push([content]);
    const block = WebImporter.Blocks.createBlock(document2, { name: "hero-banner", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/search-tabbed.js
  var RESULTS_PAGES = {
    all: "/en/search/results",
    doctors: "/en/search/doctors",
    locations: "https://www.massgeneralbrigham.org/en/search/locations"
  };
  function clean(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse2(element, { document: document2 }) {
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

  // tools/importer/parsers/cards-callouts.js
  function parse3(element, { document: document2 }) {
    const cells = [];
    element.querySelectorAll("a.get-care-callout-card").forEach((card) => {
      const titleEl = card.querySelector(".get-care-callout-card-title") || card;
      const text = titleEl.textContent.replace(/\s+/g, " ").trim();
      if (!text) return;
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = card.getAttribute("href");
      a.textContent = text;
      p.append(a);
      cells.push([p]);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "cards-callouts", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-services.js
  function clean2(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse4(element, { document: document2 }) {
    const left = [];
    const leftEl = element.querySelector(".ssc-left");
    if (leftEl) {
      const h = leftEl.querySelector("h1, h2, h3, h4, h5, h6");
      if (h) {
        const h2 = document2.createElement("h2");
        h2.textContent = clean2(h.textContent);
        left.push(h2);
      }
      leftEl.querySelectorAll(".ssc-description p").forEach((p) => {
        const np = document2.createElement("p");
        np.textContent = clean2(p.textContent);
        if (np.textContent) left.push(np);
      });
      leftEl.querySelectorAll(".cta-wrapper a[href]").forEach((cta) => {
        const p = document2.createElement("p");
        const strong = document2.createElement("strong");
        const a = document2.createElement("a");
        a.href = cta.getAttribute("href");
        a.textContent = clean2(cta.textContent);
        strong.append(a);
        p.append(strong);
        left.push(p);
      });
    }
    const ul = document2.createElement("ul");
    element.querySelectorAll(".ssc-list-item a[href]").forEach((link) => {
      const li = document2.createElement("li");
      const a = document2.createElement("a");
      a.href = link.getAttribute("href");
      a.textContent = clean2(link.textContent);
      li.append(a);
      ul.append(li);
    });
    const cells = [[left, ul.children.length ? ul : ""]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "columns-services", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-intro.js
  function clean3(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse5(element, { document: document2 }) {
    const left = [];
    const leftEl = element.querySelector(".callout-left");
    if (leftEl) {
      leftEl.querySelectorAll("p, h1, h2, h3, h4, h5, h6").forEach((el) => {
        const isHeading = /^H\d$/.test(el.tagName);
        const n = document2.createElement(isHeading ? "h2" : "p");
        n.textContent = clean3(el.textContent);
        if (n.textContent) left.push(n);
      });
    }
    const right = [];
    const rightEl = element.querySelector(".callout-right");
    if (rightEl) {
      rightEl.querySelectorAll("p").forEach((p) => {
        if (p.closest(".cta-wrapper")) return;
        const n = document2.createElement("p");
        n.textContent = clean3(p.textContent);
        if (n.textContent) right.push(n);
      });
      rightEl.querySelectorAll(".cta-wrapper a[href]").forEach((cta) => {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = cta.getAttribute("href");
        const label = cta.cloneNode(true);
        label.querySelectorAll(".icon, svg, img").forEach((n) => n.remove());
        a.textContent = clean3(label.textContent);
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

  // tools/importer/parsers/cards-bento.js
  function clean4(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function copyImg(document2, src) {
    const img = document2.createElement("img");
    img.src = src.getAttribute("src");
    img.alt = src.getAttribute("alt") || "";
    return img;
  }
  function parse6(element, { document: document2 }) {
    const cells = [];
    element.querySelectorAll("li.modular-card-grid-card").forEach((card) => {
      if (card.classList.contains("modular-card-grid-media-card")) {
        const src = card.querySelector("img");
        if (src && src.getAttribute("src")) cells.push([copyImg(document2, src)]);
        return;
      }
      if (card.classList.contains("modular-card-grid-statement-card")) {
        const icon = card.querySelector(".modular-card-grid-statement-icon img");
        const text = [];
        card.querySelectorAll(".modular-card-grid-statement-text p").forEach((p) => {
          const n = document2.createElement("p");
          n.textContent = clean4(p.textContent);
          if (n.textContent) text.push(n);
        });
        if (icon && icon.getAttribute("src")) {
          cells.push([copyImg(document2, icon), text]);
        } else {
          cells.push([text]);
        }
        return;
      }
      const body = [];
      const title = card.querySelector(".modular-card-grid-card-title");
      if (title) {
        const p = document2.createElement("p");
        const strong = document2.createElement("strong");
        strong.textContent = clean4(title.textContent);
        p.append(strong);
        body.push(p);
      }
      card.querySelectorAll(".modular-card-grid-card-description p").forEach((d) => {
        const p = document2.createElement("p");
        p.textContent = clean4(d.textContent);
        if (p.textContent) body.push(p);
      });
      const link = card.querySelector("a.modular-card-grid-card-link-wrapper[href]");
      const cta = card.querySelector(".modular-card-grid-card-cta");
      if (link) {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = link.getAttribute("href");
        a.textContent = clean4(cta ? cta.textContent : "") || clean4(title ? title.textContent : "");
        p.append(a);
        body.push(p);
      }
      if (body.length) cells.push([body]);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "cards-bento", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-feature.js
  function clean5(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse7(element, { document: document2 }) {
    let imageCell = "";
    const src = element.querySelector(".featured-banner-image img");
    if (src && !/^data:/.test(src.getAttribute("src") || "")) {
      const img = document2.createElement("img");
      img.src = src.getAttribute("src");
      img.alt = src.getAttribute("alt") || "";
      imageCell = img;
    }
    const text = [];
    const textEl = element.querySelector(".featured-banner-text") || element;
    textEl.querySelectorAll("h1, h2, h3, h4, h5, h6, p").forEach((el) => {
      if (el.closest(".cta-wrapper")) return;
      const isHeading = /^H\d$/.test(el.tagName);
      const n = document2.createElement(isHeading ? "h2" : "p");
      n.textContent = clean5(el.textContent);
      if (n.textContent) text.push(n);
    });
    textEl.querySelectorAll(".cta-wrapper a[href]").forEach((cta) => {
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = cta.getAttribute("href");
      a.textContent = clean5(cta.textContent);
      if (cta.getAttribute("title")) a.title = cta.getAttribute("title");
      p.append(a);
      text.push(p);
    });
    const cells = [[imageCell, text]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "columns-feature", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-promo.js
  function clean6(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse8(element, { document: document2 }) {
    const cells = [];
    element.querySelectorAll(".news-and-stories-featured-card").forEach((card) => {
      const href = card.getAttribute("href");
      let imageCell = "";
      const src = card.querySelector(".card-media img");
      if (src && !/^data:/.test(src.getAttribute("src") || "")) {
        const img = document2.createElement("img");
        img.src = src.getAttribute("src");
        img.alt = src.getAttribute("alt") || "";
        imageCell = img;
      }
      const body = [];
      const headline = card.querySelector(".card-headline");
      if (headline) {
        const h = document2.createElement("h3");
        const title = clean6(headline.textContent);
        if (href) {
          const a = document2.createElement("a");
          a.href = href;
          a.textContent = title;
          h.append(a);
        } else {
          h.textContent = title;
        }
        body.push(h);
      }
      const desc = card.querySelector(".card-desc");
      if (desc) {
        const p = document2.createElement("p");
        p.textContent = clean6(desc.textContent);
        body.push(p);
      }
      cells.push([imageCell, body]);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "cards-promo", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-news.js
  function clean7(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function parse9(element, { document: document2 }) {
    const cells = [];
    element.querySelectorAll(".slider-slide").forEach((slide) => {
      const link = slide.querySelector("a[href]");
      const href = link ? link.getAttribute("href") : null;
      let imageCell = "";
      const src = slide.querySelector("figure > img, img");
      if (src && !/^data:/.test(src.getAttribute("src") || "")) {
        const img = document2.createElement("img");
        img.src = src.getAttribute("src");
        img.alt = src.getAttribute("alt") || "";
        imageCell = img;
      }
      const body = [];
      const caption = slide.querySelector("figcaption") || slide;
      const wrapper = caption.querySelector(":scope > div") || caption;
      const dateParts = [];
      for (const node of [...wrapper.childNodes]) {
        if (node.nodeType === 1 && /^(H[1-6]|P)$/.test(node.tagName)) break;
        if (node.nodeType === 1 && /^(OL|UL|IMG|PICTURE|SVG)$/i.test(node.tagName)) continue;
        const t = clean7(node.textContent);
        if (t) dateParts.push(t);
      }
      const dateText = clean7(dateParts.join(" "));
      if (dateText) {
        const p = document2.createElement("p");
        p.textContent = dateText;
        body.push(p);
      }
      const headline = caption.querySelector("h1, h2, h3, h4, h5, h6");
      if (headline) {
        const h = document2.createElement("h3");
        const title = clean7(headline.textContent);
        if (href) {
          const a = document2.createElement("a");
          a.href = href;
          a.textContent = title;
          h.append(a);
        } else {
          h.textContent = title;
        }
        body.push(h);
      }
      const summary = caption.querySelector("p");
      if (summary) {
        const p = document2.createElement("p");
        p.textContent = clean7(summary.textContent);
        body.push(p);
      }
      if (imageCell || body.length) cells.push([imageCell, body]);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "cards-news", cells });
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

  // tools/importer/import-home.js
  var PAGE_TEMPLATE = {
    "name": "home",
    "urls": [
      "https://www.massgeneralbrigham.org/"
    ],
    "representativeUrl": "https://www.massgeneralbrigham.org/",
    "description": "Mass General Brigham homepage: hero with tabbed search, quick links, services, stats bento grid, award banner, news and stories",
    "blocks": [
      {
        "name": "hero-banner",
        "instances": [
          ".search-hero"
        ]
      },
      {
        "name": "search-tabbed",
        "instances": [
          ".search-dialog"
        ]
      },
      {
        "name": "cards-callouts",
        "instances": [
          ".get-care-callout"
        ]
      },
      {
        "name": "columns-services",
        "instances": [
          ".services-specialties-care"
        ]
      },
      {
        "name": "columns-intro",
        "instances": [
          ".callout-container .callout"
        ]
      },
      {
        "name": "cards-bento",
        "instances": [
          ".modular-card-grid"
        ]
      },
      {
        "name": "columns-feature",
        "instances": [
          ".featured-banner"
        ]
      },
      {
        "name": "cards-promo",
        "instances": [
          ".news-and-stories-featured-container"
        ]
      },
      {
        "name": "cards-news",
        "instances": [
          ".news-and-stories-slider"
        ]
      }
    ],
    "urlPattern": "/",
    "sections": [
      {
        "id": "rc1",
        "name": "Hero with search",
        "selector": [
          ".search-hero-container"
        ],
        "style": null,
        "blocks": [
          "hero-banner",
          "search-tabbed"
        ],
        "defaultContent": []
      },
      {
        "id": "rc2",
        "name": "Get care quick links",
        "selector": [
          ".get-care-callout-container"
        ],
        "style": null,
        "blocks": [
          "cards-callouts"
        ],
        "defaultContent": []
      },
      {
        "id": "rc3",
        "name": "Comprehensive care services",
        "selector": [
          ".services-specialties-care-container"
        ],
        "style": null,
        "blocks": [
          "columns-services"
        ],
        "defaultContent": []
      },
      {
        "id": "rc4",
        "name": "One system stats",
        "selector": [
          ".callout-container"
        ],
        "style": "light-teal",
        "blocks": [
          "columns-intro",
          "cards-bento"
        ],
        "defaultContent": []
      },
      {
        "id": "rc5",
        "name": "National leader banner",
        "selector": [
          ".featured-banner-container"
        ],
        "style": "dark",
        "blocks": [
          "columns-feature"
        ],
        "defaultContent": []
      },
      {
        "id": "rc6",
        "name": "News and stories",
        "selector": [
          ".news-and-stories-container"
        ],
        "style": "dark",
        "blocks": [
          "cards-promo",
          "cards-news"
        ],
        "defaultContent": [
          ".news-and-stories-preheader",
          ".news-and-stories-headline",
          ".news-and-stories-related-header"
        ]
      }
    ]
  };
  var parsers = {
    "hero-banner": parse,
    "search-tabbed": parse2,
    "cards-callouts": parse3,
    "columns-services": parse4,
    "columns-intro": parse5,
    "cards-bento": parse6,
    "columns-feature": parse7,
    "cards-promo": parse8,
    "cards-news": parse9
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
  var import_home_default = {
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
  return __toCommonJS(import_home_exports);
})();
