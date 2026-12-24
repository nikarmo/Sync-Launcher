/**
 * setInterval that rests while the launcher is not on screen (e.g. Waze in front)
 * and runs once immediately when it comes back. Returns the cleanup function.
 */
export function startVisiblePoll(fn: () => void, intervalMs: number): () => void {
  const id = window.setInterval(() => {
    if (!document.hidden) fn();
  }, intervalMs);
  const onVisibility = () => {
    if (!document.hidden) fn();
  };
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    window.clearInterval(id);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
