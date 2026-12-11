/* Galerie privée : les dessins restent dans ce navigateur (IndexedDB, voir A.DB), jamais envoyés ailleurs. */
(() => {
  const { $, $$, esc, ico, S, save, CAT, byId, toast, DB } = A;
  const main = $('#galerie');
  const url = new URLSearchParams(location.search);
  let items = [], urls = [], picking = false, picked = [];

  const linkLabel = d => d.tuto && byId[d.tuto] ? byId[d.tuto].titre_fr : d.jour ? `Programme · jour ${d.jour}` : '';
  const dateFr = k => A.parse(k).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

  async function load() {
    items = (await DB.all()).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    if (S.galerie !== items.length) { S.galerie = items.length; save(); }
    render();
  }

  function render() {
    urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    const src = d => { const u = URL.createObjectURL(d.blob); urls.push(u); return u; };
    const months = {};
    items.forEach(d => (months[d.date.slice(0, 7)] ||= []).push(d));
    main.innerHTML = `
      <h1 class="page-title">Ma galerie</h1>
      <p class="page-sub">Tes dessins, du plus récent au plus ancien. Ils restent privés, dans ce navigateur. Compare deux dessins pour voir le chemin parcouru.</p>
      <div class="chips">
        <button class="btn btn--accent" id="add">${ico('plus')} Ajouter un dessin</button>
        <button class="btn" id="cmp" aria-pressed="${picking}" ${items.length < 2 ? 'disabled' : ''}>${ico('compare')} ${picking ? `Choisis 2 dessins (${picked.length}/2) · annuler` : 'Comparer deux dessins'}</button>
      </div>
      ${items.length ? Object.entries(months).map(([m, list]) => `
        <section class="month"><h2>${A.parse(m + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h2>
          <div class="gallery">${list.map(d => `<button class="gitem ${picked.includes(d.id) ? 'is-picked' : ''}" data-id="${d.id}">
            ${picked.includes(d.id) ? `<span class="gitem__pick">${picked.indexOf(d.id) + 1}</span>` : ''}
            <img src="${src(d)}" alt="${esc(d.titre || 'Dessin')}" loading="lazy">
            <span class="gitem__info">${esc(d.titre || 'Sans titre')}<span>${dateFr(d.date)}${linkLabel(d) ? ' · ' + esc(linkLabel(d)) : ''}</span></span>
          </button>`).join('')}</div></section>`).join('')
        : `<div class="card" style="margin-top:24px;text-align:center"><p class="section__title">Ta galerie est vide pour l'instant</p>
           <p class="muted">Prends en photo un dessin (même un brouillon) et ajoute-le. Dans quelques semaines, tu pourras le comparer aux suivants.</p></div>`}`;
    $('#add').onclick = () => openAdd();
    $('#cmp').onclick = () => { picking = !picking; picked = []; render(); };
    $$('.gitem', main).forEach(b => b.onclick = () => {
      const id = +b.dataset.id;
      if (!picking) return openView(items.find(d => d.id === id));
      picked = picked.includes(id) ? picked.filter(x => x !== id) : [...picked, id].slice(-2);
      if (picked.length === 2) { const pair = picked.map(x => items.find(d => d.id === x)); picking = false; picked = []; render(); openCompare(pair); }
      else render();
    });
  }

  function dialog(html, wide) {
    let d = $('#gdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'gdlg'; document.body.appendChild(d); d.onclick = e => { if (e.target === d) d.close(); }; }
    d.className = 'modal' + (wide ? ' modal--wide' : '');
    d.innerHTML = `<div class="modal__inner"><button class="iconbtn modal__close" data-close aria-label="Fermer">${ico('x')}</button>${html}</div>`;
    d.querySelectorAll('[data-close]').forEach(b => b.onclick = () => d.close());
    if (!d.open) d.showModal();
    return d;
  }

  function openAdd(pre = {}) {
    let file = null;
    const opts = [...CAT].sort((a, b) => a.titre_fr.localeCompare(b.titre_fr, 'fr'));
    const d = dialog(`<h2 class="section__title">Ajouter un dessin</h2>
      <form class="form" id="f">
        <div class="drop" id="drop" tabindex="0" role="button">${ico('upload')} Choisis une image ou dépose-la ici<br><span style="font-size:13px">photo du carnet, capture d'écran…</span></div>
        <input type="file" id="file" accept="image/*" hidden>
        <label>Titre (facultatif)<input name="titre" maxlength="80" placeholder="Ex. : mes premières sphères"></label>
        <label>Date<input name="date" type="date" value="${A.today()}" max="${A.today()}" required></label>
        <label>Lié à (facultatif)<select name="lien">
          <option value="">Rien</option>
          ${pre.jour ? `<option value="jour:${pre.jour}" selected>Programme · jour ${pre.jour}</option>` : ''}
          ${opts.map(t => `<option value="tuto:${t.id}"${pre.tuto === t.id ? ' selected' : ''}>${esc(t.titre_fr)}</option>`).join('')}
        </select></label>
        <label>Notes (facultatif)<textarea name="notes" rows="3" maxlength="600" placeholder="Ce qui était difficile, ce qui t'a plu…"></textarea></label>
        <p class="notice" id="err" hidden></p>
        <div class="chips"><button class="btn btn--accent" type="submit">${ico('check')} Enregistrer</button><button class="btn" type="button" data-close>Annuler</button></div>
      </form>`);
    d.querySelectorAll('[data-close]').forEach(b => b.onclick = () => d.close());
    const drop = $('#drop', d), input = $('#file', d), err = $('#err', d);
    const setFile = f => {
      if (!f || !f.type.startsWith('image/')) { err.hidden = false; err.textContent = 'Choisis un fichier image (photo, capture…).'; return; }
      file = f; err.hidden = true;
      const u = URL.createObjectURL(f); drop.innerHTML = `<img src="${u}" alt="Aperçu">`;
    };
    drop.onclick = () => input.click();
    drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
    input.onchange = () => setFile(input.files[0]);
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('is-over'); };
    drop.ondragleave = () => drop.classList.remove('is-over');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('is-over'); setFile(e.dataTransfer.files[0]); };
    $('#f', d).onsubmit = async e => {
      e.preventDefault();
      if (!file) { err.hidden = false; err.textContent = "Ajoute d'abord l'image de ton dessin."; return; }
      const fd = new FormData(e.target), lien = fd.get('lien') || '';
      const rec = { id: Date.now(), date: fd.get('date') || A.today(), titre: fd.get('titre').trim(), notes: fd.get('notes').trim(), blob: file,
        tuto: lien.startsWith('tuto:') ? lien.slice(5) : '', jour: lien.startsWith('jour:') ? +lien.slice(5) : 0 };
      try {
        await DB.put(rec);
        navigator.storage?.persist?.(); // demande au navigateur de ne jamais effacer la galerie tout seul
        if (!S.jours[rec.date]) A.setJour('dessine', rec.date); // ajouter un dessin = ce jour-là, elle a dessiné
        d.close(); toast('Dessin ajouté : +15 points'); load();
      } catch (x) { err.hidden = false; err.textContent = "L'enregistrement a échoué : " + x.message; }
    };
  }

  function openView(dsn) {
    const u = URL.createObjectURL(dsn.blob); urls.push(u);
    const d = dialog(`<img src="${u}" alt="${esc(dsn.titre || 'Dessin')}" style="max-height:66vh;margin:0 auto 16px;border-radius:10px">
      <h2 class="section__title" style="margin-bottom:4px">${esc(dsn.titre || 'Sans titre')}</h2>
      <p class="muted">${dateFr(dsn.date)}${dsn.tuto && byId[dsn.tuto] ? ` · <a href="tuto.html?id=${encodeURIComponent(dsn.tuto)}">${esc(byId[dsn.tuto].titre_fr)}</a>` : dsn.jour ? ` · Programme, jour ${dsn.jour}` : ''}</p>
      ${dsn.notes ? `<p style="margin-top:10px;white-space:pre-wrap">${esc(dsn.notes)}</p>` : ''}
      <div class="chips" style="margin-top:18px"><button class="btn" id="del">${ico('trash')} Supprimer</button><button class="btn" data-close>Fermer</button></div>`, true);
    $('#del', d).onclick = async () => {
      if (!confirm('Supprimer ce dessin de la galerie ? Il ne pourra pas être récupéré (sauf depuis une sauvegarde).')) return;
      await DB.del(dsn.id); d.close(); toast('Dessin supprimé'); load();
    };
  }

  function openCompare(pair) {
    const [a, b] = [...pair].sort((x, y) => x.date.localeCompare(y.date) || x.id - y.id);
    const ua = URL.createObjectURL(a.blob), ub = URL.createObjectURL(b.blob); urls.push(ua, ub);
    const d = dialog(`<h2 class="section__title">Avant / après</h2>
      <div class="compare__labels"><span>Avant · ${dateFr(a.date)}</span><span>Après · ${dateFr(b.date)}</span></div>
      <div id="cmpzone">
        <div class="compare" id="cz"><img src="${ub}" alt="Après"><img class="compare__top" src="${ua}" alt="Avant"><span class="compare__line"></span></div>
        <label class="sr-only" for="cut">Curseur avant / après</label><input id="cut" type="range" min="0" max="100" value="50" style="margin-top:12px">
      </div>
      <div class="chips" style="margin-top:14px"><button class="btn" id="mode" aria-pressed="false">Côte à côte</button><button class="btn" data-close>Fermer</button></div>`, true);
    const cz = $('#cz', d), cut = $('#cut', d);
    cut.oninput = () => cz.style.setProperty('--cut', cut.value + '%');
    $('#mode', d).onclick = e => {
      const side = e.currentTarget.getAttribute('aria-pressed') !== 'true';
      e.currentTarget.setAttribute('aria-pressed', side);
      $('#cmpzone', d).innerHTML = side ? `<div class="side"><img src="${ua}" alt="Avant"><img src="${ub}" alt="Après"></div>`
        : `<div class="compare" id="cz"><img src="${ub}" alt="Après"><img class="compare__top" src="${ua}" alt="Avant"><span class="compare__line"></span></div><input id="cut" type="range" min="0" max="100" value="50" style="margin-top:12px">`;
      if (!side) { const z = $('#cz', d), c = $('#cut', d); c.oninput = () => z.style.setProperty('--cut', c.value + '%'); }
    };
  }

  load().then(() => {
    if (url.get('tuto') || url.get('jour')) openAdd({ tuto: url.get('tuto') || '', jour: +url.get('jour') || 0 });
  }).catch(e => { main.innerHTML = `<h1 class="page-title">Ma galerie</h1><p class="notice">La galerie ne peut pas s'ouvrir dans ce navigateur (${esc(e.message)}). Ouvre l'atelier avec « Ouvrir l'atelier.bat ».</p>`; });
})();
