// keeps the scroll state when moving between personal area pages:
// menu stuck -> the next page opens with the menu stuck and its content from the start
// scrolled a little -> same position
let cancelCurrent = () => {};

const siteHeaderHeight = () => document.querySelector('header')?.offsetHeight || 0;

export default function keepAreaScroll(event) {
  if (event?.metaKey || event?.ctrlKey || event?.shiftKey) return; // opens in a new tab
  cancelCurrent();
  const nav = document.querySelector('[data-area-nav]');
  const y = window.scrollY;
  if (!nav || y === 0) return;
  const stuck = nav.getBoundingClientRect().top <= siteHeaderHeight() + 1;

  const target = () => {
    const menu = document.querySelector('[data-area-nav]');
    const top = document.querySelector('[data-area-header]');
    if (!menu || !top) return null; // next page is still loading
    if (!stuck) return y;
    const gap = Math.max(parseFloat(getComputedStyle(top).marginBottom) || 0, parseFloat(getComputedStyle(menu).marginTop) || 0);
    return Math.ceil(top.getBoundingClientRect().bottom + window.scrollY + gap - siteHeaderHeight());
  };

  const events = ['wheel', 'touchstart', 'mousedown', 'keydown'];
  const started = Date.now();
  let frame;
  let last = null;
  let stableSince = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    events.forEach((e) => window.removeEventListener(e, stop));
  };
  const tick = () => {
    const now = Date.now();
    const top = target();
    if (top !== null) {
      if (top !== last) { last = top; stableSince = now; }
      if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: 'instant' });
    } else {
      last = null;
    }
    // stop once the page settled, the user touched it, or it took too long
    if ((last !== null && now - stableSince > 1500) || now - started > 8000) stop();
    else frame = requestAnimationFrame(tick);
  };
  events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
  cancelCurrent = stop;
  frame = requestAnimationFrame(tick);
}
