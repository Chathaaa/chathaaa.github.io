import { scope, svgElement } from "./shared.js";
import { cubeFaces, project } from "./cube-geometry.js";
export function mount(root, { duration = 6000 } = {}) {
  const life = scope(root);
  let fold = 0,
    raf = 0,
    last = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  root.innerHTML =
    '<p><strong>Explore:</strong> Before folding, predict which face will be opposite A. Track the letters as the net closes.</p><p class="instructions">Move the slider to fold the faces along their shared edges. Each face stays the same size. Play is optional; nothing moves automatically.</p><div class="stage cube-stage"></div><div class="controls"><label class="range-control">Fold <input aria-label="Fold cube" type="range" min="0" max="100" value="0"><output>0%</output></label><button data-play>Play</button><button data-reset>Reset</button><button data-explain>Reveal relationship</button></div><p class="feedback" role="status"></p>';
  const svg = svgElement("svg", {
    viewBox: "0 0 600 400",
    role: "img",
    "aria-label": "Six labeled square faces folding into a cube",
  });
  root.querySelector(".stage").append(svg);
  const range = root.querySelector("input"),
    output = root.querySelector("output"),
    play = root.querySelector("[data-play]");
  const colors = [
    "#d9e8dd",
    "#b9d5c5",
    "#e7c7b6",
    "#c2d7e0",
    "#e9ddb8",
    "#b5c4d5",
  ];
  function paint() {
    svg.replaceChildren();
    const faces = cubeFaces(fold)
      .map((face, i) => ({ i, points: face.map(project) }))
      .sort(
        (a, b) =>
          a.points.reduce((s, p) => s + p[2], 0) -
          b.points.reduce((s, p) => s + p[2], 0),
      );
    for (const { i, points } of faces) {
      svg.append(
        svgElement("polygon", {
          points: points.map((p) => p.slice(0, 2).join(",")).join(" "),
          fill: colors[i],
          stroke: "#38584a",
          "stroke-width": 1.8,
          "stroke-linejoin": "round",
        }),
      );
      const center = points.reduce(
        (s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4],
        [0, 0],
      );
      const text = svgElement("text", {
        x: center[0],
        y: center[1] + 5,
        "text-anchor": "middle",
        fill: "#203d30",
        "font-size": 18,
      });
      text.textContent = "ABCDEF"[i];
      svg.append(text);
    }
    range.value = Math.round(fold * 100);
    output.textContent = `${Math.round(fold * 100)}%`;
    svg.setAttribute(
      "aria-label",
      `Cube net ${Math.round(fold * 100)} percent folded. A is the base; F closes opposite A.`,
    );
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    play.textContent = "Play";
    play.setAttribute("aria-pressed", "false");
  }
  function step(time) {
    if (last)
      fold = Math.min(1, fold + (time - last) / Math.max(1000, duration));
    last = time;
    paint();
    if (fold < 1) raf = requestAnimationFrame(step);
    else stop();
  }
  life.on(play, "click", () => {
    if (raf) {
      stop();
      return;
    }
    if (fold === 1) fold = 0;
    play.textContent = "Pause";
    play.setAttribute("aria-pressed", "true");
    raf = requestAnimationFrame(step);
  });
  life.on(range, "input", () => {
    stop();
    fold = Number(range.value) / 100;
    paint();
  });
  function reset() {
    stop();
    fold = 0;
    root.querySelector(".feedback").textContent = "";
    paint();
  }
  life.on(root.querySelector("[data-reset]"), "click", reset);
  life.on(
    root.querySelector("[data-explain]"),
    "click",
    () =>
      (root.querySelector(".feedback").textContent =
        "F is opposite A. B meets C across the cube, and D is opposite E. Six congruent squares enclose the solid; none stretches during the fold."),
  );
  life.on(document, "visibilitychange", () => {
    if (document.hidden) stop();
  });
  life.on(reduced, "change", stop);
  reset();
  return {
    reset,
    getState: () => ({ fold, playing: !!raf }),
    destroy: () => {
      stop();
      life.destroy();
    },
  };
}
