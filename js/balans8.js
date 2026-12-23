/* balans8.js – tre händelser som gör att balansagentens svar kan jämföras med riktiga spelare (b7). Kopieras oförändrad in i spelet,
 * laddas efter stats8.js. Inga nya uppgifter om spelaren: bara nivå och speltid i grova steg, via samma anonyma stats8.
 *   balans8.tick(sek)          varje gång speltiden går framåt (bara när spelet är öppet)
 *   balans8.niva(n)            spelaren nådde nivå/stjärna n        → niva:<n>:m<minuter>
 *   balans8.valutaSlut()       valutan räckte inte första gången    → valuta_slut:m<minuter>
 *   balans8.ingetAttKopa()     inget går att köpa, första gången     → inget_kop:m<minuter>
 */
(function () {
  'use strict';
  var NYCKEL = 'balans8', STEG = [1, 2, 5, 10, 20, 40, 80, 160, 320, 640, 1280, 2560], s = { t: 0, sett: {} }, sparad = 0;
  try { var l = JSON.parse(localStorage.getItem(NYCKEL) || 'null'); if (l && typeof l.t === 'number' && l.sett) s = l; } catch (e) { /* börja om */ }
  function spara() { try { localStorage.setItem(NYCKEL, JSON.stringify(s)); } catch (e) { /* fullt */ } }
  function hink() { var m = s.t / 60; for (var i = 0; i < STEG.length; i++) if (m <= STEG[i]) return 'm' + STEG[i]; return 'm9999'; }
  function en(namn) { if (s.sett[namn]) return; s.sett[namn] = 1; spara(); try { if (window.stats8) window.stats8.h(namn + ':' + hink()); } catch (e) { /* ingen statistik */ } }
  window.balans8 = {
    tick: function (sek) { if (!(sek > 0) || sek > 5) return; s.t += sek; if (s.t - sparad > 15) { sparad = s.t; spara(); } },
    niva: function (n) { if (Number.isInteger(n) && n > 0 && n < 1000) en('niva:' + n); },
    valutaSlut: function () { en('valuta_slut'); },
    ingetAttKopa: function () { en('inget_kop'); },
  };
})();
