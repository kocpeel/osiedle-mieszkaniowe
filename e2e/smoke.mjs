// Browser test of the main paths in installed Microsoft Edge. Also saves screenshots to docs/.
// Run after `npm run build`. Another Chromium browser can be used with BROWSER_CHANNEL=chrome.
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

import { startServer } from '../scripts/serve.mjs';
import { UNITS, floorStats, getUnit, unitsOn } from '../src/assets/js/data.js';
import { applyFilters, parseState, sortUnits } from '../src/assets/js/filters.js';
import { formatZl, plural } from '../src/assets/js/format.js';
import { monthlyPayment, mortgage } from '../src/assets/js/mortgage.js';
import { FILE_BASE, totalPrice } from '../src/assets/js/prices.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(root, 'docs');
await mkdir(docs, { recursive: true });

const server = await startServer({ root: join(root, 'dist') });
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge', headless: true });
const problems = [];
const clean = (value) => value.replace(/\s+/g, ' ').trim();
const text = async (locator) => clean(await locator.textContent());
const check = (condition, message) => {
  if (!condition) problems.push(message);
};
const PAGES = ['index.html', 'mieszkania.html', 'mieszkanie.html?id=A-3-07', 'inwestycja.html', 'lokalizacja.html', 'ceny.html', 'kredyt.html', 'o-deweloperze.html', 'kontakt.html', 'nie-ma-takiej-strony.html'];

