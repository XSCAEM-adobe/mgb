/* eslint-disable */
/* global WebImporter */

/**
 * Mass General Brigham cleanup transformer.
 * Removes non-authorable site chrome (header, footer incl. CTA bar, overlays,
 * cookie banner) and hidden configuration rows in the news-and-stories block.
 * Also handles the "search" template (doctors + results): facet sidebar and
 * live-rendered results inside the search-results block.
 * Selectors taken from migration-work/{home,search-doctors,search-results}-analysis/cleaned.html
 * and the live-rendered /en/search/results DOM.
 */
export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    // Site chrome and widgets that could confuse block matching.
    WebImporter.DOMUtils.remove(element, [
      '.skip-links',
      '.cookie-banner',
      'header.header-wrapper',
      'nav#nav',
      'footer.footer-wrapper',
      '.cta-bar-wrapper', // "Find a doctor / Find a location" strip (migrated separately)
      '.nav-menu-overlay',
      '.nav-mobile-overlay',
      '.language-dropdown-overlay',
      // video.js player chrome inside the hero background video
      '.vjs-modal-dialog',
      '.vjs-control-bar',
      '.vjs-loading-spinner',
      '.vjs-big-play-button',
      '.vjs-text-track-display',
      '.vjs-title-bar',
    ]);

    // Section rc6: hidden configuration rows (tags, "primary", "internal",
    // duplicate "View all news" config) before the dynamic wrapper.
    element.querySelectorAll('.news-and-stories-block').forEach((block) => {
      [...block.children].forEach((child) => {
        if (!child.classList.contains('news-and-stories-dynamic-wrapper')) {
          child.remove();
        }
      });
    });

    // Section rc6: duplicated mobile "View all news" CTA.
    WebImporter.DOMUtils.remove(element, ['.news-and-stories-related-footer']);

    // --- Search template (/en/search/doctors, /en/search/results) ---
    // Header (incl. .breadcrumbs-wrapper), footer (incl. .cta-bar-wrapper and
    // .social-bar-wrapper) and nav overlays are already removed above; these
    // catch the same chrome if it is ever rendered outside its wrapper.
    WebImporter.DOMUtils.remove(element, [
      '.breadcrumbs-wrapper',
      '.social-bar-wrapper',
      '.utility-nav-wrapper',
      '.nav-menu-panel',
    ]);

    // /en/search/results: facet sidebar is rebuilt by the search-results block.
    WebImporter.DOMUtils.remove(element, [
      '.search-filters-container .search-filters',
      // Empty, JS-rendered content-type tab strip (no authorable content).
      '.search-content-type',
    ]);

    // /en/search/results: live-rendered sort, result tiles, pagination and
    // loading markup inside the results block. Keep only the empty container
    // so the search-results parser sees a bare block.
    element.querySelectorAll('.search-filters-container .search-results').forEach((block) => {
      WebImporter.DOMUtils.remove(block, [
        '.sort-by',
        '.pagination-container',
        '.site-result-tile',
        '[class*="skeleton"]',
        '[class*="loading"]',
        '[class*="spinner"]',
      ]);
      block.querySelectorAll('.search-results-content').forEach((content) => {
        content.replaceChildren();
      });
    });

    // Hidden templates / dialogs that are never authorable content.
    WebImporter.DOMUtils.remove(element, ['template', 'dialog']);
  }

  if (hookName === 'afterTransform') {
    WebImporter.DOMUtils.remove(element, [
      'script',
      'style',
      'noscript',
      'link',
      'iframe',
      'source',
    ]);
    element.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (/^(data-(?!excat-section-id)|onclick|onload|aria-)/.test(attr.name)) {
          el.removeAttribute(attr.name);
        }
      });
    });

    // Links to pages migrated into this site become site-relative, so they stay on the
    // new site instead of sending visitors to the live one. Keep this list in step with
    // the URLs in tools/importer/page-templates.json.
    const MIGRATED_PATHS = ['/', '/en/search/doctors', '/en/search/results'];
    element.querySelectorAll('a[href]').forEach((a) => {
      let url;
      try {
        url = new URL(a.getAttribute('href'));
      } catch (e) {
        return;
      }
      if (!/^(www\.)?massgeneralbrigham\.org$/.test(url.hostname)) return;
      const path = url.pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1');
      if (MIGRATED_PATHS.includes(path)) a.setAttribute('href', `${path}${url.search}${url.hash}`);
    });

    // Adobe Assets images (assets.massgeneralbrigham.org/adobe/assets/urn:...) pick their
    // format per request: a URL ending in .avif returns JPEG/PNG to clients without AVIF
    // support. The Document Authoring upload names the file from the URL extension, so an
    // .avif URL that delivers a JPEG ends up missing ("asset download or upload incomplete").
    // Use the asset's real file name (its assetname parameter, else .jpg) and drop the
    // format parameter, so the URL extension always matches the bytes it returns.
    const doc = element.ownerDocument || (payload && payload.document);
    const fixAssetUrl = (value) => {
      let url;
      try {
        url = new URL(value);
      } catch (e) {
        return value;
      }
      if (url.hostname !== 'assets.massgeneralbrigham.org' || !url.pathname.startsWith('/adobe/assets/urn:')) return value;
      const parts = url.pathname.split('/');
      const file = parts[parts.length - 1];
      const assetName = url.searchParams.get('assetname');
      if (/\.(avif|webp)$/i.test(file)) {
        parts[parts.length - 1] = assetName && /\.(jpe?g|png|gif)$/i.test(assetName)
          ? assetName
          : file.replace(/\.(avif|webp)$/i, '.jpg');
        url.pathname = parts.join('/');
      }
      url.searchParams.delete('format');
      return url.toString();
    };
    element.querySelectorAll('img[src]').forEach((img) => {
      img.setAttribute('src', fixAssetUrl(img.getAttribute('src')));
    });
    // The page metadata image is built later from these meta tags.
    if (doc) {
      doc.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"], meta[property="og:image:secure_url"]').forEach((meta) => {
        if (meta.getAttribute('content')) meta.setAttribute('content', fixAssetUrl(meta.getAttribute('content')));
      });
    }
  }
}
