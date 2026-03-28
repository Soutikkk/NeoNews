/**
 * NeoNews – script.js
 * Vanilla JS frontend: fetch news, render cards,
 * bookmarks (localStorage), dark/light toggle, pagination.
 */

"use strict";

// ═══════════════════════════════════════════════
//  State
// ═══════════════════════════════════════════════
const state = {
  currentCategory: "technology",
  currentKeyword:  "",
  currentPage:     1,
  pageSize:        20,
  totalResults:    0,
  isLoading:       false,
  lastRetry:       null,   // function to call on retry
  bookmarks:       [],     // array of article objects
};

// ═══════════════════════════════════════════════
//  DOM References
// ═══════════════════════════════════════════════
const dom = {
  newsGrid:        document.getElementById("news-grid"),
  loadingState:    document.getElementById("loading-state"),
  errorState:      document.getElementById("error-state"),
  errorMsg:        document.getElementById("error-msg"),
  emptyState:      document.getElementById("empty-state"),
  emptyMsg:        document.getElementById("empty-msg"),
  loadMoreWrapper: document.getElementById("load-more-wrapper"),
  loadMoreBtn:     document.getElementById("load-more-btn"),
  retryBtn:        document.getElementById("retry-btn"),
  sectionLabelText:document.getElementById("section-label-text"),
  sectionIcon:     document.getElementById("section-icon"),
  resultsCount:    document.getElementById("results-count"),
  searchInput:     document.getElementById("search-input"),
  searchBtn:       document.getElementById("search-btn"),
  themeToggle:     document.getElementById("theme-toggle"),
  themeIcon:       document.getElementById("theme-icon"),
  bookmarkNavBtn:  document.getElementById("bookmark-nav-btn"),
  bookmarkBadge:   document.getElementById("bookmark-badge"),
  bookmarksPanel:  document.getElementById("bookmarks-panel"),
  panelClose:      document.getElementById("panel-close"),
  panelOverlay:    document.getElementById("panel-overlay"),
  panelEmpty:      document.getElementById("panel-empty"),
  panelFooter:     document.getElementById("panel-footer"),
  bookmarkList:    document.getElementById("bookmark-list"),
  clearBookmarks:  document.getElementById("clear-bookmarks-btn"),
  backToTop:       document.getElementById("back-to-top"),
  toastContainer:  document.getElementById("toast-container"),
};

// Category metadata (icon class, label)
const CATEGORY_META = {
  technology:    { icon: "fa-microchip",      label: "Top Technology" },
  business:      { icon: "fa-briefcase",       label: "Top Business"   },
  sports:        { icon: "fa-futbol",          label: "Top Sports"     },
  health:        { icon: "fa-heart-pulse",     label: "Top Health"     },
  science:       { icon: "fa-flask",           label: "Top Science"    },
  entertainment: { icon: "fa-clapperboard",    label: "Entertainment"  },
  general:       { icon: "fa-globe",           label: "General News"   },
};

// ═══════════════════════════════════════════════
//  Utility Helpers
// ═══════════════════════════════════════════════

/** Format ISO date string to a short human-readable string */
function formatDate(isoStr) {
  if (!isoStr) return "Unknown date";
  try {
    const d = new Date(isoStr);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1)  return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24)  return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays < 7)  return `${diffDays}d ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch { return "Unknown date"; }
}

/** Escape HTML to prevent XSS */
function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Show toast notification */
function showToast(message, type = "info", duration = 3000) {
  const icons = { success: "fa-circle-check", error: "fa-circle-xmark", info: "fa-circle-info" };
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${escHtml(message)}</span>`;
  dom.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("hide");
    toast.addEventListener("animationend", () => toast.remove(), { once: true });
  }, duration);
}

// ═══════════════════════════════════════════════
//  State UI Management
// ═══════════════════════════════════════════════

/** Show/hide UI sections */
function showState(which) {
  dom.loadingState.hidden = true;
  dom.errorState.hidden   = true;
  dom.emptyState.hidden   = true;
  dom.newsGrid.style.display   = "grid";

  if (which === "loading") {
    dom.loadingState.hidden = false;
    dom.newsGrid.style.display = "none";
  } else if (which === "error") {
    dom.errorState.hidden = false;
    dom.newsGrid.style.display = "none";
  } else if (which === "empty") {
    dom.emptyState.hidden = false;
    dom.newsGrid.style.display = "none";
  }
  // "results" → just show the grid
}

// ═══════════════════════════════════════════════
//  News Fetching
// ═══════════════════════════════════════════════

/**
 * Fetch news from the Flask backend.
 * @param {object} opts
 * @param {boolean} opts.append  - append to existing cards (pagination)
 */
