/*
 * search-tabbed: a search panel with mode tabs (e.g. All Search / Doctors / Locations).
 *
 * Authoring (one row per tab):
 *   | Tab label | Panel heading + list of field labels | Link to results page (optional) |
 * Field labels are list items; italic text inside a list item becomes a
 * "near me" button for that field (fills it from the browser's geolocation).
 * An optional final single-cell row holds the submit button label (default "Search").
 */

let instanceCount = 0;

/* Source line icons (stroke uses currentColor so they follow tab/field colour states). */
const ICONS = {
  magnifier: '<svg viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12.167" cy="12.6625" r="9.25" stroke="currentColor" stroke-width="1.5"/><path d="M25.9805 26.6706C26.282 26.9546 26.7566 26.9405 27.0407 26.6391C27.3247 26.3376 27.3106 25.8629 27.0092 25.5789L26.4948 26.1247L25.9805 26.6706ZM19.0723 19.1309L18.5579 19.6767L25.9805 26.6706L26.4948 26.1247L27.0092 25.5789L19.5866 18.585L19.0723 19.1309Z" fill="currentColor"/></svg>',
  pin: '<svg viewBox="0 0 30 31" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="15" cy="12.4805" r="3.82031" stroke="currentColor" stroke-width="1.5"/><path d="M6.27223 6.12029C10.474 -0.0128617 19.5257 -0.0128609 23.7275 6.12029C26.2277 9.76979 26.1929 14.5901 23.6405 18.2032L16.0212 28.9894C15.5231 29.6944 14.4766 29.6944 13.9786 28.9894L6.35924 18.2032C3.80684 14.5901 3.77207 9.76978 6.27223 6.12029Z" stroke="currentColor" stroke-width="1.5"/></svg>',
  doctors: '<svg viewBox="0 0 21 25" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g stroke="currentColor" stroke-width="1.3" stroke-miterlimit="10"><path d="M7.2185 12.8889L7.01957 14.4685C6.95988 14.934 6.62965 15.3279 6.18004 15.4632C4.5567 15.9645 0.81267 17.2974 0.81267 18.8531L0.669434 22.8159C0.669434 22.8159 7.37368 24.2801 10.6562 24.1846C15.3074 24.0454 19.4811 22.8159 19.4811 22.8159L19.5527 18.8531C19.5527 17.2894 15.8127 15.9645 14.1853 15.4632C13.7357 15.3199 13.4055 14.934 13.3458 14.4685L13.1509 12.9128"/><path d="M6.08478 10.621C6.19619 11.0547 6.32749 11.4883 6.50255 11.9021C6.56621 12.0533 6.67762 12.2284 6.83677 12.4035C7.48133 13.1236 8.82218 13.9393 10.167 13.9393C11.85 13.9393 13.541 12.686 13.8633 11.9021C14.0344 11.4844 14.1697 11.0547 14.2811 10.621M6.08478 10.621L5.72669 7.48966M6.08478 10.621C5.93757 10.0321 5.75852 7.89152 5.72669 7.48966M6.08478 10.621L6.1007 10.7642C5.02643 10.2828 4.25852 9.18065 4.17099 8.00293C4.15109 7.71248 4.17895 7.39815 4.36595 7.17932C4.64446 6.86102 5.35269 6.72972 5.60733 7.1276C5.66701 7.22309 5.70282 7.34245 5.72669 7.48966M5.72669 7.48966L5.65905 6.88887V6.70982C5.65905 6.47508 6.33942 5.31327 6.34738 5.09046C7.17895 5.09046 7.95481 4.82388 8.77444 4.61301C10.8673 5.72309 14.0026 5.09046 14.0026 5.09046C14.0105 5.29338 14.7108 6.49895 14.7108 6.70982V6.88887L14.6431 7.48966C14.667 7.35041 14.7028 7.22309 14.7625 7.1276C15.0171 6.72574 15.7293 6.86102 16.0039 7.17932C16.1909 7.39815 16.2187 7.71248 16.1988 8.00293C16.1153 9.18065 15.3434 10.2828 14.2691 10.7642L14.285 10.621M14.2771 10.621C14.4203 10.0321 14.6352 7.48966 14.6352 7.48966C14.5954 8.25757 14.2771 10.621 14.2771 10.621Z"/><path d="M5.58315 6.98035C5.45185 6.14083 5.26883 4.7403 5.3683 3.89282C5.46379 3.04932 5.80597 2.19388 6.49032 1.62094C6.79668 1.36232 8.05398 1.37425 8.05398 1.37425C8.05398 1.37425 8.78209 0.721734 9.41472 0.677967C9.62559 0.662052 9.95981 0.654095 10.1667 0.650116C10.3776 0.650116 10.7078 0.662052 10.9187 0.677967C11.9691 0.749585 12.9439 1.0838 13.7198 1.73234C14.4041 2.30927 14.8696 3.04534 14.9691 3.88884C15.0646 4.73234 14.9015 6.109 14.7781 6.94852"/><path d="M5.33252 15.7457V17.5679"/><path d="M7.36186 21.3238C7.47327 21.0891 7.57273 20.8464 7.57273 20.6196C7.57273 18.9326 6.62181 17.6594 5.33666 17.6594C4.05151 17.6594 3.10059 18.9326 3.10059 20.6196C3.10059 20.8345 3.19608 21.0732 3.29952 21.304"/><path d="M3.66144 22.1185C3.95533 22.1185 4.19348 21.8803 4.19348 21.5865C4.19348 21.2926 3.95533 21.0544 3.66144 21.0544C3.36755 21.0544 3.12939 21.2926 3.12939 21.5865C3.12939 21.8803 3.36755 22.1185 3.66144 22.1185Z"/><path d="M7.16144 22.1185C7.45533 22.1185 7.69348 21.8803 7.69348 21.5865C7.69348 21.2926 7.45533 21.0544 7.16144 21.0544C6.86755 21.0544 6.62939 21.2926 6.62939 21.5865C6.62939 21.8803 6.86755 22.1185 7.16144 22.1185Z"/><path d="M15.1797 16.0361V18.674"/><path d="M16.3376 20.1502C16.461 19.5136 16.0432 18.8929 15.4026 18.7735C14.766 18.6502 14.1453 19.0679 14.026 19.7085C13.9026 20.3451 14.3204 20.9658 14.961 21.0852C15.6016 21.2045 16.2183 20.7907 16.3376 20.1502Z"/><path d="M6.9082 14.9181L10.1509 18.3756L13.4573 14.8504"/><path d="M14.3125 9.67798C14.2847 9.66604 11.5393 8.61166 10.095 8.61166C8.5075 8.61166 5.977 9.66604 5.95312 9.67798"/></g></svg>',
  locations: '<svg viewBox="0 0 21 25" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M10.5236 11.4356C12.7508 11.4356 14.5556 9.63564 14.5556 7.41804C14.5556 5.20044 12.7508 3.39564 10.5236 3.39564C8.29642 3.39564 6.48682 5.19564 6.48682 7.41804C6.48682 9.64044 8.29642 11.4356 10.5236 11.4356Z"/><path d="M16.3795 14.9396C18.7459 15.89 20.2771 17.3924 20.2771 19.082C20.2771 21.9524 15.8851 24.2756 10.4659 24.2756C5.0467 24.2756 0.649902 21.9524 0.649902 19.082C0.649902 17.3972 2.1619 15.8996 4.5139 14.9492"/><path d="M16.73 9.8324C14.57 14.6468 10.7444 18.8276 10.7444 18.8276C10.6196 18.9668 10.4132 18.9668 10.2788 18.8372C10.2788 18.8372 6.16518 14.6228 4.26918 9.866C2.38758 5.138 6.58758 0.65 10.5236 0.65C14.4596 0.65 18.8228 5.186 16.7348 9.8276L16.73 9.8324Z"/></g></svg>',
};

