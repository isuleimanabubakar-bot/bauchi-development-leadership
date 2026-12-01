function localizedText(record, field) {
  if (!record) return "";

  const language = window.getLanguage?.() || "en";
  const translatedField = language === "ha"
    ? `${field}Ha`
    : `${field}En`;

  return record[translatedField] || record[field] || "";
}

async function loadProjectsGallery() {
  const container = document.getElementById("projects-gallery-grid");
  if (!container) return;

  try {
    const response = await fetch("/data/projects-gallery.json");
    if (!response.ok) throw new Error("Could not load project photographs.");

    const data = await response.json();
    const localResponse = await fetch("/data/projects-gallery-local.json");
    const localFiles = localResponse.ok
      ? new Set(await localResponse.json())
      : new Set();

    container.replaceChildren();

    if (!Array.isArray(data.images) || data.images.length === 0) {
      container.textContent = t("noProjects");
      return;
    }

    const images = data.images.filter((item) => {
      if (!item || typeof item.src !== "string") return false;

      try {
        const url = new URL(item.src);
        return url.protocol === "https:" &&
          url.hostname === "kauranbauchi.com" &&
          url.pathname.startsWith("/images/project/");
      } catch {
        return false;
      }
    });

    const batchSize = 12;
    let displayed = 0;

    const loadButton = document.createElement("button");
    loadButton.type = "button";
    loadButton.className = "primary-link gallery-load-more";
    loadButton.textContent = t("loadMorePhotos");

    function showNextBatch() {
      const fragment = document.createDocumentFragment();
      const nextImages = images.slice(displayed, displayed + batchSize);

      nextImages.forEach((item, index) => {
        const image = document.createElement("img");
        const originalName = new URL(item.src).pathname.split("/").pop();
        const baseName = originalName.replace(/\.[^.]+$/, "");
        const localName = baseName + ".webp";

        image.src = localFiles.has(localName)
          ? "/images/projects-webp/" + localName
          : item.src;
        image.alt = item.alt || t("projectImageAlt");
        image.loading = "lazy";
        image.decoding = "async";
        image.width = 480;
        image.height = 300;
        image.onerror = () => image.remove();
        fragment.appendChild(image);
      });

      container.insertBefore(fragment, loadButton);
      displayed += nextImages.length;

      if (displayed >= images.length) {
        loadButton.remove();
      } else {
        loadButton.textContent =
          t("loadMorePhotos") + " (" + (images.length - displayed) + " " + t("remaining") + ")";
      }
    }

    container.appendChild(loadButton);
    loadButton.addEventListener("click", showNextBatch);
    showNextBatch();

    const note = document.createElement("p");
    note.className = "gallery-source-note";
    note.textContent =
      t("projectSourceNote");

    const sourceLink = document.createElement("a");
    sourceLink.href = "https://kauranbauchi.com/key_project.php";
    sourceLink.target = "_blank";
    sourceLink.rel = "noopener noreferrer";
    sourceLink.textContent = t("viewOriginalSource");

    note.append(" ", sourceLink);
    container.appendChild(note);
  } catch (error) {
    container.textContent = t("loadProjectsError");
    console.error(error);
  }
}

