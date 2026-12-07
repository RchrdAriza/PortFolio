/**
 * Función global para el sidebar.
 * Se debe declarar globalmente para que onclick="toggleSidebar(this)" en el HTML la encuentre.
 */
function toggleSidebar(header) {
  // El ícono de flecha dentro del encabezado en el que se hizo clic
  const icon = header.querySelector(".icon");
  // El contenedor de items que es el siguiente hermano del encabezado
  const items = header.nextElementSibling;

  // Alterna la clase 'collapsed' para rotar la flecha
  if (icon) {
    icon.classList.toggle("collapsed");
  }

  // Alterna la clase 'collapsed' para mostrar/ocultar el contenido
  if (items && items.classList.contains("sidebar-items")) {
    items.classList.toggle("collapsed");

    // Ajusta la altura máxima para la animación suave
    if (items.classList.contains("collapsed")) {
      items.style.maxHeight = "0px";
    } else {
      // scrollHeight da la altura total del contenido, incluso si está oculto
      items.style.maxHeight = items.scrollHeight + "px";
    }
  }
}

// Genera los números de línea junto a cada texto del panel activo.
function updateLineNumbers() {
  const lineNumbersEl = document.getElementById("line-numbers");
  const activePanel = document.querySelector(".code-content-panel.active");
  if (!activePanel) return;

  if (lineNumbersEl) {
    lineNumbersEl.style.display = "none";
    lineNumbersEl.innerHTML = "";
  }

  if (activePanel.id === "projects-grid-panel") return;
  if (activePanel.classList.contains("markdown-panel")) return;

  const paragraphs = Array.from(activePanel.querySelectorAll("p"));
  if (!paragraphs.length) return;

  activePanel.innerHTML = "";

  paragraphs.forEach((paragraph, index) => {
    const row = document.createElement("div");
    row.className = "code-line";

    const number = document.createElement("span");
    number.className = "code-line-number";
    number.textContent = index + 1;

    const text = document.createElement("span");
    text.className = "code-line-text";
    text.innerHTML = paragraph.innerHTML;

    row.append(number, text);
    activePanel.appendChild(row);
  });

  const codeContent = document.querySelector(".code-content");
  const contentArea = document.querySelector(".content-area");
  if (codeContent && contentArea) {
    contentArea.scrollTop = 0;
  }
}

function initSidebarContentSwitcher() {
  const fileItems = document.querySelectorAll(
    ".sidebar .sidebar-item.final-item"
  );
  const contentPanels = document.querySelectorAll(".code-content-panel");

  if (!fileItems.length || !contentPanels.length) return;

  fileItems.forEach((item) => {
    item.addEventListener("click", () => {
      const targetId = item.getAttribute("data-target");
      const targetPanel = targetId && document.getElementById(targetId);
      if (!targetPanel) return;
      switchToPanel(targetId);
    });
  });
}

// ── IDE-style editor tabs ─────────────────────────────────────
let editorTabsBar = null;
let primaryTabId = null;

function initEditorTabs() {
  const page = document.querySelector(".about-page, .projects-page");
  if (!page || editorTabsBar) return;
  const mainColumn = page.querySelector(".main-column");
  if (!mainColumn) return;

  const wrap = document.createElement("div");
  wrap.className = "main-column-body";
  while (mainColumn.firstChild) wrap.appendChild(mainColumn.firstChild);
  mainColumn.appendChild(wrap);

  const bar = document.createElement("div");
  bar.className = "editor-tabs";
  bar.setAttribute("role", "tablist");
  bar.setAttribute("aria-label", "open files");
  mainColumn.insertBefore(bar, wrap);
  editorTabsBar = bar;

  bar.addEventListener("dragover", (event) => {
    event.preventDefault();
    const dragging = bar.querySelector(".editor-tab.dragging");
    if (!dragging) return;
    const after = getDragAfterElement(bar, event.clientX);
    if (after == null) {
      bar.appendChild(dragging);
    } else {
      bar.insertBefore(dragging, after);
    }
  });

  const primaryItem = page.querySelector(
    ".sidebar .sidebar-item.final-item.active"
  );
  primaryTabId = primaryItem
    ? primaryItem.getAttribute("data-target")
    : page.classList.contains("projects-page")
      ? "projects-grid-panel"
      : null;

  if (primaryTabId) openTab(primaryTabId);
}

