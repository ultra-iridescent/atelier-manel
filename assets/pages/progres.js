/* Progrès : niveau, calendrier, badges, réglages, sauvegarde. */
(() => {
  const { $, $$, esc, ico, S, save, CAT, byId, toast, DB } = A;
  const main = $('#progres');
  let mois = A.today().slice(0, 7);

  const BADGES = [
    ['play', 'Premier pas', 'Terminer une première vidéo', s => s.vus >= 1],
    ['check', 'Dix vidéos', 'Terminer 10 vidéos', s => s.vus >= 10],
    ['compass', 'Curieuse', 'Explorer 5 catégories différentes', s => s.cats >= 5],
    ['compass', 'Exploratrice', 'Explorer 10 catégories différentes', s => s.cats >= 10],
    ['image', 'Premier dessin', 'Ajouter un dessin à la galerie', s => s.dessins >= 1],
    ['image', 'Carnet qui se remplit', 'Ajouter 10 dessins', s => s.dessins >= 10],
    ['pencil', 'Une semaine de dessin', 'Dessiner 7 jours (pas forcément à la suite)', s => s.jours >= 7],
    ['pencil', 'Persévérante', 'Dessiner 20 jours', s => s.jours >= 20],
    ['flame', 'Mi-parcours', 'Faire 15 jours du programme', s => s.prog >= 15],
    ['trophy', 'Programme terminé', 'Faire les 30 jours du programme', s => s.prog >= 30],
    ['star', 'Parcours complet', 'Terminer toutes les vidéos d\'un parcours', s => s.parcours >= 1],
    ['moon', 'Le repos fait partie du travail', 'Prendre un jour de repos', s => s.repos >= 1],
  ];

  function stats() {
    const ids = Object.keys(S.done);
    return {
      vus: ids.length, cats: new Set(ids.map(id => byId[id]?.categorie).filter(Boolean)).size,
      dessins: S.galerie || 0, jours: Object.values(S.jours).filter(v => v === 'dessine').length,
      repos: Object.values(S.jours).filter(v => v === 'repos').length, prog: Object.keys(A.progDone()).length,
      parcours: window.PARCOURS.filter(p => p.ids.every(id => S.done[id])).length,
    };
  }

  function calendar(st) {
    const first = A.parse(mois + '-01'), t = A.today();
    const offset = (first.getDay() + 6) % 7, nb = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells = Array.from({ length: offset }, () => '<span class="vide"></span>');
    for (let d = 1; d <= nb; d++) {
      const k = `${mois}-${String(d).padStart(2, '0')}`, v = S.jours[k];
      const cls = [v === 'dessine' ? 'dessine' : v === 'repos' ? 'repos' : st.jokers[k] ? 'joker' : '', k === t ? 'aujourdhui' : ''].join(' ');
      const tip = v === 'dessine' ? 'dessiné' : v === 'repos' ? 'repos' : st.jokers[k] ? 'couvert par un joker' : '';
      cells.push(`<span class="${cls}" title="${d}${tip ? ' : ' + tip : ''}">${v === 'repos' ? ico('moon') : d}</span>`);
    }
    return cells.join('');
  }

  function render() {
    const n = A.niveau(), st = A.streak(), s = stats();
    const label = A.parse(mois + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const P = S.prefs;
    const opt = (key, val, txt) => `<button class="chip" data-pref="${key}" data-v="${val}" aria-pressed="${P[key] === val}">${txt}</button>`;
    main.innerHTML = `
      <h1 class="page-title">Mes progrès</h1>
      <p class="page-sub">Tout ce que tu as déjà fait. Les points récompensent l'effort et la curiosité, pas la perfection du dessin.</p>
      <div class="card level">
        <div class="level__ring" style="--p:${Math.round(n.pct * 100)}%"><span>${n.n}</span></div>
        <div style="flex:1;min-width:220px">
          <p class="label">Niveau ${n.n}</p>
          <p class="section__title" style="margin:2px 0 6px">${esc(n.nom)}</p>
          <p class="muted" style="font-size:14px">${n.xp} points${n.suivant ? ` · encore ${n.reste} pour « ${esc(n.suivant)} »` : ' · niveau maximum'}</p>
          <div class="progress"><i style="width:${Math.round(n.pct * 100)}%"></i></div>
          <p class="muted" style="font-size:12px;margin-top:8px">Vidéo terminée +10 · jour du programme +20 · dessin ajouté +15 · journée de dessin +5</p>
        </div>
      </div>
      <section class="section"><div class="stats">
        <div class="stat"><p class="stat__n">${st.serie}</p><p class="stat__l">jour${st.serie > 1 ? 's' : ''} de série ${ico('flame')}</p></div>
        <div class="stat"><p class="stat__n">${s.jours}</p><p class="stat__l">jour${s.jours > 1 ? 's' : ''} dessiné${s.jours > 1 ? 's' : ''} au total</p></div>
        <div class="stat"><p class="stat__n">${s.prog}<span class="muted" style="font-size:18px;font-weight:400"> / 30</span></p><p class="stat__l">jours du programme</p></div>
        <div class="stat"><p class="stat__n">${s.vus}</p><p class="stat__l">vidéos terminées</p></div>
        <div class="stat"><p class="stat__n">${s.dessins}</p><p class="stat__l">dessins dans la galerie</p></div>
      </div></section>
      <section class="section"><h2 class="section__title">Calendrier</h2>
        <div class="card" style="max-width:480px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
            <button class="iconbtn" id="prev" aria-label="Mois précédent">${ico('left')}</button>
            <span style="text-transform:capitalize;font-weight:600">${label}</span>
            <button class="iconbtn" id="next" aria-label="Mois suivant" ${mois >= A.today().slice(0, 7) ? 'disabled style="opacity:.4"' : ''}>${ico('right')}</button>
          </div>
          <div class="cal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<span class="cal__h vide">${d}</span>`).join('')}${calendar(st)}</div>
          <div class="legend"><span><i style="background:var(--c10)"></i>dessiné</span><span><i style="background:var(--c10-soft)"></i>repos</span>
            <span><i style="border:1.5px dashed var(--c10)"></i>joker</span><span><i style="background:color-mix(in srgb,var(--c60) 60%,var(--c30))"></i>pas dessiné (aucune pénalité)</span></div>
          <p class="muted" style="font-size:13px;margin-top:12px">${st.restants} joker${st.restants > 1 ? 's' : ''} restant${st.restants > 1 ? 's' : ''} cette semaine. Ils se rechargent chaque lundi.</p>
        </div>
      </section>
      <section class="section"><h2 class="section__title">Badges</h2>
        <div class="badges">${BADGES.map(([i, t, d, ok]) => `<div class="badge ${ok(s) ? 'is-on' : ''}"><span class="badge__ico">${ico(i)}</span>
          <span><span class="badge__t">${t}</span><br><span class="badge__d">${d}</span></span></div>`).join('')}</div>
      </section>
      <section class="section"><h2 class="section__title">Réglages</h2>
        <div class="settings">
          <div class="setting"><p class="setting__t">Animations</p><div class="chips">${opt('animations', 'auto', 'Comme le système')}${opt('animations', 'on', 'Oui')}${opt('animations', 'off', 'Non')}</div></div>
          <div class="setting"><p class="setting__t">Taille du texte</p><div class="chips">${opt('taille', 'normal', 'Normale')}${opt('taille', 'grand', 'Grande')}</div></div>
          <div class="setting"><p class="setting__t">Densité de l'affichage</p><div class="chips">${opt('densite', 'aeree', 'Aérée')}${opt('densite', 'compacte', 'Compacte')}</div></div>
          <div class="setting"><p class="setting__t">Suivi du programme à l'ouverture</p><div class="chips">${opt('tracker', 'jour', 'Une fois par jour')}${opt('tracker', 'jamais', 'Jamais (flamme seulement)')}</div></div>
          <div class="setting"><p class="setting__t">Sous-titres français par défaut</p><div class="chips">${opt('soustitres', true, 'Oui')}${opt('soustitres', false, 'Non')}</div></div>
        </div>
      </section>
      <section class="section"><h2 class="section__title">Sauvegarde</h2>
        <div class="card">
          <p class="muted" style="margin-bottom:14px">La progression et la galerie sont enregistrées dans ce navigateur. Télécharge une sauvegarde de temps en temps : elle permet de tout récupérer si le navigateur est réinitialisé, ou de passer sur un autre ordinateur.</p>
          <div class="chips"><button class="btn btn--accent" id="export">${ico('download')} Télécharger une sauvegarde</button>
            <button class="btn" id="import">${ico('upload')} Restaurer une sauvegarde</button><input type="file" id="importfile" accept=".json,application/json" hidden></div>
        </div>
      </section>`;

    $('#prev').onclick = () => { mois = A.addDays(mois + '-01', -1).slice(0, 7); render(); };
    $('#next').onclick = () => { if (mois < A.today().slice(0, 7)) { mois = A.addDays(mois + '-01', 32).slice(0, 7); render(); } };
    $$('[data-pref]').forEach(b => b.onclick = () => {
      const k = b.dataset.pref, raw = b.dataset.v, v = raw === 'true' ? true : raw === 'false' ? false : raw;
      S.prefs[k] = v; save();
      if (['taille', 'densite', 'animations'].includes(k)) document.documentElement.dataset[k] = v;
      render();
    });
    $('#export').onclick = exporter;
    $('#import').onclick = () => $('#importfile').click();
    $('#importfile').onchange = e => e.target.files[0] && importer(e.target.files[0]);
  }

  const toDataURL = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });

  async function exporter() {
    const dessins = await DB.all();
    const data = { format: 'atelier-sauvegarde', version: 1, date: new Date().toISOString(), etat: S,
      dessins: await Promise.all(dessins.map(async d => { const { blob, ...rest } = d; return { ...rest, image: await toDataURL(blob) }; })) };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = `atelier-sauvegarde-${A.today()}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Sauvegarde téléchargée');
  }

  async function importer(file) {
    let data;
    try { data = JSON.parse(await file.text()); } catch (e) { return toast("Ce fichier n'est pas une sauvegarde lisible"); }
    if (data.format !== 'atelier-sauvegarde' || !data.etat) return toast("Ce fichier n'est pas une sauvegarde de l'Atelier");
    if (!confirm(`Restaurer la sauvegarde du ${new Date(data.date).toLocaleDateString('fr-FR')} ? La progression et la galerie actuelles seront remplacées.`)) return;
    try {
      await DB.clear();
      for (const d of data.dessins || []) { const { image, ...rest } = d; await DB.put({ ...rest, blob: await (await fetch(image)).blob() }); }
      localStorage.setItem('atelier.v1', JSON.stringify(data.etat));
      location.reload();
    } catch (e) { toast('La restauration a échoué : ' + e.message); }
  }

  render();
  document.addEventListener('atelier:change', render);
})();
