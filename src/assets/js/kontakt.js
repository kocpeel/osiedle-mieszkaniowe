// Contact page: presentation booking with real office days and hours. Nothing is sent.
import { initUi } from './ui.js';
import { UNITS, getUnit, hasPrice } from './data.js';
import { addDays, bindForm, bookableDates, localIso, presentationSlots, weekday } from './forms.js';
import { formatDate } from './format.js';

initUi();

const form = document.querySelector('[data-presentation]');
const success = document.querySelector('[data-presentation-success]');
const day = form.elements.dzien;
const time = form.elements.godzina;
const unitField = form.elements.mieszkanie;
const today = localIso();

day.min = addDays(today, 1);
day.max = bookableDates(today).at(-1);
document.querySelector('[data-unit-list]').innerHTML = UNITS.filter(hasPrice).map((unit) => `<option value="${unit.id}"></option>`).join('');

const requested = getUnit(new URLSearchParams(location.search).get('id'));
if (requested) unitField.value = requested.id;

function fillSlots() {
  const iso = day.value;
  const chosen = time.value;
  if (!iso) {
    time.innerHTML = '<option value="">najpierw wybierz dzień</option>';
    return;
  }
  const slots = presentationSlots(iso);
  if (!slots.length) {
    time.innerHTML = `<option value="">${weekday(iso) === 0 ? 'w niedziele biuro jest zamknięte' : 'brak wolnych godzin'}</option>`;
    return;
  }
  time.innerHTML = `<option value="">wybierz godzinę</option>${slots.map((slot) => `<option${slot === chosen ? ' selected' : ''}>${slot}</option>`).join('')}`;
}
day.addEventListener('change', fillSlots);
day.addEventListener('input', fillSlots);

const PLACES = { biuro: 'w biurze sprzedaży', budowa: 'na budowie, start przy bramie od ulicy Krosiennej', online: 'rozmowa wideo, link przyjdzie SMS-em' };
const clean = (value) => String(value ?? '').trim().replace(/[<>&"]/g, '');

bindForm(form, {
  today: () => today,
  onSuccess(data) {
    const unit = getUnit(data.get('mieszkanie'));
    success.innerHTML = `<h3>Termin zapisany, ${clean(data.get('imie')).split(/\s+/)[0]}</h3>
<dl>
  <dt>Kiedy</dt><dd>${formatDate(data.get('dzien'))}, ${clean(data.get('godzina'))}</dd>
  <dt>Gdzie</dt><dd>${PLACES[data.get('forma')] ?? PLACES.biuro}</dd>
  <dt>Mieszkanie</dt><dd>${unit ? `<a href="mieszkanie.html?id=${unit.id}">${unit.id}</a>` : 'do wyboru na miejscu'}</dd>
  <dt>Telefon</dt><dd>${clean(data.get('telefon'))}</dd>
</dl>
<p>W prawdziwym serwisie doradca potwierdziłby termin telefonicznie dzień wcześniej.</p>
<p><strong>To projekt demonstracyjny, więc rezerwacja nie została nigdzie wysłana.</strong></p>`;
    form.hidden = true;
    success.hidden = false;
    success.focus();
  },
});
