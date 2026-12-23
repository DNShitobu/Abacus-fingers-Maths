/* Finger Abacus: offline lessons and practice. No build step, no network calls. */
(() => {
'use strict';

/* ---------- constants ---------- */
const TONES = [
  { id: 'honey', color: '#bd8059' }, { id: 'caramel', color: '#9e6745' }, { id: 'chestnut', color: '#7f4f33' },
  { id: 'cocoa', color: '#663d26' }, { id: 'espresso', color: '#4c2b1c' }, { id: 'ebony', color: '#38201a' },
];
const LANGS = [
  { id: 'en', name: 'English', speech: 'en-US' },
  { id: 'fr', name: 'Français', speech: 'fr-FR' },
  { id: 'dag', name: 'Dagbani', speech: 'en-US', pending: true },   // enabled once locales/dag.json is translated
];
const NAMES = { S: 'Shitobu', C: 'Chentiwuni' };
const BASES = [3.0, 1.05, -0.95, -2.8];                 // finger base x positions in the hand model (cm)
const BOX = { x0: -10.5, x1: 10.5, y0: -12.5, y1: 14.5 }; // world box each sprite covers

/* ---------- storage ---------- */
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage may be blocked */ } },
};
let prefs = store.get('af.prefs', null);
let progress = store.get('af.progress', {});
let wrong = store.get('af.wrong', []);
const savePrefs = () => store.set('af.prefs', prefs);

/* ---------- text ---------- */
const strings = { en: {}, fr: {}, dag: {} };
let data = null;
const lang = () => (prefs && prefs.lang) || 'en';
const t = (k, v) => {
  let s = (strings[lang()] && strings[lang()][k]) || strings.en[k] || k;
  if (v) for (const x in v) s = s.replace('{' + x + '}', v[x]);
  return s;
};
const tx = (o) => (o && (o[lang()] || o.en)) || '';
async function loadLocale(id) {
  if (strings[id] && strings[id].appName) return;
  try { const r = await fetch('locales/' + id + '.json'); strings[id] = await r.json(); } catch (e) { /* falls back to English */ }
}
const dagReady = () => !!(strings.dag && strings.dag.appName);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- sound ---------- */
let actx = null;
function beep(ok) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const notes = ok ? [660, 880] : [220, 180];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.type = 'sine'; o.connect(g); g.connect(actx.destination);
      const t0 = actx.currentTime + i * 0.13; g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.start(t0); o.stop(t0 + 0.25);
    });
  } catch (e) { /* no audio */ }
}
const nativeTTS = () => { const C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.TextToSpeech; };
function speak(text) {
  if (!prefs || prefs.voice === false) return;
  const L = (LANGS.find((l) => l.id === lang()) || LANGS[0]).speech;
  const n = nativeTTS();
  if (n) {
    n.speak({ text, lang: L, rate: 0.95, pitch: 1.05, volume: 1.0, queueStrategy: 0 }).catch(() => { /* no voice installed */ });
    return;
  }
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = L; u.rate = 0.92; u.pitch = 1.05;
    speechSynthesis.speak(u);
  } catch (e) { /* ignore */ }
}
const stopSpeech = () => {
  const n = nativeTTS();
  try { if (n) n.stop(); else speechSynthesis.cancel(); } catch (e) { /* ignore */ }
};

