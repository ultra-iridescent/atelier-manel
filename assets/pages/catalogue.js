/* Catalogue : recherche, catégories, difficulté, durée, format. Les filtres sont gardés dans l'adresse (?cat=…). */
(() => {
  const { $, $$, esc, ico, S, CAT, card } = A;
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const url = new URLSearchParams(location.search);
  const F = {
    q: url.get('q') || '',
    cat: url.get('cat') || '',
    etoiles: (url.get('etoiles') || '').split(',').filter(Boolean).map(Number),
    duree: url.get('duree') || '',
    format: url.get('format') || '',
    nouveau: url.has('nouveau'),
    fav: url.has('fav'),
  };
  const DUREES = [['court', "Moins d'1 min", t => t.secondes <= 60], ['moyen', '1 à 10 min', t => t.secondes > 60 && t.secondes <= 600], ['long', 'Plus de 10 min', t => t.secondes > 600]];
  const cats = (window.CATEGORIES || []).filter(c => CAT.some(t => t.categorie === c.id));
  const inclus = Object.fromEntries((window.CATEGORIES || []).filter(c => c.inclut).map(c => [c.id, c.inclut]));
  let derniers = [];
  const vuCats = new Set(Object.keys(S.done).concat(S.vus).map(id => A.byId[id]?.categorie).filter(Boolean));

  $('#filters').innerHTML = `
    <label class="search">${ico('search')}<span class="sr-only">Rechercher</span>
      <input id="q" type="search" placeholder="Rechercher : yeux, mains, perspective…" value="${esc(F.q)}" autocomplete="off"></label>
    <div class="chips" aria-label="Raccourcis">
      <button class="chip" data-k="duree" data-v="court">J'ai 5 minutes</button>
      <button class="chip" data-k="facile">Quelque chose de facile</button>
      <button class="chip" data-k="nouveau">Une nouvelle technique</button>
      <button class="chip" data-k="fav">${ico('heart')} Mes favoris</button>
      <button class="btn btn--accent btn--sm" id="pick">${ico('dice')} Choisis pour moi</button>
    </div>
    <div class="chips chips--scroll" aria-label="Catégories">
      <button class="chip" data-k="cat" data-v="">Tout</button>
      ${cats.map(c => `<button class="chip" data-k="cat" data-v="${c.id}">${esc(c.nom)}</button>`).join('')}
    </div>
    <div class="filters__line">
      <span class="filters__label">Difficulté</span>
      ${[1, 2, 3].map(n => `<button class="chip" data-k="etoiles" data-v="${n}"><span class="stars">${'★'.repeat(n)}</span></button>`).join('')}
      <span class="filters__label" style="margin-left:10px">Durée</span>
      ${DUREES.map(([v, l]) => `<button class="chip" data-k="duree" data-v="${v}">${l}</button>`).join('')}
      <span class="filters__label" style="margin-left:10px">Format</span>
      <button class="chip" data-k="format" data-v="reel">Vidéos courtes</button>
      <button class="chip" data-k="format" data-v="long">Tutos complets</button>
      <button class="chip" id="reset" style="margin-left:auto">Effacer les filtres</button>
    </div>`;

  function apply() {
    const q = norm(F.q).split(/\s+/).filter(Boolean);
    let list = CAT.filter(t => {
      if (F.cat && t.categorie !== F.cat && !(F.cat === 'anatomie' && t.categorie.startsWith('anatomie'))
        && !(inclus[F.cat] || []).includes(t.categorie)) return false;
      if (F.etoiles.length && !F.etoiles.includes(t.difficulte)) return false;
      if (F.duree && !DUREES.find(d => d[0] === F.duree)[2](t)) return false;
      if (F.format === 'reel' && !t.vertical) return false;
      if (F.format === 'long' && t.vertical) return false;
      if (F.fav && !S.favs[t.id]) return false;
      if (F.nouveau && (S.done[t.id] || S.vus.includes(t.id))) return false;
      if (q.length) {
        const hay = norm([t.titre_fr, t.titre_original, A.catName(t.categorie), t.observe, t.createur].join(' '));
        if (!q.every(w => hay.includes(w))) return false;
      }
      return true;
    });
    // « nouvelle technique » : d'abord les catégories jamais explorées
    if (F.nouveau) list.sort((a, b) => vuCats.has(a.categorie) - vuCats.has(b.categorie));

    $$('#filters [data-k]').forEach(b => {
      const k = b.dataset.k, v = b.dataset.v;
      const on = k === 'cat' ? F.cat === v : k === 'etoiles' ? F.etoiles.includes(+v) : k === 'facile' ? F.etoiles.length === 1 && F.etoiles[0] === 1
        : k === 'nouveau' ? F.nouveau : k === 'fav' ? F.fav : F[k] === v;
      b.setAttribute('aria-pressed', on);
    });
    derniers = list;
    $('#count').textContent = `${list.length} vidéo${list.length > 1 ? 's' : ''}`;
    $('#results').innerHTML = list.length ? list.map(t => card(t)).join('')
      : `<p class="empty">Aucune vidéo ne correspond. <button class="linkbtn" id="reset2">Effacer les filtres</button></p>`;
    const r2 = $('#reset2'); if (r2) r2.onclick = reset;

    const p = new URLSearchParams();
    if (F.q) p.set('q', F.q); if (F.cat) p.set('cat', F.cat); if (F.etoiles.length) p.set('etoiles', F.etoiles.join(','));
    if (F.duree) p.set('duree', F.duree); if (F.format) p.set('format', F.format);
    if (F.nouveau) p.set('nouveau', 1); if (F.fav) p.set('fav', 1);
    history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
  }
  function reset() { Object.assign(F, { q: '', cat: '', etoiles: [], duree: '', format: '', nouveau: false, fav: false }); $('#q').value = ''; apply(); }

  $('#filters').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k, v = b.dataset.v;
    if (k === 'cat') F.cat = v;
    else if (k === 'etoiles') F.etoiles = F.etoiles.includes(+v) ? F.etoiles.filter(x => x !== +v) : [...F.etoiles, +v];
    else if (k === 'facile') F.etoiles = F.etoiles.length === 1 && F.etoiles[0] === 1 ? [] : [1];
    else if (k === 'nouveau' || k === 'fav') F[k] = !F[k];
    else F[k] = F[k] === v ? '' : v;
    apply();
  });
  $('#reset').onclick = reset;
  // une seule décision à prendre : on choisit au hasard parmi les résultats, en évitant ce qui est déjà vu
  $('#pick').onclick = () => {
    const pool = derniers.filter(t => !S.done[t.id]);
    const t = (pool.length ? pool : derniers)[Math.floor(Math.random() * (pool.length || derniers.length))];
    if (t) location.href = `tuto.html?id=${encodeURIComponent(t.id)}`;
    else A.toast('Aucune vidéo avec ces filtres');
  };
  let h; $('#q').addEventListener('input', e => { clearTimeout(h); h = setTimeout(() => { F.q = e.target.value; apply(); }, 120); });
  if (url.has('recherche')) $('#q').focus();
  apply();
})();
