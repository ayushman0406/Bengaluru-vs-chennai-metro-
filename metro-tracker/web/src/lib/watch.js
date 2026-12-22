/**
 * Calls `ask` every `every` ms, and when the reader comes back to the page, until it resolves to
 * something. It asks nothing while the page is out of view, and never twice within `atMost` ms,
 * however often the reader switches tabs. Returns a function that stops it.
 */
export function whileInView(ask, { every, atMost, page = document }) {
  let last = Date.now();
  const look = async (gap) => {
    if (page.visibilityState !== 'visible' || Date.now() - last < gap) return;
    last = Date.now();
    if (await ask()) stop();
  };
  const onReturn = () => look(atMost);
  const timer = setInterval(look, every, 0);
  page.addEventListener('visibilitychange', onReturn);

  function stop() {
    clearInterval(timer);
    page.removeEventListener('visibilitychange', onReturn);
  }
  return stop;
}
