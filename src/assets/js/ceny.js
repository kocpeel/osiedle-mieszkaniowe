// Price transparency page: table filters, per-unit history and CSV/JSON built in the browser.
import { initUi } from './ui.js';
import { UNITS } from './data.js';
import { FILE_BASE, pricesCsv, pricesJson } from './prices.js';
import { unitsLabel } from './format.js';

initUi();

const table = document.querySelector('[data-price-table]');
const building = document.querySelector('[data-table-building]');
const status = document.querySelector('[data-table-status]');
const count = document.querySelector('[data-table-count]');

function filterTable() {
  let shown = 0;
  for (const row of table.querySelectorAll('tbody tr[data-id]')) {
    const visible = (!building.value || row.dataset.building === building.value) && (!status.value || row.dataset.status === status.value);
    row.hidden = !visible;
    const history = document.getElementById(`historia-${row.dataset.id}`);
    const toggle = row.querySelector('[data-history]');
    if (history && (!visible || toggle?.getAttribute('aria-expanded') !== 'true')) history.hidden = true;
    if (!visible && toggle) toggle.setAttribute('aria-expanded', 'false');
    if (visible) shown += 1;
  }
  count.textContent = `Pokazano ${unitsLabel(shown)} z ${UNITS.length}`;
}

table.addEventListener('click', (event) => {
  const toggle = event.target.closest('[data-history]');
  if (!toggle) return;
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  document.getElementById(`historia-${toggle.dataset.history}`).hidden = !open;
});
building.addEventListener('change', filterTable);
status.addEventListener('change', filterTable);
filterTable();

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.querySelector('[data-download="csv"]').addEventListener('click', () => download(`${FILE_BASE}.csv`, pricesCsv(UNITS), 'text/csv;charset=utf-8'));
document.querySelector('[data-download="json"]').addEventListener('click', () => download(`${FILE_BASE}.json`, pricesJson(UNITS), 'application/json;charset=utf-8'));
