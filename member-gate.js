/* NeshamaGazine: the games are for members. A game page opened by itself
   (not inside the games room on the website) goes back to the games room,
   where the membership check happens. Inside the games room, it asks the
   website whether this game is locked for this reader. */
(function () {
  'use strict';
  var game = (document.currentScript && document.currentScript.getAttribute('data-game')) || '';
  function home() { location.replace('/#games'); }
  var inFrame = false, parentOk = false;
  try { inFrame = window.top !== window.self; parentOk = inFrame && window.parent.location.origin === location.origin; } catch (e) { parentOk = false; }
  if (!inFrame || !parentOk) { home(); return; }
  try { if (game && window.parent.NG_GAME_LOCKED && window.parent.NG_GAME_LOCKED(game)) { window.parent.location.replace('/#games'); } } catch (e) {}
})();
