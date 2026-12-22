/* A five-field cron schedule (minute hour day-of-month month day-of-week), evaluated in the server's
   local time. Supports *, lists, ranges and steps, which is all SCRAPE_CRON needs. It is only ever
   asked when it last came round, so a time that passed while the machine slept is not lost. */

const FIELDS = [
  { name: 'minute', min: 0, max: 59 },
  { name: 'hour', min: 0, max: 23 },
  { name: 'day of month', min: 1, max: 31 },
  { name: 'month', min: 1, max: 12 },
  { name: 'day of week', min: 0, max: 7 },
];

function parseField(text, { name, min, max }) {
  const values = new Set();
  for (const part of text.split(',')) {
    const m = part.match(/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/);
    if (!m) throw new Error(`cannot read "${part}" in the ${name} field`);
    const start = m[1] === '*' ? min : Number(m[1]);
    const end = m[1] === '*' ? max : m[2] !== undefined ? Number(m[2]) : m[3] !== undefined ? max : start;
    const step = m[3] !== undefined ? Number(m[3]) : 1;
    if (start < min || end > max || start > end || step < 1) throw new Error(`"${part}" is out of range for the ${name} field (${min}-${max})`);
    for (let v = start; v <= end; v += step) values.add(v);
  }
  return values;
}

export function parseCron(expression) {
  const parts = String(expression).trim().split(/\s+/);
  if (parts.length !== 5) throw new Error(`expected 5 fields, got ${parts.length} in "${expression}"`);
  const [minute, hour, dom, month, dow] = parts.map((p, i) => parseField(p, FIELDS[i]));
  if (dow.has(7)) dow.add(0);
  return {
    minute,
    hour,
    dom,
    month,
    dow,
    domAny: parts[2] === '*',
    dowAny: parts[4] === '*',
  };
}

/* Standard cron semantics: when both day fields are restricted, either one matching is enough. */
function dayMatches(schedule, date) {
  if (!schedule.month.has(date.getMonth() + 1)) return false;
  const dom = schedule.dom.has(date.getDate());
  const dow = schedule.dow.has(date.getDay());
  return schedule.domAny || schedule.dowAny ? dom && dow : dom || dow;
}

const MINUTE = 60_000;
const LOOK_BACK = 400 * 24 * 60 * MINUTE;

/** The latest time at or before `now` that the schedule came round; null if it has not in 400 days. */
export function previousRun(schedule, now) {
  let t = new Date(now).setSeconds(0, 0);
  const limit = t - LOOK_BACK;
  while (t >= limit) {
    const at = new Date(t);
    if (!dayMatches(schedule, at)) t = new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime() - MINUTE;
    else if (!schedule.hour.has(at.getHours())) t -= (at.getMinutes() + 1) * MINUTE;
    else if (!schedule.minute.has(at.getMinutes())) t -= MINUTE;
    else return at;
  }
  return null;
}
