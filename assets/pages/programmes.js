/* Programmes : le programme de 30 jours (souple) et les parcours thématiques. */
(() => {
  const { $, esc, ico, byId, pcard, progDone, progNext, toggleProgDay } = A;
  const P = window.PROGRAMME;
  const main = $('#programmes');

  function render() {
    const done = progDone(), nx = progNext(), n = Object.keys(done).length, video = byId[P.video];
    main.innerHTML = `
      <h1 class="page-title">${esc(P.titre)}</h1>
      <p class="page-sub">${esc(P.description)} Tu avances à ton rythme : fais les jours dans l'ordre que tu veux, et reprends après une pause sans rien perdre.</p>
      <div class="card" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
        <div style="flex:1;min-width:220px">
          <p class="label">Avancement</p>
          <p style="font-family:var(--serif);font-size:30px;font-weight:800;letter-spacing:-.03em">${n} <span class="muted" style="font-size:18px;font-weight:400">/ 30 jours faits</span></p>
          <div class="progress"><i style="width:${Math.round(n / 30 * 100)}%"></i></div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          ${nx ? `<a class="btn btn--accent" href="#jour-${nx}">${ico('pencil')} Aller au jour ${nx}</a>` : ''}
          ${video ? `<a class="btn" href="tuto.html?id=${video.id}">${ico('play')} Voir la vidéo du programme</a>` : ''}
          <button class="btn" id="tracker">${ico('flame')} Ma série</button>
        </div>
      </div>
      <section class="section"><h2 class="section__title">Les 30 jours</h2>
        <div class="days">${P.jours.map((j, i) => {
          const d = i + 1, ok = !!done[d];
          return `<article class="day ${ok ? 'is-done' : ''} ${d === nx ? 'is-today' : ''}" id="jour-${d}">
            <div class="day__head"><span class="day__num">Jour ${d}${d === nx ? ' · à faire' : ''}</span>${ok ? `<span class="day__check" title="Fait">${ico('check')}</span>` : ''}</div>
            <h3 class="day__title">${esc(j.titre)}</h3>
            <p class="day__v"><b>Court :</b> ${esc(j.court)}</p>
            <p class="day__v"><b>Complet :</b> ${esc(j.complet)}</p>
            <div class="day__actions">
              <button class="btn btn--sm ${ok ? '' : 'btn--accent'}" data-day="${d}">${ok ? 'Remettre à faire' : `${ico('check')} C'est fait`}</button>
              ${!ok ? `<a class="btn btn--sm" href="galerie.html?jour=${d}">${ico('image')} Ajouter mon dessin</a>` : ''}
            </div>
          </article>`;
        }).join('')}</div>
      </section>
      <section class="section" id="parcours" style="scroll-margin-top:90px"><h2 class="section__title">Parcours</h2>
        <p class="page-sub">Une suite de vidéos courtes sur un même sujet. Le parcours reprend à la première vidéo pas encore vue.</p>
        <div style="display:flex;flex-wrap:wrap;gap:var(--gap)">${window.PARCOURS.map(pcard).join('')}</div>
      </section>`;
    main.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { toggleProgDay(+b.dataset.day); render(); });
    $('#tracker').onclick = () => A.openTracker();
  }
  render();
  document.addEventListener('atelier:change', render);
  if (location.hash) setTimeout(() => document.querySelector(location.hash)?.scrollIntoView({ block: 'start' }), 60);
})();
