const API_BASE = "https://api.tvmaze.com/search/shows";

const form = document.querySelector("#search-form");
const input = document.querySelector("#search-input");
const statusEl = document.querySelector("#status");
const resultsEl = document.querySelector("#results");

let activeController = null;

async function searchShows(query) {
  // Cancel any in-flight request before starting a new one.
  if (activeController) {
    activeController.abort();
  }

  const controller = new AbortController();
  console.log(controller);
  activeController = controller;

  const url = `${API_BASE}?q=${encodeURIComponent(query)}`;
  console.log(url);
  setStatus("Loading...");

  try {
    const response = await fetch(url, { signal: controller.signal });
    console.log(response.ok);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while fetching shows`);
    }

    const items = await response.json();
    console.log(items);

    // Guard against a stale controller reference just in case.
    if (controller !== activeController) return;

    renderResults(items);
    setStatus(
      items.length ? `Showing ${items.length} results.` : "No shows found.",
    );
  } catch (err) {
    if (err.name === "AbortError") {
      // Expected when a newer search supersedes this one.
      return;
    }
    resultsEl.innerHTML = "";
    setStatus(`Search failed: ${err.message}`);
  } finally {
    if (activeController === controller) {
      activeController = null;
    }
  }
}

function renderResults(items) {
  resultsEl.innerHTML = "";

  const fragment = document.createDocumentFragment();
  console.log(fragment);

  for (const entry of items) {
    const show = entry.show;
    const li = document.createElement("li");
    li.className = "card";

    const title = document.createElement("h2");
    title.textContent = show.name;

    const meta = document.createElement("p");
    const year = show.premiered ? show.premiered.slice(0, 4) : "Unknown year";
    const rating = show.rating?.average ?? "N/A";
    meta.textContent = `${year} · Rating: ${rating}`;

    const bgUrl = toSafeCssUrl(show.image?.medium);
    if (bgUrl) {
      li.style.setProperty("--card-bg", bgUrl);
    }

    li.append(title, meta);
    fragment.append(li);
  }

  resultsEl.append(fragment);
}

function toSafeCssUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return `url("${parsed.href.replace(/"/g, "%22")}")`;
  } catch {
    return null;
  }
}

function setStatus(message) {
  statusEl.textContent = message;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = input.value.trim();

  if (!query) {
    if (activeController) activeController.abort();
    resultsEl.innerHTML = "";
    setStatus("Enter a show name first.");
    return;
  }

  searchShows(query);
});
