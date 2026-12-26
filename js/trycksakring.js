/* trycksakring.js (version 2, 26 dec 2026). Källa: D:\GamesProjects\appstore-oversikt\tryckkollen\trycksakring.js – kopiera, ändra inte per app.
 * Laddas i <head>, före spelets egen kod (efter kopskydd.js om det finns).
 * Problemet: på iPhone skickas inget «click» om sidan ritas om medan fingret ligger på knappen, till exempel när en guide flyttar sin
 * ring för att knappen krymper (:active). Spelaren trycker, och inget händer. Syns inte i en webbläsare på datorn.
 * Lagningen: kommer inget click strax efter att fingret lyfts från samma knapp skickas ett här. Kommer iPhones eget sent stoppas dubbletten. */
(function () {
  'use strict';
  if (window.__trycksakring) return;
  var X = window.__trycksakring = { version: 2, raddade: 0 };
  var VAL = 'button,a[href],summary,label,[role="button"],[role="tab"],[onclick],[data-g],[data-do],[data-id],[data-a],[data-h]';
  var ner = null, klickT = -1e4, spokT = -1e4, spokX = 0, spokY = 0, rullT = -1e4;
  var nu = function () { return performance.now(); };
  var knapp = function (e) { return e && e.closest ? e.closest(VAL) : null; };
  var nyckel = function (e) { return e.tagName + '#' + e.id + JSON.stringify(e.dataset || {}); };
  document.addEventListener('scroll', function () { rullT = nu(); }, { capture: true, passive: true });
  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    if (!e.isPrimary) { ner = null; return; }                       // två fingrar är ingen knapptryckning
    var k = knapp(e.target); ner = k && nu() - rullT > 120 ? { id: e.pointerId, k: k, n: nyckel(k), x: e.clientX, y: e.clientY, t: nu() } : null;
  }, { capture: true, passive: true });
  // spel som själva tar hand om pekningen (preventDefault) rörs inte
  ['touchstart', 'touchend'].forEach(function (n) { window.addEventListener(n, function (e) { if (e.defaultPrevented) { ner = null; X.vanta && clearTimeout(X.vanta); } }, { passive: true }); });
  window.addEventListener('pointercancel', function () { ner = null; }, { capture: true, passive: true });
  window.addEventListener('pointerup', function (e) {
    var d = ner; if (!d || e.pointerId !== d.id) return; ner = null;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14 || nu() - d.t > 1200 || rullT > d.t) return;
    X.vanta = setTimeout(function () {
      if (klickT >= d.t) return;                                    // iPhone skickade sitt eget
      var o = knapp(document.elementFromPoint(e.clientX, e.clientY)), m = o && (o === d.k || nyckel(o) === d.n) ? o : null;
      if (!m || m.disabled) return;
      spokT = nu(); spokX = e.clientX; spokY = e.clientY; X.raddade++;
      m.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: e.clientX, clientY: e.clientY }));
      spokT = nu();                                                 // tar det spelaren startade lång tid ska ett sent click ändå stoppas
    }, 90);
  }, { capture: true, passive: true });
  window.addEventListener('click', function (e) {
    if (!e.isTrusted) return;
    if (nu() - spokT < 600 && Math.hypot(e.clientX - spokX, e.clientY - spokY) < 20) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    klickT = nu();
  }, true);
})();
