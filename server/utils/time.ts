const WIB_TIMEZONE = 'Asia/Jakarta';

function getParts(date: Date = new Date()): Record<string, string> {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: WIB_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }
  return parts;
}

/** ISO-like timestamp string in WIB (+07:00), e.g. 2026-12-26T14:45:00+07:00 */
export function nowWibIso(date: Date = new Date()): string {
  const p = getParts(date);
  const hour = p.hour === '24' ? '00' : p.hour;
  return `${p.year}-${p.month}-${p.day}T${hour}:${p.minute}:${p.second}+07:00`;
}

/** Date string in WIB, e.g. 2026-12-26 */
export function todayWibDate(date: Date = new Date()): string {
  const p = getParts(date);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Compact timestamp for filenames, e.g. 20261226_144500 */
export function fileTimestampWib(date: Date = new Date()): string {
  const p = getParts(date);
  const hour = p.hour === '24' ? '00' : p.hour;
  return `${p.year}${p.month}${p.day}_${hour}${p.minute}${p.second}`;
}

/** Subtract N days from today in WIB and return YYYY-MM-DD */
export function daysAgoWibDate(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return todayWibDate(d);
}
