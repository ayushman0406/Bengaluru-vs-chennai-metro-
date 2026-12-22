/* Edits the literals of overview.js a line at a time, so comments, spacing and every value that was
   not asked about stay exactly as they are. It relies on the file's layout (one property per line,
   two spaces per level) and throws when something is not where it should be. */

const WIDTH = 140;
const quote = (s) => (s.includes("'") && !s.includes('"') ? `"${s}"` : `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);

/** A value as overview.js writes it: on one line when it fits, otherwise one item per line. */
function literal(value, indent = '', { expand = false } = {}) {
  if (typeof value === 'string') return quote(value);
  if (value === null || typeof value !== 'object') return String(value);
  const list = Array.isArray(value);
  const items = (inner) => (list ? value.map((v) => literal(v, inner)) : Object.entries(value).map(([k, v]) => `${k}: ${literal(v, inner)}`));
  const line = list ? `[${items('').join(', ')}]` : `{ ${items('').join(', ')} }`;
  if (!expand && !line.includes('\n') && indent.length + line.length <= WIDTH) return line;
  const inner = `${indent}  `;
  return `${list ? '[' : '{'}\n${items(inner).map((item) => `${inner}${item},\n`).join('')}${indent}${list ? ']' : '}'}`;
}

export function editLiterals(text) {
  const lines = text.split('\n');
  const find = (from, to, matches, what) => {
    for (let i = from; i <= to; i += 1) if (matches(lines[i])) return i;
    throw new Error(`overview.js: could not find ${what}`);
  };
  const replace = ([from, to], block) => lines.splice(from, to - from + 1, ...block.split('\n'));

  const exported = (name) => {
    const from = find(0, lines.length - 1, (l) => l.startsWith(`export const ${name} = `), name);
    return [from, lines[from].endsWith(';') ? from : find(from, lines.length - 1, (l) => l === '};' || l === '];', `the end of ${name}`)];
  };
  // CITIES is keyed by code; every other list of entries is found by the entry's id.
  const entry = (name, id) => {
    const [from, to] = exported(name);
    const start = find(from, to, (l) => l === `  ${id}: {` || l === `    id: '${id}',`, `${name} ${id}`);
    return [start, find(start, to, (l) => l === '  },', `the end of ${name} ${id}`)];
  };
  const property = ([from, to], key, indent, what) => {
    const start = find(from, to, (l) => l.startsWith(`${indent}${key}: `), what);
    return [start, /[[{]$/.test(lines[start]) ? find(start, to, (l) => l === `${indent}],` || l === `${indent}},`, `the end of ${what}`) : start];
  };

  return {
    /** Replaces ['SCORE'], ['COMBINED', key] or ['CORRIDORS', id, key]. */
    set(path, value) {
      const [name, ...rest] = path;
      if (!rest.length) return replace(exported(name), `export const ${name} = ${literal(value)};`);
      const key = rest.at(-1);
      const indent = '  '.repeat(rest.length);
      const range = property(rest.length === 1 ? exported(name) : entry(name, rest[0]), key, indent, path.join('.'));
      const comment = lines[range[1]].match(/,(\s+\/\/ .*)$/)?.[1] ?? '';
      return replace(range, `${indent}${key}: ${literal(value, indent)},${comment}`);
    },
    /** Puts a new entry before the one now at `index`. */
    insert(name, index, value) {
      const [from, to] = exported(name);
      const starts = [];
      for (let i = from; i < to; i += 1) if (lines[i] === '  {') starts.push(i);
      lines.splice(starts[index] ?? to, 0, ...`  ${literal(value, '  ', { expand: true })},`.split('\n'));
    },
    toString: () => lines.join('\n'),
  };
}
