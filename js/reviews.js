/* Live Google reviews (5★ only) → colourful infinite marquee. Places API (New) via Maps JavaScript API */
(() => {
  const cfg = window.SITE_CONFIG || {};
  const root = document.querySelector("[data-reviews]");
  if (!root) return;
  const track = root.querySelector("[data-reviews-track]");
  const CACHE_KEY = "tsv_google_reviews_v1";
  const COLORS = ["--n6", "--n3", "--n1", "--n4", "--n7", "--n2", "--n5"];

  // duplicate the set so the CSS marquee (translateX 50%) loops seamlessly
  function loopify() {
    track.querySelectorAll("[data-clone]").forEach((c) => c.remove());
    let originals = [...track.children];
    // make sure one set is wider than the viewport
    while (originals.length && track.scrollWidth < innerWidth * 1.2) {
      originals.forEach((c) => track.appendChild(c.cloneNode(true)));
      originals = [...track.children];
    }
    originals.forEach((c) => { const k = c.cloneNode(true); k.dataset.clone = ""; k.setAttribute("aria-hidden", "true"); track.appendChild(k); });
    const secs = Math.max(30, track.scrollWidth / 2 / 60);
    track.style.animationDuration = secs + "s";
  }

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (s, n = 260) => (s.length > n ? s.slice(0, s.lastIndexOf(" ", n)).trim() + "…" : s);

  function render(data) {
    const { reviews, rating, count, url } = data;
    if (rating) document.querySelectorAll("[data-g-rating]").forEach((el) => (el.textContent = rating.toFixed(1)));
    if (count) document.querySelectorAll("[data-g-count]").forEach((el) => (el.textContent = count.toLocaleString("he-IL")));
    if (url) document.querySelectorAll("[data-g-url]").forEach((a) => (a.href = url));
    if (!reviews.length) return;
    track.innerHTML = reviews.map((r, i) => {
      const name = r.authorUrl ? `<a href="${esc(r.authorUrl)}" target="_blank" rel="noopener nofollow"><strong>${esc(r.author)}</strong></a>` : `<strong>${esc(r.author)}</strong>`;
      return `<figure class="rcard" style="--c: var(${COLORS[i % COLORS.length]})"><blockquote><p>${esc(clamp(r.text))}</p></blockquote>
        <figcaption><span class="stars">★★★★★</span>${name}<small>${esc(r.when || "")}</small></figcaption></figure>`;
    }).join("");
    loopify();
  }

  function readCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (c && Date.now() - c.t < (cfg.CACHE_HOURS || 12) * 3600e3) return c.d;
    } catch (_) {}
    return null;
  }
  const writeCache = (d) => { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d })); } catch (_) {} };

  function loadMaps(key) {
    if (window.google?.maps?.importLibrary) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const cb = "__tsvMapsReady";
      window[cb] = () => { resolve(); delete window[cb]; };
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&language=${encodeURIComponent(cfg.REVIEWS_LANGUAGE || "he")}&callback=${cb}`;
      s.async = true;
      s.onerror = () => reject(new Error("Google Maps JS failed to load"));
      document.head.appendChild(s);
    });
  }

  async function fetchLive() {
    const key = cfg.GOOGLE_MAPS_API_KEY;
    if (!key) return null;
    await loadMaps(key);
    const { Place } = await google.maps.importLibrary("places");
    let id = cfg.GOOGLE_PLACE_ID;
    if (!id) {
      const { places } = await Place.searchByText({ textQuery: cfg.PLACE_QUERY, fields: ["id"], language: cfg.REVIEWS_LANGUAGE || "he", maxResultCount: 1 });
      id = places?.[0]?.id;
      if (!id) throw new Error("Place not found");
    }
    const place = new Place({ id, requestedLanguage: cfg.REVIEWS_LANGUAGE || "he" });
    await place.fetchFields({ fields: ["rating", "userRatingCount", "reviews", "googleMapsURI"] });
    const min = cfg.MIN_STARS || 5;
    const reviews = (place.reviews || [])
      .filter((r) => (r.rating || 0) >= min && (r.text || "").trim().length > 15)
      .map((r) => ({
        text: (r.text || "").replace(/\s+/g, " ").trim(),
        author: r.authorAttribution?.displayName || "תלמיד/ה",
        authorUrl: r.authorAttribution?.uri || "",
        when: r.relativePublishTimeDescription || ""
      }));
    return { reviews, rating: place.rating, count: place.userRatingCount, url: place.googleMapsURI };
  }

  loopify();
  let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(loopify, 300); });
  const cached = readCache();
  if (cached) render(cached);
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (cached) return;
    try {
      const data = await fetchLive();
      if (data) { writeCache(data); render(data); }
    } catch (err) {
      console.warn("[reviews] live Google reviews unavailable, showing fallback:", err.message);
    }
  }, { rootMargin: "600px 0px" });
  io.observe(root);
})();