function getDragAfterElement(container, x) {
  const els = Array.from(
    container.querySelectorAll(".editor-tab:not(.dragging)")
  );
  return els.reduce(
    (closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = x - box.left - box.width / 2;
      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child };
      }
      return closest;
    },
    { offset: Number.NEGATIVE_INFINITY }
  ).element;
}

function getFolderNameForItem(item) {
  const parentItems = item.closest(".sidebar-items");
  if (!parentItems) return null;
  const folderHeader = parentItems.previousElementSibling;
  if (folderHeader && folderHeader.classList.contains("nested-header")) {
    const span = folderHeader.querySelector("span:not(.icon)");
    return span ? span.textContent.trim() : null;
  }
  return null;
}

function findSidebarItem(targetId) {
  return document.querySelector(
    `.sidebar .sidebar-item.final-item[data-target="${targetId}"]`
  );
}

function createTabElement(targetId, item) {
  const tab = document.createElement("div");
  tab.className = "editor-tab";
  tab.dataset.target = targetId;
  tab.draggable = true;
  tab.setAttribute("role", "tab");

  const icon = item.querySelector(".file-icon");
  if (icon) tab.appendChild(icon.cloneNode(true));

  const label = document.createElement("span");
  label.className = "tab-label";
  const textSpan = item.querySelector("span:not(.icon):not(.file-icon)");
  const itemText = textSpan ? textSpan.textContent.trim() : targetId;
  const folderName = getFolderNameForItem(item);
  if (folderName && itemText === "README.md") {
    label.textContent = folderName;
    tab.title = `${folderName}/README.md`;
  } else {
    label.textContent = itemText;
    if (folderName && folderName !== itemText) {
      tab.title = `${folderName}/${itemText}`;
    }
  }
  tab.appendChild(label);

  const close = document.createElement("button");
  close.type = "button";
  close.className = "tab-close";
  close.setAttribute("aria-label", "close tab");
  close.textContent = "×";
  tab.appendChild(close);

  return tab;
}

function openTab(targetId) {
  if (!editorTabsBar) return;
  const item = findSidebarItem(targetId);
  let tab = editorTabsBar.querySelector(
    `.editor-tab[data-target="${targetId}"]`
  );
  if (!tab && item) {
    tab = createTabElement(targetId, item);
    editorTabsBar.appendChild(tab);

    tab.addEventListener("click", () => {
      switchToPanel(tab.dataset.target);
    });

    tab.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", tab.dataset.target);
      tab.classList.add("dragging");
      event.dataTransfer.effectAllowed = "move";
    });

    tab.addEventListener("dragend", () => {
      tab.classList.remove("dragging");
    });

    tab.querySelector(".tab-close").addEventListener("click", (event) => {
      event.stopPropagation();
      closeTab(tab.dataset.target);
    });
  }
  editorTabsBar
    .querySelectorAll(".editor-tab")
    .forEach((t) => t.classList.toggle("active", t.dataset.target === targetId));
}

function closeTab(targetId) {
  if (!editorTabsBar) return;
  const tab = editorTabsBar.querySelector(
    `.editor-tab[data-target="${targetId}"]`
  );
  if (!tab) return;
  const wasActive = tab.classList.contains("active");
  tab.remove();
  if (wasActive) {
    const remaining = editorTabsBar.querySelector(".editor-tab");
    if (remaining) {
      switchToPanel(remaining.dataset.target);
    } else if (primaryTabId) {
      switchToPanel(primaryTabId);
    }
  }
}

function switchToPanel(targetId) {
  const targetPanel = document.getElementById(targetId);
  if (!targetPanel) return;

  document
    .querySelectorAll(".code-content-panel")
    .forEach((panel) => panel.classList.remove("active"));
  targetPanel.classList.add("active");

  document
    .querySelectorAll(".sidebar .sidebar-item.final-item")
    .forEach((item) => {
      item.classList.toggle(
        "active",
        item.getAttribute("data-target") === targetId
      );
    });

  loadReadmeIfNeeded(targetPanel);
  updateLineNumbers();

  if (editorTabsBar) openTab(targetId);
}

