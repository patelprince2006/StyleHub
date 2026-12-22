export interface Lane {
  id: string;
  start: number;
  end: number;
  blocked: [number, number][];
}
export function nextStart(lane: Lane, now: number, duration: number) {
  let t = Math.max(lane.start, now);
  for (const [start, end] of [...lane.blocked].sort((a, b) => a[0] - b[0])) {
    if (t + duration <= start) break;
    if (t < end) t = end;
  }
  return t + duration <= lane.end ? t : null;
}
export function plan(
  lanes: Lane[],
  waiting: { id: string; duration: number; workers: string[] }[],
  now: number,
  buffer: number,
) {
  return waiting.map((entry) => {
    const options = lanes
      .filter((l) => entry.workers.includes(l.id))
      .map((lane) => ({ lane, start: nextStart(lane, now, entry.duration) }))
      .filter((o): o is { lane: Lane; start: number } => o.start !== null)
      .sort((a, b) => a.start - b.start || a.lane.id.localeCompare(b.lane.id));
    const best = options[0];
    if (best)
      best.lane.blocked.push([
        best.start,
        best.start + entry.duration + buffer,
      ]);
    return {
      id: entry.id,
      wait: best ? best.start - now : null,
      available: options.filter((o) => o.start === now).map((o) => o.lane.id),
    };
  });
}