/* ---------- hands ---------- */
const spriteUrl = (v) => 'assets/hands/' + prefs.tone + '/' + v + '.webp';
function preloadTone() { for (let v = 0; v <= 9; v++) { const i = new Image(); i.src = spriteUrl(v); } }
const pct = (n) => (Math.round(n * 100) / 100) + '%';
function hitHTML(kind) {
  const W = BOX.x1 - BOX.x0, H = BOX.y1 - BOX.y0;
  const area = (act, x0, x1, y0, y1, label) =>
    '<button class="hit" data-kind="' + kind + '" data-act="' + act + '" aria-label="' + esc(label) + '" style="left:' + pct((x0 - BOX.x0) / W * 100) +
    ';width:' + pct((x1 - x0) / W * 100) + ';top:' + pct((BOX.y1 - y1) / H * 100) + ';height:' + pct((y1 - y0) / H * 100) + '"></button>';
  let h = '';
  BASES.forEach((x, i) => { h += area('f' + i, x - 1.0, x + 1.0, 0, 14, 'finger ' + (i + 1)); });
  h += area('th', 4.6, 10.4, -4.5, 5.5, 'thumb');
  h += area('th', -2, 4.6, -4.5, -0.2, 'thumb');
  return h;
}
function makePair(opts) {
  opts = opts || {};
  const el = document.createElement('div');
  el.className = 'pair' + (prefs.swap ? ' swap' : '');
  const hand = (kind) => {
    const flip = kind === 'tens' ? !!prefs.swap : !prefs.swap;   // thumbs always point to the middle
    return '<div class="hand" data-kind="' + kind + '"><div class="sprite' + (flip ? ' flip' : '') + '"><img class="sa" alt=""><img class="sb" alt="">' +
      (opts.interactive ? hitHTML(kind) : '') + '</div><div class="lab">' + esc(t(kind === 'tens' ? 'tensHand' : 'onesHand')) +
      '<small>' + (kind === 'tens' ? '50 · 10' : '5 · 1') + '</small></div></div>';
  };
  el.innerHTML = hand('tens') + hand('ones');
  let vals = [0, 0];
  const sprites = { tens: el.querySelector('[data-kind=tens] .sprite'), ones: el.querySelector('[data-kind=ones] .sprite') };
  const show = (sp, v) => {
    const a = sp.querySelector('.sa'), b = sp.querySelector('.sb');
    const cur = sp.dataset.cur === 'b' ? b : a, nxt = cur === a ? b : a, src = spriteUrl(v);
    if (cur.getAttribute('src') === src && cur.classList.contains('on')) return;
    nxt.src = src; nxt.classList.add('on'); cur.classList.remove('on'); sp.dataset.cur = nxt === b ? 'b' : 'a';
  };
  const api = {
    el,
    set(v) { vals = [v[0], v[1]]; show(sprites.tens, vals[0]); show(sprites.ones, vals[1]); if (opts.onChange) opts.onChange(vals.slice(), false); },
    get() { return vals.slice(); },
    value() { return vals[0] * 10 + vals[1]; },
    refresh() { api.set(vals); },
  };
  if (opts.interactive) {
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.hit'); if (!b) return;
      const i = b.dataset.kind === 'tens' ? 0 : 1; let v = vals[i];
      let th = v >= 5, up = th ? v - 5 : v;
      if (b.dataset.act === 'th') th = !th; else { const f = +b.dataset.act.slice(1); up = f < up ? f : f + 1; }
      vals[i] = up + (th ? 5 : 0); show(sprites[b.dataset.kind], vals[i]);
      if (opts.onChange) opts.onChange(vals.slice(), true);
    });
  }
  return api;
}