function initProjectCards() {
  const cards = document.querySelectorAll(".project-card");
  cards.forEach((card) => {
    card.addEventListener("click", () => {
      const projectNameElement = card.querySelector(".project-name");
      if (!projectNameElement) return;
      const projectName = projectNameElement.textContent.replace("//", "").trim();

      // Buscar el elemento final de la barra lateral que corresponde al README de este proyecto
      const finalItems = document.querySelectorAll(".sidebar .sidebar-item.final-item");
      let targetItem = null;
      finalItems.forEach((item) => {
        const parentItems = item.closest(".sidebar-items");
        if (parentItems) {
          const folderHeader = parentItems.previousElementSibling;
          if (folderHeader && folderHeader.classList.contains("nested-header")) {
            const folderName = folderHeader.querySelector("span:not(.icon)").textContent.trim();
            if (folderName === projectName) {
              targetItem = item;
            }
          }
        }
      });

      if (targetItem) {
        // Expandir carpeta si está contraída
        const parentItems = targetItem.closest(".sidebar-items");
        if (parentItems && parentItems.classList.contains("collapsed")) {
          const folderHeader = parentItems.previousElementSibling;
          if (folderHeader) {
            toggleSidebar(folderHeader);
          }
        }
        targetItem.click();
        // Registrar el estado para que el botón "atrás" vuelva a la cuadrícula
        // de proyectos en lugar de navegar a la página anterior (_about-me).
        history.pushState({ panel: "projects-grid-panel" }, "");
      }
    });
  });
}

function initProjectStars() {
  const starBlocks = document.querySelectorAll(".project-stars[data-repo]");
  starBlocks.forEach((block) => {
    const repo = block.getAttribute("data-repo");
    const span = block.querySelector("span");
    if (!repo || !span) return;

    // Contenedor en fila para que el badge de forks quede al lado del de estrellas
    if (!block.parentElement.classList.contains("project-stats")) {
      const row = document.createElement("div");
      row.className = "project-stats";
      block.before(row);
      row.appendChild(block);
    }

    const render = (stars, forks) => {
      span.textContent = formatStars(stars);
      renderForks(block, forks);
    };

    const cacheKey = `repo-stats-${repo}`;
    const cached = (() => {
      try {
        return JSON.parse(localStorage.getItem(cacheKey));
      } catch {
        return null;
      }
    })();

    if (cached && Date.now() - cached.fetchedAt < 60 * 60 * 1000) {
      render(cached.stars, cached.forks);
      return;
    }

    fetch(`https://api.github.com/repos/${repo}`)
      .then((res) => {
        if (!res.ok) throw new Error("fetch failed");
        return res.json();
      })
      .then((data) => {
        const stars = data.stargazers_count || 0;
        const forks = data.forks_count || 0;
        render(stars, forks);
        try {
          localStorage.setItem(
            cacheKey,
            JSON.stringify({ stars, forks, fetchedAt: Date.now() })
          );
        } catch {}
      })
      .catch(() => {});
  });
}

// Muestra un badge con el número de forks junto al de estrellas, solo si hay forks
function renderForks(starBlock, forks) {
  let badge = starBlock.nextElementSibling;
  if (!badge || !badge.classList.contains("project-forks")) badge = null;

  if (!forks) {
    if (badge) badge.remove();
    return;
  }

  if (!badge) {
    badge = document.createElement("div");
    badge.className = "project-forks";
    badge.innerHTML =
      '<svg fill="currentColor" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">' +
      '<path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/>' +
      "</svg><span></span>";
    starBlock.after(badge);
  }
  badge.querySelector("span").textContent = `${forks} ${forks === 1 ? "fork" : "forks"}`;
}

function formatStars(count) {
  return `${count} ${count === 1 ? "star" : "stars"}`;
}

