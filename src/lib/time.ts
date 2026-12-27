// All timestamps are stored as Lagos wall-clock strings: "2027-01-07T09:00".
// We parse them as UTC so the server's own timezone never shifts them.
export const HOLIDAYS = ["2027-01-01", "2027-03-29", "2027-03-30", "2027-05-01", "2027-06-12", "2027-10-01", "2027-12-25", "2027-12-26"];
const DAY_START = 8;
const DAY_END = 17;

export const parse = (s: string) => new Date(s.length === 16 ? s + ":00Z" : s.endsWith("Z") ? s : s + "Z");
export const stamp = (d: Date) => d.toISOString().slice(0, 16);
const ymd = (d: Date) => d.toISOString().slice(0, 10);

export const isWorkingDay = (d: Date) => {
  const wd = d.getUTCDay();
  return wd !== 0 && wd !== 6 && !HOLIDAYS.includes(ymd(d));
};

export function workingHoursBetween(from: string, to: string) {
  const a = parse(from).getTime();
  const b = parse(to).getTime();
  if (b <= a) return 0;
  let total = 0;
  const day = parse(from);
  day.setUTCHours(0, 0, 0, 0);
  while (day.getTime() <= b) {
    if (isWorkingDay(day)) {
      const s = day.getTime() + DAY_START * 3.6e6;
      const e = day.getTime() + DAY_END * 3.6e6;
      const overlap = Math.min(e, b) - Math.max(s, a);
      if (overlap > 0) total += overlap / 3.6e6;
    }
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return Math.round(total * 10) / 10;
}

export function nextWorkingDay(s: string) {
  const d = parse(s);
  do d.setUTCDate(d.getUTCDate() + 1);
  while (!isWorkingDay(d));
  return stamp(d);
}

export function addDays(s: string, n: number) {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return stamp(d);
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDay(s: string) {
  const d = parse(s);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
export function fmtTime(s: string) {
  const d = parse(s);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes().toString().padStart(2, "0");
  return `${((h + 11) % 12) + 1}:${m}${h < 12 ? "am" : "pm"}`;
}
export function fmtWhen(s: string, now: string) {
  const sameDay = s.slice(0, 10) === now.slice(0, 10);
  return `${sameDay ? "Today" : fmtDay(s)}, ${fmtTime(s)}`;
}
export function waitingLabel(hours: number) {
  if (hours < 9) return `${Math.max(1, Math.round(hours))} working hour${Math.round(hours) === 1 ? "" : "s"}`;
  const d = Math.round(hours / 9);
  return `${d} working day${d === 1 ? "" : "s"}`;
}
export const monthLabel = (s: string) => `${parse(s).getUTCDate()} ${MONTHS[parse(s).getUTCMonth()]}`;

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const shortDate = (d: string) => `${Number(d.slice(8, 10))} ${MON[Number(d.slice(5, 7)) - 1]}`;

/** Leave from a start date for n working days: { _from, _to, Dates, Days }. Hidden keys start with "_". */
export function leaveSpan(from: string, days: number) {
  const d = parse(from + "T09:00");
  while (!isWorkingDay(d)) d.setUTCDate(d.getUTCDate() + 1);
  const start = stamp(d).slice(0, 10);
  let left = days - 1;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (isWorkingDay(d)) left--;
  }
  const end = stamp(d).slice(0, 10);
  return { _from: start, _to: end, Dates: start === end ? shortDate(start) : `${shortDate(start)} – ${shortDate(end)}`, Days: String(days) };
}