/* ---------- questions ---------- */
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[rnd(0, arr.length - 1)];
const pose = (v) => ({ th: v >= 5, f: v >= 5 ? v - 5 : v });
const addDirect = (a, r) => { const A = pose(a), R = pose(r); return r <= 9 && R.f >= A.f && (R.th || !A.th); };
const subDirect = (a, r) => { const A = pose(a), R = pose(r); return r >= 0 && R.f <= A.f && (A.th || !R.th); };
const MINUS = '\u2212', TIMES = '\u00d7', DIV = '\u00f7';
const GEN = {
  represent(p) {
    if (p.items) { const n = pick(p.items); return { text: '', ask: n, answer: n }; }
    if (p.tens) { const n = rnd(1, 9) * 10; return { text: '', ask: n, answer: n }; }
    const n = rnd(p.min, p.max); return { text: '', ask: n, answer: n };
  },
  add_fingers() {
    const m = Math.random();
    if (m < 0.45) { const a = rnd(1, 3), n = rnd(1, 4 - a); return { text: a + ' + ' + n, answer: a + n }; }
    if (m < 0.7) { const a = rnd(1, 3), n = rnd(1, 4 - a); return { text: a * 10 + ' + ' + n * 10, answer: (a + n) * 10 }; }
    const a1 = rnd(1, 3), n1 = rnd(1, 4 - a1), a10 = rnd(1, 3), n10 = rnd(1, 4 - a10);
    return { text: (a10 * 10 + a1) + ' + ' + (n10 * 10 + n1), answer: (a10 + n10) * 10 + a1 + n1 };
  },
  add_direct() {
    for (let k = 0; k < 60; k++) { const a = rnd(1, 8), n = rnd(1, 9), r = a + n; if (r <= 9 && addDirect(a, r) && !(a < 5 && n < 5 && a + n < 5 && Math.random() < 0.6)) return { text: a + ' + ' + n, answer: r }; }
    return { text: '2 + 5', answer: 7 };
  },
  add2_nocarry() {
    for (let k = 0; k < 80; k++) {
      const a = rnd(10, 89), b = rnd(10, 89); const a1 = a % 10, b1 = b % 10, a10 = (a - a1) / 10, b10 = (b - b1) / 10;
      if (addDirect(a1, a1 + b1) && addDirect(a10, a10 + b10) && a + b <= 99) return { text: a + ' + ' + b, answer: a + b };
    }
    return { text: '63 + 25', answer: 88 };
  },
  add_small() {
    const d = rnd(1, 4), n = rnd(5 - d, 4); if (d + n > 9) return GEN.add_small();
    const m = Math.random();
    if (m < 0.25) return { text: d * 10 + ' + ' + n * 10, answer: (d + n) * 10, hint: '+50 ' + MINUS + (5 - n) * 10 };
    const T = m < 0.6 ? pick([1, 2, 3, 5, 6, 7, 8, 9]) * 10 : 0;
    return { text: (T + d) + ' + ' + n, answer: T + d + n, hint: '+5 ' + MINUS + (5 - n) };
  },
  add_big() {
    const d = rnd(1, 9), n = rnd(Math.max(1, 10 - d), 9), tens = pick([0, 1, 2, 3, 5, 6, 7, 8]); const a = tens * 10 + d;
    return { text: a + ' + ' + n, answer: a + n, hint: '+10 ' + MINUS + (10 - n) };
  },
  sub2_noborrow() {
    for (let k = 0; k < 80; k++) {
      const a = rnd(20, 99), b = rnd(10, 89); if (b >= a) continue;
      const a1 = a % 10, b1 = b % 10, a10 = (a - a1) / 10, b10 = (b - b1) / 10;
      if (subDirect(a1, a1 - b1) && subDirect(a10, a10 - b10)) return { text: a + ' ' + MINUS + ' ' + b, answer: a - b };
    }
    return { text: '98 ' + MINUS + ' 43', answer: 55 };
  },
  sub_small() {
    const a = rnd(5, 8), n = rnd(a - 4, 4); if (n < 1) return GEN.sub_small();
    const m = Math.random();
    if (m < 0.25) return { text: a * 10 + ' ' + MINUS + ' ' + n * 10, answer: (a - n) * 10, hint: MINUS + '50 +' + (5 - n) * 10 };
    const T = m < 0.6 ? pick([1, 2, 3, 4, 5, 6, 7, 8, 9]) * 10 : 0;
    return { text: (T + a) + ' ' + MINUS + ' ' + n, answer: T + a - n, hint: MINUS + '5 +' + (5 - n) };
  },
  sub_big() {
    const d = rnd(0, 8), n = rnd(d + 1, 9), tens = pick([1, 2, 3, 4, 6, 7, 8, 9]); const a = tens * 10 + d;
    return { text: a + ' ' + MINUS + ' ' + n, answer: a - n, hint: MINUS + '10 +' + (10 - n) };
  },
  mul_small() {
    const a = rnd(2, 5), b = rnd(2, 9), r = a * b, list = []; for (let i = 0; i < b; i++) list.push(a);
    return { text: a + ' ' + TIMES + ' ' + b, answer: r, hint: list.join(' + ') };
  },
  mul_big() {
    const m = Math.random();
    if (m < 0.55) {
      const a = rnd(6, 9), b = rnd(2, 9), r = a * b;
      return { text: a + ' ' + TIMES + ' ' + b, answer: r, hint: b >= 5 ? a + ' ' + TIMES + ' 5 = ' + a * 5 + ',  ' + a + ' ' + TIMES + ' ' + (b - 5) + ' = ' + a * (b - 5) : a + ' ' + TIMES + ' ' + b + ' = ' + r };
    }
    if (m < 0.85) {
      const t = rnd(1, 3), o = rnd(1, 4), n = t * 10 + o, k = rnd(2, 4); if (n * k > 99) return GEN.mul_big();
      return { text: n + ' ' + TIMES + ' ' + k, answer: n * k, hint: t * 10 + ' ' + TIMES + ' ' + k + ' = ' + t * 10 * k + ',  ' + o + ' ' + TIMES + ' ' + k + ' = ' + o * k };
    }
    const a = rnd(1, 9); return { text: a + ' ' + TIMES + ' 10', answer: a * 10, hint: a + ' moves to the Tens Hand' };
  },
  div_exact(p) {
    const d = rnd(2, p && p.maxd ? p.maxd : 9), q = rnd(1, 9), n = d * q, list = []; for (let i = 1; i <= q; i++) list.push(d * i);
    return { text: n + ' ' + DIV + ' ' + d, answer: q, hint: list.join(', ') };
  },
  div_rem(p) {
    const d = rnd(2, p && p.maxd ? p.maxd : 9), q = rnd(1, 9), r = rnd(1, d - 1), n = d * q + r; if (n > 99) return GEN.div_rem(p);
    return { text: n + ' ' + DIV + ' ' + d, answer: q * 10 + r, rem: true, hint: d + ' ' + TIMES + ' ' + q + ' = ' + d * q + ', ' + n + ' ' + MINUS + ' ' + d * q + ' = ' + r };
  },
};
function makeQuestions(lesson, n) {
  const p = lesson.practice, seen = new Set(), out = [];
  for (let k = 0; out.length < n && k < 200; k++) {
    const q = GEN[p.type](p); const key = q.text + '|' + q.answer;
    if (seen.has(key) && k < 150) continue; seen.add(key); q.lesson = lesson.id; out.push(q);
  }
  return out;
}
const promptParts = (q) => (q.ask !== undefined ? { big: String(q.ask), small: t('show') } : { big: q.text, small: t(q.rem ? 'solveRem' : 'solve') });
const fmtAns = (q, v) => (q.rem ? Math.floor(v / 10) + ' r ' + (v % 10) : String(v));
function makeMixed(n) {
  const pool = data.lessons.filter((l) => !l.planned && l.practice && l.level >= 2), out = [], seen = new Set();
  for (let k = 0; out.length < n && k < 300; k++) {
    const l = pick(pool), q = GEN[l.practice.type](l.practice), key = q.text + '|' + q.answer;
    if (seen.has(key)) continue; seen.add(key); q.lesson = l.id; out.push(q);
  }
  return out;
}
const spoken = (q) => { const p = promptParts(q); return (p.big + '. ' + p.small).replace(/\u2212/g, ' ' + (lang() === 'fr' ? 'moins' : 'minus') + ' ').replace(/\u00d7/g, ' ' + (lang() === 'fr' ? 'fois' : 'times') + ' ').replace(/\u00f7/g, ' ' + (lang() === 'fr' ? 'divisé par' : 'divided by') + ' ').replace(/\+/g, ' ' + (lang() === 'fr' ? 'plus' : 'plus') + ' '); };
window.AF_TEST = { GEN };

