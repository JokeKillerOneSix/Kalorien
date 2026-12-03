'use strict';
/* Kleiderschrank fürs Männchen: Hüte, Brillen, Oberteile, Schuhe, Extras.
   Manche Teile werden durch Abzeichen freigeschaltet. Koordinaten passen zum viewBox 0 0 120 140 aus mascot.js. */

const WEAR_SLOTS = [
  { id: 'hat', name: 'Kopf', icon: '🧢' },
  { id: 'glasses', name: 'Brille', icon: '👓' },
  { id: 'top', name: 'Oberteil', icon: '👕' },
  { id: 'shoes', name: 'Schuhe', icon: '👟' },
  { id: 'extra', name: 'Extras', icon: '🎀' }
];

// Grundform des Oberteils (unterer Körper) und Schuh (linker Fuß, rechter wird gespiegelt)
const TOP_PATH = 'M32,88 L88,88 L88,104 Q88,126 60,126 Q32,126 32,104 Z';
const topBase = (fill) => `<path d="${TOP_PATH}" fill="${fill}"/>`;
const SHOE_PATH = 'M37,131 Q36,121 46,121 Q55,121 57,127 L57,131 Z';
const pair = (left) => `${left}<g transform="translate(120,0) scale(-1,1)">${left}</g>`;
function starPath(cx, cy, R, r) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + (cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1);
  }
  return d + 'Z';
}

