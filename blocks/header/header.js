import { loadCSS } from '../../scripts/aem.js';
import decorateSearchTabbed from '../search-tabbed/search-tabbed.js';

// media query match that indicates desktop width
const isDesktop = window.matchMedia('(width >= 900px)');

/* UI chrome icons (not authored content): chevron, external, search, close, menu */
const ICONS = {
  chevron: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3.33325 5.66667L7.99992 10.3333L12.6666 5.66667" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  external: '<svg width="16" height="16" role="img" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"> <title>Open external link in a new window</title><path d="M7.63745 3.76147H3.03711C2.48482 3.76147 2.03711 4.20919 2.03711 4.76147V12.7615C2.03711 13.3138 2.48482 13.7615 3.03711 13.7615H11.0215C11.5738 13.7615 12.0215 13.3138 12.0215 12.7615V8.19897" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.26003 8.96651L13.9697 2.25685M9.79658 2.24438H13.9822V6.42996" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="6.48897" cy="6.75332" r="4.58333" stroke="currentColor" stroke-width="1"/><path d="M13.6162 14.479C13.9177 14.7631 14.3924 14.749 14.6764 14.4475C14.9605 14.146 14.9464 13.6714 14.6449 13.3873L13.6162 14.479ZM10.1719 10.2031L9.65754 10.749L13.6162 14.479L14.1306 13.9332L14.6449 13.3873L10.6862 9.65727L10.1719 10.2031Z" fill="currentColor"/></svg>',
  close: '<svg width="17" height="16" viewBox="0 0 17 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4.92578 11.5355L11.9968 4.46447" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><path d="M11.9968 11.5355L4.92576 4.46447" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>',
  menu: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M2.125 8L13.875 8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M2.125 4L13.875 4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M2.125 12L13.875 12" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
};

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  children.filter(Boolean).forEach((child) => node.append(child));
  return node;
}

function svg(name, className) {
  const wrap = document.createElement('span');
  wrap.innerHTML = ICONS[name];
  const icon = wrap.firstElementChild;
  if (className) icon.classList.add(className);
  return icon;
}

const BACK_LABEL = 'Back to main menu';

const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');

/**
 * Fetches the nav fragment. Metadata-independent: /content first (local preview),
 * then the site root (DA/EDS). Relative image paths are rebased on the fragment URL.
 * @returns {Promise<HTMLElement|null>}
 */
async function fetchNav() {
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  const html = await resp.text();
  const root = document.createElement('div');
  root.innerHTML = html;
  const base = resp.url || window.location.href;
  root.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), base).href;
    img.loading = 'eager';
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

/** Splits the fragment sections into roles by their content. */
function classifySections(root) {
  const sections = [...root.children].filter((s) => s.tagName === 'DIV');
  const headed = sections.filter((s) => s.querySelector(':scope > h2'));
  const plain = sections.filter((s) => !headed.includes(s));
  const brand = plain.find((s) => s.querySelector('img') && s.querySelector('a'));
  const language = plain.find((s) => s.querySelector('li strong'));
  const labels = headed.map((s) => text(s.querySelector(':scope > h2')));
  const mainNav = plain.find((s) => s !== brand && s !== language
    && [...s.querySelectorAll('li')].some((li) => labels.includes(text(li))));
  const utility = plain.filter((s) => ![brand, language, mainNav].includes(s));
  const menus = {};
  let tools = null;
  headed.forEach((s) => {
    const label = text(s.querySelector(':scope > h2'));
    const isTrigger = mainNav && [...mainNav.querySelectorAll('li')].some((li) => text(li) === label);
    if (isTrigger) menus[label] = s;
    else tools = s;
  });
  return {
    brand, utility, language, mainNav, menus, tools,
  };
}

function decorateLink(a, ownHosts) {
  try {
    const url = new URL(a.href);
    if (url.protocol.startsWith('http') && !ownHosts.has(url.hostname)) {
      a.classList.add('external');
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.append(svg('external', 'external-link-icon'));
    }
  } catch (e) {
    // ignore malformed href
  }
  return a;
}

