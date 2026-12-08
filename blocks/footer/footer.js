/* UI chrome icon (not authored content): external-link marker for off-site links */
const EXTERNAL_ICON = '<svg width="16" height="16" role="img" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"> <title>Open external link in a new window</title><path d="M7.63745 3.76147H3.03711C2.48482 3.76147 2.03711 4.20919 2.03711 4.76147V12.7615C2.03711 13.3138 2.48482 13.7615 3.03711 13.7615H11.0215C11.5738 13.7615 12.0215 13.3138 12.0215 12.7615V8.19897" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.26003 8.96651L13.9697 2.25685M9.79658 2.24438H13.9822V6.42996" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/*
 * Source parity: each source CTA label carries a chevron-right SVG that the source CSS hides at
 * every width (display:none). It is mirrored as a hidden decorative node (.footer-cta-chevron)
 * so the CTA strip DOM matches the source; it is never shown.
 */
const CHEVRON_ICON = '<svg width="17" height="16" viewBox="0 0 17 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6.05115 3.33333L10.7178 7.99999L6.05115 12.6667" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  children.filter(Boolean).forEach((child) => node.append(child));
  return node;
}

/** A centered content container matching the site's max-width + gutters. */
const inner = (...children) => el('div', 'footer-inner', ...children);

/**
 * Fetches the footer fragment. Metadata-independent: /content first (local preview),
 * then the site root (DA/EDS). Relative image paths are rebased on the fragment URL.
 * @returns {Promise<HTMLElement|null>}
 */
async function fetchFooter() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return null;
  const html = await resp.text();
  const root = document.createElement('div');
  root.innerHTML = html;
  const base = resp.url || window.location.href;
  root.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), base).href;
    img.loading = 'lazy';
  });
  return root;
}

/** Hosts that belong to this site: the current host + the most linked absolute host. */
function getOwnHosts(root) {
  const counts = {};
  root.querySelectorAll('a[href^="http"]').forEach((a) => {
    const { hostname } = new URL(a.href);
    counts[hostname] = (counts[hostname] || 0) + 1;
  });
  const main = Object.keys(counts).sort((x, y) => counts[y] - counts[x])[0];
  return new Set([window.location.hostname, main].filter(Boolean));
}

function isExternal(a, ownHosts) {
  try {
    const url = new URL(a.href);
    return url.protocol.startsWith('http') && !ownHosts.has(url.hostname);
  } catch (e) {
    return false;
  }
}

/** Opens off-site links in a new tab; optionally appends the external icon to the last word. */
function decorateLink(a, ownHosts, withIcon = false) {
  if (!isExternal(a, ownHosts)) return;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.classList.add('external');
  if (!withIcon) return;
  const words = a.textContent.trim().split(/\s+/);
  const last = el('span', 'footer-nowrap');
  last.textContent = words.pop();
  const tpl = document.createElement('template');
  tpl.innerHTML = EXTERNAL_ICON;
  const icon = tpl.content.firstElementChild;
  icon.classList.add('footer-external-icon');
  last.append(icon);
  a.textContent = words.length ? `${words.join(' ')} ` : '';
  a.append(last);
}

const linksOf = (node) => [...node.querySelectorAll('a')];
const hasText = (node) => node.textContent.trim().length > 0;

/** Splits fragment sections into roles by their content shape (no copy is matched). */
function classifySections(root) {
  const sections = [...root.children].filter((s) => s.tagName === 'DIV');
  const roles = {
    cta: null, brand: null, groups: null, social: null, statement: null, legal: null,
  };
  sections.forEach((s) => {
    const items = [...s.querySelectorAll('li')];
    const links = linksOf(s);
    const heading = s.querySelector('h2, h3, h4');
    if (!links.length) {
      roles.statement = roles.statement || s;
    } else if (items.length && items.every((li) => li.querySelector('img') && hasText(li))) {
      roles.cta = roles.cta || s;
    } else if (links.every((a) => a.querySelector('img') && !hasText(a))) {
      roles.social = roles.social || s;
    } else if (heading) {
      roles.groups = roles.groups || s;
    } else if (s.querySelector('a img')) {
      roles.brand = roles.brand || s;
    } else {
      roles.legal = s;
    }
  });
  return roles;
}

