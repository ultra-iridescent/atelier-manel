/* Accueil : une chose à la une, 4 raccourcis, quelques rangées (pas trop pour ne pas noyer). */
(() => {
  const { $, esc, ico, S, CAT, byId, card, pcard, row, initRows, daily, stars, fmtLong, catName } = A;

  function render() {
    const enCours = S.vus.map(id => byId[id]).filter(t => t && !S.done[t.id] && (S.pos[t.id] || 0) > 2);
    const dernier = S.vus.map(id => byId[id]).find(Boolean);
    const faciles = daily(CAT.filter(t => t.vertical && t.difficulte === 1 && !S.done[t.id]), 'cinq');

    // à la une : on reprend ce qui est commencé, sinon une découverte facile qui change chaque jour
    let une = enCours[0], why = 'Tu avais commencé cette vidéo : elle reprend là où tu t\'étais arrêtée.', cta = 'Reprendre';
    if (!une) { une = faciles[0] || CAT[0]; why = 'La découverte du jour : courte et accessible.'; cta = 'Regarder'; }

    const rows = [];
    if (enCours.length) rows.push(row({ title: 'Reprendre', items: enCours.slice(0, 12) }));
    if (dernier) {
      const proches = daily(CAT.filter(t => t.categorie === dernier.categorie && t.id !== dernier.id && !S.done[t.id]), 'proche');
      if (proches.length) rows.push(row({ title: `Parce que tu as regardé « ${dernier.titre_fr} »`, why: `D'autres vidéos de la catégorie « ${catName(dernier.categorie)} »`,items: proches.slice(0, 12), more: `catalogue.html?cat=${dernier.categorie}` }));
    }
    rows.push(row({ title: "J'ai 5 minutes", why: 'Des vidéos de moins d\'une minute, faciles', items: faciles.slice(0, 14), more: 'catalogue.html?duree=court&etoiles=1' }));
    rows.push(row({ title: 'Parcours', why: 'Des vidéos dans un ordre logique, pour apprendre un sujet pas à pas', items: [], html: window.PARCOURS.map(pcard).join(''), more: 'programmes.html#parcours' }));
    const tl = CAT.filter(t => t.categorie === 'timelapse');
    rows.push(row({ title: 'Timelapse : regarder dessiner', why: 'Pour voir une illustration se construire du début à la fin, sans pression', items: tl.concat(daily(CAT.filter(t => t.categorie === 'processus-illustration'), 'tl')).slice(0, 14), more: 'catalogue.html?cat=timelapse' }));
    const favs = CAT.filter(t => S.favs[t.id]);
    if (favs.length) rows.push(row({ title: 'Mes favoris', items: favs, more: 'catalogue.html?fav=1' }));
    rows.push(row({ title: 'Bien démarrer', why: 'Pour être bien dans sa tête avec le dessin', items: daily(CAT.filter(t => t.categorie === 'motivation'), 'mot').slice(0, 14), more: 'catalogue.html?cat=motivation' }));
    rows.push(row({ title: 'Tutos complets', why: 'Des vidéos plus longues, à regarder quand tu as un peu de temps', items: daily(CAT.filter(t => !t.vertical && !['timelapse', 'motivation'].includes(t.categorie)), 'longs').slice(0, 16), more: 'catalogue.html?format=long' }));
    const themes = daily(['visage', 'yeux', 'cheveux', 'mains', 'expressions', 'vetements-plis', 'ombres-lumiere', 'poses', 'animaux', 'personnages', 'manga'], 'themes').slice(0, 2);
    themes.forEach(c => rows.push(row({ title: catName(c), items: daily(CAT.filter(t => t.categorie === c), c).slice(0, 14), more: `catalogue.html?cat=${c}` })));

    $('#home').innerHTML = `
      <section class="hero" aria-label="À la une">
        <div class="hero__text">
          <p class="label">${cta === 'Reprendre' ? 'En cours' : 'À la une'}</p>
          <h2 class="hero__title">${esc(une.titre_fr)}</h2>
          <p class="hero__meta">${stars(une.difficulte)}<span>${fmtLong(une.secondes)}</span><span>${esc(catName(une.categorie))}</span></p>
          <p class="hero__why">${esc(why)}</p>
          <div class="hero__actions">
            <a class="btn btn--accent" href="tuto.html?id=${encodeURIComponent(une.id)}">${ico('play')} ${cta}</a>
            <button class="btn" id="pick">${ico('dice')} Choisis pour moi</button>
            <button class="btn" id="open-tracker">${ico('flame')} Mon programme</button>
          </div>
        </div>
        <div class="hero__media ${une.vertical ? 'is-vertical' : ''}"><img src="${esc(une.miniature)}" alt=""></div>
      </section>
      <nav class="chips" style="margin-top:20px" aria-label="Raccourcis">
        <a class="chip" href="catalogue.html?duree=court">J'ai 5 minutes</a>
        <a class="chip" href="catalogue.html?etoiles=1">Quelque chose de facile</a>
        <a class="chip" href="catalogue.html?nouveau=1">Une nouvelle technique</a>
        <a class="chip" href="programmes.html">${ico('pencil')} Juste dessiner</a>
      </nav>
      ${rows.join('')}`;
    $('#open-tracker').onclick = () => A.openTracker();
    // une seule décision : une vidéo courte et facile, pas encore vue
    $('#pick').onclick = () => {
      const pool = CAT.filter(t => t.difficulte === 1 && !S.done[t.id] && t.id !== une.id);
      const t = pool[Math.floor(Math.random() * pool.length)] || une;
      location.href = `tuto.html?id=${encodeURIComponent(t.id)}`;
    };
    initRows();
  }
  render();
  document.addEventListener('atelier:change', render);
})();