/* ---------- open / close state ---------- */

const state = { trigger: null, panel: null };

function getOverlay() {
  let overlay = document.querySelector('.nav-menu-overlay');
  if (!overlay) {
    overlay = el('div', 'nav-menu-overlay');
    // eslint-disable-next-line no-use-before-define
    overlay.addEventListener('click', () => closePanels());
    document.body.append(overlay);
  }
  return overlay;
}

function closeLanguage(block) {
  const dropdown = block.querySelector('.language-dropdown');
  if (!dropdown) return;
  dropdown.classList.remove('open');
  dropdown.querySelector('.language-dropdown-trigger').setAttribute('aria-expanded', 'false');
  block.querySelector('.language-dropdown-overlay')?.classList.remove('active');
}

function closePanels(focusTrigger = false) {
  const { trigger, panel } = state;
  if (trigger) {
    trigger.classList.remove('active');
    trigger.setAttribute('aria-expanded', 'false');
    if (focusTrigger) trigger.focus();
  }
  if (panel) panel.classList.remove('is-open');
  state.trigger = null;
  state.panel = null;
  document.body.classList.remove('menu-active', 'header-search-open');
}

function openPanel(trigger, panel) {
  closePanels();
  getOverlay();
  trigger.classList.add('active');
  trigger.setAttribute('aria-expanded', 'true');
  panel.classList.add('is-open');
  state.trigger = trigger;
  state.panel = panel;
  document.body.classList.add('menu-active');
  if (panel.classList.contains('nav-search-panel')) document.body.classList.add('header-search-open');
}

function togglePanel(trigger, panel) {
  if (state.trigger === trigger) closePanels();
  else openPanel(trigger, panel);
}

/** Keeps the panel in sync when aria-expanded is changed from outside (AT, scripts). */
function syncWithAriaExpanded(trigger, panel) {
  new MutationObserver(() => {
    const expanded = trigger.getAttribute('aria-expanded') === 'true';
    if (expanded && state.trigger !== trigger) openPanel(trigger, panel);
    else if (!expanded && state.trigger === trigger) closePanels();
  }).observe(trigger, { attributes: true, attributeFilter: ['aria-expanded'] });
}

/* ---------- builders ---------- */

function buildPanelShell(onClose) {
  const panel = el('div', 'nav-menu-panel');
  const content = el('div', 'nav-menu-content');
  if (onClose) {
    const close = el('button', 'nav-menu-close', svg('close'));
    close.type = 'button';
    close.setAttribute('aria-label', 'Close menu');
    close.addEventListener('click', () => onClose());
    const back = el('button', 'nav-menu-back');
    back.type = 'button';
    back.addEventListener('click', () => onClose());
    content.append(close, back);
  }
  panel.append(content);
  return { panel, content };
}

/** Icon list (li > img + a) -> grid of icon links */
function buildIconLinks(list, linkClass, iconClass, textClass, wrapInline) {
  return [...list.querySelectorAll(':scope > li')].map((li) => {
    const src = li.querySelector('a');
    const img = li.querySelector('img');
    const a = el('a', linkClass);
    a.setAttribute('href', src ? src.getAttribute('href') : '#');
    const icon = img ? el('span', iconClass, img) : null;
    const label = el('span', textClass);
    label.textContent = text(src || li);
    if (wrapInline) a.append(el('div', 'grid-item-inline', icon, label));
    else a.append(icon || '', label);
    return a;
  });
}