async function fetchNews({ append = false } = {}) {
  if (state.isLoading) return;
  state.isLoading = true;

  if (!append) {
    showState("loading");
    dom.newsGrid.innerHTML = "";
    dom.loadMoreWrapper.hidden = true;
  } else {
    dom.loadMoreBtn.classList.add("loading");
    dom.loadMoreBtn.innerHTML = `<i class="fa-solid fa-circle-notch"></i> Loading…`;
  }

  // Build URL
  const params = new URLSearchParams({
    page:      state.currentPage,
    page_size: state.pageSize,
  });
  if (state.currentKeyword) {
    params.set("q", state.currentKeyword);
  } else {
    params.set("category", state.currentCategory);
  }

  try {
    const response = await fetch(`/news?${params.toString()}`);
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || "Unknown error from server.");
    }

    if (!append) {
      dom.newsGrid.innerHTML = "";
    }

    if (data.articles.length === 0 && !append) {
      dom.emptyMsg.textContent = data.message || "No articles found. Try a different search term or category.";
      showState("empty");
      dom.loadMoreWrapper.hidden = true;
      dom.resultsCount.textContent = "";
      return;
    }

    state.totalResults = data.total;
    showState("results");
    dom.resultsCount.textContent = `${state.totalResults.toLocaleString()} results`;

    renderCards(data.articles, append);

    // Show load more if there are more pages
    const loadedCount = state.currentPage * state.pageSize;
    if (loadedCount < state.totalResults && data.articles.length === state.pageSize) {
      dom.loadMoreWrapper.hidden = false;
      dom.loadMoreBtn.innerHTML = `<i class="fa-solid fa-chevron-down"></i> Load More Articles`;
      dom.loadMoreBtn.classList.remove("loading");
    } else {
      dom.loadMoreWrapper.hidden = true;
    }

  } catch (err) {
    console.error("NeoNews fetch error:", err);
    if (!append) {
      dom.errorMsg.textContent = err.message || "Unable to fetch news. Please try again.";
      showState("error");
    } else {
      showToast(`Failed to load more: ${err.message}`, "error");
      dom.loadMoreBtn.innerHTML = `<i class="fa-solid fa-chevron-down"></i> Load More Articles`;
      dom.loadMoreBtn.classList.remove("loading");
    }
    // Store for retry
    state.lastRetry = () => fetchNews({ append });
  } finally {
    state.isLoading = false;
  }
}

// ═══════════════════════════════════════════════
//  Card Rendering
// ═══════════════════════════════════════════════

const CATEGORY_ICONS = {
  technology: "💻", business: "💼", sports: "⚽",
  health: "❤️", science: "🔬", entertainment: "🎬", general: "🌐",
};

function renderCards(articles, append = false) {
  const startIndex = append ? dom.newsGrid.children.length : 0;

  articles.forEach((article, idx) => {
    const card = createCard(article, startIndex + idx === 0);
    dom.newsGrid.appendChild(card);

    // Staggered fade-in
    card.style.animationDelay = `${(idx % state.pageSize) * 60}ms`;
  });
}

function createCard(article, isFeatured = false) {
  const isBookmarked = isArticleBookmarked(article.url);
  const card = document.createElement("article");
  card.className = `news-card${isFeatured ? " featured" : ""}`;
  card.setAttribute("role", "listitem");

  const tag = state.currentKeyword
    ? "Search Result"
    : (state.currentCategory.charAt(0).toUpperCase() + state.currentCategory.slice(1));

  card.innerHTML = `
    <div class="card-img-wrapper">
      ${article.image
        ? `<img
             class="card-img"
             src="${escHtml(article.image)}"
             alt="${escHtml(article.title)}"
             loading="lazy"
             onerror="this.parentElement.innerHTML='<div class=\\"card-img-placeholder\\">${CATEGORY_ICONS[state.currentCategory] || "📰"}</div>'"
           />`
        : `<div class="card-img-placeholder">${CATEGORY_ICONS[state.currentCategory] || "📰"}</div>`
      }
      <span class="card-source-badge">${escHtml(article.source)}</span>
      <button
        class="card-bookmark-btn ${isBookmarked ? "bookmarked" : ""}"
        data-url="${escHtml(article.url)}"
        aria-label="${isBookmarked ? "Remove bookmark" : "Bookmark article"}"
        title="${isBookmarked ? "Remove bookmark" : "Save article"}"
      >
        <i class="fa-${isBookmarked ? "solid" : "regular"} fa-bookmark"></i>
      </button>
    </div>
    <div class="card-body">
      <div class="card-meta">
        <span class="card-time">
          <i class="fa-regular fa-clock"></i> ${formatDate(article.publishedAt)}
        </span>
        <span class="card-tag">${escHtml(tag)}</span>
      </div>
      <h3 class="card-title">${escHtml(article.title)}</h3>
      <p class="card-desc">${escHtml(article.description)}</p>
      <div class="card-footer">
        <span class="card-author">
          <i class="fa-regular fa-user"></i>
          <span title="${escHtml(article.author)}">${escHtml(article.author)}</span>
        </span>
        <a
          href="${escHtml(article.url)}"
          target="_blank"
          rel="noopener noreferrer"
          class="read-more-btn"
          aria-label="Read full article: ${escHtml(article.title)}"
        >
          Read More <i class="fa-solid fa-arrow-up-right-from-square"></i>
        </a>
      </div>
    </div>
  `;

  // Attach bookmark button listener
  const bmBtn = card.querySelector(".card-bookmark-btn");
  bmBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleBookmark(article, bmBtn);
  });

  return card;
}

