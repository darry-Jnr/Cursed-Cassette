// Small display helpers for The Underground.

// 05.11.26 style date, like a handwritten dub date on a J-card.
export function formatDubDate(timestamp) {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '--.--.--';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}.${mm}.${yy}`;
}

// 67 -> "1:07"
export function formatDuration(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function trackCount(tape) {
  return (tape?.sideA?.length ?? 0) + (tape?.sideB?.length ?? 0);
}
