const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const shortTimeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

export function toLocalDateKey(timeMs: number) {
  const date = new Date(timeMs);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromLocalDateKey(key: string) {
  const match = DATE_KEY_PATTERN.exec(key);
  if (!match) {
    throw new Error(`Invalid local date key: ${key}`);
  }

  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function startOfLocalDay(timeMs: number) {
  const date = new Date(timeMs);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function startOfLocalWeek(timeMs: number) {
  const date = new Date(startOfLocalDay(timeMs));
  const daysFromMonday = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - daysFromMonday);
  return date.getTime();
}

export function addLocalDays(timeMs: number, amount: number) {
  const date = new Date(timeMs);
  date.setDate(date.getDate() + amount);
  return date.getTime();
}

function minuteOfDayDate(minute: number) {
  const wrapped = ((Math.round(minute) % 1440) + 1440) % 1440;
  return new Date(2000, 0, 1, Math.floor(wrapped / 60), wrapped % 60);
}

/** "7:04 AM" for a minute of the day. */
export function formatMinuteOfDay(minute: number) {
  return shortTimeFormatter.format(minuteOfDayDate(minute));
}

/** "7:04" for a minute of the day, without the day period. */
export function formatMinuteOfDayShort(minute: number) {
  return shortTimeFormatter
    .formatToParts(minuteOfDayDate(minute))
    .filter((part) => part.type !== "dayPeriod")
    .map((part) => part.value)
    .join("")
    .trim();
}
