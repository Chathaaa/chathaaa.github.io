// Rigid rotations about shared hinges; all six faces remain unit squares.
export function rotateX([x, y, z], a, pivot = 0) {
  const dy = y - pivot;
  return [
    x,
    pivot + dy * Math.cos(a) - z * Math.sin(a),
    dy * Math.sin(a) + z * Math.cos(a),
  ];
}
export function rotateY([x, y, z], a, pivot = 0) {
  const dx = x - pivot;
  return [
    pivot + dx * Math.cos(a) + z * Math.sin(a),
    y,
    -dx * Math.sin(a) + z * Math.cos(a),
  ];
}
export function cubeFaces(t) {
  const a = (t * Math.PI) / 2;
  const square = (x, y) => [
    [x, y, 0],
    [x + 1, y, 0],
    [x + 1, y + 1, 0],
    [x, y + 1, 0],
  ];
  return [
    square(-0.5, -0.5),
    square(0.5, -0.5).map((p) => rotateY(p, -a, 0.5)),
    square(-1.5, -0.5).map((p) => rotateY(p, a, -0.5)),
    square(-0.5, 0.5).map((p) => rotateX(p, a, 0.5)),
    square(-0.5, -1.5).map((p) => rotateX(p, -a, -0.5)),
    square(-0.5, 1.5).map((p) => rotateX(rotateX(p, a, 1.5), a, 0.5)),
  ];
}
export function project([x, y, z]) {
  const yaw = 0.48,
    elevation = 0.95;
  const horizontal = x * Math.cos(yaw) - y * Math.sin(yaw),
    away = x * Math.sin(yaw) + y * Math.cos(yaw);
  return [
    300 + horizontal * 85,
    245 - (away * Math.sin(elevation) + z * Math.cos(elevation)) * 85,
    z * Math.sin(elevation) - away * Math.cos(elevation),
  ];
}
