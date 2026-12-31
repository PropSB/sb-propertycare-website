/* Silvester-Feuerwerk hinter der Skyline auf der Startseite.
   Erscheint jedes Jahr automatisch vom 30.12. bis einschließlich 01.01. (Berliner Zeit).
   Vorschau an anderen Tagen: ?feuerwerk=an an die Adresse hängen. */
(function () {
  'use strict';
  var TAGE = ['12-30', '12-31', '01-01'];
  var vorschau = /[?&]feuerwerk=an(&|$)/.test(location.search);

  function istZeit() {
    if (vorschau) return true;
    var t = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Berlin', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date()).forEach(function (p) { t[p.type] = p.value; });
    return TAGE.indexOf(t.month + '-' + t.day) !== -1;
  }

  var hero = document.querySelector('.hero');
  var city = hero && hero.querySelector('.city');
  if (!city || !istZeit()) return;

  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = 'fireworks';
  canvas.setAttribute('aria-hidden', 'true');
  hero.insertBefore(canvas, city);   /* vor der Skizze im Code = optisch hinter den Häusern */

  /* Farben der Website: Mint, Salbei, Papierweiß, dazu ein warmes Gold */
  var FARBEN = ['127,207,162', '201,221,209', '244,245,242', '236,205,132'];
  var W = 0, H = 0, raketen = [], funken = [], blitze = [], naechste = 0, letzte = 0, bild = 0, sichtbar = true;
  var ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');

  function zufall(a, b) { return a + Math.random() * (b - a); }

  function ziel() {
    var stadt = Math.min(H, W * 690 / 1440);
    var dach = Math.max(H * .3, H - stadt);   /* Höhe der Dachkante */
    var gross = W > 920;
    return {
      x: W * (gross ? zufall(.54, .93) : zufall(.15, .85)),   /* am Desktop rechts neben dem Text */
      y: gross ? zufall(H * .15, dach + H * .05) : dach + stadt * zufall(.18, .38)
    };
  }

  function explosion(x, y) {
    var farbe = FARBEN[Math.floor(Math.random() * FARBEN.length)];
    var zweite = Math.random() < .4 ? FARBEN[Math.floor(Math.random() * FARBEN.length)] : farbe;
    var radius = Math.min(W * (W > 920 ? .3 : .19), H * .24, 230) * zufall(.7, 1);
    var n = Math.round(zufall(110, 150));
    blitze.push({ x: x, y: y, r: radius * .9, alter: 0, farbe: farbe });
    for (var i = 0; i < n; i++) {
      var w = zufall(0, Math.PI * 2);
      var v = radius * 1.9 * (i % 3 ? zufall(.72, 1) : zufall(.2, .6));
      funken.push({ x: x, y: y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, alter: 0,
        dauer: zufall(1.5, 2.4), farbe: i % 3 ? farbe : zweite });
    }
  }

  function starten() {
    var z = ziel();
    raketen.push({ x0: z.x + zufall(-30, 30), y0: H, x1: z.x, y1: z.y, alter: 0, dauer: zufall(.9, 1.25) });
  }

  function strich(x1, y1, x2, y2, farbe, a, breite) {
    ctx.strokeStyle = 'rgba(' + farbe + ',' + a + ')';
    ctx.lineWidth = breite;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function schritt(dt) {
    raketen = raketen.filter(function (r) {
      r.alter += dt;
      if (r.alter < r.dauer) return true;
      explosion(r.x1, r.y1);
      return false;
    });
    blitze = blitze.filter(function (b) { b.alter += dt; return b.alter < .7; });
    var bremse = Math.exp(-1.9 * dt);
    funken = funken.filter(function (f) {
      f.alter += dt;
      f.vx *= bremse; f.vy = f.vy * bremse + 42 * dt;
      f.x += f.vx * dt; f.y += f.vy * dt;
      return f.alter < f.dauer;
    });
  }

  function zeichnen() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    blitze.forEach(function (b) {   /* weicher Lichtschein */
      var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      g.addColorStop(0, 'rgba(' + b.farbe + ',' + .22 * (1 - b.alter / .7) + ')');
      g.addColorStop(1, 'rgba(' + b.farbe + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    });
    raketen.forEach(function (r) {
      function punkt(t) { var e = 1 - Math.pow(1 - Math.max(0, t), 2); return [r.x0 + (r.x1 - r.x0) * e, r.y0 + (r.y1 - r.y0) * e]; }
      var a = punkt(r.alter / r.dauer), b = punkt(r.alter / r.dauer - .07);
      strich(b[0], b[1], a[0], a[1], '244,245,242', .5, 1.5);
    });
    funken.forEach(function (f) {
      var rest = 1 - f.alter / f.dauer;
      var a = Math.min(1, rest * 2);
      strich(f.x - f.vx * .2, f.y - f.vy * .2, f.x, f.y, f.farbe, a * .5, 1.5);
      strich(f.x, f.y, f.x + .01, f.y, f.farbe, a, W > 920 ? 3.2 : 2.4);
    });
  }

  function groesse() {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (ruhig.matches) standbild();
  }

  /* Wer im Betriebssystem „Bewegung reduzieren“ gewählt hat, sieht ein stehendes Feuerwerk */
  function standbild() {
    raketen = []; funken = []; blitze = [];
    var dach = Math.max(H * .3, H - W * 690 / 1440);
    explosion(W * .64, dach - H * .04); explosion(W * .85, dach + H * .02);
    for (var i = 0; i < 30; i++) schritt(1 / 60);
    zeichnen();
  }

  function lauf(jetzt) {
    var dt = Math.min(.05, (jetzt - letzte) / 1000 || 0);
    letzte = jetzt;
    if (jetzt >= naechste) {
      if (istZeit()) {
        starten();
        if (Math.random() < .25) starten();
      } else if (!raketen.length && !funken.length) {
        stopp(); canvas.remove(); return;
      }
      naechste = jetzt + zufall(900, 1900);
    }
    schritt(dt); zeichnen();
    bild = requestAnimationFrame(lauf);
  }
  function stopp() { cancelAnimationFrame(bild); bild = 0; }
  function pruefen() {   /* läuft nur, solange der Bereich zu sehen ist */
    if (ruhig.matches) { stopp(); standbild(); return; }
    if (sichtbar && !document.hidden) {
      if (!bild) { letzte = performance.now(); bild = requestAnimationFrame(lauf); }
    } else stopp();
  }

  groesse();
  window.addEventListener('resize', groesse);
  document.addEventListener('visibilitychange', pruefen);
  if (ruhig.addEventListener) ruhig.addEventListener('change', pruefen);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { sichtbar = e[e.length - 1].isIntersecting; if (canvas.isConnected) pruefen(); }).observe(hero);
  }
  pruefen();
})();