function watch(page) {
  page.on('pageerror', (error) => problems.push(`błąd JavaScript: ${error.message}`));
  page.on('console', (message) => {
    // The deliberate visit to a missing page logs its 404 status; anything else is a real problem.
    if (message.type() === 'error' && !page.url().includes('nie-ma-takiej-strony')) problems.push(`konsola na ${page.url()}: ${message.text()}`);
  });
  page.on('requestfailed', (request) => {
    if (!request.url().startsWith('data:') && !request.url().startsWith('blob:')) problems.push(`nie wczytano: ${request.url()}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && !response.url().includes('nie-ma-takiej-strony')) problems.push(`HTTP ${response.status()}: ${response.url()}`);
  });
}

async function noSideScroll(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(overflow <= 0, `${label}: strona przewija się w bok o ${overflow}px`);
}

async function loadLazyImages(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 60));
    }
    await Promise.all([...document.images].map((image) => (image.complete ? null : new Promise((done) => { image.onload = image.onerror = done; }))));
  });
}

async function shot(target, name, { fullPage = false, scroll = true } = {}) {
  const page = 'page' in target ? target.page() : target;
  if (fullPage) await loadLazyImages(page);
  if (scroll) await page.evaluate(() => window.scrollTo(0, 0));
  if (!scroll && target !== page) await target.evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 96));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  // Full-page shots are photo-heavy, so they are saved as JPEG to stay small enough to upload anywhere.
  const options = fullPage ? { path: join(docs, `${name}.jpg`), fullPage, type: 'jpeg', quality: 82 } : { path: join(docs, `${name}.png`) };
  await target.screenshot(options);
}

// A valid presentation date: tomorrow, or the day after when tomorrow is a Sunday.
function visitDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  if (date.getDay() === 0) date.setDate(date.getDate() + 1);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'pl-PL', reducedMotion: 'reduce', acceptDownloads: true });
  const page = await desktop.newPage();
  watch(page);

  // Home page: hover a floor on the elevation, open its plan, then the apartment card.
  await page.goto(base);
  await page.locator('.el-floor').first().waitFor();
  await noSideScroll(page, 'strona główna');
  await shot(page, 'strona-glowna');
  await shot(page, 'strona-glowna-cala', { fullPage: true });

  const band = page.locator('.el-floor[data-building="A"][data-floor="3"]');
  await band.scrollIntoViewIfNeeded();
  await band.hover();
  const stats = floorStats('A', 3);
  const tip = page.locator('[data-picker-tip]');
  check(await tip.isVisible(), 'elewacja: brak podpowiedzi po najechaniu na piętro');
  const tipText = await text(tip);
  check(tipText.includes('Budynek A, 3. piętro') && tipText.includes(`${stats.free} ${plural(stats.free, ['wolne', 'wolne', 'wolnych'])} z ${stats.total}`), `elewacja: zła podpowiedź „${tipText}”`);
  await band.click();
  const panel = page.locator('.floor-panel');
  await panel.waitFor();
  check((await text(panel.locator('.floor-panel-title'))).endsWith('3. piętro'), 'elewacja: kliknięcie nie otwiera rzutu 3. piętra');
  check(await panel.locator('.fp-unit').count() === unitsOn('A', 3).length, 'rzut piętra: zła liczba mieszkań');
  check(await panel.locator('.fp-unit.is-wolne').count() === stats.free, 'rzut piętra: zła liczba wolnych mieszkań');
  await panel.getByRole('button', { name: 'Piętro wyżej ↑' }).click();
  check((await text(panel.locator('.floor-panel-title'))).endsWith('4. piętro'), 'rzut piętra: przycisk piętro wyżej nie działa');

  // Keyboard: focus a floor, move with the arrows and choose with Enter.
  await page.locator('.el-floor[data-building="A"][data-floor="4"]').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  check((await text(panel.locator('.floor-panel-title'))).startsWith('Budynek B') && (await text(panel.locator('.floor-panel-title'))).endsWith('3. piętro'), 'elewacja: strzałki i Enter nie wybierają piętra budynku B');
  await page.locator('.el-floor[data-building="A"][data-floor="3"]').click();
  await page.locator('.picker').evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 120));
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  const pickerBox = await page.locator('.picker').boundingBox();
  // A full-page capture would paint the sticky header over the clip, so it is pinned to the top for this one shot.
  const staticHeader = await page.addStyleTag({ content: '.site-header { position: static !important; }' });
  await page.screenshot({ path: join(docs, 'wybor-pietra.png'), fullPage: true, clip: { x: pickerBox.x - 32, y: pickerBox.y + (await page.evaluate(() => window.scrollY)) - 32, width: pickerBox.width + 64, height: pickerBox.height + 64 } });
  await staticHeader.evaluate((element) => element.remove());

  const free = unitsOn('A', 3).find((unit) => unit.status === 'wolne');
  await panel.locator(`.fp-unit[data-id="${free.id}"]`).click();
  await page.waitForURL(new RegExp(`mieszkanie\\.html\\?id=${free.id}`));
  check((await text(page.getByRole('heading', { level: 1 }))) === `Mieszkanie ${free.id}`, 'rzut piętra: link nie prowadzi do karty mieszkania');

  // Apartment card: extras added to the total, kept in the address and passed to the loan calculator.
  const unit = getUnit('A-3-07');
  await page.goto(`${base}mieszkanie.html?id=${unit.id}`);
  await page.locator('[data-total]').waitFor();
  check((await text(page.locator('[data-total]'))) === clean(formatZl(unit.price)), 'karta: cena bez dodatków nie zgadza się z danymi');
  await page.locator('label.extra-option', { has: page.locator('input[name="miejsce"][value="garaz"]') }).click();
  await page.locator('label.extra-option', { has: page.locator('input[name="komorka"][value="mala"]') }).click();
  const sum = totalPrice(unit, { parking: 'garaz', storage: 'mala' });
  check((await text(page.locator('[data-total]'))) === clean(formatZl(sum.total)), `karta: suma z dodatkami powinna wynosić ${formatZl(sum.total)}`);
  check(page.url().includes('miejsce=garaz') && page.url().includes('komorka=mala'), 'karta: dodatki nie trafiły do adresu');
  check((await page.locator('[data-f="loan-link"]').getAttribute('href')) === `kredyt.html?id=${unit.id}&cena=${sum.total}`, 'karta: link do kredytu bez ceny z dodatkami');
  check((await page.locator('[data-f="inquiry-message"]').inputValue()).includes(unit.id), 'karta: formularz nie ma wpisanego mieszkania');
  check(await page.locator('.chart-wrap svg').count() === 1, 'karta: brak wykresu historii ceny');
  check(await page.locator('.unit-similar .unit-card').count() === 3, 'karta: powinny być 3 podobne mieszkania');
  await page.reload();
  await page.locator('[data-total]').waitFor();
  check((await text(page.locator('[data-total]'))) === clean(formatZl(sum.total)), 'karta: po odświeżeniu dodatki zniknęły');
  await page.locator('label.extra-option', { has: page.locator('input[name="miejsce"][value="brak"]') }).click();
  await page.locator('label.extra-option', { has: page.locator('input[name="komorka"][value="brak"]') }).click();
  await shot(page, 'karta-mieszkania');
  await page.locator('label.extra-option', { has: page.locator('input[name="miejsce"][value="garaz"]') }).click();
  await page.locator('label.extra-option', { has: page.locator('input[name="komorka"][value="mala"]') }).click();
  await page.locator('[data-f="loan-link"]').click();
  await page.waitForURL(/kredyt\.html/);
  await page.locator('[data-calc-payment]').waitFor();
  // The calculator starts with a 20% down payment rounded to 1000 zł.
  const loan = mortgage({ price: sum.total, downPayment: Math.round((sum.total * 0.2) / 1000) * 1000, years: 30, rate: 6.9 });
  check((await page.getByLabel('Mieszkanie', { exact: true }).inputValue()) === unit.id, 'kredyt: mieszkanie z karty nie jest wybrane');
  check((await text(page.locator('[data-calc-payment]'))) === clean(formatZl(loan.payment, 2)), `kredyt: rata dla ${unit.id} z dodatkami powinna wynosić ${formatZl(loan.payment, 2)}`);

  // Loan calculator with its own amount.
  await page.goto(`${base}kredyt.html`);
  check((await text(page.locator('[data-calc-payment]'))) === clean(formatZl(Math.round(monthlyPayment(400000, 6.9, 30) * 100) / 100, 2)), 'kredyt: zła rata domyślna');
  await page.getByLabel('Oprocentowanie roczne, %').fill('abc');
  await page.getByLabel('Oprocentowanie roczne, %').blur();
  check((await text(page.locator('[data-calc-error]'))).length > 0, 'kredyt: brak komunikatu przy błędnym oprocentowaniu');

  // Search: filters in the address, a shared link restores them, table view and sorting.
  await page.goto(`${base}mieszkania.html`);
  await page.locator('.unit-card').first().waitFor();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('.unit-card').first().waitFor();
  const search = page.locator('[data-filters]');
  await search.locator('label.chip', { has: page.locator('input[name="pokoje"][value="2"]') }).click();
  await search.locator('label.chip', { has: page.locator('input[name="budynek"][value="B"]') }).click();
  const expected = applyFilters(UNITS, parseState('?pokoje=2&budynek=B'));
  await page.waitForFunction((count) => document.querySelector('[data-results-count]').textContent.startsWith(`${count} `), expected.length);
  check(page.url().includes('pokoje=2') && page.url().includes('budynek=B'), 'wyszukiwarka: filtry nie trafiły do adresu');
  check(await page.locator('.unit-card').count() === expected.length, 'wyszukiwarka: liczba kart nie zgadza się z filtrami');
  await page.locator('[data-sort]').selectOption('cena-rosnaco');
  await page.getByRole('button', { name: 'Tabela' }).click();
  await page.locator('.results-table').waitFor();
  const sorted = sortUnits(expected, 'cena-rosnaco');
  check((await page.locator('.results-table tbody tr').first().getAttribute('data-id')) === sorted[0].id, 'wyszukiwarka: sortowanie po cenie nie działa');
  await search.getByLabel('Metraż od, m²').fill('46');
  await page.waitForURL(/pow-od=46/);
  const shared = page.url();
  const fresh = await desktop.newPage();
  watch(fresh);
  await fresh.goto(shared);
  await fresh.locator('.results-table').waitFor();
  const restored = applyFilters(UNITS, parseState(new URL(shared).search));
  check(await fresh.locator('.results-table tbody tr').count() === restored.length, 'wyszukiwarka: link z filtrami pokazuje inne wyniki');
  check(await fresh.locator('input[name="pokoje"][value="2"]').isChecked() && (await fresh.locator('[data-sort]').inputValue()) === 'cena-rosnaco', 'wyszukiwarka: link nie odtwarza filtrów i sortowania');
  check((await fresh.getByLabel('Metraż od, m²').inputValue()) === '46', 'wyszukiwarka: link nie odtwarza metrażu');
  await fresh.close();

  // Favourites and comparison of up to three apartments.
  await page.goto(`${base}mieszkania.html#wyszukiwarka`);
  await page.locator('.unit-card').first().waitFor();
  const cards = page.locator('.unit-card');
  await cards.nth(0).getByRole('button', { name: /^Ulubione/ }).click();
  check((await text(page.locator('.site-header [data-fav-count]'))) === '1', 'ulubione: licznik w nagłówku się nie zmienia');
  for (let index = 0; index < 3; index += 1) await cards.nth(index).getByRole('button', { name: /^Porównaj/ }).click();
  check((await text(page.locator('[data-compare-count]'))) === '3 z 3', 'porównanie: pasek nie pokazuje 3 z 3');
  await page.locator('#wyszukiwarka').evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 72));
  await page.locator('[data-toast]').evaluate((element) => element.classList.remove('is-visible'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(docs, 'wyszukiwarka.png') });
  await cards.nth(3).getByRole('button', { name: /^Porównaj/ }).click();
  check((await text(page.locator('[data-toast]'))).startsWith('Możesz porównać najwyżej 3'), 'porównanie: brak komunikatu przy czwartym mieszkaniu');
  check((await cards.nth(3).getByRole('button', { name: /^Porównaj/ }).getAttribute('aria-pressed')) === 'false', 'porównanie: czwarte mieszkanie zostało dodane');
  await page.locator('[data-compare-bar]').getByRole('button', { name: 'Porównaj' }).click();
  const dialog = page.locator('[data-compare-dialog]');
  await dialog.waitFor();
  check(await dialog.locator('thead th[scope="col"]').count() === 3, 'porównanie: tabela powinna mieć 3 mieszkania');
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(docs, 'porownanie.png') });
  await page.keyboard.press('Escape');
  check(!(await dialog.evaluate((element) => element.open)), 'porównanie: Escape nie zamyka okna');
  await search.getByText(/^Tylko ulubione/).click();
  await page.waitForFunction(() => document.querySelector('[data-results-count]').textContent.startsWith('1 '));
  check(await page.locator('.unit-card').count() === 1, 'ulubione: filtr ulubionych nie działa');
  await search.getByText(/^Tylko ulubione/).click();
  await page.locator('.unit-card').nth(4).waitFor();
  await page.locator('[data-compare-bar]').getByRole('button', { name: 'Wyczyść' }).click();
  check(await page.locator('[data-compare-bar]').isHidden(), 'porównanie: pasek nie znika po wyczyszczeniu');

  // Price transparency: CSV and JSON built in the browser.
  await page.goto(`${base}ceny.html`);
  check(await page.locator('[data-price-table] tbody tr[data-id]').count() === UNITS.length, 'ceny: tabela powinna mieć wszystkie lokale');
  const [csvDownload] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Pobierz CSV' }).click()]);
  check(csvDownload.suggestedFilename() === `${FILE_BASE}.csv`, `ceny: zła nazwa pliku CSV ${csvDownload.suggestedFilename()}`);
  const csv = await readFile(await csvDownload.path(), 'utf8');
  const lines = csv.replace(/^﻿/, '').trimEnd().split('\r\n');
  check(csv.startsWith('﻿') && lines[0].startsWith('Lokal;Budynek;'), 'ceny: CSV bez BOM albo nagłówka');
  check(lines.filter((line) => /^[AB]-\d-\d{2};/.test(line)).length === UNITS.length, 'ceny: CSV powinien mieć wiersz dla każdego lokalu');
  const [jsonDownload] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Pobierz JSON' }).click()]);
  const json = JSON.parse(await readFile(await jsonDownload.path(), 'utf8'));
  check(json.lokale?.length === UNITS.length, 'ceny: JSON powinien mieć wszystkie lokale');
  await page.locator('[data-table-status]').selectOption('wolne');
  check(await page.locator('[data-price-table] tbody tr[data-id]:visible').count() === UNITS.filter((item) => item.status === 'wolne').length, 'ceny: filtr statusu nie działa');
  // The screenshot shows the free flats with the data summary above the table.
  await page.locator('[data-table-tools]').evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 272));
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(docs, 'ceny.png') });
  await page.locator('[data-table-status]').selectOption('');
  check(await page.locator('[data-price-table] tbody tr[data-id]:visible').count() === UNITS.length, 'ceny: po wyczyszczeniu filtra tabela powinna znowu pokazać wszystkie lokale');

  // Map filter.
  await page.goto(`${base}lokalizacja.html`);
  const pins = page.locator('.map-pin[data-place]');
  const total = await pins.count();
  await page.locator('[data-map-filters] label', { hasText: 'Zakupy' }).click();
  const shops = await page.locator('.map-pin[data-category="zakupy"]').count();
  check(await page.locator('.map-pin[data-place]:visible').count() === total - shops, 'mapa: filtr kategorii nie ukrywa punktów');

  // Presentation form: errors first, then a valid booking.
  await page.goto(`${base}kontakt.html?id=${unit.id}`);
  check((await page.getByLabel(/^Mieszkanie/).inputValue()) === unit.id, 'kontakt: mieszkanie z adresu nie jest wpisane');
  await page.getByRole('button', { name: 'Zarezerwuj termin' }).click();
  check(await page.locator('[aria-invalid="true"]').count() === 5, 'kontakt: pusty formularz powinien pokazać 5 błędów');
  await page.getByLabel('Imię i nazwisko').fill('Anna Nowak');
  await page.getByLabel('Telefon').fill('600 000 000');
  await page.getByLabel('Dzień').fill(visitDate());
  await page.getByLabel('Godzina').selectOption({ index: 1 });
  await page.getByText(/^Zgadzam się na kontakt/).click();
  await page.getByRole('button', { name: 'Zarezerwuj termin' }).click();
  await page.getByRole('heading', { name: 'Termin zapisany, Anna' }).waitFor();

  for (const path of PAGES) {
    await page.goto(`${base}${path}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await noSideScroll(page, path);
  }
  await desktop.close();

  // Phone, 390 px: screenshots, menu and the picker with building tabs.
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'pl-PL', isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const mobile = await phone.newPage();
  watch(mobile);
  await mobile.goto(base);
  await mobile.locator('.el-floor').first().waitFor();
  await shot(mobile, 'telefon-strona-glowna');
  await mobile.getByRole('button', { name: 'Otwórz menu' }).click();
  check(await mobile.getByRole('navigation', { name: 'Menu główne' }).getByRole('link', { name: 'Ceny' }).isVisible(), 'telefon: menu się nie otwiera');
  await mobile.getByRole('button', { name: 'Zamknij menu' }).click();
  await mobile.getByRole('button', { name: 'Budynek B', exact: true }).tap();
  await mobile.locator('[data-floor-chip][data-building="B"][data-floor="0"]').tap();
  await mobile.locator('.floor-panel').waitFor();
  check((await text(mobile.locator('.floor-panel-title'))).endsWith('Parter'), 'telefon: przycisk piętra nie otwiera parteru budynku B');
  await mobile.goto(`${base}mieszkanie.html?id=${unit.id}`);
  await mobile.locator('[data-total]').waitFor();
  await shot(mobile, 'telefon-karta-mieszkania');
  await phone.close();

  // Narrow phone, 375 px: nothing may scroll sideways.
  const narrow = await browser.newContext({ viewport: { width: 375, height: 812 }, locale: 'pl-PL', isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const small = await narrow.newPage();
  watch(small);
  for (const path of [...PAGES, 'mieszkania.html?widok=tabela&status=wolne,rezerwacja,sprzedane']) {
    await small.goto(`${base}${path}`);
    await small.getByRole('heading', { level: 1 }).waitFor();
    await noSideScroll(small, `375 px: ${path}`);
  }
  await narrow.close();
} catch (error) {
  problems.push(`test przerwany: ${error.message.split('\n').slice(0, 3).join(' | ')}`);
} finally {
  await browser.close();
  server.close();
}

if (problems.length) {
  console.error(`Problemy (${problems.length}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('Test w przeglądarce przeszedł. Zrzuty ekranu są w docs/.');
