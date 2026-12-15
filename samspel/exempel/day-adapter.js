// Pixel Pizzas day-adapter för samspelet, utklippt ur pizzeria/js/scenes/day.js (rad 942–1223, 0.3.0, commit bec5ba7).
// Det här är INTE en färdig modul: det ligger inne i makeDay() och använder dagens egna variabler (walker, carry,
// workT, bench, oven, customers, tapAt, interactNearest, guideStep …). Se KOPPLA-IN.md för vad ert spel behöver.
// Krokarna längre upp i makeDay finns i KOPPLA-IN.md (besok/demo/gast, play- och pops-omslagen, draw-tilläggen).

  // ---------- TILLSAMMANS (0.3.0, Carl 13 dec: «man kan vara två i samma ställe och ha det tillsammans … om man
  // besöker caféet så ser man det … och allt som händer i realtid»). Värden kör dagen som vanligt; vännerna som
  // kommer in får en egen bagare i samma kök (samma bänk, ugn och gäster). Deras tryck kommer över rummet
  // (server/src/rum.js) och körs med withB(), som byter in deras bagare, händer och arbetstimer. Värden skickar
  // läget tio gånger i sekunden; besökaren ritar bara det den får och simulerar ingenting.
  const DIRS = ['down', 'up', 'left', 'right'];
  const r1 = (v) => Math.round((v || 0) * 10) / 10;
  const pzOut = (pz) => (pz ? [pz.sauce || 0, pz.cheese || 0, pz.tops || [], r1(pz.bake), r1(pz.okT ?? T_OK), r1(pz.burnT ?? T_BURN)] : 0);
  const pzIn = (a) => (a ? { sauce: a[0] || null, cheese: a[1] || null, tops: a[2] || [], bake: a[3], okT: a[4], burnT: a[5] } : null);
  const itemOut = (c) => (c ? [c.on, pzOut(c.pz), c.mark ?? 0] : 0);
  const itemIn = (a) => (a ? { on: a[0], pz: pzIn(a[1]), mark: a[2] || undefined } : null);
  const wOut = (W) => [Math.round(W.px), Math.round(W.py), Math.max(0, DIRS.indexOf(W.dir)), W.path.length > 0 || W.keyMove ? 1 : 0];
  const others = [];   // de andra bagarna: { kod, namn, w, look, carry, workT }
  const tittare = [];  // främlingar som tittar in (rollen gast): { kod, namn, look, w: { px, py } }
  const newTittare = (kod, namn) => ({ kod, namn: namn || '?', look: { ...makeLook(seedRng([...String(kod)].reduce((a, c) => (a * 37 + c.charCodeAt(0)) >>> 0, 3))), kid: false }, w: { px: FW - 10, py: FH - 6, dir: 'up', path: [] } });
  const myKod = G.V?.me?.()?.kod || null;
  function guestLook(kod) {
    const n = [...String(kod)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const L = makeLook(seedRng(n));
    return { ...L, kid: false, top: 'chef', shirt: '#f4f1ea', accent: ['#2f8f46', '#3a7bd5', '#e8b230', '#8a4ad0', '#e07a2a'][n % 5], hat: 'chef', cap: '#f4f1ea', bag: null, phones: false, build: 5, pants: '#2b2b30', shoes: '#1c1c1c' };
  }
  function newBaker(kod, namn, at = [WS.x + 34, STAND_Y]) {
    const w = createWalker({ top: 96, bottom: FH - 5, spawn: at });
    w.setObstacles(obstacles);
    return { kod, namn: namn || '?', w, look: guestLook(kod), carry: null, workT: 0 };
  }
  // kör fn som bagaren b (hans gångare, händer och arbetstimer)
  function withB(b, fn) {
    const sv = [walker, carry, workT];
    walker = b.w; carry = b.carry; workT = b.workT;
    try { fn(); } finally { b.carry = carry; b.workT = workT; walker = sv[0]; carry = sv[1]; workT = sv[2]; }
  }
  // namnskyltarna: en spelarikon och namnet ovanför varje spelares bagare. Tryck på en som inte är din vän → vänförfrågan
  let badges = [];
  function drawBadges(ctx) {
    badges = [];
    const list = [...(gast ? [{ kod: gast.kod, namn: gast.namn, w: walker, vard: true }] : []), ...others, ...tittare];
    if (!list.length || closing) return;
    const placed = [];
    for (const b of list) {
      const self = b.kod === myKod, van = self || (b.vard && !besok?.gast) || !!G.V?.arVan?.(b.kod);
      const nm = self ? t('Du') : fit(b.namn, 60), w = textW(SMALL, nm) + 13 + (van ? 0 : 6);
      const x = Math.max(1, Math.min(FW - w - 1, Math.round(b.w.px) - (w >> 1)));
      let y = Math.max(20, Math.round(b.w.py) - 52);
      // två bagare på samma ställe: skyltarna staplas i stället för att hamna på varandra
      while (placed.some((q) => x < q.x + q.w + 1 && q.x < x + w + 1 && Math.abs(q.y - y) < 11)) y -= 11;
      placed.push({ x, y, w });
      ctx.fillStyle = self ? 'rgba(80,60,10,.9)' : 'rgba(23,21,26,.88)'; ctx.fillRect(x, y, w, 10);
      ctx.fillStyle = self ? GOLD : '#8ad8ff'; ctx.fillRect(x, y + 9, w, 1);
      ctx.drawImage(ICONS.person, x + 2, y + 1);
      ctxText(ctx, SMALL, nm, x + 10, y + 2, self ? GOLD : '#e8f6ff');
      if (!van) ctx.drawImage(ICONS.plus, x + w - 6, y + 3);
      ctx.fillStyle = self ? GOLD : '#8ad8ff'; ctx.fillRect(Math.round(b.w.px), y + 10, 1, Math.max(2, Math.round(b.w.py) - 42 - y));
      if (!self) { badges.push({ kod: b.kod, namn: b.namn, x, y, w }); ui.add('spelare:' + b.kod, x, y - 1, w, 13, b); }
    }
  }
  const badgeAt = (x, y) => badges.some((b) => x >= b.x && x < b.x + b.w && y >= b.y - 1 && y < b.y + 12);
  function befriend(b) {
    if (!G.V?.me?.()) return;
    if (G.V.arVan(b.kod) || b.kod === DEMO_KOD) { pops.add(b.w?.px ?? FW >> 1, 150, t('{0} är din vän', b.namn), '#8ad8ff'); return; }
    playRaw('click');
    G.V.fraga(b.kod).then((j) => {
      if (!j.ok) pops.add(FW >> 1, 150, t('Det gick inte just nu'), '#ff6a6a');
      else { pops.add(FW >> 1, 150, j.vanner ? t('Ni är vänner nu: {0}', b.namn) : t('Förfrågan skickad till {0}', b.namn), '#8ee03c'); if (j.vanner) G.pushTill?.(); }
    });
  }

  // ----- värden -----
  let host = null;
  function openRoom() {
    if (besok || finished || !myKod) return;
    const conn = G.V.rum(myKod, {
      msg: hostMsg,
      stangd: (why) => {
        if (!host || host.conn !== conn) return;
        host.conn = null; others.length = 0; net.on = false;
        if (!host.left && why !== 'ersatt') setTimeout(() => { if (host && !host.left && !host.conn) openRoom(); }, 4000);
      },
    });
    if (!conn) return;
    host = host || { left: false, sendT: 0, lookT: 0, looks: new Set() };
    host.conn = conn;
  }
  function sendInit() {
    host?.conn?.send({ t: 'init', save: { ...s, history: [], last: null } });
    host.looks.clear();
  }
  function hostMsg(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hej') {   // (åter)ansluten: de som redan är inne
      for (const a of m.alla || []) {
        if (a.vard || a.kod === myKod || others.some((b) => b.kod === a.kod) || tittare.some((b) => b.kod === a.kod)) continue;
        if (a.roll === 'gast') tittare.push(newTittare(a.kod, a.namn)); else others.push(newBaker(a.kod, a.namn));
      }
      net.on = others.length + tittare.length > 0;
      if (net.on) sendInit();
    } else if (m.t === 'in') {
      if (m.roll === 'gast') {
        if (!tittare.some((b) => b.kod === m.kod)) tittare.push(newTittare(m.kod, m.namn));
        pops.add(FW >> 1, 150, t('{0} tittar in', m.namn || '?'), '#8ad8ff');
      } else {
        if (!others.some((b) => b.kod === m.kod)) others.push(newBaker(m.kod, m.namn));
        pops.add(FW >> 1, 150, t('{0} kom in och bakar med dig!', m.namn || '?'), '#8ad8ff');
      }
      net.on = true; sendInit(); playRaw('door');
      G.st8?.(m.roll === 'gast' ? 'titta_in' : 'besok_in');
    } else if (m.t === 'ut') {
      const i = others.findIndex((b) => b.kod === m.kod), j = tittare.findIndex((b) => b.kod === m.kod);
      if (i >= 0) { others.splice(i, 1); pops.add(FW >> 1, 150, t('{0} gick hem', m.namn || '?'), '#d8d2c0'); }
      if (j >= 0) tittare.splice(j, 1);
      net.on = others.length + tittare.length > 0;
    } else if (m.fran && m.roll !== 'gast' && (m.t === 'tap' || m.t === 'e')) {   // bara vänner får baka
      const b = others.find((o) => o.kod === m.fran);
      if (!b || closing || finished) return;
      if (m.t === 'tap') { const x = Number(m.x), y = Number(m.y); if (Number.isFinite(x) && Number.isFinite(y)) withB(b, () => tapAt(Math.max(0, Math.min(FW, x)), Math.max(0, Math.min(FH, y)))); }
      else withB(b, interactNearest);
    }
  }
  function hostTick(dt) {
    if (!host || !(others.length || tittare.length)) return;
    if (!card && !closing) for (const b of others) withB(b, () => { walker.update(dt); if (workT > 0) workT -= dt; });
    host.sendT -= dt; host.lookT -= dt;
    if (host.sendT > 0) return;
    host.sendT = 0.1;
    if (host.lookT <= 0) { host.looks.clear(); host.lookT = 3; }   // utseendena skickas om då och då (ett tappat meddelande)
    const cs = customers.map((k) => {
      const o = { i: k.id, x: Math.round(k.x), y: Math.round(k.y), d: Math.max(0, DIRS.indexOf(k.dir)), s: k.state, w: k.wish, k: k.take ? 1 : 0, tb: k.take ? k.spot : tables.indexOf(k.table), p: r1(k.patience), pm: r1(k.pmax) };
      if (k.box) o.b = k.box;
      if (k.state === 'eat') { o.e = r1(k.eat); o.sv = pzOut(k.served); }
      if (!host.looks.has(k.id)) { o.l = k.look; host.looks.add(k.id); }
      return o;
    });
    host.conn?.send({
      t: 's', d: r1(dayT()), cl: closing ? 1 : 0, cs, bn: pzOut(bench), ov: oven.map(pzOut), ps: passItems.map(itemOut), st: stock, rs: res,
      h: [...wOut(walker), itemOut(carry), workT > 0 ? 1 : 0],
      g: others.map((b) => [b.kod, b.namn, ...wOut(b.w), itemOut(b.carry), b.workT > 0 ? 1 : 0]),
      wt: waiter ? [...wOut(waiter.w), itemOut(waiter.item)] : 0,
      tt: tittare.map((b) => [b.kod, b.namn]),
      ev: net.ev.splice(0, 40),
    });
    if (net.ev.length > 200) net.ev.length = 0;
  }

  // ----- besökaren -----
  let visit = null, visitOff = null;
  function setW(W, a, snap) {
    W.tx = a[0]; W.ty = a[1]; W.dir = DIRS[a[2]] || 'down'; W.keyMove = !!a[3]; W.path = []; W.onArrive = null;
    if (snap || Math.hypot(W.px - a[0], W.py - a[1]) > 40) { W.px = a[0]; W.py = a[1]; }
  }
  function applySnap(m) {
    const first = !visit.got;
    visit.got = true; visit.quiet = 0;
    tutT = tm - (m.d || 0);
    closing = !!m.cl;
    const old = new Map(customers.map((k) => [k.id, k]));
    customers = (m.cs || []).map((c) => {
      let k = old.get(c.i);
      if (!k) k = { id: c.i, x: c.x, y: c.y, look: c.l || visit.looks.get(c.i) || lookFor('familjer') };
      if (c.l) { k.look = c.l; visit.looks.set(c.i, c.l); }
      k.tx = c.x; k.ty = c.y; k.dir = DIRS[c.d] || 'down'; k.state = c.s; k.wish = c.w; k.take = !!c.k;
      if (k.take) k.spot = c.tb; else k.table = tables[c.tb] || tables[0];
      if (!k.take && !k.table) k.take = true;
      k.patience = c.p; k.pmax = c.pm || 1; k.box = c.b; k.eat = c.e || 0; k.served = pzIn(c.sv);
      return k;
    });
    bench = pzIn(m.bn);
    (m.ov || []).forEach((a, i) => { if (i < slots) oven[i] = pzIn(a); });
    (m.ps || []).forEach((a, i) => { if (i < 2) passItems[i] = itemIn(a); });
    if (m.st) Object.assign(stock, m.st);
    if (m.rs) Object.assign(res, m.rs);
    if (m.h) { setW(walker, m.h, first); carry = itemIn(m.h[4]); workT = m.h[5] ? 0.3 : 0; }
    const g = m.g || [];
    for (let i = others.length - 1; i >= 0; i--) if (!g.some((a) => a[0] === others[i].kod)) others.splice(i, 1);
    for (const a of g) {
      let b = others.find((o) => o.kod === a[0]);
      const isNew = !b;
      if (!b) { b = newBaker(a[0], a[1], [a[2], a[3]]); others.push(b); }
      setW(b.w, a.slice(2), isNew); b.carry = itemIn(a[6]); b.workT = a[7] ? 0.3 : 0;
    }
    if (waiter && m.wt) { setW(waiter.w, m.wt, first); waiter.item = itemIn(m.wt[4]); }
    const tt = m.tt || [];
    for (let i = tittare.length - 1; i >= 0; i--) if (!tt.some((a) => a[0] === tittare[i].kod)) tittare.splice(i, 1);
    for (const a of tt) if (!tittare.some((b) => b.kod === a[0])) tittare.push(newTittare(a[0], a[1]));
    for (const e of m.ev || []) {
      if (e[0] === 'p') pops.add(e[1], e[2], e[3], e[4]);
      else if (e[0] === 's') playRaw(e[1], e[2] || undefined);
    }
  }
  function endVisit(msg) {
    if (!visit || visit.done) return;
    visit.done = true;
    try { besok?.conn.close(); } catch { /* redan stängd */ }
    G.goto('flerspelare', { msg });
  }
  function visitUpdate(dt) {
    tm += dt; pops.update(dt); updParts(dt);
    visit.quiet += dt;
    if (visit.quiet > 12) { endVisit(t('Tappade kontakten med {0}', besok.namn)); return; }
    loop('fras', !closing && oven.some((o) => o) ? 1 : 0);
    const ease = Math.min(1, dt * 12);
    const glide = (W) => { if (W.tx === undefined) return; W.px += (W.tx - W.px) * ease; W.py += (W.ty - W.py) * ease; };
    glide(walker); for (const b of others) glide(b.w); if (waiter) glide(waiter.w);
    for (const k of customers) { if (k.tx === undefined) continue; k.x += (k.tx - k.x) * ease; k.y += (k.ty - k.y) * ease; }
    if (visit.tap) { visit.tap.t -= dt; if (visit.tap.t <= 0) visit.tap = null; }
  }
  function drawVisit(ctx) {
    const s2 = besok?.gast ? t('Du tittar in hos {0}', gast.namn) : t('Hos {0}', gast.namn), w = textW(SMALL, s2) + 16;
    ctx.fillStyle = 'rgba(23,21,26,.9)'; ctx.fillRect(4, 189, w, 11);
    ctx.drawImage(ICONS.person, 6, 191);
    ctxText(ctx, SMALL, s2, 14, 192, '#8ad8ff');
    btn(ctx, 'lamna', 4, 203, 52, 11, t('Gå hem'), { style: 'paper', font: SMALL });
    if (!visit.got) txt(ctx, t('Går in …'), FW >> 1, 150, '#fff4c0', { align: 'center', shadow: '#17151a' });
    if (visit.tap) { ctx.fillStyle = GOLD; const { x, y } = visit.tap, r = Math.round((0.4 - visit.tap.t) * 12); ctx.fillRect(x - r, y, 2 * r + 1, 1); ctx.fillRect(x, y - r, 1, 2 * r + 1); }
  }
  let botT = 2, meB = null;
  if (demo) {
    // demovännen: jag är gästbagaren, värdens bagare är en bot som följer guidens steg
    meB = newBaker(myKod || 'DU', t('Du')); others.push(meB);
    visit = { got: true, quiet: 0, done: false, looks: new Map(), tap: null };
  } else if (besok) {
    visit = { got: false, quiet: 0, done: false, looks: new Map(), tap: null };
    customers = []; walker.stop();
    besok.box.h = (m) => {
      if (m.t === 's') applySnap(m);
      else if (m.t === 'slut') endVisit(t('Dagen är slut hos {0}', besok.namn));
      else if (m.t === 'in' && m.kod !== myKod) pops.add(FW >> 1, 150, t('{0} kom in', m.namn || '?'), '#8ad8ff');
      else if (m.t === 'ut' && m.kod !== besok.kod) pops.add(FW >> 1, 150, t('{0} gick hem', m.namn || '?'), '#d8d2c0');
    };
    besok.box.c = (why) => endVisit(why === 'ersatt' ? t('Du gick in från en annan telefon') : t('{0} stängde för dagen', besok.namn));
  } else if (myKod) {
    // rummet öppnas när man har minst en vän (också om vännen läggs till mitt under dagen)
    if ((G.V.state.vanner || []).length) openRoom();
    else visitOff = G.V.on((stt) => { if (!host && stt.vanner.length && !finished) openRoom(); });
  }

  const baseUpdate = api.update, baseDown = api.down, baseClick = api.click, baseKey = api.key, baseMove = api.move;
  function demoTick(dt) {
    if (card || closing) return;
    for (const b of others) withB(b, () => { walker.update(dt); if (workT > 0) workT -= dt; });
    if (visit.tap) { visit.tap.t -= dt; if (visit.tap.t <= 0) visit.tap = null; }
    botT -= dt;
    if (botT > 0 || walker.path.length) return;
    botT = 0.8 + Math.random() * 0.9;
    const k = focusCust(), st2 = k && guideStep(k);
    if (st2 && !/Vänta|Wait/.test(st2.msg)) tapAt(st2.x, st2.y + 8);
  }
  api.besok = !!gast;
  api.update = (dt) => {
    if (besok) { visitUpdate(dt); return; }
    baseUpdate(dt);
    if (demo) demoTick(dt); else hostTick(dt);
  };
  api.down = (x, y) => {
    if (!gast) { baseDown(x, y); return; }
    if (card) { card = null; playRaw('click'); return; }
    if (closing || badgeAt(x, y)) return;
    if (onMenu(x, y)) { openMenuCard(x, y); return; }
    if (y >= 200 && x < 60) return;   // Gå hem-knappen
    visit.tap = { x: Math.round(x), y: Math.round(y), t: 0.4 };
    if (demo) { withB(meB, () => tapAt(x, y)); return; }
    if (besok.gast) { if (!visit.hint) { visit.hint = true; pops.add(FW >> 1, 150, t('Bli vänner för att baka ihop'), '#ffd23f'); } return; }
    besok.conn.send({ t: 'tap', x: Math.round(x), y: Math.round(y) });
  };
  api.click = (r) => {
    if (r.id.startsWith('spelare:')) { befriend(r.data); return; }
    if (gast) { if (r.id === 'lamna') { playRaw('click'); endVisit(''); } return; }
    baseClick(r);
  };
  api.key = (code) => {
    if (!gast) { baseKey(code); return; }
    if (card) { card = null; return; }
    if (code === 'Space' || code === 'KeyE' || code === 'Enter') { if (demo) withB(meB, interactNearest); else if (!besok.gast) besok.conn.send({ t: 'e' }); }
    if (code === 'Escape') endVisit('');
  };
  api.move = (x, y) => { baseMove(x, y); };
  // scenen byts (main.js goto): värden stänger rummet (besökarna får «slut»), besökaren går ut
  api.leave = () => {
    visitOff?.();
    if (host) { host.left = true; host.conn?.send({ t: 'slut' }); host.conn?.close(); host.conn = null; }
    if (besok && visit && !visit.done) { visit.done = true; try { besok.conn.close(); } catch { /* ok */ } }
  };
