
import {
  collections,
  settings,
  distribution,
  lessons,
} from "./config.js";

import { mountWidget } from "./components/index.js";
import { mountLesson } from "./lessons/player.js";

const instances = [];

const collectionsContainer =
  document.getElementById("collections");

function text(tag, value, className) {
  const el = document.createElement(tag);

  el.textContent = value;

  if (className) {
    el.className = className;
  }

  return el;
}

function renderCollection(collection) {
  const section = document.createElement("section");

  section.id = collection.id;
  section.className = "collection";

  // Collection heading and introduction

  section.append(text("h2", collection.title));

  if (collection.intro) {
    section.append(
      text("p", collection.intro, "collection-intro")
    );
  }

  // Attach the collection before mounting JSXGraph widgets.

  collectionsContainer.append(section);

  // Interactive demonstrations

  const demoLinks = document.createElement("nav");
  demoLinks.className = "demo-links";
  demoLinks.setAttribute("aria-label", `${collection.title} demonstrations`);
  for (const demo of collection.demos || []) {
    const link = text("a", demo.title);
    link.href = `#${demo.id || `${collection.id}-${demo.type}`}`;
    demoLinks.append(link);
  }
  if (demoLinks.children.length) section.append(demoLinks);

  for (const demo of collection.demos || []) {
    const article = document.createElement("article");

    article.className = "demo";
    article.id = demo.id || `${collection.id}-${demo.type}`;

    const header = document.createElement("div");

    header.className = "demo-header";
    header.append(text("h3", demo.title));
    if (demo.challenge) header.append(text("p", demo.challenge));
    if (demo.instructions) header.append(text("p", demo.instructions, "instructions"));

    const host = document.createElement("div");

    host.className = "widget";
    host.dataset.widget = demo.type;

    article.append(header, host);
    section.append(article);

    const notes = document.createElement("details");
    notes.className = "demo-notes";
    notes.append(text("summary", "About this demonstration"));
    for (const [key, label] of [["idea", "Mathematical idea"], ["designNotes", "Design notes"], ["contribution", "Professional contribution"]]) {
      if (!demo[key]) continue;
      notes.append(text("h4", label), text("p", demo[key]));
    }
    if (settings.showDistribution && demo.distribution) {
      notes.append(text("p", `${demo.distribution.label}: ${demo.distribution.books} curriculum books containing the professional question. This is not a student or widget usage count.`));
    }
    if (notes.children.length > 1) {
      notes.append(text("p", "This standalone demonstration uses independently written code and an original example; it is not the professional implementation.", "disclosure"));
      article.append(notes);
    }

    try {
      const instance = mountWidget(
        host,
        demo.type,
        demo.options
      );

      instances.push(instance);
    } catch (error) {
      host.replaceChildren(
        text(
          "p",
          "This demonstration could not load. Please refresh the page.",
          "error"
        )
      );

      console.error(error);
    }
  }

  // Supporting information about the professional work

  const dl = document.createElement("dl");

  dl.className = "case-study";

  const fields = [
    ["objective", "What students practice"],
    ["challenge", "The challenge"],
    ["decisions", "How the interactions work"],
    ["contribution", "My role"],
    ["impact", "How the tools were reused"],
  ];

  for (const [key, label] of fields) {
    if (!collection[key]) {
      continue;
    }

    const group = document.createElement("div");

    group.append(
      text("dt", label),
      text("dd", collection[key])
    );

    dl.append(group);
  }

  if (dl.children.length || collection.examples) {
    const details = document.createElement("details");

    details.className = "collection-details";

    // Keep the background visible for collections that do not
    // have interactive demonstrations yet.

    if (!collection.demos?.length) {
      details.open = true;
    }

    const summary = text(
      "summary",
      "About my work on these tools"
    );

    details.append(summary);

    if (dl.children.length) {
      details.append(dl);
    }

    if (collection.examples) {
      details.append(
        text(
          "p",
          `Examples from my work: ${collection.examples}`,
          "examples"
        )
      );
    }

    section.append(details);
  }
  const back = text("a", "Back to collections", "collection-back");
  back.href = "#collection-navigation";
  section.append(back);
}

// Render mathematics collections

for (const collection of collections) {
  renderCollection(collection);
}

// Optional approved distribution metrics

if (settings.showDistribution && distribution.length) {
  const aside = document.createElement("aside");

  aside.className = "disclosure distribution";

  aside.append(
    text(
      "p",
      "These counts show how many curriculum books include each featured question. They do not measure student usage or all uses of the underlying widgets."
    )
  );

  for (const entry of distribution) {
    aside.append(
      text(
        "p",
        `${entry.label}: ${entry.books} curriculum books.`
      )
    );
  }

  document
    .querySelector(".background-note")
    .append(aside);
}

// Render published original lessons

const publishedLessons = lessons.filter(
  (lesson) => lesson.published === true
);

if (publishedLessons.length) {
  const lessonsSection =
    document.getElementById("original-lessons");

  const lessonList =
    document.getElementById("lesson-list");

  lessonsSection.hidden = false;

  for (const lesson of publishedLessons) {
    const article = document.createElement("article");

    article.className = "lesson";

    article.append(text("h3", lesson.title));

    const host = document.createElement("div");

    host.className = "lesson-host";

    article.append(host);
    lessonList.append(article);

    try {
      instances.push(mountLesson(host, lesson));
    } catch (error) {
      host.replaceChildren(
        text(
          "p",
          "This lesson could not load. Please refresh the page.",
          "error"
        )
      );

      console.error(error);
    }
  }
}

// Clean up widget instances when leaving the page.

window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    instances.forEach((instance) => {
      instance?.destroy?.();
    });
  }
});
