/* NeshamaGazine — the emergency freeze, for the pages that live outside index.html
   (Games, Robo Rush 3D, the videos page, The Circle, feedback, the QR page, the covers.)

   It watches two switches:
     1. status.json  — the "technician team at work" switch the deploy uses
     2. the site's own freeze — what the owner ticks in the Emergency freeze panel

   While either is on, this page shows the technician screen instead of itself.
   Levi gets in the same way as on the main site: type "neshama", or hold the gears for 3 seconds. */
(function () {
  'use strict';
  if (window.__ngFreeze) return;
  window.__ngFreeze = 1;

  var PROJ = 'neshamagazine';
  var KEY = 'AIzaSyCR6NiDXgBtWxWnlMQJjaiES3qkgvJYrIg';
  var DOC = 'https://firestore.googleapis.com/v1/projects/' + PROJ +
            '/databases/(default)/documents/site/status?key=' + KEY;
  var DEFAULT_MSG = "We're fixing something. Back very soon!";

  var shown = false, msg = DEFAULT_MSG, owner = false;
  try { owner = sessionStorage.getItem('ng_fz_owner') === '1'; } catch (e) {}

  /* ---------- the screen ---------- */
  var GEARS =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<g fill="none" stroke="#e3bd72" stroke-width="3.4" stroke-linecap="round">' +
    '<circle cx="24" cy="26" r="9"/><circle cx="24" cy="26" r="3.2"/>' +
    '<path d="M24 9v5M24 38v5M7 26h5M36 26h5M12 14l3.5 3.5M32.5 34.5L36 38M36 14l-3.5 3.5M15.5 34.5L12 38"/>' +
    '<circle cx="45" cy="44" r="6.4"/><circle cx="45" cy="44" r="2.3"/>' +
    '<path d="M45 32v3.6M45 52.4V56M33 44h3.6M53.4 44H57M36.6 35.6l2.5 2.5M50.9 49.9l2.5 2.5M53.4 35.6l-2.5 2.5M39.1 49.9l-2.5 2.5"/>' +
    '</g></svg>';

  function build() {
    var css = document.createElement('style');
    css.textContent =
      '#ng-fz-wrap{position:fixed;inset:0;z-index:2147483000;background:#12294a;color:#f5e4cc;' +
      'display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:16px;' +
      'padding:28px max(24px,env(safe-area-inset-left,0px));text-align:left;' +
      'font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif}' +
      '#ng-fz-wrap svg{width:92px;height:92px}' +
      '#ng-fz-wrap .k{margin:0;font:800 .66rem/1 inherit;letter-spacing:.3em;text-transform:uppercase;color:#e3bd72;' +
      'display:flex;align-items:center;gap:9px}' +
      '#ng-fz-wrap .k i{width:8px;height:8px;border-radius:50%;background:#e3bd72;display:inline-block;' +
      'animation:ngfzp 1.4s ease-in-out infinite}' +
      '@keyframes ngfzp{0%,100%{opacity:1}50%{opacity:.25}}' +
      '#ng-fz-wrap h2{margin:0;max-width:22ch;font:800 clamp(1.5rem,5.4vw,2.5rem)/1.12 inherit;letter-spacing:-.02em}' +
      '#ng-fz-wrap p.s{margin:0;max-width:40ch;font:500 .96rem/1.5 inherit;opacity:.72}' +
      '#ng-fz-wrap a.h{margin-top:4px;color:#12294a;background:#e3bd72;border-radius:4px;padding:11px 22px;' +
      'font:800 .92rem/1 inherit;text-decoration:none}' +
      'html.ng-fz-on,body.ng-fz-on{overflow:hidden!important}';
    document.head.appendChild(css);

    var w = document.createElement('div');
    w.id = 'ng-fz-wrap';
    w.setAttribute('role', 'status');
    w.innerHTML =
      '<div id="ng-fz-gears">' + GEARS + '</div>' +
      '<p class="k"><i></i>Technician team at work</p>' +
      '<h2 id="ng-fz-msg"></h2>' +
      '<p class="s">This page will come back on its own the moment it is ready. Nothing is lost.</p>' +
      '<a class="h" href="/">Back to NeshamaGazine</a>';
    document.body.appendChild(w);

    /* the owner's way in: hold the gears for 3 seconds, or tap them 3 times fast */
    var hold = null, g = document.getElementById('ng-fz-gears');
    function start() { hold = setTimeout(letOwnerIn, 3000); }
    function stop() { if (hold) { clearTimeout(hold); hold = null; } }
    ['pointerdown'].forEach(function (e) { g.addEventListener(e, start); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (e) { g.addEventListener(e, stop); });
    /* on a phone: tap the gears 3 times fast */
    g.style.touchAction = 'none'; g.style.webkitUserSelect = 'none'; g.style.userSelect = 'none';
    g.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var taps = [], lastTap = 0;
    function tap() {
      var n = Date.now(); if (n - lastTap < 60) return; lastTap = n;
      taps = taps.filter(function (x) { return n - x < 2500; }); taps.push(n);
      if (taps.length >= 3) { taps = []; stop(); letOwnerIn(); }
    }
    g.addEventListener('pointerup', tap); g.addEventListener('touchend', tap, { passive: true }); g.addEventListener('click', tap);
    return w;
  }

  function letOwnerIn() {
    owner = true;
    try { sessionStorage.setItem('ng_fz_owner', '1'); } catch (e) {}
    hide();
  }

  /* the other way in: type "neshama" */
  var typed = '';
  document.addEventListener('keydown', function (e) {
    if (!e.key || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-7);
    if (typed === 'neshama') letOwnerIn();
  });

  function show() {
    if (owner) return;
    var w = document.getElementById('ng-fz-wrap') || build();
    document.getElementById('ng-fz-msg').textContent = msg || DEFAULT_MSG;
    w.style.display = 'flex';
    document.documentElement.classList.add('ng-fz-on');
    document.body.classList.add('ng-fz-on');
    shown = true;
  }
  function hide() {
    var w = document.getElementById('ng-fz-wrap');
    if (w) w.style.display = 'none';
    document.documentElement.classList.remove('ng-fz-on');
    document.body.classList.remove('ng-fz-on');
    if (shown && !owner) location.reload();   /* the freeze lifted: come back fresh */
    shown = false;
  }

  function clean(t) {
    return String(t || '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
      .trim() || DEFAULT_MSG;
  }

  /* ---------- the two switches ---------- */
  function deploySwitch() {
    return fetch('/status.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j ? { on: !!j.fixing, msg: clean(j.msg) } : null; })
      .catch(function () { return null; });
  }
  function ownerSwitch() {
    return fetch(DOC, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j) return null;
        var f = j.fields || {};
        var on = !!(f.frozen && f.frozen.booleanValue);
        /* the feedback page stays open while the site is frozen (Levi, Dec 14) */
        if (/^\/(neshamagazine\/)?feedback(\/|$)/.test(location.pathname)) on = false;
        /* a freeze left on from before Dec 13 no longer counts (Sagi asked to open the site) */
        var at = f.at && f.at.timestampValue ? Date.parse(f.at.timestampValue) : 0;
        if (on && at < Date.parse('2026-12-13T13:25:00Z')) on = false;
        /* "theme" carries which parts are frozen: freeze:a,b,c — no list means the whole site */
        var theme = (f.theme && f.theme.stringValue) || '';
        var parts = /^freeze:/.test(theme) ? theme.slice(7).split(',').filter(Boolean) : ['all'];
        return { on: on && parts.indexOf('all') > -1, msg: clean(f.msg && f.msg.stringValue) };
      })
      .catch(function () { return null; });
  }

  function check() {
    Promise.all([deploySwitch(), ownerSwitch()]).then(function (r) {
      var a = r[0], b = r[1];
      var on = (a && a.on) || (b && b.on);
      if (on) { msg = (a && a.on && a.msg) || (b && b.msg) || DEFAULT_MSG; show(); }
      else if (shown) hide();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check);
  else check();
  setInterval(check, 15000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