// ═══════════════════════════════════════════════
//  Section Label Update
// ═══════════════════════════════════════════════

function updateSectionLabel() {
  if (state.currentKeyword) {
    dom.sectionIcon.className = "fa-solid fa-magnifying-glass";
    dom.sectionLabelText.textContent = `Search: "${state.currentKeyword}"`;
  } else {
    const meta = CATEGORY_META[state.currentCategory] || { icon: "fa-globe", label: "News" };
    dom.sectionIcon.className = `fa-solid ${meta.icon}`;
    dom.sectionLabelText.textContent = meta.label;
  }
}

// ═══════════════════════════════════════════════
//  Category Buttons
// ═══════════════════════════════════════════════

document.querySelectorAll(".cat-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    // Set active state
    document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    state.currentCategory = btn.dataset.category;
    state.currentKeyword  = "";
    state.currentPage     = 1;
    dom.searchInput.value = "";

    updateSectionLabel();
    fetchNews();
  });
});

// ═══════════════════════════════════════════════
//  Search
// ═══════════════════════════════════════════════

function triggerSearch() {
  const query = dom.searchInput.value.trim();
  if (!query) {
    // If empty, revert to current category
    fetchNews();
    return;
  }
  state.currentKeyword = query;
  state.currentPage    = 1;

  // Deactivate all category buttons
  document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));

  updateSectionLabel();
  fetchNews();
}

dom.searchBtn.addEventListener("click", triggerSearch);
dom.searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") triggerSearch();
});

// ═══════════════════════════════════════════════
//  Pagination (Load More)
// ═══════════════════════════════════════════════

dom.loadMoreBtn.addEventListener("click", () => {
  state.currentPage++;
  fetchNews({ append: true });
});

// ═══════════════════════════════════════════════
//  Retry Button
// ═══════════════════════════════════════════════

dom.retryBtn.addEventListener("click", () => {
  if (state.lastRetry) {
    state.lastRetry();
  } else {
    fetchNews();
  }
});

// ═══════════════════════════════════════════════
//  Theme Toggle (Dark / Light)
// ═══════════════════════════════════════════════

function initTheme() {
  const saved = localStorage.getItem("neonews-theme");
  if (saved === "light") applyTheme("light");
  else applyTheme("dark");
}

function applyTheme(theme) {
  if (theme === "light") {
    document.body.classList.add("light");
    dom.themeIcon.className = "fa-solid fa-sun";
  } else {
    document.body.classList.remove("light");
    dom.themeIcon.className = "fa-solid fa-moon";
  }
  localStorage.setItem("neonews-theme", theme);
}

dom.themeToggle.addEventListener("click", () => {
  const isLight = document.body.classList.contains("light");
  applyTheme(isLight ? "dark" : "light");
});

// ═══════════════════════════════════════════════
//  Bookmarks
// ═══════════════════════════════════════════════

function loadBookmarks() {
  try {
    state.bookmarks = JSON.parse(localStorage.getItem("neonews-bookmarks") || "[]");
  } catch {
    state.bookmarks = [];
  }
  updateBookmarkBadge();
}

function saveBookmarks() {
  localStorage.setItem("neonews-bookmarks", JSON.stringify(state.bookmarks));
  updateBookmarkBadge();
}

function updateBookmarkBadge() {
  const count = state.bookmarks.length;
  dom.bookmarkBadge.textContent = count;
  dom.bookmarkBadge.classList.toggle("hidden", count === 0);
}

function isArticleBookmarked(url) {
  return state.bookmarks.some((b) => b.url === url);
}

