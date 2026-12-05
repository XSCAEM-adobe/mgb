/* eslint-disable */
/* global WebImporter */
/**
 * search-tabbed parser (source: .search-dialog).
 * One row per tab: tab label | panel heading + list of field labels | results link.
 * "Search near me" buttons become italic text inside the field label.
 * Final single-cell row: submit button label.
 */
// All Search and Doctors point at pages migrated into this site (relative links);
// Locations isn't migrated, so it keeps the live site's page.
const RESULTS_PAGES = {
  all: '/en/search/results',
  doctors: '/en/search/doctors',
  locations: 'https://www.massgeneralbrigham.org/en/search/locations',
};

function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  const cells = [];

  const tabs = [...element.querySelectorAll('[id*="-tab-"]')];
  const panels = [...element.querySelectorAll('[id*="-panel-"]')]
    .filter((p) => !/-input-/.test(p.id));

  tabs.forEach((tab, i) => {
    const label = clean(tab.textContent);
    const panel = panels[i];

    const content = [];
    if (panel) {
      const h = panel.querySelector('h1, h2, h3, h4, h5, h6');
      if (h) {
        const heading = document.createElement('h3');
        heading.textContent = clean(h.textContent);
        content.push(heading);
      }
      const ul = document.createElement('ul');
      panel.querySelectorAll('label').forEach((lbl) => {
        const li = document.createElement('li');
        li.append(document.createTextNode(clean(lbl.textContent)));
        const nearMe = lbl.parentElement && lbl.parentElement.querySelector('.near-me-button');
        if (nearMe) {
          li.append(document.createTextNode(' '));
          const em = document.createElement('em');
          em.textContent = clean(nearMe.textContent);
          li.append(em);
        }
        ul.append(li);
      });
      if (ul.children.length) content.push(ul);
    }

    const key = label.toLowerCase().split(' ')[0];
    const href = RESULTS_PAGES[key];
    let linkCell = '';
    if (href) {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      linkCell = a;
    }

    cells.push([label, content, linkCell]);
  });

  const submit = element.querySelector('.cta-button, button[type="submit"]');
  const submitLabel = clean(submit && submit.textContent);
  if (submitLabel) cells.push([submitLabel]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'search-tabbed', cells });
  element.replaceWith(block);
}
