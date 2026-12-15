// Form validation and presentation booking rules. The forms only validate and show a summary:
// nothing is sent anywhere, because this is a demo.
export const MESSAGES = {
  required: 'To pole jest wymagane.',
  email: 'Wpisz adres e-mail w formacie nazwa@domena.pl.',
  phone: 'Wpisz 9 cyfr numeru telefonu, np. 600 100 200.',
  consent: 'Zaznacz zgodę, żebyśmy mogli odpowiedzieć.',
  date: 'Wybierz dzień od jutra do 30 dni naprzód. W niedziele biuro jest zamknięte.',
  time: 'Wybierz godzinę prezentacji.',
};

export const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim());
export const validPhone = (value) => /^(\+?48)?\d{9}$/.test(String(value).replace(/[\s()-]/g, ''));

export function addDays(iso, days) {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export const weekday = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();
export const localIso = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Presentations: from tomorrow for 30 days, Monday to Saturday.
export const BOOKING_DAYS = 30;
export function bookableDates(today, days = BOOKING_DAYS) {
  const list = [];
  for (let offset = 1; offset <= days; offset += 1) {
    const iso = addDays(today, offset);
    if (weekday(iso) !== 0) list.push(iso);
  }
  return list;
}
export const isBookable = (iso, today) => bookableDates(today).includes(iso);

// Hourly slots within office hours; the last one starts an hour before closing.
export function presentationSlots(iso) {
  const day = weekday(iso);
  if (day === 0) return [];
  const [from, to] = day === 6 ? [10, 13] : [9, 17];
  const slots = [];
  for (let hour = from; hour <= to; hour += 1) slots.push(`${hour}:00`);
  return slots;
}

// Message for a single field, or an empty string when the value is fine.
export function fieldError({ type = 'text', rule = '', required = false, value = '', checked = false }, today = localIso()) {
  if (type === 'checkbox') return required && !checked ? MESSAGES.consent : '';
  const text = String(value ?? '').trim();
  if (!text) {
    if (!required) return '';
    return rule === 'date' ? MESSAGES.date : rule === 'time' ? MESSAGES.time : MESSAGES.required;
  }
  if (type === 'email' && !validEmail(text)) return MESSAGES.email;
  if (rule === 'phone' && !validPhone(text)) return MESSAGES.phone;
  if (rule === 'date' && !isBookable(text, today)) return MESSAGES.date;
  return '';
}

const describe = (field) => ({ type: field.type, rule: field.dataset.rule ?? '', required: field.required, value: field.value, checked: field.checked });

// Live validation with messages tied to fields through aria-describedby.
export function bindForm(form, { onSuccess, today = () => localIso() }) {
  form.noValidate = true;
  const fields = [...form.querySelectorAll('input, select, textarea')].filter((field) => field.name && field.type !== 'hidden' && field.type !== 'radio');
  const show = (field) => {
    const message = fieldError(describe(field), today());
    const box = form.querySelector(`#${field.id}-blad`);
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (box) box.textContent = message;
    return message;
  };
  let tried = false;
  for (const field of fields) {
    const box = form.querySelector(`#${field.id}-blad`);
    if (box) field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), box.id].filter(Boolean).join(' '));
    field.addEventListener(field.type === 'checkbox' || field.tagName === 'SELECT' ? 'change' : 'blur', () => {
      if (tried || field.value) show(field);
    });
    field.addEventListener('input', () => {
      if (tried) show(field);
    });
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    tried = true;
    const invalid = fields.filter((field) => show(field));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    onSuccess(new FormData(form));
  });
}