// Notificación emergente estilo VS Code en la página de proyectos
function initProjectsNotice() {
  if (!document.getElementById("projects-grid-panel")) return;

  const storageKey = "projects-notice-dismissed";
  try {
    if (sessionStorage.getItem(storageKey)) return;
  } catch {}

  const toast = document.createElement("div");
  toast.className = "vscode-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.innerHTML = `
    <div class="vscode-toast-body">
      <svg class="vscode-toast-icon" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
        <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm0 1.2a5.8 5.8 0 1 1 0 11.6A5.8 5.8 0 0 1 8 2.2ZM7.4 7h1.2v4.5H7.4V7Zm0-2.3h1.2v1.2H7.4V4.7Z"/>
      </svg>
      <p class="vscode-toast-message">
        These are my <strong>public, open-source</strong> projects. Most of my
        work is built for clients and companies under non-disclosure
        agreements, so it can't be shown here.
      </p>
      <button class="vscode-toast-close" type="button" aria-label="Close notification">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path d="M8 8.707l3.646 3.647.708-.707L8.707 8l3.647-3.646-.707-.708L8 7.293 4.354 3.646l-.707.708L7.293 8l-3.646 3.646.707.708L8 8.707z"/>
        </svg>
      </button>
    </div>
    <div class="vscode-toast-footer">
      <span class="vscode-toast-source">Source: richard-ariza</span>
      <button class="vscode-toast-action" type="button">Got it</button>
    </div>`;

  const dismiss = () => {
    try {
      sessionStorage.setItem(storageKey, "1");
    } catch {}
    toast.classList.remove("visible");
    setTimeout(() => toast.remove(), 250);
  };

  toast.querySelector(".vscode-toast-close").addEventListener("click", dismiss);
  toast.querySelector(".vscode-toast-action").addEventListener("click", dismiss);

  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add("visible"), 800);
}

// Estado de carga por repo para evitar peticiones duplicadas
const readmeLoadState = new Map();

// Estado de vista (preview/raw) por contenedor de README
const readmeViewState = new Map();

function setReadmeContent(container, html, raw) {
  const state = readmeViewState.get(container) || { raw: null, rendered: null };
  state.raw = raw;
  state.rendered = html;
  readmeViewState.set(container, state);
  container.classList.remove("raw-view");
  container.innerHTML = html;

  const panel = container.closest(".markdown-panel");
  if (panel) {
    const rawTab = panel.querySelector('.markdown-tab[data-view="raw"]');
    if (rawTab) rawTab.disabled = raw == null;
  }
}

function showReadmeView(container, view) {
  const state = readmeViewState.get(container);
  if (!state) return;

  if (view === "raw") {
    if (state.raw == null || container.classList.contains("raw-view")) return;
    state.rendered = container.innerHTML;
    container.innerHTML = "";
    const lines = state.raw.split("\n");
    lines.forEach((line, index) => {
      const row = document.createElement("div");
      row.className = "code-line";

      const number = document.createElement("span");
      number.className = "code-line-number";
      number.textContent = index + 1;

      const text = document.createElement("span");
      text.className = "code-line-text";
      const bracketRe = /\[[^\]\n]+\]/g;
      if (bracketRe.test(line)) {
        let match;
        let lastIndex = 0;
        bracketRe.lastIndex = 0;
        while ((match = bracketRe.exec(line)) !== null) {
          if (match.index > lastIndex) {
            text.appendChild(
              document.createTextNode(line.slice(lastIndex, match.index))
            );
          }
          const bracket = document.createElement("span");
          bracket.className = "bracket-text";
          bracket.textContent = match[0];
          text.appendChild(bracket);
          lastIndex = match.index + match[0].length;
        }
        if (lastIndex < line.length) {
          text.appendChild(document.createTextNode(line.slice(lastIndex)));
        }
      } else {
        text.textContent = line;
      }

      row.append(number, text);
      container.appendChild(row);
    });
    container.classList.add("raw-view");
  } else {
    if (!container.classList.contains("raw-view")) return;
    container.classList.remove("raw-view");
    container.innerHTML = state.rendered || "";
  }
}

function initMarkdownTabs() {
  const panels = document.querySelectorAll(".markdown-panel");
  panels.forEach((panel) => {
    const container = panel.querySelector(".markdown-body[data-repo]");
    if (!container || panel.querySelector(".markdown-toolbar")) return;

    const toolbar = document.createElement("div");
    toolbar.className = "markdown-toolbar";
    toolbar.setAttribute("role", "tablist");
    toolbar.setAttribute("aria-label", "README view");

    const previewTab = document.createElement("button");
    previewTab.type = "button";
    previewTab.className = "markdown-tab active";
    previewTab.dataset.view = "preview";
    previewTab.setAttribute("role", "tab");
    previewTab.textContent = "preview";

    const rawTab = document.createElement("button");
    rawTab.type = "button";
    rawTab.className = "markdown-tab";
    rawTab.dataset.view = "raw";
    rawTab.setAttribute("role", "tab");
    rawTab.textContent = "raw";

    toolbar.append(previewTab, rawTab);
    panel.insertBefore(toolbar, container);

    previewTab.addEventListener("click", () => {
      toolbar
        .querySelectorAll(".markdown-tab")
        .forEach((tab) => tab.classList.toggle("active", tab === previewTab));
      showReadmeView(container, "preview");
    });

    rawTab.addEventListener("click", () => {
      toolbar
        .querySelectorAll(".markdown-tab")
        .forEach((tab) => tab.classList.toggle("active", tab === rawTab));
      showReadmeView(container, "raw");
    });
  });
}

function loadReadmeIfNeeded(panel) {
  const container = panel.querySelector(".markdown-body[data-repo]");
  if (!container) return;
  const repo = container.getAttribute("data-repo");
  const branch = container.getAttribute("data-branch") || "main";
  if (!repo || readmeLoadState.get(repo)) return;
  readmeLoadState.set(repo, true);
  loadReadmeInto(container, repo, branch);
}

async function loadReadmeInto(container, repo, branch = "main") {
  const cacheKey = `readme-${repo}-${branch}`;
  const cached = (() => {
    try {
      return JSON.parse(localStorage.getItem(cacheKey));
    } catch {
      return null;
    }
  })();

  // Cache de 12 horas para no golpear la API de GitHub.
  // Los caches guardados antes de soportar la vista "raw" no tienen
  // la propiedad raw: se ignoran y se vuelve a fetchear.
  const cacheHasRaw = cached && "raw" in cached;
  if (cacheHasRaw && Date.now() - cached.fetchedAt < 12 * 60 * 60 * 1000) {
    setReadmeContent(container, cached.html, cached.raw);
    postProcessReadme(container, repo, branch);
    const state = readmeViewState.get(container);
    if (state) state.rendered = container.innerHTML;
    return;
  }

  setReadmeContent(
    container,
    '<p class="code-comment">// loading README...</p>',
    null
  );

  try {
    const markdown = await fetchRawReadme(repo);
    const html =
      markdown === null
        ? renderReadmePlaceholder(repo)
        : await renderReadme(markdown, repo);
    setReadmeContent(container, html, markdown);
    if (markdown !== null) {
      postProcessReadme(container, repo, branch);
      const state = readmeViewState.get(container);
      if (state) state.rendered = container.innerHTML;
    }

    try {
      localStorage.setItem(
        cacheKey,
        JSON.stringify({ html, raw: markdown, fetchedAt: Date.now() })
      );
    } catch {}
  } catch {
    setReadmeContent(
      container,
      '<p class="code-comment">// failed to load README</p>',
      null
    );
  }
}

async function fetchRawReadme(repo) {
  // El endpoint oficial devuelve el README (cualquier nombre/rama) como texto
  const apiUrl = `https://api.github.com/repos/${repo}/readme`;
  const apiRes = await fetch(apiUrl, {
    headers: { Accept: "application/vnd.github.raw+json" },
  });
  if (apiRes.status === 404) return null;
  if (!apiRes.ok) throw new Error("README fetch failed");
  return apiRes.text();
}

