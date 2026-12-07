// Each constraint represents ax + by <= c in the first quadrant.
export const defaultConstraints = [[3, 1, 12], [1, 3, 15], [1, 1, 5.5]];
export function clip(polygon, [a, b, c], inside = true) {
  if (!polygon.length) return [];
  const sign = inside ? 1 : -1;
  const distance = p => sign * (a * p[0] + b * p[1] - c);
  const result = [];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i], q = polygon[(i + 1) % polygon.length];
    const dp = distance(p), dq = distance(q);
    if (dp <= 0) result.push([...p]);
    if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
      const t = dp / (dp - dq);
      result.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return result.filter((p, i) => i === 0 || Math.hypot(p[0] - result[i - 1][0], p[1] - result[i - 1][1]) > 1e-10);
}
export const area = polygon => Math.abs(polygon.reduce((sum, p, i) => {
  const q = polygon[(i + 1) % polygon.length]; return sum + p[0] * q[1] - p[1] * q[0];
}, 0)) / 2;
export function membership([x, y], constraints) {
  if (x < 0 || y < 0) return 0;
  return constraints.reduce((mask, [a, b, c], i) => a * x + b * y <= c ? mask | (1 << i) : mask, 0);
}
export function createRegions(constraints = defaultConstraints) {
  if (!Array.isArray(constraints) || constraints.length !== 3 || constraints.some(c =>
    !Array.isArray(c) || c.length !== 3 || c.some(n => !Number.isFinite(n) || n <= 0 || n > 100)))
    throw new RangeError("Supply three positive finite [a, b, c] constraints, with coefficients at most 100.");
  const lines = constraints.map(c => [...c]);
  const width = Math.max(...lines.map(([a, , c]) => c / a)), height = Math.max(...lines.map(([, b, c]) => c / b));
  if (width > 100 || height > 100 || Math.min(width, height) < 0.1) throw new RangeError("Keep diagram intercepts between 0.1 and 100 units.");
  const cells = [];
  for (let mask = 1; mask < 8; mask++) {
    let polygon = [[0, 0], [width, 0], [width, height], [0, height]];
    lines.forEach((line, i) => {polygon = clip(polygon, line, !!(mask & (1 << i)));});
    if (polygon.length < 3 || area(polygon) < 1e-9) continue;
    const center = [0, 1].map(axis => polygon.reduce((sum, p) => sum + p[axis], 0) / polygon.length);
    cells.push({mask, polygon, center});
  }
  const span = Math.max(width, height), margin = span * 0.12;
  return {constraints: lines, cells, bounds: [-margin, span + margin, span + margin, -margin]};
}
