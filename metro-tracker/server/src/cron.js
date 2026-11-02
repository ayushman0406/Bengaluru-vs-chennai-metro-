/* A five-field cron schedule (minute hour day-of-month month day-of-week), evaluated in the server's
   local time. Supports *, lists, ranges and steps, which is all SCRAPE_CRON needs. */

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

/** Standard cron semantics: when both day fields are restricted, either one matching is enough. */
export function cronMatches(schedule, date) {
  if (!schedule.minute.has(date.getMinutes()) || !schedule.hour.has(date.getHours()) || !schedule.month.has(date.getMonth() + 1)) return false;
  const dom = schedule.dom.has(date.getDate());
  const dow = schedule.dow.has(date.getDay());
  if (schedule.domAny && schedule.dowAny) return true;
  if (schedule.domAny) return dow;
  if (schedule.dowAny) return dom;
  return dom || dow;
}

/** Calls `task` at every minute that matches `expression`. Returns a function that stops the schedule. */
export function schedule(expression, task, { onError = console.error } = {}) {
  const parsed = parseCron(expression);
  let timer = null;
  const tick = () => {
    const now = new Date();
    if (cronMatches(parsed, now)) Promise.resolve().then(task).catch(onError);
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
  };
  timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
  return () => clearTimeout(timer);
}