// slot, Name, SVG-Teile, optional: Abzeichen zum Freischalten
const WEAR = {
  // ---------- Kopf ----------
  cap: { slot: 'hat', name: 'Basecap', hat: `<path d="M35,47 Q35,21 60,21 Q85,21 85,47 Z" fill="#e3655b"/>
    <path d="M58,45 Q80,40 101,46 Q100,51 92,51 L58,50 Z" fill="#c4473f"/><circle cx="60" cy="22" r="2.5" fill="#c4473f"/>` },
  beanie: { slot: 'hat', name: 'Mütze', hat: `<path d="M35,48 Q35,20 60,20 Q85,20 85,48 Z" fill="#93a4ff"/>
    <rect x="33" y="42" width="54" height="9" rx="4.5" fill="#7387ef"/><circle cx="60" cy="18" r="6" fill="#f2f1ee"/>` },
  headband: { slot: 'hat', name: 'Stirnband', hat: `<rect x="33" y="43" width="54" height="7" rx="3.5" fill="#ef8a7d"/>
    <path d="M86,46 L96,41 L94,52 Z" fill="#d9705f"/>` },
  straw: { slot: 'hat', name: 'Sonnenhut', hat: `<path d="M41,42 Q41,17 60,17 Q79,17 79,42 Z" fill="#e7c66b"/>
    <rect x="41" y="33" width="38" height="6" fill="#ef8a7d"/><ellipse cx="60" cy="43" rx="40" ry="7" fill="#d9b453"/>` },
  bow: { slot: 'hat', name: 'Schleife', hat: `<g transform="translate(73,36) rotate(18)"><path d="M0,0 L-12,-8 L-12,8 Z M0,0 L12,-8 L12,8 Z" fill="#f29bc0"/>
    <circle r="3.8" fill="#e07aa6"/></g>` },
  party: { slot: 'hat', name: 'Partyhut', unlock: 'team', hat: `<path d="M47,35 L60,5 L73,35 Z" fill="#b9a3f5"/>
    <circle cx="60" cy="21" r="2.3" fill="#f2f1ee"/><circle cx="55" cy="29" r="2.1" fill="#e7c66b"/><circle cx="65" cy="29" r="2.1" fill="#93a4ff"/>
    <circle cx="60" cy="5" r="3.8" fill="#f29bc0"/>` },
  chef: { slot: 'hat', name: 'Kochmütze', unlock: 'first_recipe', hat: `<path d="M42,42 L42,30 Q29,28 33,16 Q39,5 50,11 Q56,1 66,7 Q77,3 83,14 Q91,25 78,30 L78,42 Z" fill="#f2f1ee"/>
    <rect x="40" y="37" width="40" height="8" rx="2" fill="#d6d3cc"/>` },
  crown: { slot: 'hat', name: 'Krone', unlock: 'streak30', hat: `<path d="M38,41 L38,20 L48,30 L60,13 L72,30 L82,20 L82,41 Z" fill="#e7c66b" stroke="#c9a640" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="60" cy="32" r="3.2" fill="#ef8a7d"/><circle cx="46" cy="36" r="2.2" fill="#93a4ff"/><circle cx="74" cy="36" r="2.2" fill="#93a4ff"/>` },
  // ---------- Brille ----------
  round: { slot: 'glasses', name: 'Brille', glasses: `<g fill="rgba(255,255,255,.12)" stroke="#2b2f38" stroke-width="2.2">
    <circle cx="49" cy="63" r="8"/><circle cx="71" cy="63" r="8"/></g>
    <path d="M57,63 Q60,60 63,63 M41,62 L33,59 M79,62 L87,59" stroke="#2b2f38" stroke-width="2.2" fill="none" stroke-linecap="round"/>` },
  sun: { slot: 'glasses', name: 'Sonnenbrille', unlock: 'first_scan', glasses: `<path d="M39,57 L58,57 Q58,70 49,70 Q40,70 39,57 Z M62,57 L81,57 Q80,70 71,70 Q62,70 62,57 Z" fill="#1b1f24"/>
    <path d="M58,59 L62,59 M39,58 L33,56 M81,58 L87,56" stroke="#1b1f24" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M43,60 L48,60 M66,60 L71,60" stroke="#fff" opacity=".45" stroke-width="2" stroke-linecap="round"/>` },
  stars: { slot: 'glasses', name: 'Sternbrille', unlock: 'streak3', glasses: `<g fill="rgba(242,155,192,.35)" stroke="#e7c66b" stroke-width="2" stroke-linejoin="round">
    <path d="${starPath(49, 63, 11, 5.5)}"/><path d="${starPath(71, 63, 11, 5.5)}"/></g>
    <path d="M58,63 L62,63" stroke="#e7c66b" stroke-width="2"/>` },
  // ---------- Oberteil ----------
  tshirt: { slot: 'top', name: 'T-Shirt', color: '#f2f1ee', top: topBase('#f2f1ee') + '<path d="M52,88 Q60,95 68,88" fill="none" stroke="#d6d3cc" stroke-width="2"/>' },
  sport: { slot: 'top', name: 'Sportshirt', color: '#93a4ff', top: topBase('#93a4ff') + '<path d="M32,112 L88,96 L88,102 L32,118 Z" fill="#f2f1ee" opacity=".85"/>' },
  hoodie: { slot: 'top', name: 'Hoodie', color: '#6c7486', top: `<path d="M32,85 L88,85 L88,104 Q88,126 60,126 Q32,126 32,104 Z" fill="#6c7486"/>
    <path d="M48,108 L72,108 L75,120 L45,120 Z" fill="#5c6375"/><path d="M55,87 L54,99 M65,87 L66,99" stroke="#f2f1ee" stroke-width="1.8" stroke-linecap="round"/>` },
  stripes: { slot: 'top', name: 'Ringelshirt', color: '#39425a', top: topBase('#39425a') +
    '<path d="M32,96 L88,96 M32,105 L88,105 M33,114 L87,114 M38,122 L82,122" stroke="#f2f1ee" stroke-width="3.5"/>' },
  dress: { slot: 'top', name: 'Kleid', color: '#f29bc0', sleeves: false, top: `<path d="M34,88 L86,88 L97,125 Q60,133 23,125 Z" fill="#f29bc0"/>
    <rect x="34" y="96" width="52" height="4" fill="#e07aa6"/><circle cx="60" cy="112" r="2" fill="#fff" opacity=".7"/><circle cx="48" cy="118" r="2" fill="#fff" opacity=".7"/><circle cx="72" cy="118" r="2" fill="#fff" opacity=".7"/>` },
  jersey: { slot: 'top', name: 'Gold-Trikot', unlock: 'streak7', color: '#e7c66b', top: topBase('#e7c66b') +
    '<path d="M50,88 L60,96 L70,88" fill="none" stroke="#c9a640" stroke-width="3"/><text x="60" y="118" text-anchor="middle" font-size="18" font-weight="800" fill="#8a6d1c" font-family="sans-serif">1</text>' },
  hero: { slot: 'top', name: 'Superheld', unlock: 'goal7', color: '#ef8a7d',
    back: '<path d="M35,80 Q18,110 24,133 L96,133 Q102,110 85,80 Z" fill="#c4473f"/>',
    top: topBase('#ef8a7d') + `<path d="${starPath(60, 105, 9, 4)}" fill="#e7c66b"/>` },
  // ---------- Schuhe ----------
  sneaker: { slot: 'shoes', name: 'Sneaker', shoes: pair(`<path d="${SHOE_PATH}" fill="#f2f1ee"/><path d="M37,130 L57,130" stroke="#9ea5b3" stroke-width="2"/>
    <path d="M42,126 L52,124" stroke="#93a4ff" stroke-width="2.5" stroke-linecap="round"/>`) },
  runner: { slot: 'shoes', name: 'Laufschuhe', shoes: pair(`<path d="${SHOE_PATH}" fill="#f2a35e"/><path d="M37,130 L57,130" stroke="#f2f1ee" stroke-width="2"/>
    <path d="M43,125 L51,127" stroke="#f2f1ee" stroke-width="2" stroke-linecap="round"/>`) },
  boots: { slot: 'shoes', name: 'Stiefel', shoes: pair('<path d="M37,131 Q36,117 41,115 L53,115 L53,124 Q57,125 57,131 Z" fill="#8a5a3c"/><path d="M37,130 L57,130" stroke="#5e3b26" stroke-width="2"/>') },
  gold: { slot: 'shoes', name: 'Goldschuhe', unlock: 'kg5', shoes: pair(`<path d="${SHOE_PATH}" fill="#e7c66b"/><path d="M42,124 Q46,122 50,123" stroke="#fff" opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/>`) },
  // ---------- Extras ----------
  scarf: { slot: 'extra', name: 'Schal', neck: `<path d="M35,84 Q60,95 85,84 L85,91 Q60,102 35,91 Z" fill="#ef8a7d"/>
    <path d="M69,91 L74,110 L66,110 L63,93 Z" fill="#d9705f"/>` },
  bowtie: { slot: 'extra', name: 'Fliege', neck: '<path d="M60,90 L49,84 L49,96 Z M60,90 L71,84 L71,96 Z" fill="#ef8a7d"/><circle cx="60" cy="90" r="3" fill="#c4473f"/>' },
  phones: { slot: 'extra', name: 'Kopfhörer', phones: `<path d="M33,60 Q33,25 60,25 Q87,25 87,60" fill="none" stroke="#2b2f38" stroke-width="4" stroke-linecap="round"/>
    <rect x="27" y="53" width="10" height="17" rx="5" fill="#93a4ff"/><rect x="83" y="53" width="10" height="17" rx="5" fill="#93a4ff"/>` },
  medal: { slot: 'extra', name: 'Medaille', unlock: 'protein5', neck: `<path d="M51,85 L60,99 L69,85" stroke="#93a4ff" stroke-width="4" fill="none" stroke-linejoin="round"/>
    <circle cx="60" cy="104" r="7.5" fill="#e7c66b" stroke="#c9a640" stroke-width="2"/><path d="${starPath(60, 104, 4, 1.8)}" fill="#c9a640"/>` }
};

