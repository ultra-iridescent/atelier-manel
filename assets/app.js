/* ==========================================================
   L'ATELIER — partie commune à toutes les pages
   sauvegarde · série et jokers · onglets · fenêtre du tracker · cartes
   ========================================================== */
const A = (() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ── Icônes (trait 2 px, couleur du texte) ── */
  const P = {
    play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
    flame: '<path d="M12 3c.5 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.3-3.8 2.5-5 .2 1.8 1 2.8 2 3.2C11 8.5 11 6 12 3z"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    heartFull: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" fill="currentColor"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    moon: '<path d="M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10z"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    pencil: '<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/><path d="M14 6l3 3"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20 16l-5-5-8.5 8.5"/>',
    focus: '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/>',
    compass: '<circle cx="12" cy="12" r="8"/><path d="M15 9l-2 4-4 2 2-4z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    compare: '<path d="M12 3v18M4 6h5v12H4zM15 6h5v12h-5z"/>',
    book: '<path d="M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5zM17 7.5h2V20h-2"/>',
    clock: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 2M9.5 3h5"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    text: '<path d="M5 6h14M5 11h14M5 16h9"/>',
  };
  const ico = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ── Sauvegarde (navigateur) ── */
  const KEY = 'atelier.v1';
  const DEFAULT = () => ({
    v: 1, done: {}, favs: {}, pos: {}, vus: [], jours: {}, prog: {}, galerie: 0,
    prefs: { animations: 'auto', taille: 'normal', densite: 'aeree', tracker: 'jour', soustitres: true }, trackerVu: '', timer: null, etapes: {},
  });
  let S;
  try { S = Object.assign(DEFAULT(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { S = DEFAULT(); }
  S.prefs = Object.assign(DEFAULT().prefs, S.prefs);
  S.etapes ||= {};
  if (!S.v2) { S.prefs.soustitres = true; S.v2 = true; } // v2 : sous-titres désormais en français, affichés par défaut
  let storageOk = true;
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; }
    catch (e) { if (storageOk) toast("Attention : le navigateur refuse d'enregistrer la progression"); storageOk = false; }
  };

  /* ── Dates (heure locale) ── */
  const pad = n => String(n).padStart(2, '0');
  const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return dkey(d); };
  const today = () => dkey(new Date());
  const weekOf = k => { const d = parse(k); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); return dkey(d); }; // lundi de la semaine

  /* ── Série avec jokers ──
     Un jour dessiné compte dans la série. Un jour de repos ne la casse pas.
     Un jour oublié est couvert par un joker (2 par semaine, du lundi au dimanche).
     La série ne se casse que si un 3e jour est oublié dans la même semaine. Aujourd'hui n'est jamais compté comme oublié. */
  const JOKERS = 2;
  function streak() {
    const J = S.jours, keys = Object.keys(J).sort(), t = today();
    const res = { serie: 0, restants: JOKERS, jokers: {}, total: keys.filter(k => J[k] === 'dessine').length };
    if (!keys.length) return res;
    const used = {};
    if (J[t] === 'dessine') res.serie++;
    for (let d = addDays(t, -1); d >= keys[0]; d = addDays(d, -1)) {
      if (J[d] === 'dessine') res.serie++;
      else if (J[d] === 'repos') continue;
      else {
        const w = weekOf(d);
        if ((used[w] || 0) >= JOKERS) break;
        used[w] = (used[w] || 0) + 1; res.jokers[d] = true;
      }
    }
    res.restants = JOKERS - (used[weekOf(t)] || 0);
    return res;
  }
  function setJour(type, k = today()) { // type : 'dessine' | 'repos' | null
    if (type) S.jours[k] = type; else delete S.jours[k];
    save(); refreshFlame();
  }

  /* ── Catalogue ── */
  const CAT = window.CATALOGUE || [];
  const byId = Object.fromEntries(CAT.map(t => [t.id, t]));
  const catName = id => ((window.CATEGORIES || []).find(c => c.id === id) || { nom: id }).nom;
  const fmt = s => `${Math.floor(s / 60)}:${pad(s % 60)}`;
  const fmtLong = s => s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${pad(Math.round(s % 3600 / 60))}`;
  const stars = n => `<span class="stars" aria-label="Difficulté ${n} sur 3">${'★'.repeat(n)}<span class="off">${'★'.repeat(3 - n)}</span></span>`;
  const progressOf = t => S.done[t.id] ? 1 : Math.min(1, (S.pos[t.id] || 0) / (t.secondes || 1));

  // mélange stable pour la journée : les suggestions changent chaque jour mais pas à chaque rafraîchissement
  function daily(list, salt = '') {
    let h = 2166136261;
    for (const c of today() + salt) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function card(t, opts = {}) {
    if (!t) return '';
    const p = progressOf(t);
    return `<a class="tcard ${t.vertical ? 'tcard--reel' : ''}" href="tuto.html?id=${encodeURIComponent(t.id)}${opts.parcours ? '&parcours=' + opts.parcours : ''}">
      <span class="tcard__media">
        <img src="${esc(t.miniature)}" alt="" loading="lazy">
        ${S.done[t.id] ? `<span class="tcard__badge">${ico('check')} Vu</span>` : ''}
        ${S.favs[t.id] ? `<span class="tcard__fav">${ico('heartFull')}</span>` : ''}
        <span class="tcard__dur">${fmt(t.secondes)}</span>
        ${p > 0 && p < 1 ? `<span class="tcard__bar"><i style="width:${Math.round(p * 100)}%"></i></span>` : ''}
      </span>
      <span class="tcard__info">
        <span class="tcard__title">${esc(t.titre_fr)}</span>
        <span class="tcard__meta">${stars(t.difficulte)}<span>${esc(catName(t.categorie))}</span></span>
      </span>
    </a>`;
  }

  function parcoursState(pc) {
    const n = pc.ids.filter(id => S.done[id]).length;
    return { n, total: pc.ids.length, next: pc.ids.find(id => !S.done[id] && byId[id]) || pc.ids[0] };
  }
  function pcard(pc) {
    const st = parcoursState(pc);
    const imgs = pc.ids.slice(0, 3).map(id => byId[id] ? `<img src="${esc(byId[id].miniature)}" alt="" loading="lazy">` : '').join('');
    return `<a class="pcard" href="tuto.html?id=${encodeURIComponent(st.next)}&parcours=${pc.id}">
      <span class="pcard__media">${imgs}</span>
      <span class="pcard__info"><span class="pcard__title">${esc(pc.titre)}</span>
        <span class="tcard__meta">${st.total} vidéos · ${st.n ? `${st.n} vue${st.n > 1 ? 's' : ''}` : 'pas commencé'}</span>
        <span class="progress"><i style="width:${Math.round(st.n / st.total * 100)}%"></i></span></span>
    </a>`;
  }

  function row({ title, why = '', items, more = '', html = '' }) {
    if (!html && !items.length) return '';
    return `<section class="row">
      <div class="row__head"><div><h2 class="row__title">${esc(title)}</h2>${why ? `<p class="row__why">${esc(why)}</p>` : ''}</div>
        ${more ? `<a class="row__more" href="${more}">Tout voir ${ico('right')}</a>` : ''}</div>
      <div class="row__wrap">
        <button class="row__arrow row__arrow--prev" aria-label="Précédent" hidden>${ico('left')}</button>
        <div class="row__track">${html || items.map(t => card(t)).join('')}</div>
        <button class="row__arrow row__arrow--next" aria-label="Suivant">${ico('right')}</button>
      </div></section>`;
  }
  function initRows(root = document) {
    $$('.row__wrap', root).forEach(w => {
      const tr = $('.row__track', w), prev = $('.row__arrow--prev', w), next = $('.row__arrow--next', w);
      const upd = () => { prev.hidden = tr.scrollLeft < 8; next.hidden = tr.scrollLeft + tr.clientWidth > tr.scrollWidth - 8; };
      prev.onclick = () => tr.scrollBy({ left: -tr.clientWidth * .85, behavior: 'smooth' });
      next.onclick = () => tr.scrollBy({ left: tr.clientWidth * .85, behavior: 'smooth' });
      tr.addEventListener('scroll', upd, { passive: true }); upd();
    });
  }

  /* ── Expérience et niveaux : valorisent l'effort, jamais la perfection ── */
  const NIVEAUX = [[0, 'Carnet neuf'], [50, 'Premiers traits'], [150, 'Croquis'], [300, 'Esquisse'], [500, 'Étude'],
    [800, 'Carnet bien rempli'], [1200, 'Atelier'], [1700, 'Trait assuré'], [2300, 'Illustratrice'], [3000, 'Maîtresse du trait']];
  function xp() {
    return Object.keys(S.done).length * 10 + Object.keys(S.prog.bases30 || {}).length * 20
      + (S.galerie || 0) * 15 + Object.values(S.jours).filter(v => v === 'dessine').length * 5;
  }
  function niveau() {
    const x = xp(); let i = 0;
    while (i + 1 < NIVEAUX.length && x >= NIVEAUX[i + 1][0]) i++;
    const cur = NIVEAUX[i][0], nxt = NIVEAUX[i + 1] ? NIVEAUX[i + 1][0] : cur;
    return { xp: x, n: i + 1, nom: NIVEAUX[i][1], suivant: NIVEAUX[i + 1] ? NIVEAUX[i + 1][1] : null,
      pct: nxt > cur ? (x - cur) / (nxt - cur) : 1, reste: Math.max(0, nxt - x) };
  }

  /* ── Toast ── */
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('is-on'), 2600);
  }

  /* ── Barre du haut et onglets (une page par onglet) ── */
  const TABS = [['index.html', 'Accueil'], ['catalogue.html', 'Catalogue'], ['programmes.html', 'Programmes'], ['galerie.html', 'Galerie'], ['progres.html', 'Progrès']];
  function topbar() {
    const here = location.pathname.split('/').pop() || 'index.html';
    const h = document.createElement('header');
    h.className = 'topbar';
    h.innerHTML = `<a class="topbar__name" href="index.html">L'Atelier de Manel</a>
      <nav class="tabs" aria-label="Onglets">${TABS.map(([href, nom]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${nom}</a>`).join('')}</nav>
      <div class="topbar__tools">
        <a class="iconbtn" href="catalogue.html?recherche=1" aria-label="Rechercher">${ico('search')}</a>
        <button class="iconbtn" id="timer-btn" aria-label="Minuteur de dessin">${ico('clock')}</button>
        <button class="flame" id="flame" aria-label="Ouvrir le suivi du programme"></button>
      </div>`;
    document.body.prepend(h);
    $('#flame').onclick = () => openTracker();
    $('#timer-btn').onclick = () => openTimer();
    refreshFlame();
  }

  /* ── Minuteur de dessin : visuel, sans pression, il continue d'une page à l'autre ── */
  let tick;
  const restant = () => { const T = S.timer; if (!T) return 0; return T.pause != null ? T.pause : Math.max(0, Math.round((T.fin - Date.now()) / 1000)); };
  function startTimer(min) { S.timer = { fin: Date.now() + min * 60000, duree: min * 60, pause: null }; save(); renderTimer(); $('#timerdlg')?.close(); }
  function stopTimer() { S.timer = null; save(); renderTimer(); }
  function openTimer() {
    let d = $('#timerdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'timerdlg'; d.className = 'modal'; document.body.appendChild(d); d.onclick = e => { if (e.target === d) d.close(); }; }
    d.innerHTML = `<div class="modal__inner" style="text-align:center"><button class="iconbtn modal__close" data-close aria-label="Fermer">${ico('x')}</button>
      <p class="label">Minuteur de dessin</p><h2 class="section__title" style="margin:6px 0 4px">Combien de temps ?</h2>
      <p class="muted" style="font-size:14px;margin-bottom:18px">Juste un repère. Tu peux t'arrêter avant, ou continuer après.</p>
      <div class="chips" style="justify-content:center">${[5, 10, 15, 25].map(m => `<button class="btn ${m === 10 ? 'btn--accent' : ''}" data-min="${m}">${m} min</button>`).join('')}</div>
      ${S.timer ? `<p style="margin-top:16px"><button class="linkbtn" id="tstop">Arrêter le minuteur en cours</button></p>` : ''}</div>`;
    d.querySelectorAll('[data-min]').forEach(b => b.onclick = () => startTimer(+b.dataset.min));
    d.querySelector('[data-close]').onclick = () => d.close();
    const s = $('#tstop', d); if (s) s.onclick = () => { stopTimer(); d.close(); };
    if (!d.open) d.showModal();
  }
  function renderTimer() {
    clearInterval(tick);
    let el = $('#timer');
    if (!S.timer) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'timer'; el.className = 'timer'; el.setAttribute('role', 'timer'); document.body.appendChild(el); }
    const draw = () => {
      const r = restant(), T = S.timer;
      if (r <= 0 && T.pause == null) return finTimer();
      el.innerHTML = `<span class="timer__ring" style="--p:${Math.round((1 - r / T.duree) * 100)}%"><span>${Math.floor(r / 60)}:${pad(r % 60)}</span></span>
        <button class="iconbtn" data-t="pause" aria-label="${T.pause != null ? 'Reprendre' : 'Pause'}">${ico(T.pause != null ? 'play' : 'pause')}</button>
        <button class="iconbtn" data-t="stop" aria-label="Arrêter">${ico('x')}</button>`;
      el.querySelector('[data-t=pause]').onclick = () => {
        if (T.pause != null) { T.fin = Date.now() + T.pause * 1000; T.pause = null; } else T.pause = restant();
        save(); renderTimer();
      };
      el.querySelector('[data-t=stop]').onclick = stopTimer;
    };
    draw();
    if (S.timer && S.timer.pause == null) tick = setInterval(draw, 1000);
  }
  function finTimer() {
    const min = Math.round(S.timer.duree / 60); stopTimer();
    let d = $('#timerdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'timerdlg'; d.className = 'modal'; document.body.appendChild(d); }
    const deja = S.jours[today()] === 'dessine';
    d.innerHTML = `<div class="modal__inner" style="text-align:center"><p class="label">Minuteur terminé</p>
      <h2 class="tracker__big" style="font-size:34px">${min} minutes</h2>
      <p class="muted" style="margin:10px 0 18px">Bravo pour ce moment de dessin. Tu peux continuer si tu en as envie.</p>
      <div class="chips" style="justify-content:center">${deja ? '' : `<button class="btn btn--accent" id="tok">${ico('check')} Noter que j'ai dessiné aujourd'hui</button>`}
      <button class="btn" data-close>Fermer</button></div></div>`;
    d.querySelector('[data-close]').onclick = () => d.close();
    const ok = $('#tok', d); if (ok) ok.onclick = () => { setJour('dessine'); toast("C'est noté !"); d.close(); document.dispatchEvent(new CustomEvent('atelier:change')); };
    if (!d.open) d.showModal();
  }
  function refreshFlame() {
    const f = $('#flame'); if (!f) return;
    const s = streak();
    f.innerHTML = `${ico('flame')}<span>${s.serie}</span>`;
    f.title = `Série : ${s.serie} jour${s.serie > 1 ? 's' : ''} dessiné${s.serie > 1 ? 's' : ''} · ${s.restants} joker${s.restants > 1 ? 's' : ''} cette semaine`;
  }

  /* ── Programme 30 jours ── */
  const progDone = () => (S.prog.bases30 ||= {});
  const progNext = () => { const d = progDone(); for (let i = 1; i <= 30; i++) if (!d[i]) return i; return null; };
  function toggleProgDay(n) {
    const d = progDone();
    if (d[n]) { delete d[n]; save(); toast(`Jour ${n} remis à faire`); }
    else {
      d[n] = today(); S.jours[today()] = 'dessine'; save();
      toast(n === 30 ? 'Programme terminé. Bravo pour ta persévérance !' : `Jour ${n} fait, bien joué`);
    }
    refreshFlame();
  }

  /* ── Fenêtre du tracker ── */
  function openTracker() {
    let dlg = $('#tracker');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'tracker'; dlg.className = 'modal'; dlg.setAttribute('aria-labelledby', 'tracker-t'); document.body.appendChild(dlg); }
    const s = streak(), done = progDone(), nx = progNext(), t = today(), etat = S.jours[t];
    const jour = nx ? window.PROGRAMME.jours[nx - 1] : null;
    dlg.innerHTML = `<div class="modal__inner tracker">
      <button class="iconbtn modal__close" data-close aria-label="Fermer">${ico('x')}</button>
      <p class="label">Programme · ${esc(window.PROGRAMME.titre)}</p>
      <h2 class="tracker__big" id="tracker-t">${nx ? `Jour ${nx} <small>/ 30</small>` : '30 <small>/ 30 · terminé</small>'}</h2>
      <div class="tracker__streak">
        <span>${ico('flame')} Série : <b>${s.serie}</b> jour${s.serie > 1 ? 's' : ''}</span>
        <span>Jokers cette semaine <span class="jokers" aria-label="${s.restants} sur 2">${[0, 1].map(i => `<i class="${i < s.restants ? 'on' : ''}"></i>`).join('')}</span></span>
        <span><b>${s.total}</b> jour${s.total > 1 ? 's' : ''} dessiné${s.total > 1 ? 's' : ''} au total</span>
      </div>
      <div class="grid30" aria-label="Avancement du programme">${Array.from({ length: 30 }, (_, i) =>
        `<span class="${done[i + 1] ? 'done' : i + 1 === nx ? 'now' : ''}" title="Jour ${i + 1}${done[i + 1] ? ' : fait' : ''}">${done[i + 1] ? ico('check') : i + 1}</span>`).join('')}</div>
      ${jour ? `<div class="today"><div><p class="today__t">Aujourd'hui : ${esc(jour.titre)}</p>
          <p class="today__v"><b>Court (~10 min) :</b> ${esc(jour.court)}</p>
          <p class="today__v"><b>Complet (~30 min) :</b> ${esc(jour.complet)}</p></div></div>` : `<p class="muted" style="margin-bottom:18px">Tu as fait les 30 jours. Tu peux en refaire certains quand tu veux.</p>`}
      <div class="tracker__actions">
        <a class="btn btn--accent" href="programmes.html${nx ? '#jour-' + nx : ''}">${ico('pencil')} ${nx ? `Faire le jour ${nx}` : 'Voir le programme'}</a>
        <button class="btn" data-timer>${ico('clock')} Minuteur 10 min</button>
        <button class="btn" data-close>Plus tard</button>
      </div>
      <div class="tracker__small">
        ${etat === 'dessine' ? `<span class="muted">${ico('check')} Tu as dessiné aujourd'hui</span>` : `<button class="linkbtn" data-jour="dessine">J'ai dessiné aujourd'hui</button>`}
        ${etat === 'repos' ? `<button class="linkbtn" data-jour="">${ico('moon')} Repos aujourd'hui (annuler)</button>` : etat ? '' : `<button class="linkbtn" data-jour="repos">Je me repose aujourd'hui</button>`}
      </div>
      <p class="muted" style="font-size:12px;margin-top:14px">Un jour de repos ne casse jamais la série. Un jour oublié est couvert par un joker (2 par semaine).</p>
    </div>`;
    dlg.querySelectorAll('[data-close]').forEach(b => b.onclick = () => dlg.close());
    dlg.querySelector('[data-timer]').onclick = () => { dlg.close(); startTimer(10); };
    dlg.querySelectorAll('[data-jour]').forEach(b => b.onclick = () => {
      setJour(b.dataset.jour || null);
      toast(b.dataset.jour === 'dessine' ? "C'est noté : tu as dessiné aujourd'hui" : b.dataset.jour === 'repos' ? 'Bon repos. La série est intacte.' : 'Repos annulé');
      openTracker(); document.dispatchEvent(new CustomEvent('atelier:change'));
    });
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    if (!dlg.open) dlg.showModal();
  }

  /* ── Galerie : dessins stockés dans le navigateur (IndexedDB) ── */
  const DB = (() => {
    let p;
    const open = () => p ||= new Promise((res, rej) => {
      const r = indexedDB.open('atelier-galerie', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('dessins', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => {
      const t = db.transaction('dessins', mode), out = fn(t.objectStore('dessins'));
      t.oncomplete = () => res(out?.result); t.onerror = () => rej(t.error);
    }); };
    return { all: () => tx('readonly', s => s.getAll()), put: d => tx('readwrite', s => s.put(d)),
      del: id => tx('readwrite', s => s.delete(id)), clear: () => tx('readwrite', s => s.clear()) };
  })();

  /* ── Démarrage commun ── */
  function boot() {
    topbar();
    renderTimer();
    const f = document.createElement('footer');
    f.className = 'footer hide-focus';
    f.textContent = "L'Atelier de Manel · ta progression est enregistrée dans ce navigateur";
    document.body.appendChild(f);
    // fenêtre du tracker : à la première visite de la journée, puis via la flamme
    if (S.prefs.tracker === 'jour' && S.trackerVu !== today()) {
      S.trackerVu = today(); save();
      setTimeout(openTracker, 250);
    }
  }

  return { $, $$, esc, ico, S, save, today, addDays, weekOf, parse, dkey, streak, setJour, CAT, byId, catName, fmt, fmtLong, stars,
    progressOf, daily, card, pcard, parcoursState, row, initRows, xp, niveau, NIVEAUX, toast, refreshFlame, progDone, progNext,
    toggleProgDay, openTracker, DB, startTimer, openTimer, boot };
})();
A.boot();