function iconEl(name, className) {
  const wrap = document.createElement('span');
  wrap.className = className;
  wrap.innerHTML = ICONS[name] || ICONS.magnifier;
  return wrap;
}

function textOf(el) {
  return el ? el.textContent.trim() : '';
}

function buildField(item, panelId, index) {
  const em = item.querySelector('em, i');
  const nearMeLabel = textOf(em);
  if (em) em.remove();
  const labelText = textOf(item);

  const field = document.createElement('div');
  field.className = 'search-tabbed-field';

  const labelRow = document.createElement('div');
  labelRow.className = 'search-tabbed-field-label';
  const label = document.createElement('label');
  const inputId = `${panelId}-input-${index}`;
  label.htmlFor = inputId;
  label.textContent = labelText;
  labelRow.append(label);

  const inputWrap = document.createElement('div');
  inputWrap.className = 'search-tabbed-input';
  const input = document.createElement('input');
  input.type = 'search';
  input.id = inputId;
  input.name = index === 0 ? 'q' : `location${index > 1 ? index : ''}`;
  input.autocomplete = 'off';
  inputWrap.append(iconEl(nearMeLabel ? 'pin' : 'magnifier', 'search-tabbed-input-icon'), input);

  if (nearMeLabel) {
    const nearMe = document.createElement('button');
    nearMe.type = 'button';
    nearMe.className = 'search-tabbed-near-me';
    nearMe.textContent = nearMeLabel;
    nearMe.addEventListener('click', () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(({ coords }) => {
        input.value = `${coords.latitude.toFixed(4)},${coords.longitude.toFixed(4)}`;
      });
    });
    labelRow.append(nearMe);
  }

  field.append(labelRow, inputWrap);
  return field;
}