function renderReadmePlaceholder(repo) {
  const repoUrl = `https://github.com/${repo}`;
  const createUrl = `https://github.com/${repo}/new/main?filename=README.md`;
  return `
    <div class="markdown-placeholder">
      <div class="placeholder-icon">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="9" y1="13" x2="15" y2="13" />
          <line x1="9" y1="17" x2="15" y2="17" />
        </svg>
      </div>
      <p class="placeholder-title">README.md not found</p>
      <p class="placeholder-desc">
        This repository doesn't have a README on GitHub yet.
      </p>
      <div class="placeholder-actions">
        <a
          class="placeholder-btn"
          href="${repoUrl}"
          target="_blank"
          rel="noopener noreferrer"
          >view on github</a
        >
        <a
          class="placeholder-btn placeholder-btn-primary"
          href="${createUrl}"
          target="_blank"
          rel="noopener noreferrer"
          >create README.md</a
        >
      </div>
    </div>
  `;
}

async function renderReadme(markdown, repo) {
  // Opción 1: renderizado exacto de GitHub (mismo preview que github.com)
  if (typeof marked === "undefined") {
    return fallbackRender(markdown);
  }
  try {
    const res = await fetch("https://api.github.com/markdown", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/vnd.github+json",
      },
      body: JSON.stringify({
        text: markdown,
        mode: "gfm",
        context: repo,
      }),
    });
    if (res.ok) return await res.text();
  } catch {}
  // Opción 2 (sin red / rate limit): render local con marked
  return fallbackRender(markdown);
}

