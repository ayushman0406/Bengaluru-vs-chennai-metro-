/* A figure whose characters can rise one by one from behind their own baseline,
   as the scoreboard does on load. The true value is all it ever holds: whatever
   shows of a character while it moves is the right one. The motion belongs to
   the section that uses it, which animates the [data-char] elements. */
export default function RiseText({ text }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {[...text].map((ch, i) => (
          <span key={i} className="rise-char">
            <span data-char>{ch === ' ' ? '\u00a0' : ch}</span>
          </span>
        ))}
      </span>
    </>
  );
}