async function loadArchiveYears() {
  const container = document.getElementById("archive-years");
  if (!container) return;

  try {
    const response = await fetch("/api/government");
    if (!response.ok) throw new Error("Could not load archive years.");

    const data = await response.json();
    container.replaceChildren();

    if (!Array.isArray(data.years) || data.years.length === 0) {
      container.textContent = t("noArchive");
      return;
    }

    data.years.forEach((year) => {
      const card = document.createElement("article");
      card.className = "info-card";

      const heading = document.createElement("h3");
      heading.textContent = year;

      const button = document.createElement("button");
      button.type = "button";
      button.textContent = t("viewActivities");
      button.setAttribute("aria-expanded", "false");

      const archiveContent = document.createElement("div");
      archiveContent.className = "archive-content";
      archiveContent.hidden = true;

      let loaded = false;

      button.addEventListener("click", async () => {
        if (!archiveContent.hidden) {
          archiveContent.hidden = true;
          button.textContent = t("viewActivities");
          button.setAttribute("aria-expanded", "false");
          return;
        }

        archiveContent.hidden = false;
        button.textContent = t("hideActivities");
        button.setAttribute("aria-expanded", "true");

        if (loaded) return;

        archiveContent.textContent = t("loadingYearRecords") + " " + year + " " + t("records") + "...";

        try {
          const result = await fetch("/api/government/" + year);
          if (!result.ok) throw new Error("Could not load this year's records.");

          const archive = await result.json();
          archiveContent.replaceChildren();

          const title = document.createElement("h3");
          title.textContent = localizedText(archive, "title") || t("governmentActivities") + " — " + year;
          archiveContent.appendChild(title);

          if (!Array.isArray(archive.entries) || archive.entries.length === 0) {
            const empty = document.createElement("p");
            empty.textContent = t("noActivitiesForYear") + " " + year + " " + t("yet");
            archiveContent.appendChild(empty);
          } else {
            archive.entries.forEach((entry) => {
              const item = document.createElement("article");
              item.className = "info-card";

              const itemTitle = document.createElement("h4");
              itemTitle.textContent = localizedText(entry, "title") || t("governmentActivity");

              const description = document.createElement("p");
              description.textContent = localizedText(entry, "description") || "";

              item.append(itemTitle, description);
              archiveContent.appendChild(item);
            });
          }

          loaded = true;
        } catch (error) {
          archiveContent.textContent = t("loadError");
          console.error(error);
        }
      });

      card.append(heading, button, archiveContent);
      container.appendChild(card);
    });
  } catch (error) {
    container.textContent = t("loadError");
    console.error(error);
  }
}


async function loadGovernmentCategories() {
  const categories = {
    "Government Activities": "government-activities-list",
    "Development Projects": "development-projects-list",
    "Public Programmes": "public-programmes-list"
  };

  const containers = {};

  for (const [category, id] of Object.entries(categories)) {
    containers[category] = document.getElementById(id);
    if (!containers[category]) return;
    containers[category].replaceChildren();

    const toggle = document.getElementById(id.replace("-list", "-toggle"));
    containers[category].hidden = true;

    if (toggle) {
      toggle.onclick = () => {
        const opening = containers[category].hidden;
        containers[category].hidden = !opening;
        toggle.setAttribute("aria-expanded", String(opening));
        const label = toggle.querySelector(".toggle-label");
        if (label) label.textContent = opening ? t("hideRecords") : t("viewRecords");
      };
    }
  }

  try {
    const response = await fetch("/api/government");
    if (!response.ok) throw new Error("Could not load government years.");

    const data = await response.json();
    if (!Array.isArray(data.years)) {
      throw new Error("Invalid government archive years.");
    }

    const archives = await Promise.all(
      data.years.map(async (year) => {
        const result = await fetch("/api/government/" + year);
        if (!result.ok) throw new Error("Could not load " + year);
        return { year, archive: await result.json() };
      })
    );

    const totals = {
      "Government Activities": 0,
      "Development Projects": 0,
      "Public Programmes": 0
    };

    archives.forEach(({ year, archive }) => {
      if (!Array.isArray(archive.entries)) return;

      archive.entries.forEach((entry) => {
        const category = entry.category;
        const container = containers[category];

        if (!container) return;

        const item = document.createElement("article");
        item.className = "info-card";

        const heading = document.createElement("h4");
        heading.textContent = localizedText(entry, "title") || t("governmentRecord");

        const description = document.createElement("p");
        description.textContent = localizedText(entry, "description") || "";

        const yearLabel = document.createElement("small");
        yearLabel.textContent = t("yearLabel") + ": " + year;

        item.append(heading, description, yearLabel);
        container.appendChild(item);
        totals[category]++;
      });
    });

    for (const [category, container] of Object.entries(containers)) {
      if (totals[category] === 0) {
        container.textContent = t("noRecords");
      }
    }
  } catch (error) {
    console.error(error);

    Object.values(containers).forEach((container) => {
      container.textContent = t("loadError");
    });
  }
}

