/* ---------- fatal errors: show a plain-English reason instead of spinning forever ---------- */
let fatalShown = false;
function showFatal(title, msg) {
  fatalShown = true;
  const L = $('loading'),
    m = $('ldmsg');
  if (!L || !m) return;
  L.hidden = false;
  if (L.firstChild && L.firstChild.nodeType === 3) L.firstChild.textContent = title;
  m.textContent = msg;
}
function errText(e) {
  const s = e && (e.message || e.reason || e);
  return s ? String(s).slice(0, 160) : 'unknown error';
}
// only take over the screen while the game is still loading; once it runs, errors go to the console
const stillLoading = () => !fatalShown && $('loading') && !$('loading').hidden;
addEventListener('error', (e) => {
  if (stillLoading())
    showFatal(
      'The dungeon could not be loaded',
      'Something went wrong while starting the game (' + errText(e.error || e) + '). Reload the page to try again.',
    );
});
addEventListener('unhandledrejection', (e) => {
  if (stillLoading())
    showFatal(
      'The dungeon could not be loaded',
      'Something went wrong while starting the game (' + errText(e.reason) + '). Reload the page to try again.',
    );
});