/* ---------- app state and routing ---------- */
const app = document.getElementById('app');
let current = null;                 // { pair, ... } for the active screen
function go(screen, arg) { stopSpeech(); current = null; screens[screen](arg); window.scrollTo(0, 0); }
const ICON = {
  back: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  gear: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
  speaker: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/></svg>',
};
const starsStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

const screens = {
  welcome() {
    const sel = { tone: prefs ? prefs.tone : 'chestnut', lang: prefs ? prefs.lang : 'en' };
    prefs = prefs || { tone: sel.tone, lang: sel.lang, voice: true, swap: false };
    app.innerHTML = '<h1>' + esc(t('appName')) + '</h1><p class="tagline">' + esc(t('tagline')) + '</p>' +
      '<div class="board"><div class="banner">53</div><div id="pv"></div></div>' +
      '<h2>' + esc(t('chooseTone')) + '</h2><div class="tones" id="tones"></div>' +
      '<h2>' + esc(t('chooseLang')) + '</h2><div class="langs" id="langs"></div>' +
      '<button class="btn" id="go">' + esc(t('start')) + '</button>';
    const pair = makePair(); document.getElementById('pv').appendChild(pair.el); pair.set([5, 3]);
    drawTones(document.getElementById('tones'), () => pair.refresh());
    drawLangs(document.getElementById('langs'), () => go('welcome'));
    document.getElementById('go').onclick = () => { savePrefs(); go('home'); };
    savePrefs(); preloadTone();
  },
  home() {
    const lessons = data.lessons, wrongCount = wrong.length;
    let html = '<div class="top"><h1 style="font-size:24px;flex:1">' + esc(t('appName')) + '</h1><button class="icon" id="set" aria-label="' + esc(t('settings')) + '">' + ICON.gear + '</button></div>';
    if (wrongCount) html += '<button class="btn alt" id="rev">' + esc(t('review')) + ' (' + wrongCount + ')</button>';
    html += '<button class="btn" id="mix">' + esc(t('mixed')) + '</button>';
    data.levels.forEach((lv) => {
      html += '<div><div class="lvl">' + esc(t('level')) + ' ' + lv.id + ': ' + esc(tx(lv.title)) + '</div><div class="lessons">';
      lessons.filter((l) => l.level === lv.id).forEach((l) => {
        const idx = lessons.indexOf(l) + 1, st = progress[l.id] ? progress[l.id].stars : 0;
        html += '<button class="lesson' + (l.planned ? ' planned' : '') + '" data-id="' + l.id + '"><span class="n">' + idx + '</span><span class="tt">' + esc(tx(l.title)) +
          '</span><span class="st' + (st || l.planned ? '' : ' none') + '">' + (l.planned ? esc(t('soon')) : starsStr(st)) + '</span></button>';
      });
      html += '</div></div>';
    });
    app.innerHTML = html;
    document.getElementById('set').onclick = () => go('settings');
    document.getElementById('mix').onclick = () => go('quiz', { mixed: true });
    const rv = document.getElementById('rev'); if (rv) rv.onclick = () => go('quiz', { review: true });
    app.querySelectorAll('.lesson').forEach((b) => (b.onclick = () => {
      const l = lessons.find((x) => x.id === b.dataset.id); go(l.planned ? 'planned' : 'lesson', l);
    }));
  },
  planned(l) {
    app.innerHTML = '<div class="top"><button class="icon" id="bk" aria-label="' + esc(t('back')) + '">' + ICON.back + '</button><h2>' + esc(tx(l.title)) + '</h2></div><div class="card"><h2>' +
      esc(t('plannedTitle')) + '</h2><p style="margin-top:8px">' + esc(t('plannedBody')) + '</p></div>';
    document.getElementById('bk').onclick = () => go('home');
  },
  lesson(l) {
    let i = 0; const n = l.steps.length;
    app.innerHTML = '<div class="top"><button class="icon" id="bk" aria-label="' + esc(t('home')) + '">' + ICON.back + '</button><h2>' + esc(tx(l.title)) + '</h2><span class="note" id="cnt"></span></div>' +
      '<div class="board"><div class="banner" id="ban"></div><div id="pv"></div></div><div class="dots" id="dots"></div>' +
      '<div class="say" id="sayb"><span class="who" id="who"></span><p id="txt"></p></div>' +
      '<div class="row dock"><button class="btn alt grow" id="prev">' + esc(t('back')) + '</button><button class="icon solid" id="snd" aria-label="' + esc(t('replay')) + '">' + ICON.speaker + '</button><button class="btn grow" id="nxt"></button></div>';
    const pair = makePair(); document.getElementById('pv').appendChild(pair.el);
    let hands = [0, 0], banner = '';
    const draw = () => {
      const s = l.steps[i];
      if (s.hands) hands = s.hands; if (s.banner !== undefined) banner = s.banner;
      pair.set(hands); document.getElementById('ban').textContent = banner;
      const who = document.getElementById('who'); who.textContent = NAMES[s.who || 'S']; who.className = 'who ' + (s.who || 'S'); document.getElementById('sayb').className = 'say ' + (s.who || 'S');
      document.getElementById('txt').textContent = tx(s.say); speak(tx(s.say));
      document.getElementById('cnt').textContent = t('stepOf', { i: i + 1, n });
      document.getElementById('dots').innerHTML = l.steps.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('');
      document.getElementById('prev').disabled = i === 0;
      document.getElementById('nxt').textContent = i === n - 1 ? t('practice') : t('next');
    };
    document.getElementById('bk').onclick = () => go('home');
    document.getElementById('prev').onclick = () => { if (i > 0) { i--; replayTo(i); } };
    document.getElementById('nxt').onclick = () => { if (i < n - 1) { i++; draw(); } else go('quiz', { lesson: l }); };
    document.getElementById('snd').onclick = () => speak(tx(l.steps[i].say));
    const replayTo = (k) => { hands = [0, 0]; banner = ''; for (let j = 0; j <= k; j++) { const s = l.steps[j]; if (s.hands) hands = s.hands; if (s.banner !== undefined) banner = s.banner; } draw(); };
    draw();
  },
  quiz(arg) {
    let qs, lesson = arg.lesson;
    if (arg.review) qs = wrong.slice(-10).reverse().map((w) => Object.assign({}, w)); else if (arg.mixed) qs = makeMixed(20); else qs = makeQuestions(lesson, lesson.practice.count || 10);
    if (!qs.length) { app.innerHTML = '<div class="top"><button class="icon" id="bk">' + ICON.back + '</button></div><div class="card"><p>' + esc(t('reviewEmpty')) + '</p></div>'; document.getElementById('bk').onclick = () => go('home'); return; }
    let i = 0, correct = 0, checked = false;
    app.innerHTML = '<div class="top"><button class="icon" id="bk" aria-label="' + esc(t('home')) + '">' + ICON.back + '</button><h2>' + esc(arg.review ? t('review') : arg.mixed ? t('mixed') : tx(lesson.title)) + '</h2><span class="note" id="cnt"></span></div>' +
      '<p class="prompt" id="pr"></p><div class="board"><div class="num" id="rd"></div><div id="pv"></div></div>' +
      '<p class="note" id="hn">' + esc(t('tapHint')) + '</p><p class="fb" id="fb"></p>' +
      '<div class="row dock"><button class="btn alt grow" id="hint">' + esc(t('hint')) + '</button><button class="btn grow" id="chk">' + esc(t('check')) + '</button></div>';
    const $ = (id) => document.getElementById(id);
    const pair = makePair({ interactive: true, onChange: (v) => { const q = qs[i]; $('rd').textContent = q && q.rem ? v[0] + ' r ' + v[1] : v[0] * 10 + v[1]; } });
    $('pv').appendChild(pair.el);
    const ask = () => {
      const q = qs[i]; checked = false; pair.set([0, 0]); $('rd').textContent = fmtAns(q, 0);
      $('pr').innerHTML = '<span class="bigq">' + esc(promptParts(q).big) + '</span>' + esc(promptParts(q).small); $('fb').textContent = ''; $('fb').className = 'fb'; $('hn').textContent = t('tapHint');
      $('cnt').textContent = (i + 1) + '/' + qs.length; $('chk').textContent = t('check'); $('chk').className = 'btn grow'; $('hint').disabled = false;
      speak(spoken(q));
    };
    $('bk').onclick = () => go('home');
    $('hint').onclick = () => { const q = qs[i]; $('hn').textContent = q.hint ? q.hint : t('tapHint'); };
    $('chk').onclick = () => {
      const q = qs[i];
      if (checked) { i++; if (i < qs.length) ask(); else finish(); return; }
      checked = true; const ok = pair.value() === q.answer;
      if (ok) {
        correct++; beep(true); $('fb').textContent = t('right'); $('fb').className = 'fb good';
        if (arg.review) wrong = wrong.filter((w) => !(w.text === q.text && w.answer === q.answer && w.ask === q.ask));
      } else {
        beep(false); $('fb').textContent = t('wrong', { n: fmtAns(q, q.answer) }); $('fb').className = 'fb bad'; pair.set([Math.floor(q.answer / 10), q.answer % 10]);
        $('rd').textContent = fmtAns(q, q.answer);
        if (!arg.review) { wrong = wrong.filter((w) => !(w.text === q.text && w.answer === q.answer)); wrong.push({ text: q.text, ask: q.ask, answer: q.answer, rem: q.rem, lesson: q.lesson }); wrong = wrong.slice(-30); }
      }
      store.set('af.wrong', wrong); $('chk').textContent = t('continue'); $('chk').className = 'btn grow good'; $('hint').disabled = true;
    };
    const finish = () => {
      const total = qs.length, stars = correct === total ? 3 : correct >= total - 1 ? 2 : correct >= Math.ceil(total / 2) ? 1 : 0;
      if (!arg.review && !arg.mixed) { const prev = progress[lesson.id] || { stars: 0 }; progress[lesson.id] = { stars: Math.max(prev.stars, stars), best: Math.max(prev.best || 0, correct) }; store.set('af.progress', progress); }
      app.innerHTML = '<div class="card"><h2>' + esc(t('done')) + '</h2></div><div class="stars">' + starsStr(stars) + '</div><p class="prompt">' + esc(t('result', { c: correct, t: total })) + '</p>' +
        '<div class="row"><button class="btn alt grow" id="again">' + esc(t('again')) + '</button><button class="btn grow" id="home">' + esc(t('home')) + '</button></div>';
      $2('again').onclick = () => go('quiz', arg); $2('home').onclick = () => go('home');
    };
    const $2 = (id) => document.getElementById(id);
    ask();
  },
  settings() {
    const sw = (id, label, on) => '<div class="switch"><span>' + esc(label) + '</span><button class="btn alt" id="' + id + '" aria-pressed="' + on + '">' + esc(on ? t('on') : t('off')) + '</button></div>';
    app.innerHTML = '<div class="top"><button class="icon" id="bk" aria-label="' + esc(t('back')) + '">' + ICON.back + '</button><h2>' + esc(t('settings')) + '</h2></div>' +
      '<div class="card"><h3>' + esc(t('skin')) + '</h3><div class="tones" id="tones" style="margin-top:10px"></div></div>' +
      '<div class="card"><h3>' + esc(t('chooseLang')) + '</h3><div class="langs" id="langs" style="margin-top:10px"></div></div>' +
      '<div class="card">' + sw('vo', t('voice'), prefs.voice !== false) + '<div style="height:10px"></div>' + sw('sw', t('swap'), !!prefs.swap) + '</div>' +
      '<button class="btn alt" id="share">' + esc(t('share')) + '</button><button class="btn alt" id="rst">' + esc(t('reset')) + '</button>';
    const $ = (id) => document.getElementById(id);
    drawTones($('tones'), () => {}); drawLangs($('langs'), () => go('settings'));
    $('bk').onclick = () => go('home');
    $('vo').onclick = () => { prefs.voice = prefs.voice === false; savePrefs(); go('settings'); };
    $('sw').onclick = () => { prefs.swap = !prefs.swap; savePrefs(); go('settings'); };
    $('rst').onclick = () => { if (confirm(t('resetConfirm'))) { progress = {}; wrong = []; store.set('af.progress', progress); store.set('af.wrong', wrong); go('home'); } };
    $('share').onclick = () => { const text = t('shareText'); if (navigator.share) navigator.share({ title: t('appName'), text }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {}); };
  },
};

