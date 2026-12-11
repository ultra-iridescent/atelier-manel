// Appliqué avant l'affichage pour éviter un clignotement : taille du texte, densité, animations.
(() => {
  try {
    const p = (JSON.parse(localStorage.getItem('atelier.v1')) || {}).prefs || {};
    const r = document.documentElement;
    if (p.taille) r.dataset.taille = p.taille;
    if (p.densite) r.dataset.densite = p.densite;
    if (p.animations) r.dataset.animations = p.animations;
  } catch (e) {}
})();
