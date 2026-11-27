(() => {
  const PTS_NAME = 3; // bonne réponse écrite
  const PTS_QCM = 1;  // bonne réponse avec les 4 propositions

  const $ = (id) => document.getElementById(id);
  const screens = { start: $("screen-start"), play: $("screen-play"), end: $("screen-end") };
  const stage = $("stage");
  const input = $("guess-input");
  const sw = $("switch");

  let all = [];        // tous les événements
  let playable = [];   // ceux qui ont une version poussin
  let rounds = [];     // événements de la partie
  let idx = 0;
  let score = 0;
  let history = [];    // { event, points, how }
  let usedQcm = false;
  let lastRounds = 10;

  /* ---------- Utilitaires ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const normalize = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^a-z0-9]+/g, " ").trim();

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  // Un mot tapé correspond au mot attendu, avec une tolérance aux fautes de frappe
  function wordMatches(typed, expected) {
    if (typed === expected) return true;
    if (/^\d+$/.test(expected)) return false; // les dates doivent être exactes
    const tol = expected.length >= 10 ? 2 : expected.length >= 5 ? 1 : 0;
    return tol > 0 && Math.abs(typed.length - expected.length) <= tol && levenshtein(typed, expected) <= tol;
  }

  // La réponse est juste si tous les mots d'au moins un groupe de mots-clés sont présents
  function isCorrect(answer, event) {
    const words = normalize(answer).split(" ").filter(Boolean);
    if (!words.length) return false;
    return event.reponses.some((group) => group.every((kw) => words.some((w) => wordMatches(w, kw))));
  }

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

  function show(name) {
    Object.entries(screens).forEach(([k, el]) => { el.hidden = k !== name; });
    window.scrollTo({ top: 0 });
  }

  /* ---------- Partie ---------- */
  function startGame(n) {
    lastRounds = n;
    const count = n === "all" ? playable.length : Math.min(n, playable.length);
    rounds = shuffle(playable).slice(0, count);
    idx = 0;
    score = 0;
    history = [];
    $("score").textContent = "0";
    show("play");
    showRound();
  }

  function showRound() {
    const e = rounds[idx];
    usedQcm = false;
    $("round-label").textContent = `Tableau ${idx + 1} / ${rounds.length}`;
    $("bar-fill").style.width = `${(idx / rounds.length) * 100}%`;

    $("img-chick").src = e.images.poussin;
    $("img-real").src = e.images.reel;
    $("img-real").alt = "";
    stage.classList.remove("is-real");
    $("switch-wrap").hidden = true;
    sw.checked = true;

    checkRatio(stage, $("img-chick"), $("img-real"));

    $("phase-question").hidden = false;
    $("phase-answer").hidden = true;
    input.value = "";
    input.disabled = false;
    $("guess-form").querySelector("button").disabled = false;
    $("guess-feedback").hidden = true;
    $("btn-qcm").hidden = false;
    $("qcm").hidden = true;
    $("qcm").innerHTML = "";
    input.focus({ preventScroll: true });
  }

  function onGuess(ev) {
    ev.preventDefault();
    const e = rounds[idx];
    const value = input.value.trim();
    if (!value) { input.focus(); return; }
    if (isCorrect(value, e)) {
      finishRound(PTS_NAME, "trouvé directement");
    } else {
      // Une seule tentative écrite : ensuite, il reste le QCM
      input.disabled = true;
      $("guess-form").querySelector("button").disabled = true;
      const fb = $("guess-feedback");
      fb.textContent = `« ${value} » : ce n'est pas ça… Il te reste les 4 propositions pour gagner 1 point.`;
      fb.hidden = false;
      openQcm();
    }
  }

  function openQcm() {
    if (usedQcm) return;
    usedQcm = true;
    const e = rounds[idx];
    input.disabled = true;
    $("guess-form").querySelector("button").disabled = true;
    $("btn-qcm").hidden = true;
    const others = shuffle(all.filter((x) => x.id !== e.id)).slice(0, 3);
    const options = shuffle([e, ...others]);
    const box = $("qcm");
    box.innerHTML = options.map((o) =>
      `<button type="button" class="qcm__opt" data-id="${esc(o.id)}">${esc(o.titre)}</button>`).join("");
    box.hidden = false;
  }

  function onQcm(ev) {
    const b = ev.target.closest(".qcm__opt");
    if (!b || b.disabled) return;
    const e = rounds[idx];
    const right = b.dataset.id === e.id;
    $("qcm").querySelectorAll(".qcm__opt").forEach((o) => {
      o.disabled = true;
      if (o.dataset.id === e.id) o.classList.add("is-right");
    });
    if (!right) b.classList.add("is-wrong");
    setTimeout(() => finishRound(right ? PTS_QCM : 0, right ? "avec les propositions" : "mauvaise proposition"), 700);
  }

  function finishRound(points, how) {
    if (history.length > idx) return; // manche déjà terminée
    const e = rounds[idx];
    score += points;
    history.push({ event: e, points, how });
    const scoreBox = $("score");
    scoreBox.textContent = score;
    if (points) {
      scoreBox.parentElement.classList.remove("is-bump");
      void scoreBox.parentElement.offsetWidth;
      scoreBox.parentElement.classList.add("is-bump");
    }

    const verdict = $("verdict");
    if (points === PTS_NAME) {
      verdict.textContent = `🏆 Bravo ! +${PTS_NAME} points`;
      verdict.className = "verdict verdict--top";
    } else if (points === PTS_QCM) {
      verdict.textContent = `👍 Bien joué ! +${PTS_QCM} point`;
      verdict.className = "verdict verdict--ok";
    } else {
      verdict.textContent = "🥚 Raté… 0 point";
      verdict.className = "verdict verdict--ko";
    }

    const o = e.oeuvre;
    $("answer-meta").textContent = `${e.dateAffichee} · ${e.lieu}`;
    $("answer-title").textContent = e.titre;
    $("answer-summary").textContent = e.resume;
    $("answer-anecdote").textContent = e.anecdote;
    $("answer-source").innerHTML = `Tableau : <em>${esc(o.titre)}</em>, ${esc(o.artiste)}, ${esc(o.date)} — ${esc(o.lieuConservation)}.`;
    $("img-real").alt = `${o.titre}, ${o.artiste}`;

    $("btn-next").textContent = idx + 1 < rounds.length ? "Tableau suivant →" : "Voir mon score →";
    $("phase-question").hidden = true;
    $("phase-answer").hidden = false;
    $("switch-wrap").hidden = false;
    $("bar-fill").style.width = `${((idx + 1) / rounds.length) * 100}%`;
    $("btn-next").focus({ preventScroll: true });
  }

  function next() {
    idx += 1;
    if (idx < rounds.length) showRound();
    else endGame();
  }

  function endGame() {
    const max = rounds.length * PTS_NAME;
    const ratio = score / max;
    $("end-score").textContent = score;
    $("end-max").textContent = max;
    let emoji, msg;
    if (ratio === 1) { emoji = "👑"; msg = "Score parfait ! Tu es le Roi-Soleil des poussins historiens."; }
    else if (ratio >= 0.75) { emoji = "🏆"; msg = "Impressionnant ! Les livres d'histoire n'ont presque plus de secrets pour toi."; }
    else if (ratio >= 0.5) { emoji = "🐥"; msg = "Joli score ! Encore quelques révisions et tu seras imbattable."; }
    else if (ratio >= 0.25) { emoji = "🐣"; msg = "Pas mal ! Ton savoir historique est en train d'éclore."; }
    else { emoji = "🥚"; msg = "Tout le monde commence par être un œuf. Une petite visite à la galerie, et on retente ?"; }
    $("end-emoji").textContent = emoji;
    $("end-msg").textContent = msg;
    $("recap").innerHTML = history.map((h) => `
      <li>
        <img src="${esc(h.event.images.poussin)}" alt="">
        <span class="recap__name">${esc(h.event.titre)}<span class="recap__how">${esc(h.event.dateAffichee)} · ${esc(h.how)}</span></span>
        <span class="recap__pts recap__pts--${h.points}">${h.points} pt${h.points > 1 ? "s" : ""}</span>
      </li>`).join("");
    show("end");
  }

  /* ---------- Événements ---------- */
  document.querySelectorAll("[data-rounds]").forEach((b) =>
    b.addEventListener("click", () => startGame(b.dataset.rounds === "all" ? "all" : Number(b.dataset.rounds))));
  $("guess-form").addEventListener("submit", onGuess);
  $("btn-qcm").addEventListener("click", openQcm);
  $("qcm").addEventListener("click", onQcm);
  $("btn-skip").addEventListener("click", () => finishRound(0, "passé"));
  $("btn-next").addEventListener("click", next);
  $("btn-replay").addEventListener("click", () => startGame(lastRounds));
  sw.addEventListener("change", () => stage.classList.toggle("is-real", !sw.checked));

  (window.EVENEMENTS ? Promise.resolve(window.EVENEMENTS) : fetch("data/evenements.json").then((r) => r.json()))
    .then((data) => {
      all = data;
      playable = data.filter((e) => e.images.poussin);
      $("btn-full").textContent = `Partie complète · ${playable.length} tableaux`;
    })
    .catch(() => {
      document.querySelector(".start-actions").innerHTML = "<p>Impossible de charger le jeu.</p>";
    });
})();
