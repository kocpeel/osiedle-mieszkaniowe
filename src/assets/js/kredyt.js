// Mortgage calculator: equal instalments, results update while typing.
import { initUi } from './ui.js';
import { UNITS, getUnit, hasPrice } from './data.js';
import { LIMITS, mortgage, mortgageNotes } from './mortgage.js';
import { formatNumber, formatZl, parseNumber, plural, roomsLabel, formatArea } from './format.js';

initUi();

const form = document.querySelector('[data-calc]');
const unitSelect = form.querySelector('[data-calc-unit]');
const priceInput = form.querySelector('[data-calc-price]');
const downInput = form.querySelector('[data-calc-down]');
const downRange = form.querySelector('[data-calc-down-range]');
const downShare = form.querySelector('[data-calc-down-share]');
const yearsInput = form.querySelector('[data-calc-years]');
const yearsOut = form.querySelector('[data-calc-years-out]');
const rateInput = form.querySelector('[data-calc-rate]');
const error = form.querySelector('[data-calc-error]');
const out = (name) => document.querySelector(`[data-calc-${name}]`);

const offered = UNITS.filter((unit) => unit.status === 'wolne').sort((a, b) => a.price - b.price);
unitSelect.insertAdjacentHTML('beforeend', offered.map((unit) => `<option value="${unit.id}">${unit.id}, ${roomsLabel(unit.rooms)}, ${formatArea(unit.area, 1)}, ${formatZl(unit.price)}</option>`).join(''));

const params = new URLSearchParams(location.search);
const fromCard = getUnit(params.get('id'));
const cardPrice = parseNumber(params.get('cena'));
if (fromCard && hasPrice(fromCard)) {
  if (![...unitSelect.options].some((option) => option.value === fromCard.id)) {
    unitSelect.insertAdjacentHTML('beforeend', `<option value="${fromCard.id}">${fromCard.id}, ${roomsLabel(fromCard.rooms)}, ${formatZl(fromCard.price)}</option>`);
  }
  unitSelect.value = fromCard.id;
  priceInput.value = formatNumber(cardPrice && cardPrice >= fromCard.price ? cardPrice : fromCard.price);
}

const yearsLabel = (years) => `${years} ${plural(years, ['rok', 'lata', 'lat'])}`;
const price = () => parseNumber(priceInput.value);
const down = () => parseNumber(downInput.value);

// The range follows the amount and the amount follows the range, rounded to 1000 zł.
function syncDownFromRange() {
  const value = price();
  if (value > 0) downInput.value = formatNumber(Math.round((value * Number(downRange.value)) / 100 / 1000) * 1000);
}
function syncRangeFromDown() {
  const value = price();
  const amount = down();
  if (value > 0 && Number.isFinite(amount)) downRange.value = String(Math.min(80, Math.max(0, Math.round((amount / value) * 100))));
}

function validate() {
  const p = price();
  const d = down();
  const rate = parseNumber(rateInput.value);
  if (!(p > 0)) return { message: 'Wpisz cenę mieszkania, na przykład 520 000.', field: priceInput };
  if (p < 50000 || p > 5000000) return { message: 'Cena powinna mieścić się między 50 000 a 5 000 000 zł.', field: priceInput };
  if (!Number.isFinite(d) || d < 0) return { message: 'Wpisz wkład własny. Może wynosić 0 zł.', field: downInput };
  if (d >= p) return { message: 'Wkład własny jest równy cenie lub od niej wyższy, więc kredyt nie jest potrzebny.', field: downInput };
  if (!Number.isFinite(rate) || rate < LIMITS.rate[0] || rate > LIMITS.rate[1]) return { message: 'Oprocentowanie wpisz w procentach, od 0 do 20, na przykład 6,9.', field: rateInput };
  return null;
}

function render() {
  const years = Number(yearsInput.value);
  yearsOut.textContent = yearsLabel(years);
  for (const input of [priceInput, downInput, rateInput]) input.removeAttribute('aria-invalid');
  const problem = validate();
  error.textContent = problem?.message ?? '';
  if (problem) {
    problem.field.setAttribute('aria-invalid', 'true');
    for (const name of ['payment', 'loan', 'interest', 'total', 'months']) out(name).textContent = '—';
    out('note').textContent = '';
    out('schedule').innerHTML = '';
    out('bar-capital').style.flexBasis = '0';
    out('bar-interest').style.flexBasis = '0';
    return;
  }
  const input = { price: price(), downPayment: down(), years, rate: parseNumber(rateInput.value) };
  const result = mortgage(input);
  downShare.textContent = `${formatNumber(result.downShare * 100, result.downShare * 100 < 10 ? 1 : 0)}%`;
  out('payment').textContent = formatZl(result.payment, 2);
  out('loan').textContent = formatZl(result.loan);
  out('interest').textContent = formatZl(result.interest);
  out('total').textContent = formatZl(result.total);
  out('months').textContent = String(result.months);
  out('bar-capital').style.flexBasis = `${(result.loan / result.total) * 100}%`;
  out('bar-interest').style.flexBasis = `${(result.interest / result.total) * 100}%`;
  out('note').textContent = mortgageNotes(input);
  out('schedule').innerHTML = result.schedule.map((row) => `<tr><th scope="row">${row.year}</th><td class="num">${formatNumber(row.capital)}</td><td class="num">${formatNumber(row.interest)}</td><td class="num">${formatNumber(row.balance)}</td></tr>`).join('');
}

// Formats an amount field after editing, keeping the caret behaviour simple while typing.
function tidy(input) {
  const value = parseNumber(input.value);
  if (Number.isFinite(value)) input.value = formatNumber(Math.round(value));
}

unitSelect.addEventListener('change', () => {
  const unit = getUnit(unitSelect.value);
  if (unit) {
    priceInput.value = formatNumber(unit.price);
    syncDownFromRange();
  }
  render();
});
priceInput.addEventListener('input', () => {
  unitSelect.value = '';
  syncRangeFromDown();
  render();
});
downInput.addEventListener('input', () => {
  syncRangeFromDown();
  render();
});
downRange.addEventListener('input', () => {
  syncDownFromRange();
  render();
});
yearsInput.addEventListener('input', render);
rateInput.addEventListener('input', render);
priceInput.addEventListener('change', () => tidy(priceInput));
downInput.addEventListener('change', () => tidy(downInput));
form.addEventListener('submit', (event) => event.preventDefault());

if (fromCard) syncDownFromRange();
else syncRangeFromDown();
render();