function buildMegamenu(section, label, onClose) {
  const { panel, content } = buildPanelShell(onClose);
  content.querySelector('.nav-menu-back').textContent = BACK_LABEL;
  panel.setAttribute('aria-label', label);
  const title = section.querySelector(':scope > h2');
  const ctaLink = section.querySelector(':scope > p a');
  const lists = [...section.querySelectorAll(':scope > ul')];
  const iconList = lists.find((ul) => ul.querySelector('img'));
  const linkList = lists.find((ul) => ul !== iconList);
  const linkTitle = section.querySelector(':scope > h3');

  const h2 = el('h2', 'header-menu-title');
  h2.textContent = text(title);
  const col1 = el('div', 'header-menu-col header-menu-col-1', el('div', '', h2));
  if (ctaLink) {
    const cta = el('a', 'cta-button primary');
    cta.setAttribute('href', ctaLink.getAttribute('href'));
    cta.textContent = text(ctaLink);
    col1.append(el('div', 'cta-wrapper header-menu-cta-wrapper', cta));
  }

  const col2 = el('div', 'header-menu-col header-menu-col-2');
  if (iconList) {
    col2.append(el('div', 'header-menu-items-wrapper', ...buildIconLinks(iconList, 'grid-item', 'grid-item-icon', 'grid-item-text', true)));
  }

  const col3 = el('div', 'header-menu-col header-menu-col-3');
  if (linkTitle) {
    const h3 = el('h3', 'header-menu-link-title');
    h3.textContent = text(linkTitle);
    col3.append(h3);
  }
  if (linkList) {
    const items = [...linkList.querySelectorAll(':scope > li')].map((li) => {
      const src = li.querySelector('a');
      const a = el('a', 'header-menu-link');
      a.setAttribute('href', src ? src.getAttribute('href') : '#');
      a.textContent = text(src || li);
      if (li.querySelector('em, i')) a.classList.add('tertiary-link');
      return el('div', 'header-menu-link-item', a);
    });
    col3.append(el('div', 'header-menu-link-list-wrapper', ...items));
  }
  if (ctaLink) {
    // mobile places the CTA after the link list (hidden on desktop)
    const cta = el('a', 'cta-button primary');
    cta.setAttribute('href', ctaLink.getAttribute('href'));
    cta.textContent = text(ctaLink);
    col3.append(el('div', 'cta-wrapper header-menu-cta-mobile', cta));
  }

  const menu = el('div', 'header-menu', el('div', 'header-menu-grid', col1, col2, col3));
  content.append(el('div', 'header-menu-container', menu));
  return panel;
}

/**
 * Search panel: h3 + p>a + ul groups become search-tabbed rows (tab label = link text,
 * results page = link href); p>strong is the submit label; h4 + ul are link columns.
 */
function buildSearchPanel(section) {
  const { panel, content } = buildPanelShell(null);
  panel.classList.add('nav-search-panel');
  const block = el('div', 'search-tabbed');
  const columns = [];
  let row = null;
  let column = null;
  [...section.children].forEach((child) => {
    if (child.tagName === 'H3') {
      row = { heading: child, link: null, el: el('div') };
      block.append(row.el);
      column = null;
    } else if (child.tagName === 'H4') {
      column = { title: child, list: null };
      columns.push(column);
      row = null;
    } else if (child.tagName === 'P' && child.querySelector('strong') && !child.querySelector('a')) {
      block.append(el('div', '', el('div', '', text(child))));
      row = null;
    } else if (child.tagName === 'P' && row) {
      row.link = child.querySelector('a');
    } else if (child.tagName === 'UL' && column) {
      column.list = child;
    } else if (child.tagName === 'UL' && row) {
      const cellLabel = el('div', '', text(row.link));
      const cellContent = el('div', '', row.heading.cloneNode(true), child.cloneNode(true));
      const cellLink = el('div');
      if (row.link) {
        const a = el('a');
        a.setAttribute('href', row.link.getAttribute('href'));
        a.textContent = text(row.link);
        cellLink.append(a);
      }
      row.el.append(cellLabel, cellContent, cellLink);
    }
  });
  // submit row must come last
  const submitRow = [...block.children].find((r) => r.children.length === 1);
  if (submitRow) block.append(submitRow);
  decorateSearchTabbed(block);

  const side = el('div', 'header-search-side-col');
  columns.forEach((col) => {
    const title = el('p', 'header-search-column-title');
    title.textContent = text(col.title);
    const hasIcons = col.list && col.list.querySelector('img');
    const wrap = el('div', hasIcons ? 'header-search-column header-search-column-feature' : 'header-search-column header-search-column-links', title);
    if (col.list && hasIcons) {
      wrap.append(el('div', 'header-search-feature-list', ...buildIconLinks(col.list, 'header-search-feature-item', 'header-search-feature-icon', 'header-search-feature-text', false)));
    } else if (col.list) {
      const items = [...col.list.querySelectorAll(':scope > li')].map((li) => {
        const src = li.querySelector('a');
        const a = el('a', 'header-search-link');
        a.setAttribute('href', src ? src.getAttribute('href') : '#');
        a.textContent = text(src || li);
        return el('div', 'header-search-link-item', a);
      });
      wrap.append(el('div', 'header-search-link-list-wrapper', ...items));
    }
    side.append(wrap);
  });

  const layout = el('div', 'header-search-layout', el('div', 'header-search-dialog-col', block), side);
  content.append(el('div', 'header-search-container', el('div', 'header-search', layout)));
  return panel;
}