function fallbackRender(markdown) {
  if (typeof marked === "undefined") return "<p>markdown parser unavailable</p>";
  configureMarkedRenderer();
  return marked.parse(markdown, { gfm: true, breaks: true });
}

let markedRendererConfigured = false;

function configureMarkedRenderer() {
  if (markedRendererConfigured) return;
  markedRendererConfigured = true;
  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const text = tokens
          .map((t) => t.text || t.raw || t)
          .join("")
          .replace(/<[^>]*>/g, "");
        const id = slugify(text);
        return (
          '<h' +
          depth +
          ' id="' +
          id +
          '">' +
          this.parser.parseInline(tokens) +
          "</h" +
          depth +
          ">"
        );
      },
    },
  });
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

function postProcessReadme(container, repo, branch = "main") {
  const repoUrl = `https://github.com/${repo}/blob/${branch}`;
  const rawUrl = `https://raw.githubusercontent.com/${repo}/${branch}`;

  container.querySelectorAll("a").forEach((link) => {
    const href = link.getAttribute("href");
    if (!href) return;
    // Enlaces internos del propio README: apuntan a los ids de GitHub
    if (href.startsWith("#")) {
      link.href = "#user-content-" + href.slice(1);
      return;
    }
    if (/^(https?:)?\/\//i.test(href) || href.startsWith("mailto:")) {
      if (!/^(https?:)?\/\//i.test(href)) return;
      const host = new URL(href, location.origin).hostname;
      if (host !== location.hostname) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      return;
    }
    link.href = repoUrl + "/" + href.replace(/^\.?\//, "");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });

  container.querySelectorAll("img").forEach((img) => {
    const src = img.getAttribute("src");
    if (!src || /^(https?:)?\/\//i.test(src) || src.startsWith("data:")) return;
    img.src = rawUrl + "/" + src.replace(/^\.?\//, "");
    img.loading = "lazy";
  });

  enhanceReadmeAlerts(container);
}

const alertIcons = {
  note: '<circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />',
  tip: '<path d="M9 18h6" /><path d="M10 22h4" /><path d="M12 2a7 7 0 0 1 4.9 11.9c-.8.7-1.1 1.6-1.1 2.1H8.2c0-.5-.3-1.4-1.1-2.1A7 7 0 0 1 12 2z" />',
  important:
    '<rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 8v4" /><path d="M12 16h.01" />',
  warning:
    '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4" /><path d="M12 17h.01" />',
  caution:
    '<path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86z" /><path d="M12 8v4" /><path d="M12 16h.01" />',
};

function enhanceReadmeAlerts(container) {
  container.querySelectorAll("blockquote").forEach((blockquote) => {
    const firstP = blockquote.querySelector("p");
    if (!firstP) return;
    const match = firstP.textContent.match(
      /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i
    );
    if (!match) return;
    const type = match[1].toLowerCase();
    blockquote.classList.add("markdown-alert", `markdown-alert-${type}`);
    const title = document.createElement("p");
    title.className = "markdown-alert-title";
    const svg =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      (alertIcons[type] || "") +
      "</svg>";
    title.innerHTML =
      svg + (match[1][0] + match[1].slice(1).toLowerCase());
    firstP.innerHTML = firstP.innerHTML.replace(
      /^\s*\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i,
      ""
    );
    blockquote.insertBefore(title, blockquote.firstChild);
  });
}

function initProjectLinks() {
  const links = document.querySelectorAll(".project-link");
  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      // No abrir el panel README: este clic es solo para ir a GitHub
      event.stopPropagation();
      // Registrar estado para que el botón "atrás" vuelva a la grilla de
      // proyectos en lugar de salir de la página (_about-me / _hello).
      history.pushState({ panel: "projects-grid-panel" }, "");
    });
  });
}

function initBackToProjects() {
  window.addEventListener("popstate", () => {
    switchToPanel("projects-grid-panel");
  });
}

function initMobileIDESidebar(pageSelector) {
  const page = document.querySelector(pageSelector);
  if (!page) return;
  const sidebar = page.querySelector(".sidebar");
  if (!sidebar) return;

  const sections = sidebar.querySelectorAll(".sidebar-section");
  const mq = window.matchMedia("(max-width: 768px)");

  function closeAll() {
    sections.forEach((section) => {
      section.classList.remove("section-active");
      const items = section.querySelector(":scope > .sidebar-items");
      if (items) items.classList.remove("open");
    });
  }

  function buildToolbar(section) {
    const items = section.querySelector(":scope > .sidebar-items");
    if (!items || items.querySelector(":scope > .panel-toolbar")) return;

    const toolbar = document.createElement("div");
    toolbar.className = "panel-toolbar";

    const title = document.createElement("span");
    title.className = "panel-title";
    const label = section.querySelector(
      ":scope > .sidebar-header > span:not(.icon)"
    );
    title.textContent = label ? label.textContent : "";

    const close = document.createElement("button");
    close.className = "panel-close";
    close.setAttribute("type", "button");
    close.setAttribute("aria-label", "close panel");
    close.textContent = "×";
    close.addEventListener("click", closeAll);

    toolbar.append(title, close);
    items.prepend(toolbar);
  }

  function openSection(section) {
    closeAll();
    buildToolbar(section);
    section.classList.add("section-active");
    const items = section.querySelector(":scope > .sidebar-items");
    if (items) items.classList.add("open");
  }

  function wireMobile() {
    sections.forEach((section) => {
      const header = section.querySelector(":scope > .sidebar-header");
      header.onclick = () => {
        if (section.classList.contains("section-active")) {
          closeAll();
        } else {
          openSection(section);
        }
      };
    });
  }

  function wireDesktop() {
    sections.forEach((section) => {
      const header = section.querySelector(":scope > .sidebar-header");
      header.onclick = () => toggleSidebar(header);
      section.classList.remove("section-active");
      const items = section.querySelector(":scope > .sidebar-items");
      if (items) items.classList.remove("open");
    });
  }

  function handleChange() {
    if (mq.matches) {
      wireMobile();
    } else {
      wireDesktop();
    }
  }

  handleChange();
  mq.addEventListener("change", handleChange);

  document.addEventListener("click", (event) => {
    if (!mq.matches) return;
    if (sidebar.contains(event.target)) return;
    closeAll();
  });

  // Al elegir un archivo en móvil, cerrar el panel automáticamente
  sidebar.addEventListener("click", (event) => {
    if (!mq.matches) return;
    if (event.target.closest(".sidebar-item.final-item")) {
      closeAll();
    }
  });
}

function initMobileAboutSidebar() {
  initMobileIDESidebar(".about-page");
}

function initMobileProjectsSidebar() {
  initMobileIDESidebar(".projects-page");
}

// --- Lógica de Carga de Página ---
document.addEventListener("DOMContentLoaded", () => {
  // --- Lógica de Menú Hamburguesa (Global) ---
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector("nav");
  if (navToggle) {
    navToggle.addEventListener("click", () => {
      nav.classList.toggle("nav-open");
    });

    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("nav-open")) return;
      if (nav.contains(event.target)) return;
      nav.classList.remove("nav-open");
    });
  }

  const rightSidebarToggle = document.querySelector(".right-sidebar-toggle");
  const rightSidebar = document.querySelector(".right-sidebar");
  if (rightSidebarToggle && rightSidebar) {
    const closeRightSidebar = () => {
      rightSidebar.classList.remove("is-open");
      rightSidebarToggle.classList.remove("active");
    };

    rightSidebarToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = rightSidebar.classList.toggle("is-open");
      rightSidebarToggle.classList.toggle("active", isOpen);
    });

    document.addEventListener("click", (event) => {
      if (!rightSidebar.classList.contains("is-open")) return;
      if (
        rightSidebar.contains(event.target) ||
        rightSidebarToggle.contains(event.target)
      ) {
        return;
      }
      closeRightSidebar();
    });
  }

  // --- Lógica de Typewriter (se ejecuta en CUALQUIER página que la tenga) ---
  // ... (Tu código de typewriter original va aquí, no es necesario copiarlo de nuevo si ya lo tienes)
  const subtitleElement = document.querySelector(".hello-page .subtitle");

  if (subtitleElement) {
    // Determina qué texto escribir basándose en el ID de la sección padre
    let textToType = "Developer"; // Default para la página de Hello
    const parentSection = subtitleElement.closest(".page-content");

    if (parentSection && parentSection.id === "contact") {
      textToType = "Let's connect";
    }

    let charIndex = 0;
    let isDeleting = false;

    function typeWriter() {
      const currentText = textToType.substring(0, charIndex);
      subtitleElement.textContent = `> ${currentText}`;
      subtitleElement.classList.add("typing");

      if (!isDeleting && charIndex < textToType.length) {
        charIndex++;
        setTimeout(typeWriter, 150);
      } else if (isDeleting && charIndex > 0) {
        charIndex--;
        setTimeout(typeWriter, 100);
      } else {
        isDeleting = !isDeleting;
        setTimeout(typeWriter, 1200);
      }
    }
    setTimeout(typeWriter, 500);
  }

  // --- NUEVO CÓDIGO: Lógica de Fondo de Navegación ---

  const navElement = document.querySelector("nav");
  const footerElement = document.querySelector("footer");
  const mainElement = document.querySelector("main"); // El <main> que contiene tus .page-content

  initEditorTabs();
  initSidebarContentSwitcher();
  initMobileAboutSidebar();
  initMobileProjectsSidebar();
  initProjectCards();
  initProjectStars();
  initProjectsNotice();
  initProjectLinks();
  initMarkdownTabs();
  initBackToProjects();
  updateLineNumbers();

  // Sincronizar scroll: al hacer scroll en content-area, line-numbers sigue
  const contentArea = document.querySelector(".content-area");
  const lineNumbersEl = document.getElementById("line-numbers");
  if (contentArea && lineNumbersEl) {
    contentArea.addEventListener("scroll", () => {
      lineNumbersEl.scrollTop = contentArea.scrollTop;
    });
  }

  // 1. Función para actualizar el fondo
  function updateNavFooterBackground(activePageId) {
    if (activePageId === "hello") {
      // Si la página activa es 'hello', quita el fondo sólido
      navElement.classList.remove("solid-background");
      footerElement.classList.remove("solid-background");
    } else {
      // Para CUALQUIER OTRA página, añade el fondo sólido
      navElement.classList.add("solid-background");
      footerElement.classList.add("solid-background");
    }
  }

  // 2. Comprobar el estado inicial al cargar la página
  const initiallyActivePage = document.querySelector(".page-content.active");
  if (initiallyActivePage) {
    updateNavFooterBackground(initiallyActivePage.id);
  }

  // 3. Crear un "Observador" que vigile los cambios en <main>
  const observer = new MutationObserver((mutationsList) => {
    for (const mutation of mutationsList) {
      // Si un atributo (como 'class') cambió
      if (
        mutation.type === "attributes" &&
        mutation.attributeName === "class"
      ) {
        const targetElement = mutation.target;

        // Y el elemento que cambió es una .page-content y AHORA está .active
        if (
          targetElement.classList.contains("page-content") &&
          targetElement.classList.contains("active")
        ) {
          // Actualizamos el fondo basándonos en el ID de esta página
          updateNavFooterBackground(targetElement.id);
        }
      }
    }
  });

  // 4. Iniciar el observador
  if (mainElement) {
    // Le decimos que observe el <main> y a todos sus hijos (subtree: true)
    // por cambios en sus atributos (attributes: true)
    observer.observe(mainElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["class"],
    });
  }
});
