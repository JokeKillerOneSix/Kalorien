'use strict';
/* Motivations-Männchen, Serien und Abzeichen.
   Wird vor app.js geladen und nutzt dessen Helfer erst beim Aufruf. */

const MASCOT_COLORS = ['#7fcf9e', '#93a4ff', '#f2a35e', '#f29bc0', '#b9a3f5', '#e7c66b'];
// frühere, grellere Farben auf die neue Palette abbilden
const LEGACY_COLORS = { '#4ade80': '#7fcf9e', '#60a5fa': '#93a4ff', '#fb923c': '#f2a35e', '#f472b6': '#f29bc0', '#a78bfa': '#b9a3f5', '#facc15': '#e7c66b' };
const mascotColor = (c) => LEGACY_COLORS[c] || (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : MASCOT_COLORS[0]);

// ---------- Zeichnung ----------
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, '0')).join('');
}

/** SVG des Männchens. mood: sleepy | wave | happy | flex | clap | cheer | encourage | party */
function mascotSvg({ sex = 'm', color = MASCOT_COLORS[0], mood = 'happy', size = 110, anim = true, outfit = null } = {}) {
  color = mascotColor(color);
  const dark = shade(color, 0.62);
  const belly = shade(color, 1.25);
  const arms = {
    down: ['M33,82 Q21,94 25,106', 'M87,82 Q99,94 95,106'],
    wave: ['M33,82 Q21,94 25,106', 'M87,80 Q103,66 101,48'],
    cheer: ['M33,80 Q17,64 19,46', 'M87,80 Q103,64 101,46'],
    flex: ['M33,82 L17,82 L17,64', 'M87,82 L103,82 L103,64'],
    clap: ['M33,84 Q45,100 57,94', 'M87,84 Q75,100 63,94'],
    hug: ['M33,84 Q24,98 34,104', 'M87,84 Q96,98 86,104']
  };
  const armSet = { sleepy: 'down', wave: 'wave', happy: 'down', flex: 'flex', clap: 'clap', cheer: 'cheer', encourage: 'hug', party: 'cheer' }[mood] || 'down';
  const [la, ra] = arms[armSet];
  const W = wearLayers(outfit, la, ra);
  const eyes = {
    open: '<circle cx="49" cy="63" r="5" fill="#1b1f24"/><circle cx="71" cy="63" r="5" fill="#1b1f24"/><circle cx="50.5" cy="61.5" r="1.6" fill="#fff"/><circle cx="72.5" cy="61.5" r="1.6" fill="#fff"/>',
    closed: '<path d="M44,64 Q49,67 54,64 M66,64 Q71,67 76,64" stroke="#1b1f24" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
    happy: '<path d="M44,65 Q49,58 54,65 M66,65 Q71,58 76,65" stroke="#1b1f24" stroke-width="3" fill="none" stroke-linecap="round"/>',
    soft: '<circle cx="49" cy="64" r="4.5" fill="#1b1f24"/><circle cx="71" cy="64" r="4.5" fill="#1b1f24"/><path d="M43,56 L54,58 M77,56 L66,58" stroke="#1b1f24" stroke-width="2" stroke-linecap="round"/>'
  };
  const eyeSet = { sleepy: 'closed', happy: 'happy', cheer: 'happy', party: 'happy', clap: 'happy', encourage: 'soft' }[mood] || 'open';
  const mouths = {
    smile: '<path d="M52,76 Q60,84 68,76" stroke="#1b1f24" stroke-width="3" fill="none" stroke-linecap="round"/>',
    open: '<path d="M50,74 Q60,92 70,74 Z" fill="#1b1f24"/><path d="M54,82 Q60,87 66,82" fill="#f87171"/>',
    small: '<path d="M55,79 Q60,82 65,79" stroke="#1b1f24" stroke-width="3" fill="none" stroke-linecap="round"/>',
    o: '<ellipse cx="60" cy="79" rx="3.5" ry="4" fill="#1b1f24"/>'
  };
  const mouthSet = { sleepy: 'o', happy: 'smile', wave: 'smile', flex: 'open', clap: 'open', cheer: 'open', party: 'open', encourage: 'small' }[mood] || 'smile';
  const hair = sex === 'f'
    ? `<path d="M36,46 Q46,26 66,28 Q86,30 88,52 Q76,38 58,40 Q46,41 36,46 Z" fill="${dark}"/>
       <path d="M86,44 Q102,52 96,74 Q92,62 84,56 Z" fill="${dark}"/>
       <circle cx="87" cy="44" r="5" fill="#f472b6"/>`
    : `<path d="M50,32 Q56,20 62,30 Q66,22 70,32" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  const extras = mood === 'sleepy'
    ? '<text x="88" y="34" font-size="13" font-weight="700" fill="#9aa5b1">z</text><text x="97" y="24" font-size="10" font-weight="700" fill="#9aa5b1">z</text>'
    : mood === 'flex'
      ? `<circle cx="17" cy="70" r="5" fill="${color}"/><circle cx="103" cy="70" r="5" fill="${color}"/>`
      : mood === 'party' && !W.hasHat ? '<path d="M50,30 L60,6 L70,30 Z" fill="#facc15"/><circle cx="60" cy="6" r="3" fill="#f472b6"/>' : '';
  const cls = anim ? `mascot m-${mood}` : 'mascot';
  return `<svg class="${cls}" width="${size}" height="${Math.round(size * 1.17)}" viewBox="0 0 120 140" aria-hidden="true">
    <ellipse cx="60" cy="133" rx="30" ry="4" fill="rgba(0,0,0,.35)"/>
    <g class="m-body">
      ${W.back}
      <ellipse cx="47" cy="127" rx="9" ry="5" fill="${dark}"/><ellipse cx="73" cy="127" rx="9" ry="5" fill="${dark}"/>
      ${W.shoes}
      <g class="m-arm-l"><path d="${la}" stroke="${dark}" stroke-width="9" fill="none" stroke-linecap="round"/>${W.sleeveL}</g>
      <g class="m-arm-r"><path d="${ra}" stroke="${dark}" stroke-width="9" fill="none" stroke-linecap="round"/>${W.sleeveR}</g>
      <path d="M32,62 Q32,32 60,32 Q88,32 88,62 L88,104 Q88,126 60,126 Q32,126 32,104 Z" fill="${color}"/>
      ${W.hasTop ? W.top : `<ellipse cx="60" cy="102" rx="17" ry="15" fill="${belly}" opacity=".55"/>`}
      ${W.neck}
      ${sex === 'm' && W.hasHat ? '' : hair}
      ${W.hat}
      ${eyes[eyeSet]}
      ${W.glasses}
      <circle cx="41" cy="73" r="4" fill="#f472b6" opacity=".45"/><circle cx="79" cy="73" r="4" fill="#f472b6" opacity=".45"/>
      ${mouths[mouthSet]}
      ${W.phones}
      ${extras}
    </g>
  </svg>`;
}

// ---------- Stimmung & Sprüche ----------
const PHRASES = {
  sleepy: ['Guten Morgen! ☀️ Was gab’s zum Frühstück?', 'Uaaah … Zeit fürs Frühstück, {name}!', 'Neuer Tag, neue Chance. Leg los, {name}!'],
  wave: ['Hey {name}! Hast du schon was gegessen? Trag’s ein!', 'Ich warte auf deinen ersten Eintrag 👀', 'Na, was steht heute auf dem Speiseplan?'],
  happy: ['Läuft bei dir, {name}! 👍', 'Schön im Plan – weiter so!', 'Du machst das super. Ich bin stolz auf dich!', 'Genau so geht’s. Schritt für Schritt!'],
  flex: ['Eiweißziel geschafft! 💪 Deine Muskeln sagen Danke!', 'Protein-Profi! Stark, {name}!', 'Eiweiß ✔️ – heute bist du unaufhaltsam!'],
  clap: ['Gewicht eingetragen – dranbleiben lohnt sich! 👏', 'Super, dass du dich gewogen hast!', 'Daten sind dein Kompass. Toll gemacht!'],
  cheer: ['Tagesziel getroffen – Punktlandung! 🎯', 'Kalorien und Eiweiß perfekt! Wahnsinn, {name}!', 'Heute war ein richtig guter Tag! 🙌'],
  encourage: ['Heute war es etwas mehr – kein Problem. Morgen ist ein neuer Tag! 💛', 'Ein Tag ändert gar nichts. Die Woche zählt!', 'Genuss gehört dazu. Morgen geht’s entspannt weiter.', 'Ich hab dich trotzdem lieb 😊 Weiter geht’s!'],
  party: ['Neues Abzeichen! 🎉 Du bist der Hammer!', 'Party! 🥳 Das hast du dir verdient!']
};
let phraseOffset = 0;

function dayInGoal(k) {
  const g = goalsNow();
  if (!g.kcal || !dayEntries(k).length) return false;
  const r = dayTotals(k).kcal / g.kcal;
  const goal = db.profile ? db.profile.goal : 'maintain';
  const [lo, hi] = goal === 'lose' ? [0.75, 1.05] : goal === 'gain' ? [0.95, 1.15] : [0.9, 1.1];
  return r >= lo && r <= hi;
}
function dayProteinOk(k) {
  const g = goalsNow();
  return !!g.protein && dayEntries(k).length > 0 && dayTotals(k).protein >= g.protein * 0.95;
}

/** Stimmung des Männchens für einen Tag */
function moodFor(k) {
  const g = goalsNow();
  const entries = dayEntries(k);
  const t = dayTotals(k);
  const weighedToday = db.weights.some((w) => w.date === k);
  if (!entries.length) return weighedToday ? 'clap' : new Date().getHours() < 11 ? 'sleepy' : 'wave';
  if (g.kcal && t.kcal > g.kcal * 1.1) return 'encourage';
  const proteinOk = dayProteinOk(k);
  if (proteinOk && dayInGoal(k) && t.kcal >= g.kcal * 0.9) return 'cheer';
  if (proteinOk) return 'flex';
  if (weighedToday && entries.length < 3) return 'clap';
  return 'happy';
}
function phraseFor(mood, k) {
  const list = PHRASES[mood];
  const seed = parseInt(k.replace(/-/g, ''), 10) + phraseOffset;
  return list[seed % list.length].replace('{name}', db.profile ? db.profile.name : '');
}
function mascotSettings() {
  const ms = { enabled: true, sex: db.profile ? db.profile.sex : 'm', color: MASCOT_COLORS[0], ...(db.mascot || {}) };
  ms.color = mascotColor(ms.color);
  ms.outfit = cleanOutfit(ms.outfit);
  return ms;
}

// ---------- Serien ----------
function hasEntries(k) { return dayEntries(k).length > 0; }
/** Aktuelle Serie: Tage am Stück mit Einträgen (heute leer zählt noch nicht als Abbruch) */
function currentStreak() {
  let k = dateKey();
  if (!hasEntries(k)) k = addDays(k, -1);
  let n = 0;
  while (hasEntries(k)) { n++; k = addDays(k, -1); }
  return n;
}
/** Längste Folge von Tagen, an denen pred(k) zutrifft */
function longestRun(pred) {
  const keys = Object.keys(db.days).filter((k) => db.days[k].length).sort();
  if (!keys.length) return 0;
  let best = 0, run = 0, k = keys[0];
  const end = dateKey();
  while (k <= end) {
    run = pred(k) ? run + 1 : 0;
    if (run > best) best = run;
    k = addDays(k, 1);
  }
  return best;
}

// ---------- Abzeichen ----------
function weightProgressKg() {
  const p = db.profile, cw = currentWeight();
  if (!p || cw == null || p.goal === 'maintain') return 0;
  return p.goal === 'lose' ? p.startWeight - cw : cw - p.startWeight;
}
const BADGES = [
  { id: 'first_entry', icon: '📝', name: 'Erster Eintrag', desc: 'Dein erstes Lebensmittel eingetragen', test: () => Object.values(db.days).some((d) => d.length) },
  { id: 'first_scan', icon: '📷', name: 'Scanner', desc: 'Ersten Barcode gescannt', test: () => (db.stats.scans || 0) >= 1 },
  { id: 'first_recipe', icon: '🍲', name: 'Küchenchef', desc: 'Erstes Rezept angelegt', test: () => db.foods.some((f) => f.type === 'recipe') },
  { id: 'streak3', icon: '🔥', name: '3 Tage am Stück', desc: '3 Tage in Folge eingetragen', test: (s) => s.bestStreak >= 3 },
  { id: 'streak7', icon: '🔥', name: 'Eine Woche!', desc: '7 Tage in Folge eingetragen', test: (s) => s.bestStreak >= 7 },
  { id: 'streak30', icon: '🌟', name: '30 Tage am Stück', desc: 'Einen ganzen Monat drangeblieben', test: (s) => s.bestStreak >= 30 },
  { id: 'streak100', icon: '👑', name: '100 Tage!', desc: '100 Tage in Folge eingetragen', test: (s) => s.bestStreak >= 100 },
  { id: 'protein5', icon: '💪', name: 'Protein-Profi', desc: 'Eiweißziel 5 Tage in Folge erreicht', test: () => longestRun(dayProteinOk) >= 5 },
  { id: 'goal7', icon: '🎯', name: 'Treffsicher', desc: '7 Tage im Kalorienziel', test: () => Object.keys(db.days).filter(dayInGoal).length >= 7 },
  { id: 'weigh10', icon: '⚖️', name: 'Waagen-Fan', desc: '10-mal Gewicht eingetragen', test: () => db.weights.length >= 10 },
  { id: 'kg1', icon: '🥉', name: 'Das erste Kilo', desc: 'Das erste Kilo Richtung Ziel geschafft', test: () => weightProgressKg() >= 1 },
  { id: 'kg5', icon: '🥈', name: '5 Kilo geschafft', desc: '5 kg Richtung Ziel geschafft', test: () => weightProgressKg() >= 5 },
  { id: 'kg10', icon: '🥇', name: '10 Kilo geschafft', desc: '10 kg Richtung Ziel geschafft', test: () => weightProgressKg() >= 10 },
  { id: 'goal_reached', icon: '🏆', name: 'Ziel erreicht!', desc: 'Dein Zielgewicht erreicht', test: () => {
    const p = db.profile, cw = currentWeight();
    return !!p && p.goal !== 'maintain' && cw != null && (p.goal === 'lose' ? cw <= p.targetKg : cw >= p.targetKg);
  } },
  { id: 'team', icon: '🤝', name: 'Teamplayer', desc: 'Einer Freundesgruppe beigetreten', test: () => !!(db.social && db.social.groupId) }
];

/** Prüft Abzeichen und feiert neue. */
function checkBadges() {
  if (!db.profile) return;
  db.badges = db.badges || {};
  const s = { bestStreak: longestRun(hasEntries) };
  const fresh = BADGES.filter((b) => !db.badges[b.id] && b.test(s));
  if (!fresh.length) return;
  fresh.forEach((b) => { db.badges[b.id] = dateKey(); });
  persist();
  celebrate(fresh);
}

function celebrate(list) {
  const old = document.getElementById('party');
  if (old) old.remove();
  const ms = mascotSettings();
  const b = list[list.length - 1];
  const el = document.createElement('div');
  el.id = 'party';
  el.className = 'party';
  const confetti = Array.from({ length: 40 }, (_, i) =>
    `<i style="left:${Math.random() * 100}%;background:${MASCOT_COLORS[i % MASCOT_COLORS.length]};animation-delay:${(Math.random() * 0.8).toFixed(2)}s;animation-duration:${(2 + Math.random() * 1.5).toFixed(2)}s"></i>`).join('');
  el.innerHTML = `<div class="confetti">${confetti}</div>
    <div class="party-card">
      ${mascotSvg({ sex: ms.sex, color: ms.color, outfit: ms.outfit, mood: 'party', size: 120 })}
      <div class="party-badge">${b.icon}</div>
      <h2>${list.length > 1 ? `${list.length} neue Abzeichen!` : 'Neues Abzeichen!'}</h2>
      <p><b>${esc(b.name)}</b><br><span class="muted">${esc(b.desc)}</span></p>
      ${itemsUnlockedBy(list.map((x) => x.id)).length ? `<p class="unlock-note">Neu im Kleiderschrank: <b>${itemsUnlockedBy(list.map((x) => x.id)).map((w) => esc(w.name)).join(', ')}</b></p>` : ''}
      ${list.length > 1 ? `<p class="small muted">Außerdem: ${list.slice(0, -1).map((x) => x.icon + ' ' + esc(x.name)).join(', ')}</p>` : ''}
      <button class="btn primary">Juhu! 🎉</button>
    </div>`;
  document.body.appendChild(el);
  if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
  el.querySelector('button').onclick = () => { el.remove(); if (!stack.length) renderMain(); };
}

// ---------- Bausteine für die Oberfläche ----------
function mascotCardHtml(k) {
  const ms = mascotSettings();
  if (!ms.enabled) return '';
  const mood = moodFor(k);
  const streak = currentStreak();
  const nBadges = Object.keys(db.badges || {}).length;
  return `<section class="card mascot-card" id="mascotCard">
    <button class="mascot-btn" id="mascotBtn" aria-label="Männchen antippen">${mascotSvg({ sex: ms.sex, color: ms.color, outfit: ms.outfit, mood })}</button>
    <div class="mascot-side">
      <div class="bubble" id="mascotSay">${esc(phraseFor(mood, k))}</div>
      <div class="mascot-stats"><span>🔥 ${streak} ${streak === 1 ? 'Tag' : 'Tage'}</span><span>🏅 ${nBadges}/${BADGES.length}</span></div>
    </div>
  </section>`;
}
function bindMascotCard(root, k) {
  const btn = $('#mascotBtn', root);
  if (!btn) return;
  btn.onclick = () => {
    phraseOffset++;
    const mood = moodFor(k);
    $('#mascotSay', root).textContent = phraseFor(mood, k);
    const svg = $('svg', btn);
    svg.classList.remove('jump'); void svg.getBoundingClientRect(); svg.classList.add('jump');
  };
}

function badgesHtml() {
  const got = db.badges || {};
  return `<div class="badges">${BADGES.map((b) => `<div class="badge-tile ${got[b.id] ? 'got' : ''}" title="${esc(b.desc)}">
      <div class="bi">${b.icon}</div><div class="bn">${esc(b.name)}</div>
      <div class="bd">${got[b.id] ? 'seit ' + parseKey(got[b.id]).toLocaleDateString('de-DE') : esc(b.desc)}</div>
    </div>`).join('')}</div>`;
}

function mascotSettingsHtml() {
  const ms = mascotSettings();
  return `<div class="mascot-pick">
      <div id="msPreview">${mascotSvg({ sex: ms.sex, color: ms.color, outfit: ms.outfit, mood: 'wave', size: 90 })}</div>
      <div style="flex:1">
        <div class="seg" id="msSex"><button data-v="f" class="${ms.sex === 'f' ? 'on' : ''}">Frau</button><button data-v="m" class="${ms.sex === 'm' ? 'on' : ''}">Mann</button></div>
        <div class="colors" id="msColor">${MASCOT_COLORS.map((c) => `<button data-v="${c}" class="${ms.color === c ? 'on' : ''}" style="background:${c}" aria-label="Farbe"></button>`).join('')}</div>
      </div>
    </div>
    <button class="btn" id="msWardrobe" style="margin-top:4px">👕 Kleiderschrank <span class="muted small">${wardrobeCount().got}/${wardrobeCount().all}</span></button>
    <label class="check"><input type="checkbox" id="msOn" ${ms.enabled ? 'checked' : ''}> Männchen auf der Heute-Seite anzeigen</label>`;
}
function bindMascotSettings(root, rerender) {
  const set = (patch) => { db.mascot = { ...mascotSettings(), ...patch }; save(); rerender(); };
  on(root, '#msSex button', 'click', (e, el) => set({ sex: el.dataset.v }));
  on(root, '#msColor button', 'click', (e, el) => set({ color: el.dataset.v }));
  const wb = $('#msWardrobe', root);
  if (wb) wb.onclick = () => pushScreen(wardrobeScreen(rerender));
  const cb = $('#msOn', root);
  if (cb) cb.onchange = () => set({ enabled: cb.checked });
}