function buildUtility(sections, ownHosts) {
  const lists = sections.flatMap((s) => [...s.querySelectorAll(':scope > ul')]);
  const sides = ['left', 'right'];
  return lists.map((ul, i) => {
    const group = el('div', `utility-link-list ${sides[i] || 'right'}`);
    ul.querySelectorAll(':scope > li').forEach((li) => {
      const src = li.querySelector('a');
      if (!src) return;
      const a = el('a');
      a.setAttribute('href', src.getAttribute('href'));
      a.textContent = text(src);
      group.append(el('div', 'utility-link-item', decorateLink(a, ownHosts)));
    });
    return group;
  });
}

function buildLanguage(section, block) {
  const items = [...section.querySelectorAll('li')];
  const current = items.find((li) => li.querySelector('strong')) || items[0];
  const dropdown = el('div', 'language-dropdown');
  const trigger = el('button', 'language-dropdown-trigger');
  trigger.type = 'button';
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-haspopup', 'true');
  trigger.setAttribute('aria-label', 'Select language');
  const icon = current.querySelector('img');
  const label = el('span', 'language-text');
  label.textContent = text(current.querySelector('a') || current);
  trigger.append(icon ? el('span', 'language-icon', icon.cloneNode(true)) : '', label, el('span', 'language-chevron', svg('chevron')));
  const menu = el('div', 'language-dropdown-menu');
  items.forEach((li) => {
    const src = li.querySelector('a');
    if (!src) return;
    const a = el('a', `language-option${li === current ? ' current' : ''}`);
    a.setAttribute('href', src.getAttribute('href'));
    a.textContent = text(src);
    if (li === current) a.setAttribute('aria-current', 'true');
    menu.append(a);
  });
  dropdown.append(trigger, menu);
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !dropdown.classList.contains('open');
    closePanels();
    closeLanguage(block);
    if (open) {
      dropdown.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
      block.querySelector('.language-dropdown-overlay')?.classList.add('active');
    }
  });
  return dropdown;
}

