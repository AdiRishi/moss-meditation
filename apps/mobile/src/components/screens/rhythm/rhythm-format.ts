const LONG_DATE = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
const SHORT_DATE = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" });
const MONTH = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });

export function longDate(date: Date) {
  return LONG_DATE.format(date);
}

export function shortDate(date: Date) {
  return SHORT_DATE.format(date);
}

export function monthTitle(date: Date) {
  return MONTH.format(date);
}

export function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