/** Nur bekannte Teile übernehmen (auch für Daten von Freunden) */
function cleanOutfit(o) {
  const out = {};
  if (!o || typeof o !== 'object') return out;
  for (const s of WEAR_SLOTS) {
    const id = o[s.id];
    if (typeof id === 'string' && WEAR[id] && WEAR[id].slot === s.id) out[s.id] = id;
  }
  return out;
}
/** SVG-Ebenen für mascotSvg */
function wearLayers(outfit, la, ra) {
  const o = cleanOutfit(outfit);
  const it = (slot) => (o[slot] ? WEAR[o[slot]] : null);
  const top = it('top'), hat = it('hat'), gl = it('glasses'), sh = it('shoes'), ex = it('extra');
  const sleeve = (d) => `<path d="${d}" stroke="${top.color}" stroke-width="10.5" fill="none" stroke-linecap="round" stroke-dasharray="11 300"/>`;
  return {
    back: (top && top.back) || '',
    shoes: (sh && sh.shoes) || '',
    top: top ? top.top : '',
    sleeveL: top && top.sleeves !== false ? sleeve(la) : '',
    sleeveR: top && top.sleeves !== false ? sleeve(ra) : '',
    hasTop: !!top,
    neck: (ex && ex.neck) || '',
    hat: (hat && hat.hat) || '',
    hasHat: !!hat,
    glasses: (gl && gl.glasses) || '',
    phones: (ex && ex.phones) || ''
  };
}
const isUnlocked = (item) => !item.unlock || !!(db.badges || {})[item.unlock];
const badgeById = (id) => BADGES.find((b) => b.id === id);
function wardrobeCount() {
  const items = Object.values(WEAR);
  return { got: items.filter(isUnlocked).length, all: items.length };
}
/** Teile, die durch diese Abzeichen frei werden */
function itemsUnlockedBy(badgeIds) {
  return Object.values(WEAR).filter((w) => w.unlock && badgeIds.includes(w.unlock));
}