/** Mobile: language button in the menu opening a full-screen language sub-panel. */
function buildMobileLanguage(section) {
  const items = [...section.querySelectorAll('li')];
  const current = items.find((li) => li.querySelector('strong')) || items[0];
  const titleSrc = section.querySelector(':scope > p, :scope > h2, :scope > h3');
  const button = el('button', 'language-button-mobile');
  button.type = 'button';
  button.setAttribute('aria-label', 'Select language');
  button.setAttribute('aria-controls', 'language-submenu-mobile');
  const icon = current.querySelector('img');
  const label = el('span', 'language-text');
  label.textContent = text(current.querySelector('a') || current);
  button.append(icon ? el('span', 'language-icon language-icon-mobile', icon.cloneNode(true)) : '', label, svg('chevron', 'language-button-chevron'));

  const submenu = el('div', 'language-submenu-mobile');
  submenu.id = 'language-submenu-mobile';
  const back = el('button', 'language-submenu-back');
  back.type = 'button';
  back.textContent = BACK_LABEL;
  const body = el('div', 'language-submenu-body');
  if (titleSrc) {
    const title = el('h2', 'language-submenu-title');
    title.textContent = text(titleSrc);
    body.append(title);
  }
  items.forEach((li) => {
    const src = li.querySelector('a');
    if (!src) return;
    const a = el('a', `language-submenu-option${li === current ? ' current' : ''}`);
    a.setAttribute('href', src.getAttribute('href'));
    a.textContent = text(src);
    if (li === current) a.setAttribute('aria-current', 'true');
    body.append(a);
  });
  submenu.append(back, body);
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    closePanels();
    submenu.classList.add('active');
    back.focus();
  });
  back.addEventListener('click', (e) => {
    e.stopPropagation();
    submenu.classList.remove('active');
    button.focus();
  });
  return el('div', 'language-mobile', button, submenu);
}

function closeMobileLanguage(nav) {
  nav.querySelector('.language-submenu-mobile')?.classList.remove('active');
}

function toggleMenu(nav, forceExpanded = null) {
  const expanded = forceExpanded !== null ? forceExpanded : nav.getAttribute('aria-expanded') !== 'true';
  const button = nav.querySelector('.nav-hamburger button');
  nav.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  document.body.style.overflowY = expanded && !isDesktop.matches ? 'hidden' : '';
  if (button) button.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
  nav.closest('.nav-wrapper')?.querySelector('.nav-mobile-overlay')?.classList.toggle('active', expanded && !isDesktop.matches);
  if (!expanded) {
    closePanels();
    closeMobileLanguage(nav);
  }
}

