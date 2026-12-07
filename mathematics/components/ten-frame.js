import { scope } from "./shared.js";

export function validateInput(values) {
  if (!Array.isArray(values) || values.length !== 20 || values.some(v => v !== 0 && v !== 1 && v !== false && v !== true))
    throw new RangeError("Provide twenty binary cell values in top-frame, then bottom-frame row order.");
  return values.map(Number);
}
export function checkComposition(values, target) {
  const cells = validateInput(values);
  const top = cells.slice(0, 10).reduce((a, b) => a + b, 0);
  const bottom = cells.slice(10).reduce((a, b) => a + b, 0);
  return {top, bottom, total: top + bottom, correct: top === 10 && bottom === target - 10};
}
export function mount(root, { target = 14, initialValues = Array(20).fill(0), disabled = false, onChange } = {}) {
  if (!Number.isInteger(target) || target < 10 || target > 20) throw new RangeError("The ten-and-more target must be an integer from 10 to 20.");
  const initial = validateInput(initialValues), life = scope(root);
  let selected = [...initial];
  root.innerHTML = `<p><strong>Your challenge:</strong> Show ${target} dots as ten and some more. Fill the top frame with ten, then show the rest in the bottom frame.</p><p class="instructions">Click or tap any box to add a red dot; select it again to remove the dot. With a keyboard, use Tab to reach a box and Space or Enter to toggle it. Arrow keys move between boxes.</p><div class="double-ten-frame"></div><div class="controls"><button data-check class="primary">Check answer</button><button data-reset>Reset</button></div><p class="feedback" role="status"></p>`;
  const container = root.querySelector(".double-ten-frame"), feedback = root.querySelector(".feedback");
  const buttons = [];
  for (let frame = 0; frame < 2; frame++) {
    const grid = document.createElement("div"); grid.className = "ten-frame"; grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", `${frame === 0 ? "Top" : "Bottom"} ten-frame: two rows of five`);
    container.append(grid);
    for (let cell = 0; cell < 10; cell++) {
      const index = frame * 10 + cell, button = document.createElement("button");
      button.type = "button"; button.disabled = disabled;
      life.on(button, "click", () => {
        if (disabled) return;
        selected[index] = 1 - selected[index]; feedback.textContent = ""; paint(); onChange?.([...selected]);
      });
      life.on(button, "keydown", event => {
        const offset = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5}[event.key];
        if (!offset) return;
        event.preventDefault();
        const next = index + offset;
        if (next >= 0 && next < 20 && (Math.abs(offset) === 5 || Math.floor(next / 5) === Math.floor(index / 5))) buttons[next].focus();
      });
      buttons.push(button); grid.append(button);
    }
  }
  function paint() {
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(!!selected[i]));
      button.setAttribute("aria-label", `${i < 10 ? "Top" : "Bottom"} frame, row ${Math.floor(i % 10 / 5) + 1}, column ${i % 5 + 1}: ${selected[i] ? "dot" : "empty"}`);
    });
  }
  function restoreInput(values) { selected = validateInput(values); feedback.textContent = ""; paint(); onChange?.([...selected]); }
  function reset() { restoreInput(initial); }
  function check() {
    const {top, bottom, total, correct} = checkComposition(selected, target);
    feedback.textContent = correct ? `Exactly. Ten and ${target - 10} more make ${target}. The full frame shows the group of ten.`
      : total !== target ? `You have ${total} dots. Show ${target} altogether, with ten in the top frame.`
      : `You have ${target} dots, but the top frame has ${top} and the bottom has ${bottom}. Rearrange them to show ten in the top frame and ${target - 10} more below.`;
    return correct;
  }
  life.on(root.querySelector("[data-check]"), "click", check);
  life.on(root.querySelector("[data-reset]"), "click", reset); root.querySelector("[data-reset]").disabled = disabled;
  paint();
  return {reset, check, restoreInput, getState: () => ({selected: [...selected]}), destroy: life.destroy};
}
