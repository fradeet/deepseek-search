export function retryDelay(header: string | null, attempt: number, now: number, random: number) {
  if (header !== null) {
    const value = /^\d+(?:\.\d+)?$/.test(header) ? Number(header) * 1000 : Date.parse(header) - now;
    if (Number.isFinite(value) && value >= 0) return value;
  }
  return Math.min(10000, 1000 * 2 ** attempt) * (0.5 + random * 0.5);
}
