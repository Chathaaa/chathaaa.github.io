
const data = window.portfolioData || {};
const person = data.person || {};
const seo = data.seo || {};

const projects = Array.isArray(data.projects)
  ? data.projects.filter((project) => project.published !== false)
  : [];

const projectGrid = document.getElementById("project-grid");

function setText(id, value) {
  const element = document.getElementById(id);

  if (element && value) {
    element.textContent = value;
  }
}

function setAttribute(id, attribute, value) {
  const element = document.getElementById(id);

  if (element && value) {
    element.setAttribute(attribute, value);
  }
}

function renderMeta() {
  document.title = seo.siteTitle || document.title;

  setAttribute("meta-description", "content", seo.description);
  setAttribute("meta-og-title", "content", seo.siteTitle);
  setAttribute("meta-og-description", "content", seo.description);
  setAttribute("meta-og-url", "content", seo.siteUrl);
  setAttribute("meta-og-image", "content", seo.previewImage);

  setAttribute("meta-twitter-title", "content", seo.siteTitle);
  setAttribute("meta-twitter-description", "content", seo.description);
  setAttribute("meta-twitter-image", "content", seo.previewImage);

  setAttribute("meta-canonical", "href", seo.siteUrl);
}

function renderProfile() {
  setText("logo-text", person.name);
  setText("hero-eyebrow", person.roleLabel);
  setText("hero-title", person.headline);
  setText("hero-copy", person.heroCopy);
  setText("about-copy", person.about);
  setText("contact-headline", person.contactHeadline);
  setText("contact-copy", person.contactCopy);
  setText("footer-name", person.name);

  const emailLink = document.getElementById("contact-email-link");

  if (emailLink && person.email) {
    emailLink.textContent = person.email;
    emailLink.href = `mailto:${person.email}`;
  }

  const socialLinksEl = document.getElementById("social-links");

  if (socialLinksEl && Array.isArray(person.socialLinks)) {
    socialLinksEl.innerHTML = "";

    person.socialLinks.forEach((item) => {
      if (!item.url) {
        return;
      }

      const link = document.createElement("a");

      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = item.label;

      socialLinksEl.appendChild(link);
    });
  }
}

function addProjectLink(container, label, url) {
  if (!url) {
    return;
  }

  const link = document.createElement("a");

  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = label;

  container.appendChild(link);
}

function renderProjects() {
  if (!projectGrid) {
    return;
  }

  projectGrid.innerHTML = "";

  if (!projects.length) {
    const empty = document.createElement("p");

    empty.className = "empty-state";
    empty.textContent = "No projects to display.";

    projectGrid.appendChild(empty);
    return;
  }

  projects.forEach((project) => {
    const card = document.createElement("article");

    card.className = "project-card";

    // Project title
    const title = document.createElement("h3");

    if (project.liveUrl) {
      const titleLink = document.createElement("a");

      titleLink.className = "project-title-link";
      titleLink.href = project.liveUrl;
      titleLink.target = "_blank";
      titleLink.rel = "noopener noreferrer";
      titleLink.textContent = project.title;

      title.appendChild(titleLink);
    } else {
      title.textContent = project.title;
    }

    card.appendChild(title);

    // Project role
    if (project.role) {
      const role = document.createElement("p");

      role.className = "project-role";
      role.textContent = project.role;

      card.appendChild(role);
    }

    // Optional project status
    if (project.statusNote) {
      const status = document.createElement("p");

      status.className = "project-status";
      status.textContent = project.statusNote;

      card.appendChild(status);
    }

    // Optional project screenshot
    if (project.image) {
      const image = document.createElement("img");

      image.className = "project-image";
      image.src = project.image;
      image.alt = project.imageAlt || `${project.title} screenshot`;
      image.loading = "lazy";

      card.appendChild(image);
    }

    // Project description
    const summary = document.createElement("p");

    summary.className = "project-summary";
    summary.textContent = project.summary;

    card.appendChild(summary);

    // Project highlights
    if (
      Array.isArray(project.highlights) &&
      project.highlights.length
    ) {
      const highlights = document.createElement("ul");

      highlights.className = "project-highlights";

      project.highlights.forEach((point) => {
        const item = document.createElement("li");

        item.textContent = point;

        highlights.appendChild(item);
      });

      card.appendChild(highlights);
    } else if (project.keyFocus) {
      const focus = document.createElement("p");
      const label = document.createElement("span");

      focus.className = "project-focus";
      label.className = "project-focus-label";
      label.textContent = "Key focus:";

      focus.appendChild(label);
      focus.append(` ${project.keyFocus}`);

      card.appendChild(focus);
    }

    // Project tags
    if (Array.isArray(project.tags) && project.tags.length) {
      const tags = document.createElement("div");

      tags.className = "tags";

      project.tags.forEach((tagLabel) => {
        const tag = document.createElement("span");

        tag.className = "tag";
        tag.textContent = tagLabel;

        tags.appendChild(tag);
      });

      card.appendChild(tags);
    }

    // Project links
    if (project.liveUrl || project.repoUrl) {
      const links = document.createElement("div");

      links.className = "project-links";

      addProjectLink(links, "View project", project.liveUrl);
      addProjectLink(links, "View code", project.repoUrl);

      card.appendChild(links);
    }

    projectGrid.appendChild(card);
  });
}

renderMeta();
renderProfile();
renderProjects();

setText("year", String(new Date().getFullYear()));
