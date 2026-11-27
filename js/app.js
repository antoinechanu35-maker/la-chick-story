(() => {
  const ERAS = [
    { id: "all", label: "Toutes les époques" },
    { id: "antiquite", label: "Antiquité" },
    { id: "moyen-age", label: "Moyen Âge" },
    { id: "temps-modernes", label: "Temps modernes" },
    { id: "revolution-empire", label: "Révolution & Empire" },
    { id: "xix-xx", label: "XIXe – XXe siècle" },
  ];

  const $ = (id) => document.getElementById(id);
  const grid = $("grid");
  const filters = $("filters");
  const count = $("count");
  const viewer = $("viewer");
  const stage = $("stage");
  const sw = $("switch");
  const range = $("range");
  const imgReal = $("img-real");
  const imgChick = $("img-chick");

  let events = [];
  let era = "all";
  let mode = "toggle";

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eraLabel = (id) => (ERAS.find((e) => e.id === id) || {}).label || "";

  // Si l'original et la version poussin n'ont pas le même format, on évite de rogner l'image
  function checkRatio(stageEl, a, b) {
    stageEl.classList.remove("is-mismatch");
    const test = () => {
      if (!a.naturalWidth || !b.naturalWidth) return;
      const ra = a.naturalWidth / a.naturalHeight, rb = b.naturalWidth / b.naturalHeight;
      stageEl.classList.toggle("is-mismatch", Math.abs(ra - rb) / ra > 0.1);
    };
    [a, b].forEach((img) => { if (img.complete) test(); else img.addEventListener("load", test, { once: true }); });
  }

  function renderFilters() {
    filters.innerHTML = ERAS.map((e) =>
      `<button type="button" class="chip${e.id === era ? " is-active" : ""}" data-era="${e.id}" aria-pressed="${e.id === era}">${esc(e.label)}</button>`
    ).join("");
  }

  function renderGrid() {
    const list = events.filter((e) => era === "all" || e.epoque === era);
    count.textContent = `${list.length} œuvre${list.length > 1 ? "s" : ""} poussintifiée${list.length > 1 ? "s" : ""}`;
    grid.innerHTML = list.map((e) => `
      <li>
        <button type="button" class="card" data-id="${esc(e.id)}" aria-label="Ouvrir : ${esc(e.titre)}">
          <div class="card__media">
            <img src="${esc(e.images.reel)}" alt="" loading="lazy">
            ${e.images.poussin ? `<img class="card__chick" src="${esc(e.images.poussin)}" alt="" loading="lazy">` : ""}
            <span class="card__badge">${esc(e.dateAffichee)}</span>
          </div>
          <div class="card__body">
            <div class="card__era">${esc(eraLabel(e.epoque))}</div>
            <div class="card__title">${esc(e.titre)}</div>
            <div class="card__place">${esc(e.lieu)}</div>
          </div>
        </button>
      </li>`).join("");
  }

  function setMode(next) {
    mode = next;
    document.querySelectorAll(".mode__btn").forEach((b) => b.classList.toggle("is-active", b.dataset.mode === mode));
    stage.classList.toggle("is-slider", mode === "slider");
    $("switch-wrap").style.visibility = mode === "toggle" ? "visible" : "hidden";
    applyToggle();
  }

  function applyToggle() {
    stage.classList.toggle("is-chick", mode === "toggle" && sw.checked);
  }

  function setPos(v) {
    stage.style.setProperty("--pos", `${v}%`);
  }

  function open(id) {
    const e = events.find((x) => x.id === id);
    if (!e) return;
    const o = e.oeuvre;
    imgReal.src = e.images.reel;
    imgReal.alt = `${o.titre}, ${o.artiste} (${o.date})`;
    imgChick.hidden = !e.images.poussin;
    if (e.images.poussin) imgChick.src = e.images.poussin; else imgChick.removeAttribute("src");
    imgChick.alt = e.images.poussin ? `Version poussin : ${e.titre}` : "";
    $("pending").hidden = !!e.images.poussin;

    $("viewer-meta").textContent = `${e.dateAffichee} · ${e.lieu}`;
    $("viewer-title").textContent = e.titre;
    $("viewer-summary").textContent = e.resume;
    $("viewer-cast").innerHTML = e.casting.map((c) =>
      `<li><strong>${esc(c.personnage)}</strong> — ${esc(c.poussin)}</li>`).join("");
    $("viewer-anecdote").textContent = e.anecdote;
    $("viewer-source").innerHTML =
      `<em>${esc(o.titre)}</em>, ${esc(o.artiste)}, ${esc(o.date)}.<br>${esc(o.lieuConservation)}.<br>` +
      `Domaine public — <a href="${esc(o.source)}" target="_blank" rel="noopener">voir sur Wikimedia Commons</a>.`;

    checkRatio(stage, imgReal, imgChick);
    sw.checked = false;
    range.value = 50;
    setPos(50);
    setMode(mode);
    viewer.showModal();
    history.replaceState(null, "", `#${e.id}`);
  }

  filters.addEventListener("click", (ev) => {
    const b = ev.target.closest(".chip");
    if (!b) return;
    era = b.dataset.era;
    renderFilters();
    renderGrid();
  });

  grid.addEventListener("click", (ev) => {
    const c = ev.target.closest(".card");
    if (c) open(c.dataset.id);
  });

  document.querySelectorAll(".mode__btn").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  sw.addEventListener("change", applyToggle);
  range.addEventListener("input", () => setPos(range.value));
  $("viewer-close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (ev) => { if (ev.target === viewer) viewer.close(); });
  viewer.addEventListener("close", () => history.replaceState(null, "", location.pathname + location.search));
  document.addEventListener("keydown", (ev) => {
    if (!viewer.open || mode !== "toggle") return;
    if (ev.key === " " && ev.target === document.body) { ev.preventDefault(); sw.checked = !sw.checked; applyToggle(); }
  });

  (window.EVENEMENTS ? Promise.resolve(window.EVENEMENTS) : fetch("data/evenements.json").then((r) => r.json()))
    .then((data) => {
      events = data.sort((a, b) => a.annee - b.annee);
      renderFilters();
      renderGrid();
      const hash = decodeURIComponent(location.hash.slice(1));
      if (hash) open(hash);
    })
    .catch(() => { count.textContent = "Impossible de charger la galerie."; });
})();
