/**
 * Reduce una serie de lecturas a un máximo de puntos promediando por intervalo (para que la gráfica sea ligera
 * cuando el backend devuelve cientos de lecturas). Conserva el orden; cada punto toma la hora del centro de su intervalo.
 */
export function downsample<T extends { levelPct: number; liters: number }>(items: T[], maxPoints = 120): T[] {
  if (maxPoints < 1 || items.length <= maxPoints) return items;
  const size = Math.ceil(items.length / maxPoints);
  const out: T[] = [];
  for (let start = 0; start < items.length; start += size) {
    const bucket = items.slice(start, start + size);
    const middle = bucket[Math.floor(bucket.length / 2)];
    out.push({
      ...middle,
      levelPct: bucket.reduce((sum, item) => sum + item.levelPct, 0) / bucket.length,
      liters: Math.round(bucket.reduce((sum, item) => sum + item.liters, 0) / bucket.length),
    });
  }
  return out;
}