async function loadPolicies() {
  const container = document.getElementById("policy-list");
  if (!container) return;

  try {
    const response = await fetch("/api/policies");
    if (!response.ok) throw new Error("Could not load policy records.");

    const data = await response.json();
    container.replaceChildren();

    if (!Array.isArray(data.policies) || data.policies.length === 0) {
      container.textContent = t("noPolicies");
      return;
    }

    data.policies.forEach((policy) => {
      const card = document.createElement("article");
      card.className = "info-card";

      const heading = document.createElement("h3");
      heading.textContent = localizedText(policy, "title") || t("untitledPolicy");

      const description = document.createElement("p");
      description.textContent = localizedText(policy, "description") || t("noDescription");

      card.append(heading, description);

      if (policy.date) {
        const date = document.createElement("p");
        date.textContent = `${t("date")}: ${policy.date}`;
        card.appendChild(date);
      }

      if (policy.source) {
        const source = document.createElement("p");
        source.textContent = `${t("source")}: ${policy.source}`;
        card.appendChild(source);
      }

      container.appendChild(card);
    });
  } catch (error) {
    container.textContent = t("loadError");
    console.error(error);
  }
}

async function loadLeadership() {
  const container = document.getElementById("leadership-list");
  if (!container) return;

  try {
    const response = await fetch("/api/leadership");
    if (!response.ok) throw new Error("Could not load leadership profiles.");

    const data = await response.json();
    container.replaceChildren();

    if (!Array.isArray(data.profiles) || data.profiles.length === 0) {
      container.textContent = t("noLeadership");
      return;
    }

    let profileIndex = 0;
    data.profiles.forEach((profile) => {
      profileIndex++;
      const card = document.createElement("article");
      card.className = "info-card";

      const headingRow = document.createElement("div");
      headingRow.className = "leadership-heading";

      if (profile.image) {
        const photo = document.createElement("img");
        photo.className = "leadership-photo";
        photo.src = profile.image;
        photo.alt = `${t("profilePhotoAlt")} ${profile.name || t("unnamedProfile")}`;
        photo.loading = "lazy";
        photo.referrerPolicy = "no-referrer";
        photo.onerror = () => photo.remove();
        headingRow.appendChild(photo);
      }

      const heading = document.createElement("h3");
      heading.textContent = profile.name || t("unnamedProfile");
      headingRow.appendChild(heading);
      card.appendChild(headingRow);

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "founder-toggle";
      toggle.textContent = t("viewDetails");

      const details = document.createElement("div");
      details.className = "leadership-details";
      details.id = `leadership-details-${profileIndex}`;
      details.hidden = true;

      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", details.id);
      toggle.addEventListener("click", () => {
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!expanded));
        details.hidden = expanded;
        toggle.textContent = expanded ? t("viewDetails") : t("hideDetails");
      });

      const sections = String(localizedText(profile, "description") || t("noProfileDescription"))
        .split(/\n\s*\n/);

      sections.forEach((sectionText) => {
        const separatorIndex = sectionText.indexOf(":");

        if (separatorIndex > 0) {
          const section = document.createElement("section");
          section.className = "leadership-section";

          const title = document.createElement("h4");
          title.textContent = sectionText.slice(0, separatorIndex).trim();

          const paragraph = document.createElement("p");
          paragraph.textContent = sectionText.slice(separatorIndex + 1).trim();

          section.append(title, paragraph);
          details.appendChild(section);
        } else {
          const paragraph = document.createElement("p");
          paragraph.textContent = sectionText.trim();
          details.appendChild(paragraph);
        }
      });

      if (localizedText(profile, "role")) {
        const role = document.createElement("p");
        role.textContent = `${t("publicRole")}: ${localizedText(profile, "role")}`;
        details.appendChild(role);
      }

      card.append(toggle, details);
      container.appendChild(card);
    });
  } catch (error) {
    container.textContent = t("loadError");
    console.error(error);
  }
}