// ---------- Kleiderschrank-Bildschirm ----------
function wardrobeScreen(onChange) {
  let slot = 'hat';
  const screen = {
    title: 'Kleiderschrank',
    render(body) {
      const ms = mascotSettings();
      const outfit = cleanOutfit(ms.outfit);
      const items = Object.entries(WEAR).filter(([, w]) => w.slot === slot);
      const cnt = wardrobeCount();
      const tile = (id, w) => {
        const locked = w && !isUnlocked(w);
        const on = (outfit[slot] || null) === id;
        const preview = mascotSvg({ sex: ms.sex, color: ms.color, mood: 'happy', size: 66, anim: false, outfit: { ...outfit, [slot]: id || undefined } });
        const b = locked && badgeById(w.unlock);
        return `<button class="wear-tile${on ? ' on' : ''}${locked ? ' locked' : ''}" data-id="${id || ''}" aria-pressed="${on}">
          ${preview}<b>${w ? esc(w.name) : 'Nichts'}</b>
          ${locked ? `<span>🔒 ${esc(b ? b.name : '')}</span>` : ''}</button>`;
      };
      body.innerHTML = `
        <div class="wear-stage">${mascotSvg({ sex: ms.sex, color: ms.color, mood: 'wave', size: 120, outfit })}</div>
        <div class="seg wearslots" id="wSlot">${WEAR_SLOTS.map((s) => `<button data-s="${s.id}" class="${s.id === slot ? 'on' : ''}">${s.icon}<br>${s.name}</button>`).join('')}</div>
        <div class="wear-grid">${tile(null, null)}${items.map(([id, w]) => tile(id, w)).join('')}</div>
        <p class="hint">${cnt.got} von ${cnt.all} Teilen freigeschaltet. Teile mit 🔒 bekommst du mit dem passenden Abzeichen.</p>
        <div class="row" style="margin-top:14px">
          <button class="btn" id="wRandom">🎲 Zufällig</button>
          <button class="btn" id="wNone">Alles ablegen</button>
        </div>`;
      const setOutfit = (o) => { db.mascot = { ...mascotSettings(), outfit: cleanOutfit(o) }; save(); if (onChange) onChange(); screen.render(body); };
      on(body, '#wSlot button', 'click', (e, el) => { slot = el.dataset.s; screen.render(body); });
      on(body, '.wear-tile', 'click', (e, el) => {
        const id = el.dataset.id || null;
        if (id && !isUnlocked(WEAR[id])) {
          const b = badgeById(WEAR[id].unlock);
          toast(b ? `Freischalten mit „${b.name}“: ${b.desc}` : 'Noch gesperrt');
          return;
        }
        setOutfit({ ...outfit, [slot]: id || undefined });
      });
      $('#wRandom', body).onclick = () => {
        const o = {};
        for (const s of WEAR_SLOTS) {
          const pool = Object.entries(WEAR).filter(([, w]) => w.slot === s.id && isUnlocked(w)).map(([id]) => id);
          if (pool.length && Math.random() < (s.id === 'glasses' || s.id === 'extra' ? 0.5 : 0.85)) o[s.id] = pool[Math.floor(Math.random() * pool.length)];
        }
        setOutfit(o);
      };
      $('#wNone', body).onclick = () => setOutfit({});
    }
  };
  return screen;
}
