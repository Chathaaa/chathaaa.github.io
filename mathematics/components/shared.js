let nextId = 0;
export const uid = (prefix = "math") => `${prefix}-${++nextId}`;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function scope(root) {
  const controller = new AbortController();
  return {
    on: (node, event, fn) =>
      node.addEventListener(event, fn, { signal: controller.signal }),
    destroy: () => {
      controller.abort();
      root.replaceChildren();
    },
  };
}
export function svgElement(tag, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}
export function localPoint(svg, event) {
  const p = new DOMPoint(event.clientX, event.clientY);
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
export function moveBead(
  positions,
  index,
  target,
  min = 30,
  max = 570,
  gap = 32,
) {
  const out = [...positions];
  out[index] = clamp(
    target,
    min + index * gap,
    max - (out.length - 1 - index) * gap,
  );
  for (let i = index - 1; i >= 0; i--)
    out[i] = Math.min(out[i], out[i + 1] - gap);
  for (let i = index + 1; i < out.length; i++)
    out[i] = Math.max(out[i], out[i - 1] + gap);
  return out;
}
