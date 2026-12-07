import { scope, uid } from "./shared.js";

export const places = [
  { name: "tenths", value: 100, width: 10, height: 1, x: 0, color: "#256454" },
  {
    name: "hundredths",
    value: 10,
    width: 1,
    height: 1,
    x: 11,
    color: "#a64e32",
  },
  {
    name: "thousandths",
    value: 1,
    width: 1,
    height: 0.1,
    x: 13,
    color: "#365e87",
  },
];
export function validateCounts(values) {
  if (
    !Array.isArray(values) ||
    values.length !== 3 ||
    values.some((n) => !Number.isInteger(n) || n < 0 || n > 9)
  ) {
    throw new RangeError("Provide three integer block counts from 0 to 9.");
  }
  return [...values];
}
export const totalThousandths = (counts) =>
  counts.reduce((sum, n, i) => sum + n * places[i].value, 0);
export const formatDecimal = (units) => (units / 1000).toFixed(3);

export function mount(
  root,
  { target = 246, initialCounts = [1, 1, 1], disabled = false, onChange } = {},
) {
  if (!window.JXG)
    throw new Error("The local JSXGraph library could not be loaded.");
  if (!Number.isInteger(target) || target < 0 || target > 999)
    throw new RangeError(
      "Target must be an integer number of thousandths from 0 to 999.",
    );
  const initial = validateCounts(initialCounts);
  let counts = [...initial];
  const life = scope(root),
    id = uid("decimal-blocks");
  root.innerHTML = `<p><strong>Your challenge:</strong> Create a decimal model totaling ${formatDecimal(target)}. Use each column to show what its digit contributes.</p><p class="instructions">Use the plus and minus buttons to add or remove blocks. Each column holds up to nine. The area of a tenth block is ten times that of a hundredth; a hundredth is ten times a thousandth. Ten tenth blocks would make one whole.</p><div class="decimal-controls"></div><div id="${id}" class="decimal-board" role="img" aria-label="Decimal place-value blocks"></div><div class="controls"><button data-check class="primary">Check model</button><button data-reset>Reset</button></div><p class="feedback" role="status"></p>`;
  const controls = root.querySelector(".decimal-controls"),
    container = root.querySelector(".decimal-board"),
    feedback = root.querySelector(".feedback");
  const buttons = places.map((place, i) => {
    const group = document.createElement("div");
    group.className = "decimal-place";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", place.name);
    const title = document.createElement("h4");
    title.textContent = place.name;
    const row = document.createElement("div");
    row.className = "decimal-stepper";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", `Remove one ${place.name.slice(0, -1)}`);
    const output = document.createElement("output");
    output.setAttribute("aria-label", `Number of ${place.name}`);
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", `Add one ${place.name.slice(0, -1)}`);
    life.on(minus, "click", () => change(i, -1));
    life.on(plus, "click", () => change(i, 1));
    row.append(minus, output, plus);
    group.append(title, row);
    controls.append(group);
    return { minus, plus, output };
  });
  const board = JXG.JSXGraph.initBoard(id, {
    boundingbox: [-1, 2, 15, -17],
    keepaspectratio: true,
    axis: false,
    grid: false,
    showCopyright: false,
    showNavigation: false,
    pan: { enabled: false },
    zoom: { enabled: false },
    resize: { enabled: false },
    keyboard: { enabled: false },
  });
  const polygons = places.map((place, column) => {
    return Array.from({ length: 9 }, (_, row) => {
      const x = place.x,
        y = -row * 1.85;
      return board.create(
        "polygon",
        [
          [x, y],
          [x + place.width, y],
          [x + place.width, y - place.height],
          [x, y - place.height],
        ],
        {
          fixed: true,
          highlight: false,
          fillColor: place.color,
          fillOpacity: 0.22,
          vertices: { visible: false, fixed: true },
          borders: {
            fixed: true,
            highlight: false,
            strokeColor: place.color,
            strokeWidth: 1,
          },
          visible: () => row < counts[column],
          hasInnerPoints: false,
        },
      );
    });
  });
  function render(notify = false) {
    buttons.forEach(({ minus, plus, output }, i) => {
      minus.disabled = disabled || counts[i] === 0;
      plus.disabled = disabled || counts[i] === 9;
      output.value = String(counts[i]);
    });
    layout();
    container.setAttribute(
      "aria-label",
      `${counts[0]} tenths, ${counts[1]} hundredths, ${counts[2]} thousandths.`,
    );
    feedback.textContent = "";
    if (notify) onChange?.([...counts]);
  }
  function change(i, delta) {
    if (disabled) return;
    counts[i] = Math.max(0, Math.min(9, counts[i] + delta));
    render(true);
  }
  function restoreInput(values) {
    counts = validateCounts(values);
    render(true);
  }
  function reset() {
    restoreInput(initial);
  }
  life.on(root.querySelector("[data-reset]"), "click", reset);
  root.querySelector("[data-reset]").disabled = disabled;
  life.on(root.querySelector("[data-check]"), "click", () => {
    const total = totalThousandths(counts);
    const digits = [
      Math.floor(target / 100),
      Math.floor(target / 10) % 10,
      target % 10,
    ];
    if (total === target)
      feedback.textContent = `Yes. ${digits[0]} tenths, ${digits[1]} hundredths, and ${digits[2]} thousandths make ${formatDecimal(target)}.`;
    else {
      const i = counts.findIndex((n, j) => n !== digits[j]);
      feedback.textContent = `Your model shows ${formatDecimal(total)}, which is ${total < target ? "less" : "more"} than ${formatDecimal(target)}. Look at the ${places[i].name} digit: it tells you how many ${places[i].name} to use.`;
    }
  });
  function layout() {
    const rows = Math.max(3, ...counts);
    const heightUnits = 4 + (rows - 1) * 1.85;
    const width = container.clientWidth;
    const height = Math.min(520, Math.max(200, (width * heightUnits) / 16));
    container.style.height = `${height}px`;
    board.resizeContainer(width, height, true);
    const ySpan = Math.max(heightUnits, (16 * height) / width);
    const xSpan = (ySpan * width) / height;
    board.setBoundingBox([7 - xSpan / 2, 2, 7 + xSpan / 2, 2 - ySpan], false);
    board.update();
  }
  const resize = new ResizeObserver(layout);
  resize.observe(container);
  render();
  return {
    reset,
    restoreInput,
    getState: () => ({
      counts: [...counts],
      thousandths: totalThousandths(counts),
    }),
    destroy: () => {
      resize.disconnect();
      JXG.JSXGraph.freeBoard(board);
      life.destroy();
    },
  };
}