function buildCta(section, ownHosts) {
  const list = section.querySelector('ul');
  list.className = 'footer-cta-list';
  [...list.children].forEach((li) => {
    const a = li.querySelector('a');
    const img = li.querySelector('img');
    if (!a) return;
    const label = el('span', 'footer-cta-label');
    while (a.firstChild) label.append(a.firstChild);
    if (img) a.append(el('span', 'footer-cta-media', img));
    const tpl = document.createElement('template');
    tpl.innerHTML = CHEVRON_ICON;
    const chevron = tpl.content.firstElementChild;
    chevron.classList.add('footer-cta-chevron');
    label.append(chevron);
    a.append(label);
    li.replaceChildren(a);
    decorateLink(a, ownHosts);
  });
  return el('div', 'footer-cta', inner(list));
}

function buildLinksBand(roles, ownHosts) {
  const left = el('div', 'footer-links-left');
  if (roles.brand) {
    const logo = roles.brand.querySelector('p');
    if (logo) {
      logo.className = 'footer-brand';
      left.append(logo);
    }
    const featured = roles.brand.querySelector('ul');
    if (featured) {
      featured.className = 'footer-featured';
      linksOf(featured).forEach((a) => decorateLink(a, ownHosts, true));
      left.append(featured);
    }
  }

  const right = el('div', 'footer-links-right');
  if (roles.groups) {
    const groups = el('div', 'footer-groups');
    let current = null;
    [...roles.groups.children].forEach((child) => {
      if (/^H[2-6]$/.test(child.tagName)) {
        child.className = 'footer-group-title';
        current = el('div', 'footer-group', child);
        groups.append(current);
      } else if (child.tagName === 'UL') {
        if (!current) {
          current = el('div', 'footer-group');
          groups.append(current);
        }
        child.className = 'footer-group-list';
        linksOf(child).forEach((a) => decorateLink(a, ownHosts, true));
        current.append(child);
      }
    });
    right.append(groups);
  }
  if (roles.social) {
    const title = roles.social.querySelector('h2, h3, h4');
    if (title) title.className = 'footer-social-title';
    const list = roles.social.querySelector('ul');
    if (list) {
      list.className = 'footer-social-list';
      linksOf(list).forEach((a) => decorateLink(a, ownHosts));
    }
    right.append(el('div', 'footer-social', title, list));
  }

  const grid = inner(left, right);
  grid.classList.add('footer-links');
  return el('div', 'footer-links-band', grid);
}

/**
 * Authored non-breaking phrases (words joined by &nbsp;) become a span that stays on one
 * line on wider screens but may wrap on small ones (CSS: .footer-keep-together).
 */
function keepPhrasesTogether(node) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((t) => {
    const parts = t.textContent.split(/(\S+(?:\u00a0\S+)+)/);
    if (parts.length < 2) return;
    const frag = document.createDocumentFragment();
    parts.forEach((part, i) => {
      if (i % 2) {
        const span = el('span', 'footer-keep-together');
        span.textContent = part.replace(/\u00a0/g, ' ');
        frag.append(span);
      } else if (part) {
        frag.append(part);
      }
    });
    t.replaceWith(frag);
  });
}

function buildStatement(section) {
  const statement = el('div', 'footer-statement');
  [...section.children].forEach((child) => {
    if (child.querySelector('img') && !hasText(child)) {
      child.className = 'footer-statement-mark';
    } else {
      child.className = 'footer-statement-text';
      keepPhrasesTogether(child);
    }
    statement.append(child);
  });
  return inner(statement);
}

/** Keeps the copyright year current: replaces the authored "© YYYY" year. */
function refreshCopyrightYear(p) {
  const year = String(new Date().getFullYear());
  const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    node.textContent = node.textContent.replace(/(©|&copy;)\s*\d{4}/, `$1 ${year}`);
  }
}

function buildLegal(section, ownHosts) {
  const copyright = section.querySelector('p');
  if (copyright) {
    copyright.className = 'footer-copyright';
    refreshCopyrightYear(copyright);
  }
  const list = section.querySelector('ul');
  if (list) {
    list.className = 'footer-legal-links';
    linksOf(list).forEach((a) => decorateLink(a, ownHosts));
  }
  return el('div', 'footer-legal', inner(copyright, list));
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const fragment = await fetchFooter();
  block.textContent = '';
  if (!fragment) return;

  const ownHosts = getOwnHosts(fragment);
  const roles = classifySections(fragment);

  // CTA strip sits above the footer block as its own full-width band (source parity)
  if (roles.cta) block.before(buildCta(roles.cta, ownHosts));

  if (roles.brand || roles.groups || roles.social) block.append(buildLinksBand(roles, ownHosts));
  if (roles.statement) block.append(buildStatement(roles.statement));
  if (roles.legal) block.append(buildLegal(roles.legal, ownHosts));
}
