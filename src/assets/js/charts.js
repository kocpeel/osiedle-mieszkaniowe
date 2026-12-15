// Small drawings for the apartment page: price history chart and the compass rose.
import { BUILDINGS, DATA_DATE, compassName } from './data.js';
import { formatDate, formatMonth, formatNumber, formatZl } from './format.js';
import { esc, num } from './plan-svg.js';

const day = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86400000;

// Rounded tick step for a value range: 5, 10, 20, 25 or 50 thousand złoty.
function ticks(min, max) {
  const steps = [5000, 10000, 20000, 25000, 50000, 100000];
  const step = steps.find((value) => (max - min) / value <= 4) ?? 100000;
  const first = Math.floor(min / step) * step;
  const list = [];
  for (let value = first; value <= max + step / 2; value += step) list.push(value);
  return list;
}

// Step chart of the total price, from the first price list to the data date.
export function historyChartSvg(history, { end = DATA_DATE } = {}) {
  const W = 640;
  const H = 260;
  const pad = { left: 70, right: 22, top: 22, bottom: 38 };
  const start = day(history[0].date);
  const finish = day(end);
  const prices = history.map((entry) => entry.price);
  const scale = ticks(Math.min(...prices) * 0.985, Math.max(...prices) * 1.01);
  const low = scale[0];
  const high = scale.at(-1);
  const x = (iso) => pad.left + ((day(iso) - start) / (finish - start)) * (W - pad.left - pad.right);
  const y = (value) => pad.top + (1 - (value - low) / (high - low)) * (H - pad.top - pad.bottom);

  let line = `M${num(x(history[0].date))} ${num(y(history[0].price))}`;
  history.forEach((entry, index) => {
    if (index > 0) line += `H${num(x(entry.date))}V${num(y(entry.price))}`;
  });
  line += `H${num(x(end))}`;
  const area = `${line}V${num(y(low))}H${num(x(history[0].date))}Z`;

  const grid = scale.map((value) => `<line x1="${pad.left}" x2="${W - pad.right}" y1="${num(y(value))}" y2="${num(y(value))}" class="chart-grid"/><text x="${pad.left - 10}" y="${num(y(value))}" dy="0.32em" class="chart-axis chart-axis--y">${formatNumber(value / 1000)} tys.</text>`).join('');
  const months = [];
  for (const iso of ['2025-04-01', '2025-10-01', '2026-04-01', '2026-10-01']) if (day(iso) >= start && day(iso) <= finish) months.push(iso);
  const axis = months.map((iso) => `<line x1="${num(x(iso))}" x2="${num(x(iso))}" y1="${H - pad.bottom}" y2="${H - pad.bottom + 5}" class="chart-tick"/><text x="${num(x(iso))}" y="${H - pad.bottom + 20}" class="chart-axis">${formatMonth(iso)}</text>`).join('');
  const points = history.map((entry, index) => `<circle cx="${num(x(entry.date))}" cy="${num(y(entry.price))}" r="${index === history.length - 1 ? 5 : 3.5}" class="chart-point${index === history.length - 1 ? ' chart-point--last' : ''}"><title>${esc(`${formatDate(entry.date)}: ${formatZl(entry.price)}`)}</title></circle>`).join('');
  const last = history.at(-1);
  const first = history[0];
  const labelX = Math.min(x(last.date), W - pad.right - 96);
  const description = history.length > 1
    ? `Historia ceny: ${formatZl(first.price)} od ${formatDate(first.date)}, obecnie ${formatZl(last.price)} od ${formatDate(last.date)}.`
    : `Cena bez zmian od ${formatDate(first.date)}: ${formatZl(first.price)}.`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(description)}" xmlns="http://www.w3.org/2000/svg">
${grid}<line x1="${pad.left}" x2="${W - pad.right}" y1="${H - pad.bottom}" y2="${H - pad.bottom}" class="chart-baseline"/>${axis}
<path d="${area}" class="chart-area"/><path d="${line}" class="chart-line"/>${points}
<text x="${num(labelX)}" y="${num(y(last.price) - 14)}" class="chart-label">${esc(formatZl(last.price))}</text>
</svg>`;
}

const SECTOR_ANGLE = { N: 0, E: 90, S: 180, W: 270 };
const LETTERS = { N: 'Pn', E: 'Wsch', S: 'Pd', W: 'Zach' };

// Angle of north on the drawing: plans keep the building orientation used on the floor plans.
export function northAngle(buildingId) {
  const up = BUILDINGS[buildingId].rows.top;
  return -SECTOR_ANGLE[up];
}

export function compassSvg(unit) {
  const rotation = northAngle(unit.building);
  const sectors = ['N', 'E', 'S', 'W'].map((side) => {
    const angle = SECTOR_ANGLE[side];
    const a0 = ((angle - 45) * Math.PI) / 180;
    const a1 = ((angle + 45) * Math.PI) / 180;
    const r = 46;
    const ri = 22;
    const p = (a, rr) => `${num(Math.sin(a) * rr)} ${num(-Math.cos(a) * rr)}`;
    const active = unit.exposure.includes(side);
    return `<path d="M${p(a0, ri)}L${p(a0, r)}A${r} ${r} 0 0 1 ${p(a1, r)}L${p(a1, ri)}A${ri} ${ri} 0 0 0 ${p(a0, ri)}Z" class="compass-sector${active ? ' is-active' : ''}"/>`;
  }).join('');
  const letters = ['N', 'E', 'S', 'W'].map((side) => {
    const a = ((SECTOR_ANGLE[side] + rotation) * Math.PI) / 180;
    return `<text x="${num(Math.sin(a) * 58)}" y="${num(-Math.cos(a) * 58)}" dy="0.35em" class="compass-letter${side === 'N' ? ' compass-letter--north' : ''}${unit.exposure.includes(side) ? ' is-active' : ''}">${LETTERS[side]}</text>`;
  }).join('');
  const sides = unit.exposure.map(compassName).join(' i ');
  return `<svg class="compass" viewBox="-74 -74 148 148" role="img" aria-label="${esc(`Okna na ${sides}. Róża wiatrów obrócona tak jak rzut mieszkania.`)}" xmlns="http://www.w3.org/2000/svg">
<g transform="rotate(${rotation})">${sectors}<circle r="46" class="compass-ring"/><circle r="22" class="compass-ring"/><path d="M0 -40L5 -8L0 -13L-5 -8Z" class="compass-needle"/></g>
${letters}</svg>`;
}