function drawTones(box, onPick) {
  box.innerHTML = TONES.map((x) => '<button class="tone" data-id="' + x.id + '" aria-label="' + x.id + '" aria-pressed="' + (prefs.tone === x.id) + '" style="background:' + x.color + '"></button>').join('');
  box.querySelectorAll('.tone').forEach((b) => (b.onclick = () => {
    prefs.tone = b.dataset.id; savePrefs(); preloadTone();
    box.querySelectorAll('.tone').forEach((o) => o.setAttribute('aria-pressed', o === b)); onPick();
  }));
}
function drawLangs(box, onPick) {
  box.innerHTML = LANGS.map((l) => {
    const off = l.pending && !dagReady();
    return '<button class="lang" data-id="' + l.id + '" aria-pressed="' + (prefs.lang === l.id) + '"' + (off ? ' disabled' : '') + '>' + esc(l.name) + (off ? ' (' + esc(t('soon')) + ')' : '') + '</button>';
  }).join('');
  box.querySelectorAll('.lang:not([disabled])').forEach((b) => (b.onclick = async () => {
    prefs.lang = b.dataset.id; savePrefs(); await loadLocale(prefs.lang); onPick();
  }));
}

/* ---------- start ---------- */
async function boot() {
  await Promise.all([loadLocale('en'), loadLocale('fr'), loadLocale('dag')]);
  data = await (await fetch('content/lessons.json')).json();
  if (prefs && prefs.lang) await loadLocale(prefs.lang);
  if (prefs && prefs.tone) { preloadTone(); go('home'); } else go('welcome');
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
})();
