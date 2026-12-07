import { mountWidget } from "../components/index.js";
import { scope, uid } from "../components/shared.js";
// Content is supplied separately; no sample or unfinished lesson is published.
export function mountLesson(root, lesson) {
  if (!lesson.steps?.length)
    throw new Error("A lesson requires at least one step.");
  for (const step of lesson.steps) {
    if (step.question && typeof step.validate !== "function")
      throw new Error("Each question requires a validation function.");
    if (step.answerType === "choice" && (!step.choices?.length || new Set(step.choices.map(c => String(c.value))).size !== step.choices.length))
      throw new Error("Choice questions require uniquely valued choices.");
  }
  const life = scope(root);
  let index = 0,
    widget = null;
  const answers = new Map();
  function render(focus = false) {
    widget?.destroy();
    widget = null;
    const step = lesson.steps[index];
    root.replaceChildren();
    const progress = document.createElement("p");
    progress.className = "lesson-progress";
    progress.textContent = `Step ${index + 1} of ${lesson.steps.length}`;
    root.append(progress);
    const bar = document.createElement("progress");
    bar.max = lesson.steps.length;
    bar.value = index + 1;
    bar.setAttribute("aria-label", "Lesson progress");
    root.append(bar);
    const title = document.createElement("h3");
    title.tabIndex = -1;
    title.textContent = step.title;
    root.append(title);
    const copy = document.createElement("p");
    copy.textContent = step.explanation || "";
    root.append(copy);
    if (step.widget) {
      // Widgets reset on revisit: a previous check cannot validate a fresh diagram.
      if (answers.has(index)) answers.set(index, { ...answers.get(index), correct: false, feedback: "The diagram has reset. Check your answer again before continuing." });
      const host = document.createElement("div");
      host.className = "widget";
      root.append(host);
      widget = mountWidget(host, step.widget.type, step.widget.options);
      const invalidate = (event) => {
        if (event.type === "keydown" && !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Enter", " "].includes(event.key)) return;
        if (answers.has(index)) answers.set(index, { ...answers.get(index), correct: false, feedback: "" });
        if (step.question) next.disabled = true;
        feedback.textContent = "";
      };
      for (const event of ["input", "pointerdown", "keydown", "click"]) host.addEventListener(event, invalidate, true);
    }
    const feedback = document.createElement("p");
    feedback.className = "feedback";
    feedback.setAttribute("role", "status");
    const nav = document.createElement("div");
    nav.className = "controls";
    const previous = document.createElement("button");
    previous.textContent = "Previous";
    previous.disabled = index === 0;
    previous.onclick = () => {
      index--;
      render(true);
    };
    const next = document.createElement("button");
    next.textContent = index === lesson.steps.length - 1 ? "Complete" : "Next";
    next.disabled = !!step.question && !answers.get(index)?.correct;
    if (step.question) {
      const form = document.createElement("form");
      form.className = "controls";
      let readAnswer;
      if (step.answerType === "choice") {
        const group = document.createElement("fieldset");
        group.className = "lesson-options";
        const legend = document.createElement("legend");
        legend.textContent = step.question;
        group.append(legend);
        const name = uid("choice");
        for (const choice of step.choices) {
          const label = document.createElement("label");
          const input = document.createElement("input");
          input.type = "radio"; input.name = name; input.value = choice.value; input.required = true;
          input.checked = answers.get(index)?.value === String(choice.value);
          label.append(input, document.createTextNode(choice.label)); group.append(label);
        }
        readAnswer = () => group.querySelector("input:checked")?.value;
        form.append(group);
      } else {
        const label = document.createElement("label");
        label.textContent = step.question;
        const input = document.createElement("input");
        input.id = uid("prediction"); input.required = true;
        input.type = step.answerType === "number" ? "number" : "text";
        if (input.type === "number") input.step = "any";
        input.value = answers.get(index)?.value ?? "";
        label.htmlFor = input.id; label.append(input); form.append(label);
        readAnswer = () => input.type === "number" ? input.valueAsNumber : input.value;
      }
      const check = document.createElement("button");
      check.textContent = "Check prediction";
      form.append(check);
      form.onsubmit = (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;
        const value = readAnswer();
        const result = step.validate(value, widget?.getState());
        answers.set(index, { value, ...result });
        feedback.textContent = result.feedback;
        next.disabled = !result.correct;
      };
      form.oninput = () => {
        next.disabled = true;
        answers.delete(index);
        feedback.textContent = "";
      };
      root.append(form);
    }
    next.onclick = () => {
      if (index < lesson.steps.length - 1) {
        index++;
        render(true);
      } else {
        feedback.textContent =
          lesson.completionMessage ||
          "You have completed this learning experience.";
        next.disabled = true;
      }
    };
    const restart = document.createElement("button");
    restart.textContent = "Restart";
    restart.onclick = reset;
    nav.append(previous, next, restart);
    root.append(feedback, nav);
    if (answers.has(index)) feedback.textContent = answers.get(index).feedback;
    if (focus) title.focus({ preventScroll: true });
  }
  function reset() {
    index = 0;
    answers.clear();
    render(true);
  }
  render();
  return {
    reset,
    destroy: () => {
      widget?.destroy();
      life.destroy();
    },
  };
}
