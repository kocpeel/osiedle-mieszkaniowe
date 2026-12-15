// Construction progress: stages with their share of the work, used by the timeline and the tests.
import { formatMonthYear } from './format.js';
import { esc } from './plan-svg.js';

export const PROGRESS_DATE = '2026-12-14';

export const STAGES = [
  { from: '2024-11', title: 'Pozwolenie na budowę', weight: 0, progress: 100, text: 'Decyzja ostateczna dla obu budynków i garażu podziemnego.' },
  { from: '2025-03', to: '2025-06', title: 'Roboty ziemne i fundamenty', weight: 8, progress: 100, text: 'Wykop pod garaż, ściany szczelinowe od strony ulicy Krosiennej i płyta fundamentowa.' },
  { from: '2025-06', to: '2025-11', title: 'Garaż podziemny', weight: 12, progress: 100, text: 'Konstrukcja garażu na 90 miejsc i strop pod przyszłym dziedzińcem.' },
  { from: '2025-11', to: '2026-05', title: 'Stan surowy budynku A', weight: 14, progress: 100, text: 'Sześć kondygnacji, klatka schodowa i szyb windy. Dach zamknięty w maju.' },
  { from: '2026-01', to: '2026-09', title: 'Stan surowy budynku B', weight: 14, progress: 100, text: 'Konstrukcja zakończona we wrześniu, odbiór stanu surowego bez uwag.' },
  { from: '2026-06', to: '2027-03', title: 'Okna, dachy i instalacje', weight: 16, progress: 70, text: 'Okna są w budynku A do 5. piętra i w budynku B do 2. piętra. Trwają instalacje elektryczne i grzewcze.' },
  { from: '2026-11', to: '2027-06', title: 'Tynki, wylewki i elewacje', weight: 16, progress: 20, text: 'Tynki na klatkach schodowych i w mieszkaniach budynku A. Elewacje ruszą wiosną.' },
  { from: '2027-04', to: '2027-09', title: 'Windy i części wspólne', weight: 8, progress: 0, text: 'Montaż wind, posadzki na klatkach, rowerownia, wózkownia i komórki lokatorskie.' },
  { from: '2027-05', to: '2027-10', title: 'Dziedziniec i zieleń', weight: 7, progress: 0, text: 'Nasadzenia drzew, ogród deszczowy, plac zabaw i ławki na stropie garażu.' },
  { from: '2027-10', to: '2027-12', title: 'Odbiory i przekazanie mieszkań', weight: 5, progress: 0, text: 'Pozwolenie na użytkowanie i odbiory lokali z każdym nabywcą.' },
];

export const BUILDING_PROGRESS = { A: 66, B: 58 };

export const DIARY = [
  { date: '2026-12-10', text: 'Budynek A: montaż okien na 5. piętrze. Budynek B: instalacje podtynkowe na parterze i 1. piętrze.' },
  { date: '2026-11-18', text: 'Budynek A: tynki maszynowe na klatce schodowej i w mieszkaniach na parterze.' },
  { date: '2026-10-22', text: 'Budynek B: zamknięty dach, rozpoczęty montaż okien od strony parku.' },
  { date: '2026-09-30', text: 'Odbiór stanu surowego budynku B.' },
];

export const stageStatus = (stage) => (stage.progress >= 100 ? 'done' : stage.progress > 0 ? 'current' : 'planned');

// Weighted share of finished work, rounded to whole percent.
export function overallProgress(stages = STAGES) {
  const total = stages.reduce((sum, stage) => sum + stage.weight, 0);
  const done = stages.reduce((sum, stage) => sum + stage.weight * (stage.progress / 100), 0);
  return Math.round((done / total) * 100);
}

const period = (stage) => {
  if (!stage.to) return formatMonthYear(stage.from);
  const [fromMonth, fromYear] = formatMonthYear(stage.from).split(' ');
  const to = formatMonthYear(stage.to);
  return fromYear === to.split(' ')[1] ? `${fromMonth}–${to}` : `${formatMonthYear(stage.from)} – ${to}`;
};

const STATUS_TEXT = { done: 'zakończone', current: 'w toku', planned: 'zaplanowane' };

export function timelineHtml(stages = STAGES) {
  return `<ol class="timeline">${stages.map((stage) => {
    const status = stageStatus(stage);
    return `<li class="timeline-item is-${status}">
  <p class="timeline-date">${esc(period(stage))}</p>
  <div class="timeline-body">
    <h3 class="timeline-title">${esc(stage.title)}</h3>
    <p>${esc(stage.text)}</p>
    <p class="timeline-state"><span class="timeline-bar" aria-hidden="true"><span style="width:${stage.progress}%"></span></span><span>${STATUS_TEXT[status]}${status === 'current' ? `, ${stage.progress}%` : ''}</span></p>
  </div>
</li>`;
  }).join('\n')}</ol>`;
}
