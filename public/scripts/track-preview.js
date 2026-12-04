"use strict";

/*
 * <track-preview> custom element.
 * - Observed attributes: "term" (what to search for) and "compact" (hides
 *   artwork and artist line).
 * - Changing "term" fetches a new 30-second preview from the iTunes Search API.
 * - A role="status" element reports loading, success, empty results, and failure.
 * - After a failure a "Try again" button appears.
 * - Remote text is only inserted with textContent, and every remote URL must be
 *   https on an Apple host before it is used.
 */
const API_URL = "https://itunes.apple.com/search";
const TIMEOUT_MS = 8000;
const ALLOWED_HOST_SUFFIXES = [".mzstatic.com", ".apple.com"];

// Create an Error that carries a message that is safe to show to the visitor
function fail(userMessage) {
  const error = new Error(userMessage);
  error.userMessage = userMessage;
  return error;
}

// Only allow https URLs on Apple's hosts; anything else returns null
function safeAppleUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return ALLOWED_HOST_SUFFIXES.some((suffix) => url.hostname.endsWith(suffix)) ? url.href : null;
  } catch (err) {
    return null;
  }
}

class TrackPreview extends HTMLElement {
  static get observedAttributes() {
    return ["term", "compact"];
  }

  constructor() {
    super();
    this._built = false;
    this._controller = null;
    this._requestId = 0;
  }

  connectedCallback() {
    if (this._built) return; // do not rebuild if the element is moved
    this._built = true;

    this._artEl = document.createElement("img");
    this._artEl.className = "track-art";
    this._artEl.alt = ""; // decorative: the title is already text
    this._artEl.width = 100;
    this._artEl.height = 100;
    this._artEl.hidden = true;

    this._titleEl = document.createElement("p");
    this._titleEl.className = "track-title";

    this._artistEl = document.createElement("p");
    this._artistEl.className = "track-artist";

    const text = document.createElement("div");
    text.className = "track-text";
    text.append(this._titleEl, this._artistEl);

    const body = document.createElement("div");
    body.className = "track-body";
    body.append(this._artEl, text);

    this._audio = document.createElement("audio");
    this._audio.controls = true;
    this._audio.preload = "none";
    this._audio.hidden = true;

    // The live region exists from the start, so later changes are announced
    this._statusEl = document.createElement("p");
    this._statusEl.className = "track-status";
    this._statusEl.setAttribute("role", "status");
    this._statusEl.tabIndex = -1; // can receive focus from script only

    this._retryBtn = document.createElement("button");
    this._retryBtn.type = "button";
    this._retryBtn.textContent = "Try again";
    this._retryBtn.hidden = true;
    this._retryBtn.addEventListener("click", () => this.loadTrack());

    // replaceChildren also removes the "JavaScript required" fallback text
    this.replaceChildren(body, this._audio, this._statusEl, this._retryBtn);
    this._applyCompact();

    if (this.getAttribute("term")) {
      this.loadTrack();
    } else {
      this._setStatus("empty", "Choose a track to preview.");
    }
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (!this._built) return;
    if (name === "compact") this._applyCompact();
    if (name === "term" && oldValue !== newValue) this.loadTrack();
  }

  async loadTrack() {
    const term = (this.getAttribute("term") || "").trim();

    this._audio.pause();
    if (this._controller) this._controller.abort(); // cancel an older request

    if (!term) {
      this._clearTrack();
      this._setStatus("empty", "Choose a track to preview.");
      return;
    }

    const controller = new AbortController();
    this._controller = controller;
    const requestId = ++this._requestId;

    // A hidden button loses focus, so remember it and restore focus afterward
    const retryHadFocus = document.activeElement === this._retryBtn;
    this._retryBtn.hidden = true;
    this._setStatus("loading", "Loading preview...");

    // Give up if the server takes too long
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);

    try {
      const url = API_URL + "?term=" + encodeURIComponent(term) + "&entity=song&limit=5";
      // no-store makes sure each retry is a real network request
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal
      });

      // Even a 404 or 500 returns a response, so check the status
      if (!response.ok) {
        throw fail("The music service returned an error (status " + response.status + ").");
      }

      const data = await response.json();

      // Check the fields we use before touching the page
      if (!Array.isArray(data?.results)) {
        throw fail("The music service sent a response without results.");
      }

      // Take the first result that has a name and a safe preview link
      const match = data.results.find(
        (item) => typeof item?.trackName === "string" && safeAppleUrl(item.previewUrl)
      );

      if (requestId !== this._requestId) return; // a newer request took over

      if (!match) {
        this._clearTrack();
        this._setStatus("empty", "No preview found for this track.");
        if (retryHadFocus) this._statusEl.focus();
        return;
      }

      this._showTrack(match);
      this._setStatus("success", "Preview ready.");
      if (retryHadFocus) this._audio.focus();
    } catch (error) {
      if (requestId !== this._requestId) return; // superseded, so ignore
      console.error("Could not load a preview.", error);
      this._clearTrack();
      this._setStatus("error", this._messageFor(error, timedOut));
      this._retryBtn.hidden = false;
      if (retryHadFocus) this._retryBtn.focus();
    } finally {
      clearTimeout(timer);
    }
  }

  _messageFor(error, timedOut) {
    if (error.userMessage) return error.userMessage;
    if (timedOut) return "The request took too long. Please try again.";
    if (error instanceof SyntaxError) return "The music service sent data that could not be read.";
    if (error instanceof TypeError) return "Could not reach the music service. Check your connection and try again.";
    return "Something went wrong. Please try again.";
  }

  _showTrack(item) {
    this._titleEl.textContent = item.trackName; // never parsed as HTML

    this._artistEl.replaceChildren();
    if (typeof item.artistName === "string" && item.artistName.trim()) {
      this._artistEl.append("by " + item.artistName.trim());
    }
    const viewUrl = typeof item.trackViewUrl === "string" ? safeAppleUrl(item.trackViewUrl) : null;
    if (viewUrl) {
      const link = document.createElement("a");
      link.href = viewUrl;
      link.rel = "noopener noreferrer";
      link.textContent = "Open in Apple Music";
      if (this._artistEl.hasChildNodes()) this._artistEl.append(" \u00B7 ");
      this._artistEl.append(link);
    }

    const art = typeof item.artworkUrl100 === "string" ? safeAppleUrl(item.artworkUrl100) : null;
    if (art) {
      this._artEl.src = art;
    } else {
      this._artEl.removeAttribute("src");
    }

    this._audio.src = safeAppleUrl(item.previewUrl);
    this._audio.setAttribute("aria-label", "Preview of " + item.trackName);
    this._audio.hidden = false;
    this._audio.load();

    this._applyCompact();
  }

  _clearTrack() {
    this._titleEl.textContent = "";
    this._artistEl.replaceChildren();
    this._artEl.removeAttribute("src");
    this._audio.removeAttribute("src");
    this._audio.removeAttribute("aria-label");
    this._audio.hidden = true;
    this._applyCompact();
  }

  _setStatus(state, message) {
    this._statusEl.dataset.state = state;
    // "Error:" is real text so the failure never relies on color alone
    this._statusEl.textContent = state === "error" ? "Error: " + message : message;
  }

  // Compact hides the artwork and artist line; both stay hidden when empty
  _applyCompact() {
    const compact = this.hasAttribute("compact");
    this._artEl.hidden = compact || !this._artEl.hasAttribute("src");
    this._artistEl.hidden = compact || !this._artistEl.hasChildNodes();
  }
}

customElements.define("track-preview", TrackPreview);