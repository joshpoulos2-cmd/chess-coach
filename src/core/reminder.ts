/** A calendar file with a daily repeating event and alarm, at a time in the phone's own zone. */

const two = (n: number) => String(n).padStart(2, '0');
const local = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');

export const validTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

export function reminderIcs(time: string, now = Date.now()): string {
  if (!validTime(time)) throw new Error('Choose a time first.');
  const [h, m] = time.split(':').map(Number) as [number, number];
  const start = new Date(now);
  start.setHours(h, m, 0, 0);
  if (start.getTime() <= now) start.setDate(start.getDate() + 1);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Chess Coach//Daily reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    // The same id each time, so adding a new time can replace the old event.
    'UID:daily-practice@chess-coach',
    `SEQUENCE:${Math.floor(now / 1000) % 2_000_000_000}`,
    `DTSTAMP:${utc(new Date(now))}`,
    // No zone: the time is read as local time wherever the phone is.
    `DTSTART:${local(start)}`,
    'DURATION:PT15M',
    'RRULE:FREQ=DAILY',
    'SUMMARY:Chess practice',
    'DESCRIPTION:Open Chess Coach and do your plan for today.',
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Chess practice',
    'TRIGGER:PT0S',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
