import { scope, uid, moveBead, clamp } from "./shared.js";

export const defaultPositions = () =>
  Array.from({ length: 10 }, (_, i) => 11 + i);
export function validatePositions(values) {
  if (
    !Array.isArray(values) ||
    values.length !== 10 ||
    values.some(
      (x, i) =>
        !Number.isInteger(x) ||
        x < 0 ||
        x > 20 ||
        (i > 0 && x <= values[i - 1]),
    )
  ) {
    throw new RangeError(
      "Rack state must contain ten increasing integer positions between 0 and 20.",
    );
  }
  return [...values];
}
export function slideBead(positions, index, x) {
  return moveBead(positions, index, Math.round(x), 0, 20, 1);
}

export function mount(
  root,
  {
    target = 7,
    initialPositions = defaultPositions(),
    disabled = false,
    onChange,
  } = {},
) {
  if (!window.JXG)
    throw new Error("The local JSXGraph library could not be loaded.");
  target = clamp(Math.round(target), 0, 10);
  const initial = validatePositions(initialPositions);
  let positions = [...initial],
    syncing = false,
    multiTouch = false;
  const life = scope(root),
    gestures = new AbortController(),
    pointers = new Set();
  const id = uid("rack");
  root.innerHTML = `<p><strong>Your challenge:</strong> Slide ${target} beads all the way to the left. How can a group of five help you see the total?</p><p class="instructions">Drag one bead along the rail. Beads snap one space at a time, push their neighbors, and stay where you leave them. Use one finger on touchscreens. Keyboard: click a bead or use Tab to focus it, then use Left/Right for one space, Home/End for the limits. The group buttons arrange beads at the ends.</p><div id="${id}" class="stage rack-stage" aria-label="Ten-bead number rack"></div><div class="readout" aria-live="polite"></div><div class="controls"><button data-less>One fewer left</button><button data-more>One more left</button><button data-check class="primary">Check composition</button><button data-reset>Reset</button></div><p class="feedback" role="status"></p>`;
  const container = root.querySelector(".rack-stage");
  const feedback = root.querySelector(".feedback");
  const board = JXG.JSXGraph.initBoard(id, {
    boundingbox: [-1, 22 / 12, 21, -22 / 12],
    axis: false,
    grid: false,
    keepaspectratio: true,
    showCopyright: false,
    showNavigation: false,
    pan: { enabled: false },
    zoom: { enabled: false },
    resize: { enabled: false },
    keyboard: { enabled: false },
  });
  board.create(
    "segment",
    [
      [-1, 0],
      [21, 0],
    ],
    {
      fixed: true,
      highlight: false,
      strokeWidth: 5,
      strokeColor: "#63736c",
    },
  );
  const beads = positions.map((x, i) =>
    board.create("point", [x, 0], {
      name: "",
      size: container.clientWidth / 50,
      fillColor: i < 5 ? "#bc3232" : "#ffffff",
      fillOpacity: 1,
      strokeColor: i < 5 ? "#8f2525" : "#63736c",
      strokeWidth: 1.5,
      highlight: !disabled,
      highlightStrokeColor: "#173e6b",
      highlightStrokeWidth: 3,
      highlightFillColor: i < 5 ? "#d84949" : "#e2edf7",
      highlightFillOpacity: 1,
      tabindex: disabled ? -1 : 0,
      cssClass: "bead",
      highlightCssClass: "bead",
      fixed: disabled,
      showInfobox: false,
      snapToGrid: true,
      snapSizeX: 1,
      snapSizeY: 10,
      precision: { mouse: 4, touch: () => container.clientWidth / 50, pen: 4 },
    }),
  );
  function leftCount() {
    let count = 0;
    while (count < 10 && positions[count] === count) count++;
    return count;
  }
  function sync(notify = false) {
    if (syncing) return;
    syncing = true;
    beads.forEach((bead, i) => {
      bead.setPosition(JXG.COORDS_BY_USER, [positions[i], 0]);
      bead.rendNode.setAttribute("aria-valuenow", positions[i]);
      bead.rendNode.setAttribute(
        "aria-valuetext",
        `Position ${positions[i]} of 20`,
      );
    });
    board.update();
    syncing = false;
    const count = leftCount();
    root.querySelector(".readout").textContent =
      `${Math.min(count, 5)} + ${Math.max(0, count - 5)} = ${count} gathered at the left end`;
    root.querySelector("[data-less]").disabled = disabled || count === 0;
    root.querySelector("[data-more]").disabled = disabled || count === 10;
    if (notify) {
      feedback.textContent = "";
      onChange?.([...positions]);
    }
  }
  function move(index, x) {
    if (disabled || multiTouch || !Number.isFinite(x)) {
      sync();
      return;
    }
    positions = slideBead(positions, index, x);
    sync(true);
  }
  beads.forEach((bead, i) => {
    const node = bead.rendNode;
    node.classList.add("bead");
    node.setAttribute("tabindex", disabled ? "-1" : "0");
    node.setAttribute("role", "slider");
    node.setAttribute(
      "aria-label",
      `Bead ${i + 1}, ${i < 5 ? "red" : "white"} group of five`,
    );
    node.setAttribute("aria-valuemin", i);
    node.setAttribute("aria-valuemax", 11 + i);
    node.setAttribute("aria-disabled", String(disabled));
    bead.on("down", () => {
      // JSXGraph prevents the pointer event's default focus behavior.
      // Focus after its event handler finishes so arrows control this bead.
      if (!disabled) queueMicrotask(() => {
        if (node.isConnected && !multiTouch) node.focus({ preventScroll: true });
      });
    });
    bead.on("drag", () => move(i, bead.X()));
    life.on(node, "keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      move(
        i,
        e.key === "Home"
          ? i
          : e.key === "End"
            ? 11 + i
            : positions[i] + (e.key === "ArrowLeft" ? -1 : 1),
      );
    });
  });
  // Reject simultaneous gestures without changing JSXGraph's shared drag constants.
  container.addEventListener(
    "pointerdown",
    (e) => {
      pointers.add(e.pointerId);
      if (pointers.size > 1) multiTouch = true;
      if (multiTouch) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    { capture: true, signal: gestures.signal },
  );
  for (const event of ["pointerup", "pointercancel"])
    window.addEventListener(
      event,
      (e) => {
        pointers.delete(e.pointerId);
        if (pointers.size === 0) multiTouch = false;
      },
      { capture: true, signal: gestures.signal },
    );
  life.on(window, "blur", () => {
    pointers.clear();
    multiTouch = false;
    sync();
  });
  function arrange(n) {
    if (disabled) return;
    n = clamp(n, 0, 10);
    positions = positions.map((_, i) => (i < n ? i : 11 + i));
    sync(true);
  }
  function restoreInput(values) {
    positions = validatePositions(values);
    sync(true);
  }
  function reset() {
    restoreInput(initial);
  }
  life.on(root.querySelector("[data-less]"), "click", () =>
    arrange(leftCount() - 1),
  );
  life.on(root.querySelector("[data-more]"), "click", () =>
    arrange(leftCount() + 1),
  );
  life.on(root.querySelector("[data-reset]"), "click", reset);
  root.querySelector("[data-reset]").disabled = disabled;
  life.on(root.querySelector("[data-check]"), "click", () => {
    const count = leftCount();
    feedback.textContent =
      count === target
        ? `Yes. ${Math.min(target, 5)} and ${Math.max(0, target - 5)} make ${target}. The groups of five help you see the parts.`
        : `There are ${count} beads gathered at the left end. ${count < target ? "Slide the next beads fully left, closing any gaps" : "Slide some beads back to the right"} to make ${target}.`;
  });
  const resize = new ResizeObserver(() => {
    if (!container.clientWidth || !container.clientHeight) return;
    board.resizeContainer(container.clientWidth, container.clientHeight, true);
    const halfHeight = 11 * container.clientHeight / container.clientWidth;
    board.setBoundingBox([-1, halfHeight, 21, -halfHeight], false);
    beads.forEach((bead) =>
      bead.setAttribute({ size: container.clientWidth / 50 }),
    );
    sync();
  });
  resize.observe(container);
  sync();
  return {
    reset,
    restoreInput,
    getState: () => ({ count: leftCount(), positions: [...positions] }),
    destroy: () => {
      resize.disconnect();
      gestures.abort();
      JXG.JSXGraph.freeBoard(board);
      life.destroy();
    },
  };
}