async function loadHistory() {
  const container = document.getElementById("history-list");
  if (!container) return;

  try {
    const response = await fetch("/api/history");
    if (!response.ok) throw new Error("Could not load history records.");

    const data = await response.json();
    container.replaceChildren();

    if (!Array.isArray(data.history) || data.history.length === 0) {
      container.textContent = t("noHistory");
      return;
    }

    data.history.forEach((item) => {
      const card = document.createElement("article");
      card.className = "info-card";

      const heading = document.createElement("h3");
      heading.textContent = localizedText(item, "title") || t("untitledHistory");

      const description = document.createElement("p");
      description.textContent = localizedText(item, "description") || t("noDescription");

      card.append(heading, description);
      container.appendChild(card);
    });
  } catch (error) {
    container.textContent = t("loadError");
    console.error(error);
  }
}


const aboutToggle = document.getElementById("about-toggle");
const aboutContent = document.getElementById("about-content");

if (aboutToggle && aboutContent) {
  aboutToggle.addEventListener("click", () => {
    const isExpanded = aboutToggle.getAttribute("aria-expanded") === "true";
    aboutToggle.setAttribute("aria-expanded", String(!isExpanded));
    aboutContent.hidden = isExpanded;

    const label = aboutToggle.querySelector(".toggle-label");
    if (label) {
      label.textContent = isExpanded
        ? t("aboutToggleShow")
        : t("aboutToggleHide");
    }
  });
}


const founderToggle = document.getElementById("founder-toggle");
const founderContent = document.getElementById("founder-content");

if (founderToggle && founderContent) {
  founderToggle.addEventListener("click", () => {
    const isExpanded = founderToggle.getAttribute("aria-expanded") === "true";
    founderToggle.setAttribute("aria-expanded", String(!isExpanded));
    founderContent.hidden = isExpanded;

    const icon = founderToggle.querySelector(".founder-toggle-icon");
    if (icon) icon.textContent = isExpanded ? "+" : "−";
  });
}


const historyToggle = document.getElementById("history-toggle");
const historyContent = document.getElementById("history-content");

if (historyToggle && historyContent) {
  historyToggle.addEventListener("click", () => {
    const isExpanded = historyToggle.getAttribute("aria-expanded") === "true";
    historyToggle.setAttribute("aria-expanded", String(!isExpanded));
    historyContent.hidden = isExpanded;

    const icon = historyToggle.querySelector(".founder-toggle-icon");
    if (icon) icon.textContent = isExpanded ? "+" : "−";
  });
}


const archiveToggle = document.getElementById("archive-toggle");
const archiveContent = document.getElementById("archive-content");

if (archiveToggle && archiveContent) {
  archiveToggle.addEventListener("click", () => {
    const isExpanded = archiveToggle.getAttribute("aria-expanded") === "true";
    archiveToggle.setAttribute("aria-expanded", String(!isExpanded));
    archiveContent.hidden = isExpanded;

    const icon = archiveToggle.querySelector(".founder-toggle-icon");
    if (icon) icon.textContent = isExpanded ? "+" : "−";
  });
}


for (const [toggleId, contentId] of [
  ["government-toggle", "government-content"],
  ["policies-toggle", "policies-content"],
  ["gallery-toggle", "gallery-content"],
    ["yakubu-toggle", "yakubu-content"]
]) {
  const toggle = document.getElementById(toggleId);
  const content = document.getElementById(contentId);

  if (toggle && content) {
    toggle.addEventListener("click", () => {
      const isExpanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isExpanded));
      content.hidden = isExpanded;

      const icon = toggle.querySelector(".founder-toggle-icon");
      if (icon) icon.textContent = isExpanded ? "+" : "−";
    });
  }
}

window.addEventListener("languageChanged", () => {
  loadArchiveYears();
  loadGovernmentCategories();
  loadPolicies();
  loadLeadership();
  loadHistory();
  loadProjectsGallery();
});

loadArchiveYears();
loadGovernmentCategories();
loadPolicies();
loadLeadership();
loadHistory();
loadProjectsGallery();
