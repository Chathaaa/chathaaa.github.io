// Cartesian geometry is independent of JSXGraph and the interaction controls.
export const close = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-7;
export const latticePoint = ([q, r]) => [q + r / 2, r * Math.sqrt(3) / 2];
export const latticeCoordinates = ([x, y]) => [x - y / Math.sqrt(3), 2 * y / Math.sqrt(3)];
export function reflect(point, line) {
  const [a, b] = line;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const length2 = dx * dx + dy * dy;
  if (!Number.isFinite(length2) || length2 < 1e-12) throw new RangeError("Reflection needs two distinct finite line points.");
  const t = ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / length2;
  return [2 * (a[0] + t * dx) - point[0], 2 * (a[1] + t * dy) - point[1]];
}
export const dilate = (point, center, factor) => point.map((x, i) => center[i] + factor * (x - center[i]));
export function nearest(point, nodes) {
  return nodes.reduce((best, node) =>
    Math.hypot(node.xy[0] - point[0], node.xy[1] - point[1]) <
    Math.hypot(best.xy[0] - point[0], best.xy[1] - point[1]) ? node : best);
}
function polygon(points) {
  if (!Array.isArray(points) || points.length < 3 || points.length > 8 ||
      points.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)))
    throw new RangeError("Supply 3–8 finite polygon vertices.");
  const area = points.reduce((sum, p, i) => {
    const n = points[(i + 1) % points.length];
    return sum + p[0] * n[1] - p[1] * n[0];
  }, 0);
  if (Math.abs(area) < 1e-8) throw new RangeError("The source polygon must have nonzero area.");
  if (points.some((p, i) => points.some((q, j) => i !== j && close(p, q))))
    throw new RangeError("Source vertices must be distinct.");
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const on = (a, b, p) => Math.abs(cross(a, b, p)) < 1e-9 &&
    p[0] >= Math.min(a[0], b[0]) - 1e-9 && p[0] <= Math.max(a[0], b[0]) + 1e-9 &&
    p[1] >= Math.min(a[1], b[1]) - 1e-9 && p[1] <= Math.max(a[1], b[1]) + 1e-9;
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
    if (j === i + 1 || i === 0 && j === points.length - 1) continue;
    const a = points[i], b = points[(i + 1) % points.length], c = points[j], d = points[(j + 1) % points.length];
    if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0 ||
        on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b))
      throw new RangeError("Source polygon edges must not cross.");
  }
  return points.map(p => [...p]);
}
function finish(model, source, initial, transform) {
  model.source = polygon(source);
  model.answer = model.source.map(transform);
  model.initial = initial.map(p => [...p]);
  if (initial.length !== source.length) throw new RangeError("Initial and source vertex counts must match.");
  for (const p of [...model.source, ...model.answer, ...model.initial]) {
    if (!p.every(Number.isFinite) || !close(p, nearest(p, model.nodes).xy))
      throw new RangeError("Source, initial, and transformed vertices must lie on the displayed grid. Adjust the grid or geometry.");
  }
  return model;
}
export function reflectionProblem({
  vertices = [[0, -2], [3, -2], [3, 0], [0, 0]],
  line = [[0, -1], [0, 1]],
  initial = vertices,
  extent = 5,
  gridAngle = 30,
  showLabels = false,
} = {}) {
  if (!Number.isInteger(extent) || extent < 3 || extent > 10) throw new RangeError("Grid extent must be an integer from 3 to 10.");
  if (![0, 30].includes(gridAngle)) throw new RangeError("Grid angle must be 0 or 30 degrees.");
  const angle = gridAngle * Math.PI / 180;
  const toGrid = coordinates => {
    const [x, y] = latticePoint(coordinates);
    return [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
  };
  if (!Array.isArray(line) || line.length !== 2 || line.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)))
    throw new RangeError("Supply two Cartesian points for the reflection line.");
  const nodes = [];
  for (let q = -2 * extent; q <= 2 * extent; q++)
    for (let r = -2 * extent; r <= 2 * extent; r++) {
      const xy = toGrid([q, r]);
      if (Math.abs(xy[0]) <= extent + 1e-9 && Math.abs(xy[1]) <= extent + 1e-9) nodes.push({ xy, coordinates: [q, r] });
    }
  return finish({ kind: "reflection", nodes, extent, gridAngle, showLabels, line: line.map(p => [...p]),
    bounds: [-extent - 0.7, extent + 0.7, extent + 0.7, -extent - 0.7] },
    vertices.map(toGrid), initial.map(toGrid), p => reflect(p, line));
}
export function dilationProblem({
  vertices = [[2, 3], [3, 7], [2.5, 11]],
  initial = vertices,
  center = [0, 0], factor = 2, rings = 8, spokes = 12, ringStep = 1,
  radialSubdivisions = 2, angularSubdivisions = 2,
} = {}) {
  if (![1, 2].includes(radialSubdivisions) || ![1, 2].includes(angularSubdivisions))
    throw new RangeError("Polar subdivisions must be 1 or 2.");
  if (!Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite) ||
      !Number.isFinite(factor) || factor === 0 || !Number.isInteger(rings) || rings < 2 || rings > 12 ||
      !Number.isInteger(spokes) || spokes < 4 || spokes > 36 || !Number.isFinite(ringStep) || ringStep <= 0)
    throw new RangeError("Use a finite center, nonzero factor, 2–12 rings, 4–36 spokes, and a positive ring step.");
  const polar = ([ring, spoke]) => [center[0] + ring * ringStep * Math.cos(2 * Math.PI * spoke / spokes),
    center[1] + ring * ringStep * Math.sin(2 * Math.PI * spoke / spokes)];
  const nodes = [{ xy: [...center], coordinates: [0, 0] }];
  for (let r = 1; r <= rings * radialSubdivisions; r++)
    for (let s = 0; s < spokes * angularSubdivisions; s++) {
      const coordinates = [r / radialSubdivisions, s / angularSubdivisions];
      nodes.push({ xy: polar(coordinates), coordinates });
    }
  const snap = point => {
    const x = point[0] - center[0], y = point[1] - center[1];
    const r = Math.min(rings, Math.round(Math.hypot(x, y) / ringStep * radialSubdivisions) / radialSubdivisions);
    const total = spokes * angularSubdivisions;
    const s = ((Math.round(Math.atan2(y, x) / (2 * Math.PI) * total) % total) + total) % total;
    return polar([r, s / angularSubdivisions]);
  };
  const extent = rings * ringStep + ringStep * 0.7;
  return finish({ kind: "dilation", nodes, center: [...center], factor, rings, spokes, ringStep, radialSubdivisions, angularSubdivisions, snap,
    bounds: [center[0] - extent, center[1] + extent, center[0] + extent, center[1] - extent] },
    vertices.map(polar), initial.map(polar), p => dilate(p, center, factor));
}