function toggleBookmark(article, btnEl) {
  const idx = state.bookmarks.findIndex((b) => b.url === article.url);
  if (idx === -1) {
    // Add
    state.bookmarks.unshift(article);
    btnEl.classList.add("bookmarked");
    btnEl.innerHTML = `<i class="fa-solid fa-bookmark"></i>`;
    btnEl.setAttribute("aria-label", "Remove bookmark");
    showToast("Article saved!", "success");

    // Badge pop animation
    dom.bookmarkBadge.classList.add("pop");
    dom.bookmarkBadge.addEventListener("animationend", () => dom.bookmarkBadge.classList.remove("pop"), { once: true });
  } else {
    // Remove
    state.bookmarks.splice(idx, 1);
    btnEl.classList.remove("bookmarked");
    btnEl.innerHTML = `<i class="fa-regular fa-bookmark"></i>`;
    btnEl.setAttribute("aria-label", "Bookmark article");
    showToast("Bookmark removed.", "info");
  }
  saveBookmarks();
  renderBookmarksPanel();
}

function renderBookmarksPanel() {
  dom.bookmarkList.innerHTML = "";
  const isEmpty = state.bookmarks.length === 0;
  dom.panelEmpty.style.display  = isEmpty ? "flex" : "none";
  dom.panelFooter.hidden        = isEmpty;

  state.bookmarks.forEach((article, idx) => {
    const li = document.createElement("li");
    li.className = "bookmark-item";
    li.innerHTML = `
      <img
        class="bookmark-thumb"
        src="${article.image || ""}"
        alt=""
        onerror="this.style.display='none'"
        loading="lazy"
      />
      <div class="bookmark-info">
        <p class="bookmark-title">${escHtml(article.title)}</p>
        <span class="bookmark-source">${escHtml(article.source)}</span>
      </div>
      <div class="bookmark-actions">
        <button class="bm-read-btn" data-idx="${idx}" aria-label="Read article">Read</button>
        <button class="bm-remove-btn" data-idx="${idx}" aria-label="Remove bookmark">Remove</button>
      </div>
    `;

    // Read button → open in new tab
    li.querySelector(".bm-read-btn").addEventListener("click", () => {
      window.open(article.url, "_blank", "noopener,noreferrer");
    });

    // Remove button
    li.querySelector(".bm-remove-btn").addEventListener("click", () => {
      state.bookmarks.splice(idx, 1);
      saveBookmarks();
      renderBookmarksPanel();
      // Also update any visible bookmark button on cards
      updateCardBookmarkButtons();
      showToast("Bookmark removed.", "info");
    });

    dom.bookmarkList.appendChild(li);
  });
}

/** Sync all visible card bookmark buttons with current bookmarks state */
function updateCardBookmarkButtons() {
  document.querySelectorAll(".card-bookmark-btn").forEach((btn) => {
    const url = btn.dataset.url;
    const bookmarked = isArticleBookmarked(url);
    btn.classList.toggle("bookmarked", bookmarked);
    btn.innerHTML = `<i class="fa-${bookmarked ? "solid" : "regular"} fa-bookmark"></i>`;
    btn.setAttribute("aria-label", bookmarked ? "Remove bookmark" : "Bookmark article");
  });
}

// Bookmark panel open/close
dom.bookmarkNavBtn.addEventListener("click", () => {
  renderBookmarksPanel();
  dom.bookmarksPanel.classList.add("open");
  dom.panelOverlay.classList.add("show");
  dom.bookmarksPanel.setAttribute("aria-hidden", "false");
});

function closeBookmarksPanel() {
  dom.bookmarksPanel.classList.remove("open");
  dom.panelOverlay.classList.remove("show");
  dom.bookmarksPanel.setAttribute("aria-hidden", "true");
}

dom.panelClose.addEventListener("click", closeBookmarksPanel);
dom.panelOverlay.addEventListener("click", closeBookmarksPanel);

// Clear all bookmarks
dom.clearBookmarks.addEventListener("click", () => {
  if (!confirm("Clear all bookmarked articles?")) return;
  state.bookmarks = [];
  saveBookmarks();
  renderBookmarksPanel();
  updateCardBookmarkButtons();
  showToast("All bookmarks cleared.", "info");
});

// ═══════════════════════════════════════════════
//  Back To Top
// ═══════════════════════════════════════════════

window.addEventListener("scroll", () => {
  dom.backToTop.classList.toggle("show", window.scrollY > 400);
}, { passive: true });

dom.backToTop.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ═══════════════════════════════════════════════
//  Keyboard Shortcuts
// ═══════════════════════════════════════════════

document.addEventListener("keydown", (e) => {
  // Focus search on "/"
  if (e.key === "/" && document.activeElement !== dom.searchInput) {
    e.preventDefault();
    dom.searchInput.focus();
  }
  // Close bookmark panel on Escape
  if (e.key === "Escape") {
    closeBookmarksPanel();
  }
});

// ═══════════════════════════════════════════════
//  Init
// ═══════════════════════════════════════════════

function init() {
  initTheme();
  loadBookmarks();
  updateSectionLabel();
  fetchNews();
}

init();
