/* Page d'un tutoriel : lecteur, fiche, actions, suite du parcours ou vidéos proches. */

// Lecteur YouTube présenté comme une balise <video> : mêmes propriétés et mêmes évènements,
// pour que le reste de la page (reprise, vitesse, transcription, fin) marche à l'identique.
function lecteurYouTube(videoId) {
  const ev = {}, emit = n => (ev[n] || []).forEach(f => f());
  let p = null, pret = false;
  const P = { loop: false, addEventListener: (n, f) => (ev[n] ||= []).push(f) };
  Object.defineProperties(P, {
    currentTime: { get: () => pret ? p.getCurrentTime() : 0, set: s => pret && p.seekTo(s, true) },
    duration: { get: () => pret ? p.getDuration() : 0 },
    playbackRate: { set: r => pret && p.setPlaybackRate(r) },
    muted: { set: m => pret && (m ? p.mute() : p.unMute()) },
  });
  P.play = () => { if (pret) p.playVideo(); return Promise.resolve(); };
  P.pause = () => { if (pret) p.pauseVideo(); };
  window.onYouTubeIframeAPIReady = () => {
    p = new YT.Player('yt', { videoId, playerVars: { rel: 0, playsinline: 1, cc_load_policy: 0, hl: 'fr', modestbranding: 1 }, events: {
      onReady: () => { pret = true; emit('loadedmetadata'); },
      onStateChange: e => { if (e.data === 1) emit('play'); if (e.data === 0) { if (P.loop) { p.seekTo(0); p.playVideo(); } else emit('ended'); } },
      onError: () => emit('error'),
    } });
  };
  setInterval(() => { if (pret && p.getPlayerState() === 1) emit('timeupdate'); }, 250);
  const sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(sc);
  return P;
}
(() => {
  const { $, esc, ico, S, save, CAT, byId, stars, fmt, fmtLong, catName, toast } = A;
  const url = new URLSearchParams(location.search);
  const t = byId[url.get('id')];
  const pc = (window.PARCOURS || []).find(p => p.id === url.get('parcours') && p.ids.includes(t?.id));
  const main = $('#tuto');

  if (!t) {
    main.innerHTML = `<h1 class="page-title">Vidéo introuvable</h1><p class="page-sub">Ce lien ne correspond à aucune vidéo du catalogue.</p><a class="btn btn--accent" href="catalogue.html">Aller au catalogue</a>`;
    return;
  }
  document.title = `${t.titre_fr} · L'Atelier de Manel`;

  let suite = pc ? pc.ids.map(id => byId[id]).filter(Boolean)
    : A.daily(CAT.filter(x => x.categorie === t.categorie && x.id !== t.id), t.id).slice(0, 8);
  const memeCat = pc || suite.length >= 3;
  if (!memeCat) // catégorie presque vide : on complète avec des vidéos du même format
    suite = suite.concat(A.daily(CAT.filter(x => x.categorie !== t.categorie && x.vertical === t.vertical), t.id)).slice(0, 8);
  const idx = pc ? suite.findIndex(x => x.id === t.id) : -1;
  const next = pc ? suite[idx + 1] : null;
  // sous-titres : le français est affiché par défaut (réglable dans Progrès › Réglages)
  const pistes = t.sous_titres || [];
  const fr = pistes.find(p => p.langue === 'fr');
  const subs = pistes.map(p => `<track kind="subtitles" srclang="${p.langue}" label="${esc(p.nom)}" src="${esc(p.fichier)}"${S.prefs.soustitres && p === (fr || null) ? ' default' : ''}>`).join('');
  const lecture = fr || pistes[0];
  // en ligne, les tutos longs sont lus avec le lecteur YouTube (les fichiers sont trop lourds pour être hébergés)
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const useYT = !!t.youtube && (!local || url.has('yt') || !t.fichier);

  // fiche mémo : étapes à cocher (mémorisées), conseils, et d'où vient le contenu
  const coches = S.etapes[t.id] || [];
  const fiche = t.fiche && (t.fiche.etapes.length || t.fiche.objectif) ? `
      ${t.fiche.objectif ? `<p class="fiche-goal">${esc(t.fiche.objectif)}</p>` : ''}
      ${t.fiche.etapes.length ? `<ol class="steps" id="steps">${t.fiche.etapes.map((e, i) => `<li><button class="step ${coches.includes(i) ? 'is-done' : ''}" data-step="${i}" aria-pressed="${coches.includes(i)}">
          <span class="step__n">${coches.includes(i) ? ico('check') : i + 1}</span><span class="step__t">${esc(e)}</span></button></li>`).join('')}</ol>
        <p class="muted" style="font-size:13px;margin-top:8px" id="steps-count"></p>` : ''}
      ${t.fiche.conseils?.length ? `<p class="label" style="margin:16px 0 8px">À retenir</p><ul class="fiche-tips">${t.fiche.conseils.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
      <p class="muted" style="font-size:12px;margin-top:14px">Source : ${esc(t.fiche.source || 'fiche rédigée à la main')}.</p>`
    : `${t.observe ? `<p class="label" style="margin-bottom:8px">Ce qu'on voit dans la vidéo</p><p style="margin-bottom:14px">${esc(t.observe)}</p>` : ''}
      <p class="notice">${fr ? "La fiche n'est pas encore rédigée, mais la vidéo a des sous-titres en français (traduction automatique) et la transcription est juste en dessous."
        : "La fiche en français n'est pas encore rédigée."}</p>`;

  main.innerHTML = `
    <div class="focus-bar"><span class="muted">${esc(t.titre_fr)}</span><button class="btn btn--sm" id="unfocus">${ico('x')} Quitter le mode concentration</button></div>
    <div class="tuto ${t.vertical ? 'tuto--vertical' : ''}">
      <div>
        ${useYT ? `<div class="stage stage--yt"><div id="yt"></div><p class="subs-overlay" id="subov" hidden></p></div>`
          : `<div class="stage"><video id="v" controls preload="metadata" playsinline poster="${esc(t.miniature)}" src="${esc(t.fichier)}">${subs}</video></div>`}
        <div class="tuto__actions" aria-label="Lecture">
          <span class="filters__label" style="align-self:center">Vitesse</span>
          ${[0.5, 0.75, 1].map(r => `<button class="chip" data-rate="${r}" aria-pressed="${r === 1}">${r === 1 ? 'Normale' : String(r).replace('.', ',') + '×'}</button>`).join('')}
          ${t.vertical ? `<button class="chip" id="loop" aria-pressed="false">Revoir en boucle</button>` : ''}
          ${useYT && fr ? `<button class="chip" id="subtoggle" aria-pressed="${!!S.prefs.soustitres}">Sous-titres FR</button>` : ''}
        </div>
        <div class="tuto__head hide-focus">
          <p class="label">${esc(catName(t.categorie))}${pc ? ` · Parcours « ${esc(pc.titre)} » · ${idx + 1}/${suite.length}` : ''}</p>
          <h1 class="tuto__title">${esc(t.titre_fr)}</h1>
          <p class="tuto__meta">${stars(t.difficulte)}<span>${fmtLong(t.secondes)}</span><span>${esc(t.createur || '')}</span></p>
        </div>
        <div class="tuto__actions">
          <button class="btn" id="fav" aria-pressed="${!!S.favs[t.id]}"></button>
          <button class="btn" id="done" aria-pressed="${!!S.done[t.id]}"></button>
          <a class="btn hide-focus" href="galerie.html?tuto=${encodeURIComponent(t.id)}">${ico('image')} Ajouter mon dessin</a>
          <button class="btn hide-focus" id="focus">${ico('focus')} Mode concentration</button>
          <button class="btn" id="ttimer">${ico('clock')} Minuteur</button>
          ${next ? `<a class="btn btn--accent" href="tuto.html?id=${encodeURIComponent(next.id)}&parcours=${pc.id}">Suivante ${ico('right')}</a>` : ''}
        </div>
      </div>
      <aside>
        <section class="panel"><h2>${ico('book')} Fiche mémo</h2>${fiche}</section>
        ${lecture ? `<section class="panel"><h2>${ico('text')} Ce qui est dit</h2>
          <p class="muted" style="font-size:13px;margin-bottom:10px">${lecture.langue === 'fr' ? esc(lecture.nom) : 'En anglais'} · clique sur une ligne pour y aller dans la vidéo.</p>
          <div class="transcript" id="transcript"><p class="muted">Chargement…</p></div></section>` : ''}
        <section class="panel hide-focus"><h2>${pc ? 'Suite du parcours' : memeCat ? 'Dans la même catégorie' : 'À voir ensuite'}</h2>
          <div class="mini-list">${suite.map(x => `<a class="mini-item ${x.vertical ? '' : 'is-long'} ${x.id === t.id ? 'is-current' : ''}" href="tuto.html?id=${encodeURIComponent(x.id)}${pc ? '&parcours=' + pc.id : ''}" ${x.id === t.id ? 'aria-current="true"' : ''}>
            <img src="${esc(x.miniature)}" alt="" loading="lazy"><span><span class="mini-item__t">${S.done[x.id] ? ico('check') + ' ' : ''}${esc(x.titre_fr)}</span>
            <span class="mini-item__m">${fmt(x.secondes)} · ${'★'.repeat(x.difficulte)}</span></span></a>`).join('')}</div>
        </section>
      </aside>
    </div>`;

  const v = useYT ? lecteurYouTube(t.youtube) : $('#v');
  const favBtn = $('#fav'), doneBtn = $('#done');
  const paint = () => {
    favBtn.innerHTML = `${ico(S.favs[t.id] ? 'heartFull' : 'heart')} ${S.favs[t.id] ? 'Dans mes favoris' : 'Ajouter aux favoris'}`;
    favBtn.setAttribute('aria-pressed', !!S.favs[t.id]);
    doneBtn.innerHTML = `${ico('check')} ${S.done[t.id] ? 'Terminé' : 'Marquer comme terminé'}`;
    doneBtn.setAttribute('aria-pressed', !!S.done[t.id]);
  };
  paint();
  favBtn.onclick = () => { S.favs[t.id] ? delete S.favs[t.id] : (S.favs[t.id] = A.today()); save(); paint(); };
  const setDone = on => {
    if (on) { S.done[t.id] = A.today(); delete S.pos[t.id]; } else delete S.done[t.id];
    save(); paint();
  };
  doneBtn.onclick = () => { setDone(!S.done[t.id]); toast(S.done[t.id] ? 'Vidéo terminée : +10 points' : 'Remise à voir'); };

  // vitesse et boucle : pour dessiner en même temps que la vidéo
  main.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => {
    v.playbackRate = +b.dataset.rate;
    main.querySelectorAll('[data-rate]').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  const loop = $('#loop');
  if (loop) loop.onclick = () => { v.loop = !v.loop; loop.setAttribute('aria-pressed', v.loop); };

  // reprise là où elle s'était arrêtée, et mémorisation de la position
  v.addEventListener('loadedmetadata', () => {
    const p = S.pos[t.id] || 0;
    if (p > 3 && p < v.duration - 3) { v.currentTime = p; toast(`Reprise à ${fmt(Math.floor(p))}`); }
  }, { once: true });
  v.addEventListener('play', () => {
    S.vus = [t.id, ...S.vus.filter(x => x !== t.id)].slice(0, 40); save();
  });
  let last = 0;
  v.addEventListener('timeupdate', () => {
    if (S.done[t.id] || Math.abs(v.currentTime - last) < 4) return;
    last = v.currentTime; S.pos[t.id] = Math.floor(v.currentTime); save();
  });
  v.addEventListener('ended', () => {
    if (!S.done[t.id] && !v.loop) { setDone(true); toast(next ? 'Vidéo terminée. La suivante est prête.' : 'Vidéo terminée : +10 points'); }
  });
  v.addEventListener('error', () => {
    $('.stage').insertAdjacentHTML('afterend', `<p class="notice" style="margin-top:12px">La vidéo ne se charge pas. Vérifie que l'atelier est ouvert avec « Ouvrir l'atelier.bat » et que le fichier existe : ${esc(t.fichier)}</p>`);
  }, { once: true });

  // étapes à cocher
  const majCompte = () => { const c = $('#steps-count'); if (c) c.textContent = `${(S.etapes[t.id] || []).length} / ${t.fiche.etapes.length} étapes faites`; };
  main.querySelectorAll('[data-step]').forEach(b => b.onclick = () => {
    const i = +b.dataset.step, l = new Set(S.etapes[t.id] || []);
    l.has(i) ? l.delete(i) : l.add(i);
    S.etapes[t.id] = [...l]; save();
    const on = l.has(i);
    b.classList.toggle('is-done', on); b.setAttribute('aria-pressed', on);
    b.querySelector('.step__n').innerHTML = on ? ico('check') : i + 1;
    majCompte();
    if (on && l.size === t.fiche.etapes.length) toast('Toutes les étapes sont faites, bravo !');
  });
  majCompte();
  $('#ttimer').onclick = () => A.openTimer();
  const st = $('#subtoggle');
  if (st) st.onclick = () => { S.prefs.soustitres = !S.prefs.soustitres; save(); st.setAttribute('aria-pressed', S.prefs.soustitres); if (!S.prefs.soustitres) $('#subov').hidden = true; };

  // transcription cliquable, qui suit la lecture
  if (lecture) fetch(lecture.fichier).then(r => r.text()).then(txt => {
    const lignes = [...txt.matchAll(/(\d+):(\d\d):(\d\d)\.(\d+)\s*-->[^\n]*\n([\s\S]*?)(?:\n\n|$)/g)]
      .map(m => ({ t: +m[1] * 3600 + +m[2] * 60 + +m[3], txt: m[5].trim() })).filter(l => l.txt);
    const box = $('#transcript');
    box.innerHTML = lignes.map((l, i) => `<button data-i="${i}"><time>${fmt(l.t)}</time><span>${esc(l.txt)}</span></button>`).join('') || '<p class="muted">Rien à afficher.</p>';
    box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { v.currentTime = lignes[+b.dataset.i].t; v.play(); });
    let cur = -1;
    v.addEventListener('timeupdate', () => {
      let i = lignes.findIndex((l, k) => v.currentTime >= l.t && (!lignes[k + 1] || v.currentTime < lignes[k + 1].t));
      if (useYT) { const ov = $('#subov'); const txtNow = i >= 0 && S.prefs.soustitres ? lignes[i].txt : ''; ov.textContent = txtNow; ov.hidden = !txtNow; }
      if (i === cur || i < 0) return;
      box.querySelector('.is-now')?.classList.remove('is-now');
      const b = box.querySelector(`[data-i="${i}"]`); b.classList.add('is-now'); cur = i;
      if (!document.body.classList.contains('focus')) box.scrollTop = b.offsetTop - box.offsetTop - 60;
    });
  }).catch(() => { $('#transcript').innerHTML = '<p class="muted">La transcription ne se charge pas.</p>'; });

  // mode concentration
  const focusOn = on => { document.body.classList.toggle('focus', on); if (on) window.scrollTo(0, 0); };
  $('#focus').onclick = () => focusOn(true);
  $('#unfocus').onclick = () => focusOn(false);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('focus') && !document.querySelector('dialog[open]')) focusOn(false); });
})();
