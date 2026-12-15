// Loan with equal instalments (annuity). Rates are nominal annual rates in percent.
export const MORTGAGE_DEFAULTS = { rate: 6.9, years: 30, downPercent: 20 };
export const LIMITS = { years: [5, 35], rate: [0, 20], downPercent: [0, 100] };

const round2 = (value) => Math.round(value * 100) / 100;

export function monthlyPayment(principal, ratePercent, years) {
  const months = Math.round(years * 12);
  if (!(principal > 0) || !(months > 0)) return 0;
  const r = ratePercent / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - (1 + r) ** -months);
}

// Full calculation with a yearly summary of the schedule.
export function mortgage({ price, downPayment, years, rate }) {
  const loan = Math.max(0, round2(price - downPayment));
  const months = Math.round(years * 12);
  const exact = monthlyPayment(loan, rate, years);
  const payment = round2(exact);
  const r = rate / 100 / 12;
  const schedule = [];
  let balance = loan;
  let interestTotal = 0;
  for (let year = 1; year <= Math.ceil(months / 12); year += 1) {
    let interest = 0;
    let capital = 0;
    for (let month = (year - 1) * 12; month < Math.min(year * 12, months); month += 1) {
      const part = balance * r;
      const repaid = Math.min(balance, exact - part);
      interest += part;
      capital += repaid;
      balance -= repaid;
    }
    interestTotal += interest;
    schedule.push({ year, interest: round2(interest), capital: round2(capital), balance: round2(Math.max(0, balance)) });
  }
  return {
    loan,
    months,
    payment,
    interest: round2(interestTotal),
    total: round2(loan + interestTotal),
    downShare: price > 0 ? downPayment / price : 0,
    schedule,
  };
}

// Plain-language remarks shown under the result.
export function mortgageNotes({ price, downPayment }) {
  const share = price > 0 ? downPayment / price : 0;
  if (share < 0.1) return 'Banki zwykle wymagają co najmniej 10% wkładu własnego.';
  if (share < 0.2) return 'Przy wkładzie poniżej 20% bank zwykle doliczy ubezpieczenie niskiego wkładu albo podniesie marżę.';
  return '';
}