function initScroll(block, navWrapper) {
  let lastY = window.scrollY;
  const root = document.documentElement;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const threshold = isDesktop.matches ? block.querySelector('.utility-nav-wrapper').offsetHeight : 0;
    document.body.classList.toggle('nav-scrolled', isDesktop.matches && y > threshold);
    if (!state.panel && y > lastY && y > threshold + navWrapper.offsetHeight) root.classList.add('nav-hidden');
    else if (y < lastY || y <= threshold) root.classList.remove('nav-hidden');
    lastY = y;
  }, { passive: true });
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  loadCSS(`${window.hlx.codeBasePath}/blocks/search-tabbed/search-tabbed.css`);
  const root = await fetchNav();
  block.textContent = '';
  if (!root) return;
  const ownHosts = getOwnHosts(root);
  const {
    brand, utility, language, mainNav, menus, tools,
  } = classifySections(root);

  /* utility bar (row 0) */
  const utilityInner = el('div', 'utility-navigation-wrapper', ...buildUtility(utility, ownHosts));
  if (language) {
    let right = utilityInner.querySelector('.utility-link-list.right');
    if (!right) {
      right = el('div', 'utility-link-list right');
      utilityInner.append(right);
    }
    right.append(buildLanguage(language, block));
  }
  const utilityWrapper = el('div', 'utility-nav-wrapper', el('div', 'global-inner', el('div', 'utility-navigation', utilityInner)));
  const languageOverlay = el('div', 'language-dropdown-overlay');
  languageOverlay.addEventListener('click', () => closeLanguage(block));

  /* main nav (row 1) */
  const nav = el('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-expanded', 'false');

  const navBrand = el('div', 'nav-brand');
  const brandSrc = brand?.querySelector('a');
  if (brandSrc) {
    const a = el('a');
    a.setAttribute('href', brandSrc.getAttribute('href'));
    const img = brand.querySelector('img');
    a.setAttribute('aria-label', img?.alt || 'Home');
    if (img) a.append(img);
    navBrand.append(a);
  }

  const onClose = () => closePanels(true);
  const navList = el('ul');
  (mainNav ? [...mainNav.querySelectorAll(':scope > ul > li')] : []).forEach((li) => {
    const label = text(li);
    const item = el('li');
    const link = li.querySelector('a');
    if (link) {
      const a = el('a');
      a.setAttribute('href', link.getAttribute('href'));
      a.textContent = text(link);
      item.append(a);
    } else if (menus[label]) {
      const button = el('button', '', label, svg('chevron', 'nav-chevron'));
      button.type = 'button';
      button.setAttribute('aria-expanded', 'false');
      const panel = buildMegamenu(menus[label], label, onClose);
      button.addEventListener('click', (e) => {
        e.stopPropagation();
        closeLanguage(block);
        togglePanel(button, panel);
      });
      syncWithAriaExpanded(button, panel);
      item.append(button, panel);
    } else {
      item.textContent = label;
    }
    navList.append(item);
  });
  const mobileUtility = el('div', 'utility-navigation-mobile', ...buildUtility(utility, ownHosts));
  if (language) mobileUtility.append(buildMobileLanguage(language));
  const navSections = el('div', 'nav-sections', el('div', 'default-content-wrapper', navList), mobileUtility);

  const navTools = el('div', 'nav-tools');
  if (tools) {
    const label = text(tools.querySelector(':scope > h2'));
    const searchButton = el('button', 'nav-search-toggle', svg('search', 'nav-search-icon-search'), svg('close', 'nav-search-icon-close'));
    searchButton.type = 'button';
    searchButton.setAttribute('aria-label', label);
    searchButton.setAttribute('aria-expanded', 'false');
    const searchPanel = buildSearchPanel(tools);
    searchButton.addEventListener('click', (e) => {
      e.stopPropagation();
      closeLanguage(block);
      if (!isDesktop.matches) toggleMenu(nav, false);
      togglePanel(searchButton, searchPanel);
    });
    syncWithAriaExpanded(searchButton, searchPanel);
    navTools.append(searchButton, searchPanel);
  }

  const hamburger = el('div', 'nav-hamburger');
  const hamburgerButton = el('button', '', svg('menu', 'nav-hamburger-icon-menu'), svg('close', 'nav-hamburger-icon-close'));
  hamburgerButton.type = 'button';
  hamburgerButton.setAttribute('aria-controls', 'nav');
  hamburgerButton.setAttribute('aria-label', 'Open navigation');
  hamburgerButton.addEventListener('click', () => {
    if (isDesktop.matches) return;
    closePanels();
    toggleMenu(nav);
  });
  hamburger.append(hamburgerButton);

  nav.append(navBrand, navSections, navTools, hamburger);
  const mobileOverlay = el('div', 'nav-mobile-overlay');
  mobileOverlay.addEventListener('click', () => toggleMenu(nav, false));
  const navWrapper = el('div', 'nav-wrapper', el('div', 'global-inner', nav), mobileOverlay);
  block.append(utilityWrapper, languageOverlay, navWrapper);

  // document-level listeners
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeLanguage(block);
    if (nav.querySelector('.language-submenu-mobile.active')) closeMobileLanguage(nav);
    else if (state.panel) closePanels(true);
    else if (!isDesktop.matches && nav.getAttribute('aria-expanded') === 'true') toggleMenu(nav, false);
  });
  document.addEventListener('click', (e) => {
    if (!block.querySelector('.language-dropdown')?.contains(e.target)) closeLanguage(block);
    if (state.panel && !block.contains(e.target)) closePanels();
  });
  isDesktop.addEventListener('change', () => {
    closePanels();
    closeLanguage(block);
    toggleMenu(nav, false);
    document.documentElement.classList.remove('nav-hidden');
  });
  initScroll(block, navWrapper);
}
