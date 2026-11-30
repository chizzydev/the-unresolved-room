// A restored document may contain a completed departure animation or a consumed
// delivery intent. Request the real document again instead of reviving stale UI.
window.addEventListener('pageshow', event => {
  if (event.persisted) window.location.reload();
});