function buildPanel(row, panelId, tabId) {
  const [, contentCell, linkCell] = [...row.children];
  const panel = document.createElement('form');
  panel.className = 'search-tabbed-panel';
  panel.id = panelId;
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tabId);
  panel.method = 'get';

  const link = linkCell?.querySelector('a[href]') || contentCell?.querySelector('a[href]');
  if (link) {
    panel.action = link.href;
    link.closest('p')?.remove();
    link.remove();
  }

  if (contentCell) {
    const heading = contentCell.querySelector('h1, h2, h3, h4, h5, h6')
      || [...contentCell.children].find((el) => el.tagName === 'P');
    if (heading) {
      const title = document.createElement('p');
      title.className = 'search-tabbed-panel-title';
      title.textContent = textOf(heading);
      panel.append(title);
    }
    const fields = document.createElement('div');
    fields.className = 'search-tabbed-fields';
    let items = [...contentCell.querySelectorAll('li')];
    if (!items.length) {
      items = [...contentCell.querySelectorAll('p')].filter((p) => p !== heading && textOf(p));
    }
    items.forEach((item, i) => fields.append(buildField(item, panelId, i)));
    panel.append(fields);
  }
  return panel;
}

function selectTab(block, tab) {
  block.querySelectorAll('.search-tabbed-tab').forEach((t) => {
    const selected = t === tab;
    t.setAttribute('aria-selected', selected);
    t.tabIndex = selected ? 0 : -1;
    const panel = block.querySelector(`#${t.getAttribute('aria-controls')}`);
    if (panel) panel.hidden = !selected;
  });
}

export default function decorate(block) {
  instanceCount += 1;
  const prefix = `search-tabbed-${instanceCount}`;
  const rows = [...block.children];
  const tabRows = rows.filter((r) => r.children.length > 1);
  const submitRow = rows.find((r) => r.children.length === 1);
  const submitLabel = textOf(submitRow) || 'Search';

  const tablist = document.createElement('div');
  tablist.className = 'search-tabbed-tabs';
  tablist.setAttribute('role', 'tablist');
  const panels = document.createElement('div');
  panels.className = 'search-tabbed-panels';

  tabRows.forEach((row, i) => {
    const tabId = `${prefix}-tab-${i}`;
    const panelId = `${prefix}-panel-${i}`;
    const tabCell = row.children[0];

    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'search-tabbed-tab';
    tab.id = tabId;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panelId);
    const labelText = textOf(tabCell);
    const type = labelText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    tab.dataset.type = type;
    const icon = tabCell.querySelector('picture, .icon');
    if (icon) {
      icon.classList.add('search-tabbed-tab-icon');
      tab.append(icon);
    } else {
      tab.append(iconEl(ICONS[type] ? type : 'magnifier', 'search-tabbed-tab-icon'));
    }
    const label = document.createElement('span');
    label.className = 'search-tabbed-tab-label';
    label.textContent = labelText;
    tab.append(label);
    tab.addEventListener('click', () => selectTab(block, tab));
    tablist.append(tab);

    const panel = buildPanel(row, panelId, tabId);
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'search-tabbed-submit button';
    submit.textContent = submitLabel;
    panel.append(submit);
    panels.append(panel);
  });

  tablist.addEventListener('keydown', (e) => {
    const tabs = [...tablist.children];
    const idx = tabs.indexOf(document.activeElement);
    if (idx < 0) return;
    let next;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(idx - 1 + tabs.length) % tabs.length];
    if (next) {
      e.preventDefault();
      selectTab(block, next);
      next.focus();
    }
  });

  block.replaceChildren(tablist, panels);

  // Open the tab whose search page is the current page (e.g. Doctors on /en/search/doctors,
  // All Search on /en/search/results) and prefill its query from ?q=. The local preview
  // serves pages under /content, so that prefix is ignored when comparing paths.
  const normalize = (path) => path.replace(/^\/content(?=\/)/, '').replace(/\/$/, '').replace(/\.html$/, '');
  const here = normalize(window.location.pathname);
  const current = [...panels.children].find((panel) => {
    const action = panel.getAttribute('action');
    if (!action) return false;
    try {
      return normalize(new URL(action, window.location.href).pathname) === here;
    } catch (e) {
      return false;
    }
  });
  const query = new URLSearchParams(window.location.search).get('q');
  if (current && query) {
    const input = current.querySelector('input[name="q"]');
    if (input) input.value = query;
  }
  const initialTab = current
    ? tablist.querySelector(`[aria-controls="${current.id}"]`)
    : tablist.firstElementChild;
  if (initialTab) selectTab(block, initialTab);
}
