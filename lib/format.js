// Dates and money, shown in the party's own time zone and currency.
export function createFormat(config) {
  const date = (opts) => {
    const f = new Intl.DateTimeFormat(config.locale, { timeZone: config.timeZone, ...opts });
    return (t) => f.format(new Date(t));
  };
  const money = new Intl.NumberFormat(config.locale, { style: 'currency', currency: config.currency, currencyDisplay: 'narrowSymbol', trailingZeroDisplay: 'stripIfInteger' });
  const clock = { hour: 'numeric', minute: '2-digit' };
  const time = date(clock);
  return {
    money: (cents) => money.format(cents / 100),
    day: date({ weekday: 'long', day: 'numeric', month: 'long' }),
    date: date({ day: 'numeric', month: 'short', year: 'numeric' }),
    time: (t) => time(t).replace(/:00(?=\s?[AP]M)/i, ''), // 9 PM, but 21:00
    stamp: date({ weekday: 'short', day: 'numeric', month: 'short', ...clock }),
  };
}
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
