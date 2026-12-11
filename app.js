'use strict';
/* Kalorien & Eiweiß – PWA ohne Server. Alle Daten liegen im localStorage des Geräts. */

// ================= Grundlagen =================
const STORE_KEY = 'kalorien-tracker-v1';
const MEALS = [
  { id: 'breakfast', name: 'Frühstück', icon: '🍳' },
  { id: 'lunch', name: 'Mittagessen', icon: '🍝' },
  { id: 'dinner', name: 'Abendbrot', icon: '🥪' },
  { id: 'snack', name: 'Snacks', icon: '🍎' },
  { id: 'drinks', name: 'Getränke', icon: '🥤' }
];
const OFF_FIELDS = 'categories_tags,product_quantity_unit,code,product_name,product_name_de,generic_name_de,brands,nutriments,serving_quantity,serving_size,quantity';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => {
  if (typeof v === 'number') return v;
  const n = parseFloat(String(v ?? '').trim().replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
const fmt = (v, digits = 0) => (Number.isFinite(v) ? v : 0).toLocaleString('de-DE', { maximumFractionDigits: digits });
const U = (f) => (f && f.drink ? 'ml' : 'g'); // Einheit: Getränke in ml
const inputVal = (v) => (Number.isFinite(v) ? String(Math.round(v * 10) / 10).replace('.', ',') : '');

function dateKey(d = new Date()) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); }
function fmtDay(k, long = false) {
  const t = dateKey();
  if (k === t) return 'Heute';
  if (k === addDays(t, -1)) return 'Gestern';
  if (k === addDays(t, 1)) return 'Morgen';
  return parseKey(k).toLocaleDateString('de-DE', long
    ? { weekday: 'long', day: 'numeric', month: 'long' }
    : { weekday: 'short', day: 'numeric', month: 'short' });
}
function mondayOf(k) { const d = parseKey(k); const wd = (d.getDay() + 6) % 7; return addDays(k, -wd); }

// ================= Datenhaltung =================
function defaultDb() {
  return {
    version: 2,
    profile: null, // Profil + berechnete Ziele (wird beim ersten Start eingerichtet)
    settings: { lastExport: null },
    days: {},     // { "2026-12-02": [Eintrag, ...] }
    foods: [],    // Favoriten & Rezepte
    weights: [],  // [{ date, kg }]
    badges: {},   // { abzeichenId: "Datum" }
    stats: { scans: 0 },
    mascot: null, // { enabled, sex, color }
    social: null  // Freunde-Gruppe (siehe social.js)
  };
}
function migrateDb(d) {
  const def = defaultDb();
  const out = { ...def, ...d, settings: { ...def.settings, ...(d.settings || {}) } };
  // Alte feste Ziele (Version 1) entfernen – alles kommt jetzt aus dem Profil
  delete out.settings.kcal; delete out.settings.protein;
  delete out.exportedAt; delete out.app;
  out.version = 2;
  out.badges = out.badges || {};
  out.stats = { scans: 0, ...(out.stats || {}) };
  return out;
}
function loadDb() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY));
    if (d && d.version) return migrateDb(d);
  } catch (e) { console.warn(e); }
  return defaultDb();
}
let db = loadDb();
function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }
  catch (e) { toast('Speichern fehlgeschlagen – Speicher voll?'); }
}
// Speichern + danach Abzeichen prüfen und Freunden den neuen Stand schicken
let afterSaveTimer = null;
function save() {
  persist();
  clearTimeout(afterSaveTimer);
  afterSaveTimer = setTimeout(() => { checkBadges(); schedulePush(); }, 400);
}

// Nährwerte eines Eintrags (Werte pro 100 g × Gramm)
function nutrOf(food, grams) {
  const f = (grams || 0) / 100;
  return { kcal: (food.kcal || 0) * f, protein: (food.protein || 0) * f, carbs: (food.carbs || 0) * f, fat: (food.fat || 0) * f };
}
function sumNutr(list) {
  return list.reduce((a, e) => {
    const n = nutrOf(e, e.grams);
    a.kcal += n.kcal; a.protein += n.protein; a.carbs += n.carbs; a.fat += n.fat; return a;
  }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
}
const dayEntries = (k) => db.days[k] || [];
const dayTotals = (k) => sumNutr(dayEntries(k));
const goalsNow = () => (db.profile && db.profile.goals) || { kcal: 0, protein: 0 };
function sortedWeights() { return [...db.weights].sort((a, b) => a.date.localeCompare(b.date)); }
function currentWeight() {
  const w = sortedWeights();
  return w.length ? w[w.length - 1].kg : (db.profile ? db.profile.weightKg : null);
}
const DISCLAIMER = 'Alle Werte sind Schätzungen auf Basis allgemeiner Formeln und ersetzen keine ärztliche oder ernährungsfachliche Beratung. Bei Vorerkrankungen, in Schwangerschaft und Stillzeit, unter 18 Jahren oder bei Essstörungen sprich bitte vorher mit deiner Ärztin oder deinem Arzt.';

// Lebensmittel-Daten aus beliebigem Objekt extrahieren (für Einträge, Favoriten, Zutaten)
function foodData(src) {
  return {
    name: src.name || 'Unbenannt',
    brand: src.brand || '',
    kcal: +src.kcal || 0, protein: +src.protein || 0, carbs: +src.carbs || 0, fat: +src.fat || 0,
    portionG: src.portionG > 0 ? +src.portionG : null,
    portionName: src.portionName || '',
    barcode: src.barcode || '',
    drink: !!src.drink
  };
}
function findSavedFood(food) {
  return db.foods.find((f) => (food.barcode && f.barcode === food.barcode) ||
    (f.name.toLowerCase() === (food.name || '').toLowerCase() && (f.brand || '') === (food.brand || '')));
}
function saveFavorite(food) {
  const existing = findSavedFood(food);
  if (existing) { Object.assign(existing, foodData(food)); save(); return existing; }
  const f = { id: uid(), type: 'food', ...foodData(food) };
  db.foods.push(f); save(); return f;
}

// ================= UI-Helfer =================
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
function on(root, sel, evt, fn) { $$(sel, root).forEach((el) => el.addEventListener(evt, (e) => fn(e, el))); }

function nutrGrid(n) {
  return `<div class="nutr">
    <div class="k"><b>${fmt(n.kcal)}</b><span>kcal</span></div>
    <div class="p"><b>${fmt(n.protein, 1)}</b><span>Eiweiß g</span></div>
    <div><b>${fmt(n.carbs, 1)}</b><span>KH g</span></div>
    <div><b>${fmt(n.fat, 1)}</b><span>Fett g</span></div>
  </div>`;
}
function foodItem(f, attrs = '') {
  const sub = [f.drink ? '🥤' : '', f.brand, `${fmt(f.kcal)} kcal · ${fmt(f.protein, 1)} g Eiweiß / 100 ${U(f)}`].filter(Boolean).join(' · ');
  return `<li><button class="item" ${attrs}>
    <div class="item-main">
      <div class="item-name">${f.type === 'recipe' ? '<span class="badge">Rezept</span>' : ''}${esc(f.name)}</div>
      <div class="item-sub">${esc(sub)}</div>
    </div><div class="item-val">›</div></button></li>`;
}

// ================= Sheet-Navigation (mit Zurück-Taste des Handys) =================
const stack = [];
const sheetEl = $('#sheet');
history.replaceState({ depth: 0 }, '');

function pushScreen(screen) {
  const prev = stack[stack.length - 1];
  if (prev && prev.onLeave) prev.onLeave();
  stack.push(screen);
  history.pushState({ depth: stack.length }, '');
  showTop();
}
function showTop() {
  const top = stack[stack.length - 1];
  if (!top) {
    sheetEl.classList.add('hidden');
    document.body.style.overflow = '';
    renderMain();
    return;
  }
  sheetEl.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  $('#sheetTitle').textContent = top.title;
  $('#sheetBack').style.visibility = stack.length > 1 ? 'visible' : 'hidden';
  const body = $('#sheetBody');
  body.scrollTop = 0;
  top.render(body);
}
function goBack() { history.back(); }
function goToDepth(d) { const n = d - stack.length; if (n < 0) history.go(n); }
function closeSheet() { goToDepth(0); }

window.addEventListener('popstate', (e) => {
  const depth = (e.state && e.state.depth) || 0;
  if (depth >= stack.length) return;
  while (stack.length > depth) {
    const s = stack.pop();
    if (s.onLeave) s.onLeave();
  }
  showTop();
});
$('#sheetBack').addEventListener('click', goBack);
$('#sheetClose').addEventListener('click', closeSheet);
sheetEl.addEventListener('click', (e) => { if (e.target === sheetEl) closeSheet(); });

// ================= Hauptansichten =================
const state = { tab: 'today', date: dateKey(), week: mondayOf(dateKey()), weightRange: 90 };
const TITLES = { today: 'Heute', week: 'Wochenübersicht', weight: 'Gewicht', training: 'Training', friends: 'Freunde', more: 'Mehr' };

function setTab(tab) {
  state.tab = tab;
  $$('.tabbar button').forEach((x) => x.classList.toggle('active', x.dataset.tab === tab));
  window.scrollTo(0, 0);
  renderMain();
  if (tab === 'friends') syncNow();
}
$$('.tabbar button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));

function renderMain() {
  const main = $('#main');
  if (!db.profile) { document.body.classList.add('onboarding'); renderOnboarding(main); return; }
  document.body.classList.remove('onboarding');
  $('#title').textContent = TITLES[state.tab];
  ({ today: renderToday, week: renderWeek, weight: renderWeight, training: renderTraining, friends: renderFriends, more: renderMore })[state.tab](main);
}

// ---------- Heute ----------
/** Doppelring: außen Kalorien, innen Eiweiß */
function dayRing(t, s) {
  const arc = (r, val, goal, cls) => {
    const c = 2 * Math.PI * r;
    const pct = goal > 0 ? Math.min(1, val / goal) : 0;
    return `<circle class="ring-track" cx="80" cy="80" r="${r}"/>
      <circle class="ring-arc ${cls}" cx="80" cy="80" r="${r}" stroke-dasharray="${c.toFixed(1)}"
        style="--off:${(c * (1 - pct)).toFixed(1)};--full:${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(1)}"/>`;
  };
  const kOver = t.kcal > s.kcal;
  return `<svg class="ring" viewBox="0 0 160 160" role="img" aria-label="${fmt(t.kcal)} von ${fmt(s.kcal)} kcal, ${fmt(t.protein)} von ${fmt(s.protein)} g Eiweiß">
    ${arc(70, t.kcal, s.kcal, kOver ? 'over' : 'kcal')}${arc(53, t.protein, s.protein, 'protein')}
  </svg>`;
}

function renderToday(main) {
  const k = state.date;
  const t = dayTotals(k);
  const s = goalsNow();
  const entries = dayEntries(k);
  $('#title').textContent = k === dateKey() ? `Hallo ${db.profile.name}` : 'Tagebuch';
  const remK = s.kcal - t.kcal, remP = s.protein - t.protein;

  main.innerHTML = `
    <div class="datenav">
      <button class="btn-icon plain" id="dPrev" aria-label="Vorheriger Tag">‹</button>
      <button class="datelabel" id="dToday">${esc(fmtDay(k, true))}</button>
      <button class="btn-icon plain" id="dNext" aria-label="Nächster Tag">›</button>
    </div>
    <section class="summary">
      <div class="ring-wrap">
        ${dayRing(t, s)}
        <div class="ring-center${remK < 0 ? ' over' : ''}">
          <b>${fmt(Math.abs(remK))}</b><span>${remK < 0 ? 'kcal zu viel' : 'kcal übrig'}</span>
        </div>
      </div>
      <dl class="legend-list">
        <div><dt><i class="dot kcal"></i>Kalorien</dt><dd><b>${fmt(t.kcal)}</b> / ${fmt(s.kcal)}</dd></div>
        <div><dt><i class="dot protein"></i>Eiweiß</dt><dd><b>${fmt(t.protein)}</b> / ${fmt(s.protein)} g</dd>
          <p class="sub">${remP > 0 ? `noch ${fmt(remP)} g` : 'Ziel erreicht'}</p></div>
        <div class="minor"><dt>Kohlenhydrate</dt><dd>${fmt(t.carbs)} g</dd></div>
        <div class="minor"><dt>Fett</dt><dd>${fmt(t.fat)} g</dd></div>
      </dl>
    </section>
    ${k === dateKey() ? mascotCardHtml(k) : ''}
    <section class="meals">
    ${MEALS.map((m) => {
      const list = entries.filter((e) => e.meal === m.id);
      const sum = sumNutr(list);
      const liters = list.reduce((a, e) => a + (e.drink ? e.grams : 0), 0) / 1000;
      return `<div class="meal">
        <div class="meal-head">
          <span class="meal-ico" aria-hidden="true">${m.icon}</span>
          <div class="meal-title"><h3>${m.name}</h3>
            ${list.length ? `<span class="meal-sum">${fmt(sum.kcal)} kcal${m.id === 'drinks' ? `<em>${fmt(liters, 2)} l</em>` : `<em>${fmt(sum.protein)} g Eiweiß</em>`}</span>` : ''}</div>
          ${m.id === 'drinks' ? '<button class="pill water" id="addWater" aria-label="250 ml Wasser eintragen">💧 250 ml</button>' : ''}
          <button class="add-round" data-add="${m.id}" aria-label="${m.name} hinzufügen">＋</button>
        </div>
        ${list.length ? `<ul class="list meal-list">${list.map((e) => {
          const n = nutrOf(e, e.grams);
          const amount = e.portions ? `${fmt(e.portions, 2)} ${e.portions === 1 ? 'Portion' : 'Portionen'} (${fmt(e.grams)} ${U(e)})` : `${fmt(e.grams)} ${U(e)}`;
          return `<li><button class="item" data-entry="${e.id}">
            <div class="item-main"><div class="item-name">${esc(e.name)}</div>
              <div class="item-sub">${esc(amount)}${e.brand ? ', ' + esc(e.brand) : ''}</div></div>
            <div class="item-val">${fmt(n.kcal)} <span class="u">kcal</span><small>${fmt(n.protein, 1)} g Eiweiß</small></div>
          </button></li>`;
        }).join('')}</ul>` : ''}
      </div>`;
    }).join('')}
    </section>
    ${k === dateKey() ? ideaCardHtml(k) : ''}`;

  bindMascotCard(main, k);
  bindIdeaCard(main, k);
  $('#dPrev').onclick = () => { state.date = addDays(state.date, -1); renderMain(); };
  $('#dNext').onclick = () => { state.date = addDays(state.date, 1); renderMain(); };
  $('#dToday').onclick = () => { state.date = dateKey(); renderMain(); };
  on(main, '[data-add]', 'click', (e, el) => openAddFor(el.dataset.add));
  $('#addWater').onclick = () => {
    (db.days[k] = db.days[k] || []).push({ id: uid(), meal: 'drinks', time: Date.now(), name: 'Wasser', brand: '', kcal: 0, protein: 0, carbs: 0, fat: 0,
      portionG: 250, portionName: 'Glas', barcode: '', drink: true, grams: 250, portions: null });
    save(); toast('💧 250 ml Wasser eingetragen'); renderMain();
  };
  on(main, '[data-entry]', 'click', (e, el) => {
    const entry = entries.find((x) => x.id === el.dataset.entry);
    if (entry) pushScreen(amountScreen(entry, { mode: 'edit', entry, date: k }));
  });
}

// ---------- Woche ----------
function renderWeek(main) {
  const start = state.week;
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const s = goalsNow();
  const rows = days.map((k) => ({ k, n: dayTotals(k), has: dayEntries(k).length > 0 }));
  const withData = rows.filter((r) => r.has);
  const avg = (key) => withData.length ? withData.reduce((a, r) => a + r.n[key], 0) / withData.length : 0;
  const weekWeights = db.weights.filter((w) => w.date >= days[0] && w.date <= days[6]);
  const avgWeight = weekWeights.length ? weekWeights.reduce((a, w) => a + w.kg, 0) / weekWeights.length : null;
  const end = days[6];
  const fmtShort = (k) => parseKey(k).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  const isCurrent = start === mondayOf(dateKey());

  main.innerHTML = `
    <div class="datenav">
      <button class="btn-icon" id="wPrev" aria-label="Vorherige Woche">‹</button>
      <button class="datelabel" id="wNow">${isCurrent ? 'Diese Woche' : `${fmtShort(start)} – ${fmtShort(end)}`}</button>
      <button class="btn-icon" id="wNext" aria-label="Nächste Woche">›</button>
    </div>
    <section class="card">
      <h3>Durchschnitt pro Tag</h3>
      ${withData.length ? `
      <div class="stats">
        <div class="stat k"><b>${fmt(avg('kcal'))}</b><span>kcal (Ziel ${fmt(s.kcal)})</span></div>
        <div class="stat p"><b>${fmt(avg('protein'))} g</b><span>Eiweiß (Ziel ${fmt(s.protein)} g)</span></div>
        <div class="stat"><b>${fmt(avg('carbs'))} g</b><span>Kohlenhydrate</span></div>
        <div class="stat"><b>${fmt(avg('fat'))} g</b><span>Fett</span></div>
      </div>
      <p class="hint">Berechnet aus ${withData.length} ${withData.length === 1 ? 'Tag' : 'Tagen'} mit Einträgen${avgWeight ? ` · Ø Gewicht: <b>${fmt(avgWeight, 1)} kg</b>` : ''}.</p>
      ` : '<p class="empty">Keine Einträge in dieser Woche.</p>'}
    </section>
    <section class="card">
      <h3>Kalorien</h3>
      ${barChart(rows.map((r) => r.n.kcal), s.kcal, 'var(--kcal)', days)}
      <div class="legend"><span><i style="background:var(--kcal)"></i>kcal</span><span><i style="background:var(--muted)"></i>Ziel</span></div>
    </section>
    <section class="card">
      <h3>Eiweiß</h3>
      ${barChart(rows.map((r) => r.n.protein), s.protein, 'var(--protein)', days)}
      <div class="legend"><span><i style="background:var(--protein)"></i>Eiweiß (g)</span><span><i style="background:var(--muted)"></i>Ziel</span></div>
    </section>
    <section class="card">
      <h3>Tage</h3>
      <table class="days">
        <tr><th>Tag</th><th>kcal</th><th>Eiweiß</th><th>KH</th><th>Fett</th></tr>
        ${rows.map((r) => `<tr class="${r.has ? '' : 'nodata'}">
          <td>${parseKey(r.k).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric' })}</td>
          <td class="${r.has ? (r.n.kcal > s.kcal * 1.05 ? 'warn' : '') : ''}">${r.has ? fmt(r.n.kcal) : '–'}</td>
          <td class="${r.has && r.n.protein >= s.protein ? 'ok' : ''}">${r.has ? fmt(r.n.protein) : '–'}</td>
          <td>${r.has ? fmt(r.n.carbs) : '–'}</td>
          <td>${r.has ? fmt(r.n.fat) : '–'}</td>
        </tr>`).join('')}
      </table>
    </section>`;

  $('#wPrev').onclick = () => { state.week = addDays(state.week, -7); renderMain(); };
  $('#wNext').onclick = () => { state.week = addDays(state.week, 7); renderMain(); };
  $('#wNow').onclick = () => { state.week = mondayOf(dateKey()); renderMain(); };
}

function barChart(values, goal, color, days) {
  const W = 340, H = 180, padL = 6, padB = 22, padT = 16;
  const max = Math.max(goal * 1.15, ...values, 1);
  const bw = (W - padL * 2) / 7;
  const y = (v) => padT + (H - padT - padB) * (1 - v / max);
  const labels = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const today = dateKey();
  const bars = values.map((v, i) => {
    const x = padL + i * bw + bw * 0.18;
    const w = bw * 0.64;
    const top = y(v);
    const h = Math.max(0, H - padB - top);
    return `${v > 0 ? `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="5" fill="${color}"/>
      <text x="${x + w / 2}" y="${top - 4}" text-anchor="middle">${fmt(v)}</text>` : ''}
      <text x="${x + w / 2}" y="${H - 6}" text-anchor="middle" style="${days[i] === today ? 'fill:var(--text);font-weight:700' : ''}">${labels[i]}</text>`;
  }).join('');
  const gy = y(goal);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">
    ${bars}
    <line x1="0" x2="${W}" y1="${gy}" y2="${gy}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 4"/>
  </svg>`;
}

// ---------- Gewicht & Fortschritt ----------
const GOALS = {
  lose: { label: 'Abnehmen', icon: '📉', desc: 'Körperfett reduzieren' },
  maintain: { label: 'Gewicht halten', icon: '⚖️', desc: 'Aktuelles Gewicht beibehalten' },
  gain: { label: 'Muskeln aufbauen', icon: '💪', desc: 'Mit leichtem Kalorienüberschuss' }
};
const fmtLong = (k) => parseKey(k).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const fmtRate = (r) => `${r > 0 ? '+' : r < 0 ? '−' : ''}${fmt(Math.abs(r), 2)} kg/Woche`;

function progressCard() {
  const p = db.profile, G = goalsNow(), cw = currentWeight(), today = dateKey();
  const start = p.startWeight;
  const diff = Math.round((cw - start) * 10) / 10;
  const good = (p.goal === 'lose' && diff < 0) || (p.goal === 'gain' && diff > 0) || (p.goal === 'maintain' && Math.abs(diff) <= 1.5);
  let html = `<section class="card">
    <div class="card-head"><h3>🏁 Fortschritt</h3><span class="sum">${GOALS[p.goal].icon} ${GOALS[p.goal].label}</span></div>
    <div class="bignum ${good ? 'ok' : ''}">${diff < 0 ? '−' : diff > 0 ? '+' : '±'}${fmt(Math.abs(diff), 1)} kg</div>
    <p class="muted" style="margin:2px 0 12px">${diff < 0 ? 'abgenommen' : diff > 0 ? 'zugenommen' : 'unverändert'} seit ${esc(fmtDay(p.startDate, true))} · Start ${fmt(start, 1)} kg → jetzt <b style="color:var(--text)">${fmt(cw, 1)} kg</b></p>`;

  if (p.goal === 'maintain') {
    html += `<p class="hint">Ziel: rund ${fmt(start, 1)} kg halten. Schwankungen von 1–2 kg (Wasser, Salz, Verdauung) sind völlig normal.</p>`;
  } else {
    const total = Math.abs(p.targetKg - start);
    const done = p.goal === 'lose' ? start - cw : cw - start;
    const pct = total > 0 ? Math.max(0, Math.min(100, (done / total) * 100)) : 100;
    const remaining = Math.round((p.goal === 'lose' ? cw - p.targetKg : p.targetKg - cw) * 10) / 10;
    html += `<div class="track"><div class="fill" style="width:${pct}%;background:var(--yellow)"></div></div>
      <div class="progress-sub">${fmt(pct)} % geschafft · Ziel ${fmt(p.targetKg, 1)} kg</div>`;
    if (remaining <= 0) {
      html += `<p style="margin:14px 0 10px"><b>🎉 Ziel erreicht – stark!</b> Möchtest du jetzt dein Gewicht halten?</p>
        <button class="btn primary" id="toMaintain">Auf „Gewicht halten“ umstellen</button>`;
    } else {
      const tr = trendForecast(db.weights, p.targetKg, today);
      const trendTxt = !tr ? 'Nach ca. einer Woche mit mind. 3 Wiegungen'
        : tr.date ? `${fmtLong(tr.date)} <span class="muted">(${fmtRate(tr.ratePerWeek)})</span>`
        : `Gerade ${fmtRate(tr.ratePerWeek)} – dranbleiben, das schwankt! 💪`;
      html += `<p style="margin:14px 0 6px"><b>Noch ${fmt(remaining, 1)} kg</b> bis zum Ziel.</p>
        <table class="calc">
          <tr><td>Dein Wunschdatum</td><td>${fmtLong(p.targetDate)}</td></tr>
          <tr><td>Laut Plan</td><td>${G.planDate ? fmtLong(G.planDate) : '–'} <span class="muted">(${fmtRate(G.weeklyRate)})</span></td></tr>
          <tr><td>Laut deinem Trend</td><td>${trendTxt}</td></tr>
        </table>`;
    }
  }
  return html + '</section>';
}

function renderWeight(main) {
  const p = db.profile;
  const sorted = sortedWeights();
  const last = sorted[sorted.length - 1];
  const range = state.weightRange;
  const from = range ? addDays(dateKey(), -range) : '0000';
  const inRange = sorted.filter((w) => w.date >= from);
  const target = p.goal === 'maintain' ? null : p.targetKg;

  main.innerHTML = `
    ${progressCard()}
    <section class="card">
      <h3>Gewicht eintragen</h3>
      <div class="fields2">
        <label class="field"><span>Gewicht (kg)</span>
          <input class="input big" id="wKg" inputmode="decimal" placeholder="${last ? inputVal(last.kg) : '70,0'}" autocomplete="off"></label>
        <label class="field"><span>Datum</span>
          <input class="input" id="wDate" type="date" value="${dateKey()}" max="${dateKey()}"></label>
      </div>
      <button class="btn primary" id="wSave">Speichern</button>
      <p class="hint">Tipp: Am besten morgens nach dem Aufstehen wiegen, immer unter gleichen Bedingungen.</p>
    </section>
    <section class="card">
      <div class="card-head"><h3>Verlauf</h3>${last ? `<span class="sum">Aktuell ${fmt(last.kg, 1)} kg</span>` : ''}</div>
      <div class="seg" id="wRange">
        ${[[30, '30 Tage'], [90, '90 Tage'], [365, '1 Jahr'], [0, 'Alles']].map(([v, l]) =>
          `<button data-r="${v}" class="${range === v ? 'on' : ''}">${l}</button>`).join('')}
      </div>
      ${inRange.length ? lineChart(inRange, target) : '<p class="empty">Noch keine Werte in diesem Zeitraum.</p>'}
      ${inRange.length ? `<div class="legend"><span><i style="background:var(--yellow)"></i>Gewicht</span>${target ? '<span><i style="background:var(--green)"></i>Zielgewicht</span>' : ''}</div>` : ''}
    </section>
    ${sorted.length ? `<section class="card"><h3>Alle Einträge</h3><ul class="list">
      ${[...sorted].reverse().map((w, i, arr) => {
        const prev = arr[i + 1];
        const diff = prev ? w.kg - prev.kg : null;
        return `<li><button class="item" data-w="${w.date}">
          <div class="item-main"><div class="item-name">${fmt(w.kg, 1)} kg</div>
          <div class="item-sub">${esc(fmtDay(w.date, true))}</div></div>
          <div class="item-val">${diff !== null ? `<span class="${diff <= 0 ? 'ok' : 'warn'}">${diff > 0 ? '+' : ''}${fmt(diff, 1)}</span>` : ''} ›</div>
        </button></li>`;
      }).join('')}</ul></section>` : ''}`;

  $('#wSave').onclick = () => {
    const kg = num($('#wKg').value);
    const date = $('#wDate').value || dateKey();
    if (!(kg > 20 && kg < 400)) { toast('Bitte ein gültiges Gewicht eingeben'); return; }
    db.weights = db.weights.filter((w) => w.date !== date);
    db.weights.push({ date, kg: Math.round(kg * 10) / 10 });
    save(); toast('Gewicht gespeichert'); renderMain();
    checkAutoRecalc();
  };
  const tm = $('#toMaintain');
  if (tm) tm.onclick = () => {
    const cw = currentWeight();
    Object.assign(db.profile, { goal: 'maintain', weightKg: cw, startWeight: cw, startDate: dateKey() });
    db.profile.goals = calcGoals(db.profile, cw, dateKey());
    save(); toast(`Neues Ziel: ${fmt(db.profile.goals.kcal)} kcal pro Tag`); renderMain();
  };
  on(main, '#wRange button', 'click', (e, el) => { state.weightRange = +el.dataset.r; renderMain(); });
  on(main, '[data-w]', 'click', (e, el) => {
    const w = db.weights.find((x) => x.date === el.dataset.w);
    if (w && confirm(`Eintrag ${fmt(w.kg, 1)} kg vom ${fmtDay(w.date, true)} löschen?`)) {
      db.weights = db.weights.filter((x) => x !== w); save(); renderMain();
    }
  });
}

// Ziele automatisch neu berechnen, wenn sich das Gewicht um 5 kg verändert hat
function checkAutoRecalc() {
  const p = db.profile, cw = currentWeight();
  if (!p || cw == null || !p.goals) return;
  const changed = cw - p.goals.calcWeight;
  if (Math.abs(changed) < 5) return;
  const old = p.goals;
  p.weightKg = cw;
  p.goals = calcGoals(p, cw, dateKey());
  save();
  renderMain();
  pushScreen({
    title: 'Ziele angepasst',
    render(body) {
      const g = p.goals;
      body.innerHTML = `
        <p style="margin-top:0">Dein Gewicht hat sich seit der letzten Berechnung um <b>${changed > 0 ? '+' : '−'}${fmt(Math.abs(changed), 1)} kg</b> verändert${changed < 0 && p.goal === 'lose' ? ' – super gemacht! 🎉' : '.'} Deshalb wurden deine Ziele automatisch neu berechnet:</p>
        <table class="calc">
          <tr><td>Kalorien pro Tag</td><td>${fmt(old.kcal)} → <b class="ok">${fmt(g.kcal)} kcal</b></td></tr>
          <tr><td>Eiweiß pro Tag</td><td>${fmt(old.protein)} → <b style="color:var(--blue)">${fmt(g.protein)} g</b></td></tr>
          <tr><td>Gesamtverbrauch</td><td>${fmt(old.tdee)} → ${fmt(g.tdee)} kcal</td></tr>
        </table>
        ${goalNotes(p, g)}
        <p class="hint">${DISCLAIMER}</p>
        <button class="btn primary" id="okRecalc">Alles klar</button>`;
      $('#okRecalc', body).onclick = closeSheet;
    }
  });
}

function lineChart(points, target) {
  const W = 340, H = 200, padL = 36, padR = 10, padT = 14, padB = 24;
  const kgs = points.map((p) => p.kg).concat(target ? [target] : []);
  let min = Math.min(...kgs), max = Math.max(...kgs);
  if (max - min < 2) { const m = (max + min) / 2; min = m - 1; max = m + 1; }
  min = Math.floor(min - 0.5); max = Math.ceil(max + 0.5);
  const t0 = parseKey(points[0].date).getTime();
  const t1 = parseKey(points[points.length - 1].date).getTime();
  const span = Math.max(t1 - t0, 1);
  const x = (k) => points.length === 1 ? (padL + W - padR) / 2 : padL + (W - padL - padR) * ((parseKey(k).getTime() - t0) / span);
  const y = (v) => padT + (H - padT - padB) * (1 - (v - min) / (max - min));
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ');
  const ticks = [min, (min + max) / 2, max];
  const dl = (k) => parseKey(k).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewichtsverlauf">
    ${ticks.map((t) => `<line x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/>
      <text x="${padL - 6}" y="${y(t) + 4}" text-anchor="end">${fmt(t, 1)}</text>`).join('')}
    ${target ? `<line x1="${padL}" x2="${W - padR}" y1="${y(target)}" y2="${y(target)}" stroke="var(--green)" stroke-width="2" stroke-dasharray="6 4"/>
      <text x="${W - padR}" y="${y(target) - 5}" text-anchor="end" style="fill:var(--green);font-weight:700">Ziel ${fmt(target, 1)} kg</text>` : ''}
    <path d="${path}" fill="none" stroke="var(--yellow)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${points.length <= 60 ? points.map((p) => `<circle cx="${x(p.date)}" cy="${y(p.kg)}" r="3.5" fill="var(--yellow)"/>`).join('') : ''}
    <text x="${padL}" y="${H - 6}">${dl(points[0].date)}</text>
    <text x="${W - padR}" y="${H - 6}" text-anchor="end">${dl(points[points.length - 1].date)}</text>
  </svg>`;
}

// ---------- Profil: Formular, Ergebnis, Einrichtung ----------
function newDraft() {
  const cw = currentWeight();
  return { name: '', sex: '', age: '', heightCm: '', weightKg: cw ? inputVal(cw) : '', activity: 'low', training: 2,
    goal: 'lose', targetKg: '', targetDate: '', proteinPerKg: 1.8 };
}
function draftFromProfile(p) {
  return { name: p.name, sex: p.sex, age: String(p.age), heightCm: String(p.heightCm), weightKg: inputVal(currentWeight()),
    activity: p.activity, training: p.training, goal: p.goal, targetKg: p.goal === 'maintain' ? '' : inputVal(p.targetKg),
    targetDate: p.targetDate || '', proteinPerKg: p.proteinPerKg };
}
function draftToProfile(d) {
  const weightKg = num(d.weightKg);
  return {
    name: d.name.trim(), sex: d.sex, age: Math.round(num(d.age)), heightCm: num(d.heightCm), weightKg,
    activity: d.activity, training: +d.training, goal: d.goal,
    targetKg: d.goal === 'maintain' ? weightKg : num(d.targetKg),
    targetDate: d.goal === 'maintain' ? '' : d.targetDate, proteinPerKg: +d.proteinPerKg
  };
}
function validateDraft(d, sections) {
  const has = (s) => sections.includes(s);
  if (has('name') && !d.name.trim()) return 'Bitte gib deinen Namen ein.';
  if (has('body')) {
    if (!d.sex) return 'Bitte wähle dein Geschlecht.';
    const a = num(d.age), h = num(d.heightCm), w = num(d.weightKg);
    if (!(a >= 14 && a <= 100)) return 'Bitte gib ein Alter zwischen 14 und 100 Jahren ein.';
    if (!(h >= 120 && h <= 230)) return 'Bitte gib deine Größe in cm ein (z. B. 172).';
    if (!(w >= 30 && w <= 300)) return 'Bitte gib dein Gewicht in kg ein (z. B. 68,5).';
  }
  if (has('goal') && d.goal !== 'maintain') {
    const t = num(d.targetKg), w = num(d.weightKg);
    if (!(t >= 30 && t <= 300)) return 'Bitte gib dein Zielgewicht in kg ein.';
    if (d.goal === 'lose' && !(t < w)) return 'Zum Abnehmen muss das Zielgewicht unter deinem aktuellen Gewicht liegen.';
    if (d.goal === 'gain' && !(t > w)) return 'Für Muskelaufbau muss das Zielgewicht über deinem aktuellen Gewicht liegen.';
    if (!d.targetDate) return 'Bitte wähle ein Zieldatum – oder tippe auf „Realistisches Datum vorschlagen“.';
    if (d.targetDate <= dateKey()) return 'Das Zieldatum muss in der Zukunft liegen.';
  }
  return null;
}

function profileFormHtml(d, sections) {
  const has = (s) => sections.includes(s);
  let h = '';
  if (has('name')) h += `<label class="field"><span>Dein Name</span><input class="input" id="pfName" value="${esc(d.name)}" placeholder="Vorname" autocomplete="given-name"></label>`;
  if (has('body')) h += `
    <label class="field"><span>Geschlecht</span></label>
    <div class="seg" data-key="sex"><button data-v="f" class="${d.sex === 'f' ? 'on' : ''}">Frau</button><button data-v="m" class="${d.sex === 'm' ? 'on' : ''}">Mann</button></div>
    <div class="fields2">
      <label class="field"><span>Alter (Jahre)</span><input class="input" id="pfAge" inputmode="numeric" value="${esc(d.age)}" placeholder="30"></label>
      <label class="field"><span>Größe (cm)</span><input class="input" id="pfHeight" inputmode="numeric" value="${esc(d.heightCm)}" placeholder="170"></label>
    </div>
    <label class="field"><span>Aktuelles Gewicht (kg)</span><input class="input" id="pfWeight" inputmode="decimal" value="${esc(d.weightKg)}" placeholder="70,0"></label>`;
  if (has('activity')) h += `
    <label class="field"><span>Aktivität im Alltag (ohne Sport)</span></label>
    <div data-key="activity">${Object.entries(ACTIVITY).map(([k, a]) =>
      `<button class="option ${d.activity === k ? 'on' : ''}" data-v="${k}"><b>${a.label}</b><span>${a.desc}</span></button>`).join('')}</div>
    <label class="field" style="margin-top:8px"><span>Training pro Woche (Einheiten à ca. 45–60 Min.)</span></label>
    <div class="seg" data-key="training">${[0, 1, 2, 3, 4, 5, 6, 7].map((n) =>
      `<button data-v="${n}" class="${+d.training === n ? 'on' : ''}">${n === 7 ? '7+' : n}</button>`).join('')}</div>`;
  if (has('goal')) {
    h += `<label class="field"><span>Dein Ziel</span></label>
    <div data-key="goal">${Object.entries(GOALS).map(([k, g]) =>
      `<button class="option ${d.goal === k ? 'on' : ''}" data-v="${k}"><b>${g.icon} ${g.label}</b><span>${g.desc}</span></button>`).join('')}</div>`;
    if (d.goal !== 'maintain') h += `
      <div class="fields2" style="margin-top:6px">
        <label class="field"><span>Zielgewicht (kg)</span><input class="input" id="pfTarget" inputmode="decimal" value="${esc(d.targetKg)}" placeholder="${d.goal === 'lose' ? '65' : '75'}"></label>
        <label class="field"><span>Zieldatum</span><input class="input" id="pfDate" type="date" value="${esc(d.targetDate)}" min="${addDays(dateKey(), 1)}"></label>
      </div>
      <button class="btn small-btn" id="pfSuggest" style="margin:-4px 0 16px">📅 Realistisches Datum vorschlagen</button>`;
    h += `<label class="field"><span>Eiweiß pro kg ${d.goal === 'maintain' ? 'Körpergewicht' : 'Zielgewicht'}</span></label>
    <div class="seg" data-key="proteinPerKg">${[1.6, 1.8, 2.0].map((v) =>
      `<button data-v="${v}" class="${+d.proteinPerKg === v ? 'on' : ''}">${fmt(v, 1).replace(/^(\d)$/, '$1,0')} g</button>`).join('')}</div>
    <p class="hint" style="margin-top:-6px">1,6 g reicht den meisten. 2,0 g ist sinnvoll beim Abnehmen mit Krafttraining, um Muskeln zu erhalten.</p>`;
  }
  return h;
}

// Verknüpft Formularfelder mit dem Entwurf. rerender() zeichnet neu, changed() aktualisiert nur die Vorschau.
function bindProfileForm(root, d, rerender, changed) {
  const inputs = { pfName: 'name', pfAge: 'age', pfHeight: 'heightCm', pfWeight: 'weightKg', pfTarget: 'targetKg', pfDate: 'targetDate' };
  Object.entries(inputs).forEach(([id, key]) => {
    const el = $('#' + id, root);
    if (el) el.addEventListener('input', () => { d[key] = el.value; changed(); });
  });
  $$('[data-key]', root).forEach((group) => {
    $$('button[data-v]', group).forEach((b) => b.addEventListener('click', () => {
      const key = group.dataset.key;
      const v = b.dataset.v;
      d[key] = key === 'training' || key === 'proteinPerKg' ? +v : v;
      if (key === 'goal' && v === 'gain' && +d.proteinPerKg < 1.8) d.proteinPerKg = 1.8;
      rerender();
    }));
  });
  const sg = $('#pfSuggest', root);
  if (sg) sg.onclick = () => {
    const err = validateDraft({ ...d, targetDate: addDays(dateKey(), 30) }, ['body', 'goal']);
    if (err) { toast(err); return; }
    const p = draftToProfile(d);
    const date = suggestTargetDate(p, p.weightKg, dateKey());
    if (!date) { toast('Dafür lässt sich kein sinnvolles Datum berechnen'); return; }
    d.targetDate = date; rerender();
    toast(`Vorschlag: ${fmtLong(date)}`);
  };
}

function goalNotes(p, g) {
  let h = '';
  if (g.tooFast) {
    if (p.goal === 'lose') {
      h += `<div class="note warnbox"><b>Dein Ziel ist ziemlich sportlich 🙂</b><br>
        Bis zum ${fmtLong(p.targetDate)} müsstest du ${fmt(g.neededRate === Infinity ? 99 : g.neededRate, 1)} kg pro Woche abnehmen.
        Gesund sind höchstens <b>${fmt(g.maxRate, 1)} kg pro Woche</b> (1 % deines Körpergewichts)${g.floorApplied ? ` und deine Kalorien sollten nicht unter ${fmt(g.floor)} kcal fallen` : ''}.
        ${g.suggestedDate ? `Realistisch erreichst du ${fmt(p.targetKg, 1)} kg etwa am <b>${fmtLong(g.suggestedDate)}</b>.` : 'Mit der Mindestmenge ist kaum Abnahme möglich – mehr Bewegung im Alltag oder Training erhöht deinen Verbrauch.'}
        ${g.suggestedDate ? `<button class="btn small-btn" data-apply="${g.suggestedDate}" style="margin-top:10px">Dieses Datum übernehmen</button>` : ''}</div>`;
    } else {
      h += `<div class="note warnbox"><b>Muskeln brauchen Zeit 🙂</b><br>
        Bis zum ${fmtLong(p.targetDate)} wären ${fmt(g.neededRate === Infinity ? 99 : g.neededRate, 2)} kg pro Woche nötig. Sinnvoll sind höchstens <b>${fmt(g.maxRate, 2)} kg pro Woche</b> – mehr landet vor allem als Fett auf den Rippen.
        ${g.suggestedDate ? `Realistisch: etwa am <b>${fmtLong(g.suggestedDate)}</b>.
        <button class="btn small-btn" data-apply="${g.suggestedDate}" style="margin-top:10px">Dieses Datum übernehmen</button>` : ''}</div>`;
    }
  } else if (g.floorApplied && p.goal !== 'gain') {
    h += `<div class="note">ℹ️ Deine Tageskalorien wurden auf das Minimum von ${fmt(g.floor)} kcal gesetzt.</div>`;
  }
  if (g.reached) h += `<div class="note">🎉 Du hast dein Zielgewicht schon erreicht – deine Kalorien entsprechen deshalb dem Gesamtverbrauch.</div>`;
  if (p.goal === 'lose' && p.heightCm) {
    const bmi = p.targetKg / ((p.heightCm / 100) ** 2);
    if (bmi < 18.5) h += `<div class="note warnbox">⚠️ Dein Zielgewicht entspricht einem BMI von ${fmt(bmi, 1)} – das liegt im Untergewicht. Bitte sprich das mit deiner Ärztin oder deinem Arzt ab.</div>`;
  }
  return h;
}

function resultHtml(d) {
  const p = draftToProfile(d);
  const g = calcGoals(p, p.weightKg, dateKey());
  const delta = g.kcal - g.tdee;
  return `
    <div class="stats" style="margin-bottom:12px">
      <div class="stat k"><b>${fmt(g.kcal)}</b><span>kcal pro Tag</span></div>
      <div class="stat p"><b>${fmt(g.protein)} g</b><span>Eiweiß pro Tag</span></div>
    </div>
    <table class="calc">
      <tr><td>Grundumsatz<br><small class="muted">Mifflin-St Jeor</small></td><td>${fmt(g.bmr)} kcal</td></tr>
      <tr><td>Aktivitätsfaktor<br><small class="muted">Alltag + ${p.training} × Training</small></td><td>× ${fmt(g.factor, 2)}</td></tr>
      <tr><td>Gesamtverbrauch</td><td>${fmt(g.tdee)} kcal</td></tr>
      ${p.goal !== 'maintain' && !g.reached ? `<tr><td>${delta < 0 ? 'Defizit' : 'Überschuss'}</td><td>${delta < 0 ? '−' : '+'}${fmt(Math.abs(delta))} kcal</td></tr>
      <tr><td>Tempo</td><td>${fmtRate(g.weeklyRate)}</td></tr>
      <tr><td>Ziel erreicht</td><td>${g.planDate ? fmtLong(g.planDate) : '–'}</td></tr>` : ''}
      <tr><td>Eiweiß</td><td>${fmt(p.proteinPerKg, 1)} g × ${fmt(p.targetKg, 1)} kg</td></tr>
    </table>
    ${goalNotes(p, g)}
    <p class="hint">⚕️ ${DISCLAIMER}</p>`;
}
function bindResult(root, d, rerender) {
  on(root, '[data-apply]', 'click', (e, el) => { d.targetDate = el.dataset.apply; rerender(); toast('Datum übernommen'); });
}

function saveProfileFromDraft(d, resetStart) {
  const p = draftToProfile(d);
  const today = dateKey();
  const old = db.profile;
  const cw = currentWeight();
  if (cw == null || Math.abs(cw - p.weightKg) > 0.05) {
    db.weights = db.weights.filter((w) => w.date !== today);
    db.weights.push({ date: today, kg: Math.round(p.weightKg * 10) / 10 });
  }
  const fresh = !old || resetStart;
  db.profile = {
    ...p,
    startWeight: fresh ? p.weightKg : old.startWeight,
    startDate: fresh ? today : old.startDate,
    goals: calcGoals(p, p.weightKg, today)
  };
  save();
}

// Einrichtung beim ersten Start
const ob = { step: 0, d: null };
const OB_STEPS = [
  { title: 'Willkommen', sections: ['name'] },
  { title: 'Über dich', sections: ['body'] },
  { title: 'Dein Alltag', sections: ['activity'] },
  { title: 'Dein Ziel', sections: ['goal'] },
  { title: 'Deine Tagesziele', sections: [] }
];
function renderOnboarding(main) {
  if (!ob.d) ob.d = newDraft();
  const d = ob.d, step = OB_STEPS[ob.step], last = ob.step === OB_STEPS.length - 1;
  $('#title').textContent = step.title;
  main.innerHTML = `
    <div class="dots">${OB_STEPS.map((s, i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>
    ${ob.step === 0 ? `<section class="card">
      <p style="margin-top:0;font-size:19px"><b>Schön, dass du da bist! 👋</b></p>
      <p class="muted" style="margin-bottom:0">In vier kurzen Schritten berechnet die App deinen persönlichen Kalorien- und Eiweißbedarf. Deine Daten bleiben <b style="color:var(--text)">nur auf diesem Handy</b> – kein Konto, kein Server.</p>
    </section>` : ''}
    ${ob.step === 3 ? `<p class="muted" style="margin-top:0">Wähle dein Ziel. Zielgewicht und Datum helfen bei der Berechnung, wie viel du pro Tag essen solltest.</p>` : ''}
    <section class="card" id="obForm">${last ? resultHtml(d) : profileFormHtml(d, step.sections)}</section>
    <div class="row">
      ${ob.step > 0 ? '<button class="btn" id="obBack">Zurück</button>' : ''}
      <button class="btn primary" id="obNext">${last ? 'Los geht’s! 🚀' : 'Weiter'}</button>
    </div>
    ${ob.step === 0 ? `<button class="btn ghost" id="obImport" style="margin-top:14px">Ich habe ein Backup – importieren</button>` : ''}`;

  const rerender = () => { const y = window.scrollY; renderOnboarding(main); window.scrollTo(0, y); };
  if (last) bindResult(main, d, rerender);
  else bindProfileForm(main, d, rerender, () => {});
  if ($('#obBack')) $('#obBack').onclick = () => { ob.step--; renderOnboarding(main); window.scrollTo(0, 0); };
  if ($('#obImport')) $('#obImport').onclick = () => $('#importFile').click();
  $('#obNext').onclick = () => {
    if (last) {
      saveProfileFromDraft(d, true);
      ob.d = null; ob.step = 0;
      state.tab = 'today'; state.date = dateKey();
      $$('.tabbar button').forEach((x) => x.classList.toggle('active', x.dataset.tab === 'today'));
      renderMain(); window.scrollTo(0, 0);
      toast(`Los geht’s, ${db.profile.name}!`);
      setTimeout(handlePendingInvite, 600);
      return;
    }
    const err = validateDraft(d, step.sections);
    if (err) { toast(err); return; }
    ob.step++; renderOnboarding(main); window.scrollTo(0, 0);
    if (ob.step === 0) setTimeout(() => $('#pfName') && $('#pfName').focus(), 100);
  };
}

// Profil & Ziele bearbeiten (in den Einstellungen)
function profileScreen() {
  const d = draftFromProfile(db.profile);
  let resetStart = false;
  const all = ['name', 'body', 'activity', 'goal'];
  const screen = {
    title: 'Profil & Ziele',
    render(body) {
      const y = body.scrollTop;
      body.innerHTML = `${profileFormHtml(d, all)}
        <label class="check"><input type="checkbox" id="pfReset" ${resetStart ? 'checked' : ''}> Fortschritt ab heute neu messen</label>
        <h3 style="margin:8px 0 10px">Deine neuen Tagesziele</h3>
        <div id="pfResult"></div>
        <button class="btn primary" id="pfSave">Speichern</button>`;
      body.scrollTop = y;
      const rerender = () => screen.render(body);
      const refresh = () => {
        const err = validateDraft(d, all);
        const box = $('#pfResult', body);
        box.innerHTML = err ? `<p class="note warnbox">${esc(err)}</p>` : resultHtml(d);
        if (!err) bindResult(box, d, rerender);
      };
      bindProfileForm(body, d, rerender, refresh);
      $('#pfReset', body).onchange = (e) => { resetStart = e.target.checked; };
      refresh();
      $('#pfSave', body).onclick = () => {
        const err = validateDraft(d, all);
        if (err) { toast(err); return; }
        saveProfileFromDraft(d, resetStart);
        toast(`Gespeichert: ${fmt(db.profile.goals.kcal)} kcal · ${fmt(db.profile.goals.protein)} g Eiweiß`);
        closeSheet();
      };
    }
  };
  return screen;
}

// ---------- Mehr ----------
function renderMore(main) {
  const s = db.settings, p = db.profile, G = goalsNow();
  const favs = db.foods.filter((f) => f.type !== 'recipe').sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const recipes = db.foods.filter((f) => f.type === 'recipe').sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const lastExp = s.lastExport ? new Date(s.lastExport).toLocaleDateString('de-DE') : 'noch nie';
  const goalTxt = p.goal === 'maintain' ? 'Gewicht halten' : `${GOALS[p.goal].label} auf ${fmt(p.targetKg, 1)} kg bis ${fmtLong(p.targetDate)}`;

  main.innerHTML = `
    <section class="card">
      <div class="card-head"><h3>👤 ${esc(p.name)}</h3><span class="sum">${p.sex === 'f' ? 'Frau' : 'Mann'} · ${p.age} J. · ${fmt(p.heightCm)} cm</span></div>
      <div class="stats">
        <div class="stat k"><b>${fmt(G.kcal)}</b><span>kcal pro Tag</span></div>
        <div class="stat p"><b>${fmt(G.protein)} g</b><span>Eiweiß pro Tag</span></div>
      </div>
      <p class="hint">${GOALS[p.goal].icon} ${esc(goalTxt)} · Gesamtverbrauch ca. ${fmt(G.tdee)} kcal · berechnet bei ${fmt(G.calcWeight, 1)} kg. Ab ±5 kg werden die Ziele automatisch neu berechnet.</p>
      <button class="btn primary" id="editProfile" style="margin-top:12px">Profil &amp; Ziele bearbeiten</button>
    </section>

    <section class="card">
      <h3>🧍 Dein Männchen</h3>
      ${mascotSettingsHtml()}
    </section>

    <section class="card">
      <h3>🏅 Abzeichen <span class="muted small">${Object.keys(db.badges || {}).length}/${BADGES.length}</span></h3>
      ${badgesHtml()}
    </section>

    <section class="card">
      <h3>🍲 Rezepte</h3>
      ${recipes.length ? `<ul class="list">${recipes.map((f) => foodItem(f, `data-food="${f.id}"`)).join('')}</ul>` : '<p class="empty">Noch keine Rezepte. Lege z. B. dein Lieblings-Chili an – Zutaten rein, Portionen festlegen, fertig.</p>'}
      <button class="btn primary" id="browseIdeas">💡 Rezeptideen ansehen (350)</button>
      <button class="btn" id="openShop">🛒 Einkaufsliste${(db.shopping && db.shopping.recipes.length) ? ` (${db.shopping.recipes.length})` : ''}</button>
      <button class="btn" id="newRecipe">＋ Neues Rezept</button>
    </section>

    <section class="card">
      <h3>⭐ Favoriten</h3>
      ${favs.length ? `<ul class="list">${favs.map((f) => foodItem(f, `data-food="${f.id}"`)).join('')}</ul>` : '<p class="empty">Noch keine Favoriten. Beim Hinzufügen eines Lebensmittels einfach „Als Favorit speichern“ anhaken.</p>'}
      <button class="btn" id="newFood">＋ Lebensmittel anlegen</button>
    </section>

    <section class="card">
      <h3>💾 Backup</h3>
      <p class="muted small" style="margin-top:0">Deine Daten liegen nur auf diesem Handy. Wenn du den Browser-Speicher löschst oder das Handy wechselst, sind sie weg – exportiere deshalb regelmäßig eine Sicherung. Letztes Backup: <b>${lastExp}</b></p>
      <button class="btn primary" id="export">⬇️ Daten exportieren</button>
      <button class="btn" id="import">⬆️ Daten importieren</button>
    </section>

    <section class="card">
      <h3>⚕️ Wichtiger Hinweis</h3>
      <p class="muted small" style="margin-top:0">${DISCLAIMER}</p>
      <p class="muted small">Produktdaten von <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener" style="color:var(--blue)">Open Food Facts</a> (freie Datenbank, ODbL). Angaben ohne Gewähr – fehlende Produkte kannst du von Hand eintragen.</p>
      <button class="btn danger" id="wipe">Alle Daten löschen</button>
    </section>`;

  $('#editProfile').onclick = () => pushScreen(profileScreen());
  bindMascotSettings(main, () => { const y = window.scrollY; renderMain(); window.scrollTo(0, y); });
  $('#newRecipe').onclick = () => pushScreen(recipeScreen(null));
  $('#browseIdeas').onclick = () => pushScreen(ideasScreen({}));
  $('#openShop').onclick = () => pushScreen(shoppingScreen());
  $('#newFood').onclick = () => pushScreen(manualScreen({ mode: 'favorite' }));
  on(main, '[data-food]', 'click', (e, el) => {
    const f = db.foods.find((x) => x.id === el.dataset.food);
    if (!f) return;
    pushScreen(f.type === 'recipe' ? recipeScreen(f) : manualScreen({ mode: 'favorite', food: f }));
  });
  $('#export').onclick = exportData;
  $('#import').onclick = () => $('#importFile').click();
  $('#wipe').onclick = () => {
    if (confirm('Wirklich ALLE Daten (Profil, Tagebuch, Favoriten, Rezepte, Gewicht) löschen?') &&
        confirm('Sicher? Das kann nicht rückgängig gemacht werden.')) {
      if (db.social && db.social.groupId) leaveGroup(true);
      db = defaultDb(); persist(); ob.d = null; ob.step = 0; toast('Alle Daten gelöscht'); renderMain();
    }
  };
}

// ================= Hinzufügen-Ablauf =================
function openAddFor(meal) {
  const mealName = MEALS.find((m) => m.id === meal).name;
  pushScreen(sourceScreen(`${mealName} hinzufügen`, (food) => amountScreen(food, { mode: 'log', meal, date: state.date }), { meal, date: state.date }));
}

// Gemeinsamer Auswahl-Bildschirm. makeNext(food) liefert den nächsten Screen.
function sourceScreen(title, makeNext, opts = {}) {
  return {
    title,
    render(body) {
      const recent = recentFoods(12);
      body.innerHTML = `
        <div class="grid2">
          <button class="bigchoice" id="sScan"><span>📷</span>Barcode scannen</button>
          <button class="bigchoice" id="sSearch"><span>🔍</span>Suchen</button>
          <button class="bigchoice" id="sFav"><span>⭐</span>Favoriten &amp; Rezepte</button>
          <button class="bigchoice" id="sManual"><span>✏️</span>Von Hand</button>
        </div>
        ${opts.meal && opts.meal !== 'drinks' ? `<button class="btn ideabtn" id="sIdeas">💡 Rezeptideen für ${esc(MEALS.find((m) => m.id === opts.meal).name)} <span class="muted small">(350 Rezepte)</span></button>` : ''}
        ${!opts.noRecent && recent.length ? `<h3 style="margin-bottom:6px">Zuletzt gegessen</h3>
          <ul class="list">${recent.map((f, i) => `<li><button class="item" data-recent="${i}">
            <div class="item-main"><div class="item-name">${esc(f.name)}</div>
            <div class="item-sub">${esc([f.brand, `${fmt(f.kcal)} kcal / 100 ${U(f)}`, f.lastGrams ? `zuletzt ${fmt(f.lastGrams)} ${U(f)}` : ''].filter(Boolean).join(' · '))}</div></div>
            <div class="item-val">›</div></button></li>`).join('')}</ul>` : ''}`;
      $('#sScan').onclick = () => pushScreen(scanScreen(makeNext));
      $('#sSearch').onclick = () => pushScreen(searchScreen(makeNext));
      $('#sFav').onclick = () => pushScreen(favPickScreen(makeNext));
      $('#sManual').onclick = () => pushScreen(manualScreen({ mode: 'pick', makeNext, drink: opts.meal === 'drinks' }));
      if (opts.meal && opts.meal !== 'drinks') $('#sIdeas').onclick = () => pushScreen(ideasScreen({ meal: opts.meal, date: opts.date }));
      on(body, '[data-recent]', 'click', (e, el) => pushScreen(makeNext(recent[+el.dataset.recent])));
    }
  };
}

function recentFoods(limit) {
  const keys = Object.keys(db.days).sort().reverse().slice(0, 30);
  const seen = new Set(); const out = [];
  for (const k of keys) {
    for (const e of [...db.days[k]].reverse()) {
      const id = (e.name + '|' + (e.brand || '')).toLowerCase();
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ ...foodData(e), foodId: e.foodId, lastGrams: e.grams, lastPortions: e.portions });
      if (out.length >= limit) return out;
    }
  }
  return out;
}

// ---------- Mengen-Bildschirm ----------
// mode: 'log' (neuer Eintrag), 'edit' (Eintrag bearbeiten), 'ingredient' (Zutat für Rezept)
function amountScreen(src, opts) {
  const food = foodData(src);
  const isEdit = opts.mode === 'edit';
  const isLog = opts.mode === 'log' || isEdit;
  const st = {
    meal: isEdit ? opts.entry.meal : (food.drink && opts.mode === 'log' ? 'drinks' : opts.meal || 'snack'),
    unit: (src.portions || src.lastPortions || (!isEdit && food.portionG && !src.lastGrams && opts.mode !== 'ingredient')) && food.portionG ? 'portion' : 'g',
    grams: src.grams || src.lastGrams || (opts.mode === 'ingredient' ? 100 : (food.portionG || 100)),
    portionG: food.portionG,
    fav: false
  };
  st.portions = src.portions || src.lastPortions || (st.portionG ? Math.round((st.grams / st.portionG) * 100) / 100 : 1);
  const alreadyFav = !!(src.foodId && db.foods.some((f) => f.id === src.foodId)) || !!findSavedFood(food);

  return {
    title: isEdit ? 'Eintrag bearbeiten' : opts.mode === 'ingredient' ? 'Zutat: Menge' : 'Menge',
    render(body) {
      body.innerHTML = `
        <div class="product-head">
          <h3>${src.type === 'recipe' ? '<span class="badge">Rezept</span>' : ''}${food.drink ? '<span class="badge drink">🥤 Getränk</span>' : ''}${esc(food.name)}</h3>
          <div class="muted small">${esc([food.brand, `pro 100 ${U(food)}: ${fmt(food.kcal)} kcal · ${fmt(food.protein, 1)} g Eiweiß · ${fmt(food.carbs, 1)} g KH · ${fmt(food.fat, 1)} g Fett`].filter(Boolean).join(' · '))}</div>
        </div>
        <div class="seg" id="unitSeg">
          <button data-u="g">${food.drink ? 'Milliliter' : 'Gramm'}</button><button data-u="portion">Portionen</button>
        </div>
        <div id="portionSize"></div>
        <div class="amount-row">
          <button class="btn-icon" id="aMinus" aria-label="Weniger">−</button>
          <input class="input big" id="aVal" inputmode="decimal" autocomplete="off">
          <button class="btn-icon" id="aPlus" aria-label="Mehr">＋</button>
        </div>
        <div class="chips" id="chips"></div>
        <div id="preview"></div>
        ${isLog ? `<label class="field"><span>Mahlzeit</span></label>
          <div class="seg meals" id="mealSeg">${MEALS.map((m) => `<button data-m="${m.id}">${m.icon}<br>${m.name}</button>`).join('')}</div>` : ''}
        ${!isEdit && !alreadyFav && opts.mode !== 'ingredient' ? `<label class="check"><input type="checkbox" id="aFav"> ⭐ Als Favorit speichern</label>` : ''}
        <button class="btn primary" id="aOk">${isEdit ? 'Speichern' : opts.mode === 'ingredient' ? 'Zutat übernehmen' : 'Hinzufügen'}</button>
        ${isEdit ? '<button class="btn danger" id="aDel">Eintrag löschen</button>' : ''}`;

      const valEl = $('#aVal', body);
      const grams = () => st.unit === 'portion' ? st.portions * (st.portionG || 0) : st.grams;

      const update = (fromInput) => {
        $$('#unitSeg button', body).forEach((b) => b.classList.toggle('on', b.dataset.u === st.unit));
        if (isLog) $$('#mealSeg button', body).forEach((b) => b.classList.toggle('on', b.dataset.m === st.meal));
        if (st.unit === 'portion') {
          $('#portionSize', body).innerHTML = `<label class="field"><span>1 Portion = … ${U(food)}</span>
            <input class="input" id="pSize" inputmode="decimal" value="${inputVal(st.portionG)}" placeholder="z. B. 30"></label>`;
          $('#pSize', body).oninput = (e) => { st.portionG = num(e.target.value) || null; update(true); };
        } else $('#portionSize', body).innerHTML = '';
        if (!fromInput) valEl.value = inputVal(st.unit === 'portion' ? st.portions : st.grams);
        const chips = st.unit === 'portion' ? [0.5, 1, 1.5, 2, 3] : food.drink ? [100, 200, 250, 330, 500, 1000] : [25, 50, 100, 150, 200, 250];
        $('#chips', body).innerHTML = chips.map((c) => `<button class="chip" data-c="${c}">${fmt(c, 1)}${st.unit === 'g' ? ' ' + U(food) : ''}</button>`).join('');
        on(body, '#chips .chip', 'click', (e, el) => { setVal(+el.dataset.c); });
        refreshPreview();
      };
      const refreshPreview = () => {
        const g = grams();
        $('#preview', body).innerHTML = (st.unit === 'portion' && !st.portionG)
          ? `<p class="hint">Bitte Portionsgröße in ${food.drink ? 'ml' : 'Gramm'} angeben.</p>`
          : `${st.unit === 'portion' ? `<p class="hint" style="margin:0 0 6px">= ${fmt(g)} ${U(food)}</p>` : ''}${nutrGrid(nutrOf(food, g))}`;
      };
      const setVal = (v) => {
        v = Math.max(0, Math.round(v * 100) / 100);
        if (st.unit === 'portion') st.portions = v; else st.grams = v;
        valEl.value = inputVal(v); refreshPreview();
      };
      valEl.oninput = () => {
        const v = num(valEl.value);
        if (st.unit === 'portion') st.portions = Number.isFinite(v) ? v : 0; else st.grams = Number.isFinite(v) ? v : 0;
        refreshPreview();
      };
      valEl.onfocus = () => valEl.select();
      $('#aMinus', body).onclick = () => setVal((st.unit === 'portion' ? st.portions : st.grams) - (st.unit === 'portion' ? 0.5 : food.drink ? 50 : 10));
      $('#aPlus', body).onclick = () => setVal((st.unit === 'portion' ? st.portions : st.grams) + (st.unit === 'portion' ? 0.5 : food.drink ? 50 : 10));
      on(body, '#unitSeg button', 'click', (e, el) => {
        if (el.dataset.u === st.unit) return;
        if (el.dataset.u === 'portion') { if (st.portionG) st.portions = Math.round((st.grams / st.portionG) * 100) / 100 || 1; }
        else st.grams = Math.round(grams()) || st.grams;
        st.unit = el.dataset.u; update();
      });
      if (isLog) on(body, '#mealSeg button', 'click', (e, el) => { st.meal = el.dataset.m; update(true); });

      $('#aOk', body).onclick = () => {
        const g = grams();
        if (!(g > 0)) { toast('Bitte eine Menge eingeben'); return; }
        const portionG = st.portionG || null;
        const entryData = {
          ...food, portionG,
          grams: Math.round(g * 10) / 10,
          portions: st.unit === 'portion' ? st.portions : null,
          foodId: src.foodId || src.id && db.foods.some((f) => f.id === src.id) && src.id || undefined
        };
        // Neu gelernte Portionsgröße beim Favoriten merken
        const saved = entryData.foodId && db.foods.find((f) => f.id === entryData.foodId);
        if (saved && portionG && saved.portionG !== portionG && saved.type !== 'recipe') saved.portionG = portionG;
        if ($('#aFav', body) && $('#aFav', body).checked) entryData.foodId = saveFavorite(entryData).id;

        if (opts.mode === 'ingredient') { opts.onConfirm(entryData); return; }
        if (isEdit) {
          Object.assign(opts.entry, entryData, { meal: st.meal });
          save(); toast('Gespeichert'); closeSheet(); return;
        }
        const entry = { id: uid(), meal: st.meal, time: Date.now(), ...entryData };
        (db.days[opts.date] = db.days[opts.date] || []).push(entry);
        save();
        toast(`${fmt(nutrOf(food, g).kcal)} kcal hinzugefügt`);
        closeSheet();
      };
      if (isEdit) $('#aDel', body).onclick = () => {
        const list = db.days[opts.date] || [];
        db.days[opts.date] = list.filter((e) => e.id !== opts.entry.id);
        if (!db.days[opts.date].length) delete db.days[opts.date];
        save(); toast('Eintrag gelöscht'); closeSheet();
      };
      update();
    }
  };
}

// ---------- Barcode-Scanner ----------
let zxingPromise = null;
function loadZXing() {
  if (window.ZXing) return Promise.resolve();
  if (!zxingPromise) zxingPromise = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'vendor/zxing.min.js'; s.onload = res; s.onerror = () => { zxingPromise = null; rej(new Error('ZXing')); };
    document.head.appendChild(s);
  });
  return zxingPromise;
}

async function startCamera(video, onCode) {
  let stopped = false, stream = null, reader = null, timer = null;
  const stop = () => {
    stopped = true; clearTimeout(timer);
    if (reader) try { reader.reset(); } catch (e) { /* egal */ }
    if (stream) stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  };
  let detector = null;
  if ('BarcodeDetector' in window) {
    try {
      const supported = await window.BarcodeDetector.getSupportedFormats();
      const wanted = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'].filter((f) => supported.includes(f));
      if (wanted.length) detector = new window.BarcodeDetector({ formats: wanted });
    } catch (e) { detector = null; }
  }
  const constraints = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
  if (detector) {
    stream = await navigator.mediaDevices.getUserMedia(constraints);
    if (stopped) { stop(); return stop; }
    video.srcObject = stream; await video.play();
    const loop = async () => {
      if (stopped) return;
      try {
        const codes = await detector.detect(video);
        if (codes.length && !stopped) { const c = codes[0].rawValue; stop(); onCode(c); return; }
      } catch (e) { /* nächster Versuch */ }
      timer = setTimeout(loop, 180);
    };
    loop();
  } else {
    await loadZXing();
    if (stopped) return stop;
    const hints = new Map();
    hints.set(window.ZXing.DecodeHintType.POSSIBLE_FORMATS, [
      window.ZXing.BarcodeFormat.EAN_13, window.ZXing.BarcodeFormat.EAN_8,
      window.ZXing.BarcodeFormat.UPC_A, window.ZXing.BarcodeFormat.UPC_E, window.ZXing.BarcodeFormat.CODE_128
    ]);
    reader = new window.ZXing.BrowserMultiFormatReader(hints, 250);
    await reader.decodeFromConstraints(constraints, video, (result) => {
      if (result && !stopped) { const c = result.getText(); stop(); onCode(c); }
    });
  }
  return stop;
}

function scanScreen(makeNext) {
  let stopCam = null;
  const screen = {
    title: 'Barcode scannen',
    onLeave() { if (stopCam) { stopCam(); stopCam = null; } },
    render(body) {
      body.innerHTML = `
        <div class="scanner"><video playsinline muted autoplay></video><div class="frame"></div><div class="laser"></div></div>
        <div class="scan-status" id="scanStatus">Kamera wird gestartet …</div>
        <label class="field"><span>Oder Barcode-Nummer eintippen</span>
          <div class="row"><input class="input" id="codeIn" inputmode="numeric" placeholder="z. B. 4000417025005">
          <button class="btn small-btn" id="codeGo" style="flex:0 0 90px">OK</button></div></label>
        <div id="scanResult"></div>`;
      const status = $('#scanStatus', body);
      const handle = async (code) => {
        code = String(code).replace(/\D/g, '');
        if (!code) return;
        if (navigator.vibrate) navigator.vibrate(80);
        screen.onLeave();
        status.textContent = `Barcode ${code} – suche Produkt …`;
        $('#scanResult', body).innerHTML = '<div class="spinner"></div>';
        const local = db.foods.find((f) => f.barcode === code);
        if (local) { db.stats.scans = (db.stats.scans || 0) + 1; save(); pushScreen(makeNext({ ...local, foodId: local.id })); return; }
        try {
          const food = await fetchProduct(code);
          if (stack[stack.length - 1] !== screen) return;
          if (food) {
            db.stats.scans = (db.stats.scans || 0) + 1; save();
            if (food.drink) toast('🥤 Getränk erkannt – wird unter Getränke eingetragen');
            pushScreen(makeNext(food)); return;
          }
          status.textContent = `Produkt ${code} nicht gefunden.`;
          $('#scanResult', body).innerHTML = `<p class="muted">Dieses Produkt ist (noch) nicht in Open Food Facts. Trag die Werte von der Verpackung ein – es wird mit dem Barcode gespeichert, sodass der nächste Scan klappt.</p>
            <button class="btn primary" id="toManual">✏️ Von Hand eintragen</button>
            <button class="btn" id="again">📷 Nochmal scannen</button>`;
          $('#toManual', body).onclick = () => pushScreen(manualScreen({ mode: 'pick', makeNext, barcode: code }));
          $('#again', body).onclick = () => screen.render(body);
        } catch (e) {
          status.textContent = 'Keine Verbindung zu Open Food Facts.';
          $('#scanResult', body).innerHTML = `<p class="muted">Bist du online? Du kannst es nochmal versuchen oder die Werte von Hand eintragen.</p>
            <button class="btn" id="again">Nochmal versuchen</button>
            <button class="btn" id="toManual">✏️ Von Hand eintragen</button>`;
          $('#again', body).onclick = () => handle(code);
          $('#toManual', body).onclick = () => pushScreen(manualScreen({ mode: 'pick', makeNext, barcode: code }));
        }
      };
      $('#codeGo', body).onclick = () => handle($('#codeIn', body).value);
      $('#codeIn', body).onkeydown = (e) => { if (e.key === 'Enter') handle(e.target.value); };

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        status.textContent = 'Kamera nicht verfügbar (die App muss über https:// geöffnet werden).';
        return;
      }
      startCamera($('video', body), handle).then((stop) => {
        if (stack[stack.length - 1] !== screen) { stop(); return; }
        stopCam = stop;
        if (status.textContent.startsWith('Kamera')) status.textContent = 'Barcode in den grünen Rahmen halten';
      }).catch((e) => {
        console.warn(e);
        status.textContent = e && e.name === 'NotAllowedError'
          ? 'Kamerazugriff verweigert. Bitte in den Browser-Einstellungen erlauben.'
          : 'Kamera konnte nicht gestartet werden.';
      });
    }
  };
  return screen;
}

// ---------- Open Food Facts ----------
// Getränk? Kategorie „Getränke“/„Milch“ – Pulver, Kaffeebohnen und Teebeutel nur, wenn die Packung in ml/l angegeben ist.
function isDrinkOff(p) {
  const cats = p.categories_tags || [];
  const bev = cats.some((c) => /^en:(beverages|drinks|milks|plant-based-milks|waters|sodas|juices|fruit-juices|nectars|beers|wines|smoothies|energy-drinks|iced-teas|alcoholic-beverages)$/.test(c));
  if (!bev) return false;
  const liquid = /^(ml|cl|dl|l)$/i.test(p.product_quantity_unit || '') || /\d\s*(ml|cl|dl|l|liter)\b/i.test(p.quantity || '');
  const dry = cats.some((c) => /^en:(instant-beverages|dehydrated-beverages|beverage-preparations|coffees|teas|cocoa-and-its-products|syrups|powdered-milks|beverages-powders)$/.test(c) || /powder|instant|dried/.test(c));
  return liquid || !dry;
}
function parseOff(p) {
  if (!p) return null;
  const n = p.nutriments || {};
  let kcal = num(n['energy-kcal_100g']);
  if (!Number.isFinite(kcal) && Number.isFinite(num(n.energy_100g))) kcal = num(n.energy_100g) / 4.184;
  if (!Number.isFinite(kcal) && Number.isFinite(num(n['energy-kj_100g']))) kcal = num(n['energy-kj_100g']) / 4.184;
  const name = (p.product_name_de || p.product_name || p.generic_name_de || '').trim();
  if (!name) return null;
  const sq = num(p.serving_quantity);
  return {
    name,
    brand: (p.brands || '').split(',')[0].trim(),
    kcal: Number.isFinite(kcal) ? Math.round(kcal * 10) / 10 : 0,
    protein: num(n.proteins_100g) || 0,
    carbs: num(n.carbohydrates_100g) || 0,
    fat: num(n.fat_100g) || 0,
    portionG: sq > 0 ? sq : null,
    portionName: p.serving_size || '',
    barcode: p.code || '',
    drink: isDrinkOff(p),
    missingNutr: !Number.isFinite(kcal)
  };
}
async function fetchJson(url, ms = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok && r.status !== 404) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
async function fetchProduct(code) {
  const d = await fetchJson(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`);
  if (!d || d.status !== 1 || !d.product) return null;
  d.product.code = d.product.code || code;
  return parseOff(d.product);
}
async function searchProducts(q) {
  const base = (host) => `https://${host}.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&fields=${OFF_FIELDS}`;
  let d = await fetchJson(base('de'), 15000);
  let list = (d.products || []).map(parseOff).filter((p) => p && !p.missingNutr);
  if (list.length < 5) {
    const w = await fetchJson(base('world'), 15000).catch(() => null);
    const more = ((w && w.products) || []).map(parseOff).filter((p) => p && !p.missingNutr);
    const codes = new Set(list.map((p) => p.barcode));
    list = list.concat(more.filter((p) => !codes.has(p.barcode)));
  }
  return list;
}

// ---------- Suche ----------
function searchScreen(makeNext) {
  let lastQuery = '', results = null, loading = false, error = false;
  return {
    title: 'Lebensmittel suchen',
    render(body) {
      body.innerHTML = `
        <div class="row" style="margin-bottom:14px">
          <input class="input" id="q" type="search" placeholder="z. B. Skyr, Haferflocken …" value="${esc(lastQuery)}" enterkeyhint="search">
          <button class="btn small-btn" id="qGo" style="flex:0 0 90px">Suchen</button>
        </div>
        <div id="qOut"></div>`;
      const out = $('#qOut', body);
      const q = $('#q', body);
      const draw = () => {
        const term = lastQuery.toLowerCase();
        const own = term ? db.foods.filter((f) => f.name.toLowerCase().includes(term) || (f.brand || '').toLowerCase().includes(term)) : [];
        let html = '';
        if (own.length) html += `<h3 style="margin:0 0 4px">Deine Favoriten</h3><ul class="list">${own.map((f) => foodItem(f, `data-own="${f.id}"`)).join('')}</ul>`;
        if (loading) html += '<div class="spinner"></div><p class="center muted">Suche in Open Food Facts …</p>';
        else if (error) html += '<p class="muted">Suche fehlgeschlagen. Bist du online? Open Food Facts ist manchmal langsam – bitte nochmal versuchen.</p>';
        else if (results) {
          html += results.length
            ? `<h3 style="margin:8px 0 4px">Open Food Facts</h3><ul class="list">${results.map((f, i) => foodItem(f, `data-res="${i}"`)).join('')}</ul>`
            : '<p class="muted">Nichts gefunden. Probiere einen anderen Begriff oder trage das Lebensmittel von Hand ein.</p>';
        } else if (!own.length) html += '<p class="hint">Tipp: Für Produkte mit Barcode ist Scannen genauer. Für Grundnahrungsmittel z. B. „Reis gekocht“ oder „Hähnchenbrust“ suchen.</p>';
        out.innerHTML = html;
        on(out, '[data-own]', 'click', (e, el) => { const f = db.foods.find((x) => x.id === el.dataset.own); pushScreen(makeNext({ ...f, foodId: f.id })); });
        on(out, '[data-res]', 'click', (e, el) => pushScreen(makeNext(results[+el.dataset.res])));
      };
      const run = async () => {
        const term = q.value.trim();
        if (term.length < 2) return;
        lastQuery = term; loading = true; error = false; results = null; draw(); q.blur();
        try { results = await searchProducts(term); } catch (e) { error = true; }
        loading = false;
        if (lastQuery === term && $('#qOut') === out) draw();
      };
      $('#qGo', body).onclick = run;
      q.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
      q.addEventListener('input', () => { if (!loading) { lastQuery = q.value.trim(); results = null; error = false; draw(); } });
      draw();
      if (!lastQuery) setTimeout(() => q.focus(), 250);
    }
  };
}

// ---------- Favoriten auswählen ----------
function favPickScreen(makeNext) {
  let filter = '';
  return {
    title: 'Favoriten & Rezepte',
    render(body) {
      body.innerHTML = `<input class="input" id="fq" type="search" placeholder="Filtern …" value="${esc(filter)}" style="margin-bottom:12px"><div id="fOut"></div>`;
      const draw = () => {
        const t = filter.toLowerCase();
        const list = db.foods.filter((f) => !t || f.name.toLowerCase().includes(t) || (f.brand || '').toLowerCase().includes(t))
          .sort((a, b) => (a.type === 'recipe' ? 0 : 1) - (b.type === 'recipe' ? 0 : 1) || a.name.localeCompare(b.name, 'de'));
        $('#fOut', body).innerHTML = list.length ? `<ul class="list">${list.map((f) => foodItem(f, `data-f="${f.id}"`)).join('')}</ul>`
          : `<p class="empty">${db.foods.length ? 'Kein Treffer.' : 'Noch keine Favoriten oder Rezepte gespeichert. Hake beim Hinzufügen „Als Favorit speichern“ an oder lege unter „Mehr“ Rezepte an.'}</p>`;
        on(body, '[data-f]', 'click', (e, el) => { const f = db.foods.find((x) => x.id === el.dataset.f); pushScreen(makeNext({ ...f, foodId: f.id })); });
      };
      $('#fq', body).oninput = (e) => { filter = e.target.value; draw(); };
      draw();
    }
  };
}

// ---------- Manuelle Eingabe / Favorit bearbeiten ----------
// mode 'pick': danach weiter mit makeNext; mode 'favorite': Favorit anlegen/bearbeiten
function manualScreen(opts) {
  const f = opts.food || {};
  const st = { per: 'g100', drink: !!(f.drink || opts.drink) };
  return {
    title: opts.food ? 'Favorit bearbeiten' : opts.mode === 'favorite' ? 'Neues Lebensmittel' : 'Von Hand eintragen',
    render(body) {
      body.innerHTML = `
        <label class="field"><span>Name *</span><input class="input" id="mName" value="${esc(f.name)}" placeholder="z. B. Magerquark"></label>
        <label class="field"><span>Marke (optional)</span><input class="input" id="mBrand" value="${esc(f.brand)}"></label>
        <label class="check"><input type="checkbox" id="mDrink" ${st.drink ? 'checked' : ''}> 🥤 Das ist ein Getränk (ml statt g)</label>
        <label class="field"><span>Nährwerte gelten für</span></label>
        <div class="seg" id="perSeg"><button data-p="g100" id="per100">100 g</button><button data-p="portion">1 Portion</button></div>
        <label class="field" id="pWrap"><span id="pLabel">Portionsgröße in g (optional)</span>
          <input class="input" id="mPortion" inputmode="decimal" value="${inputVal(f.portionG)}" placeholder="z. B. 250"></label>
        <div class="fields2">
          <label class="field"><span>Kalorien (kcal) *</span><input class="input" id="mKcal" inputmode="decimal" value="${inputVal(f.kcal)}"></label>
          <label class="field"><span>Eiweiß (g)</span><input class="input" id="mProt" inputmode="decimal" value="${inputVal(f.protein)}"></label>
          <label class="field"><span>Kohlenhydrate (g)</span><input class="input" id="mCarb" inputmode="decimal" value="${inputVal(f.carbs)}"></label>
          <label class="field"><span>Fett (g)</span><input class="input" id="mFat" inputmode="decimal" value="${inputVal(f.fat)}"></label>
        </div>
        <label class="field"><span>Barcode (optional)</span><input class="input" id="mCode" inputmode="numeric" value="${esc(opts.barcode || f.barcode)}"></label>
        ${opts.mode === 'pick' ? '<label class="check"><input type="checkbox" id="mFav" checked> ⭐ Als Favorit speichern</label>' : ''}
        <button class="btn primary" id="mOk">${opts.mode === 'pick' ? 'Weiter zur Menge' : 'Speichern'}</button>
        ${opts.food ? '<button class="btn danger" id="mDel">Favorit löschen</button>' : ''}`;

      const draw = () => {
        $$('#perSeg button', body).forEach((b) => b.classList.toggle('on', b.dataset.p === st.per));
        const u = st.drink ? 'ml' : 'g';
        $('#per100', body).textContent = '100 ' + u;
        $('#pLabel', body).textContent = st.per === 'portion' ? `${st.drink ? 'Menge' : 'Gewicht'} einer Portion in ${u} (wenn unbekannt: leer lassen)` : `Portionsgröße in ${u} (optional)`;
      };
      $('#mDrink', body).onchange = (e) => { st.drink = e.target.checked; draw(); };
      on(body, '#perSeg button', 'click', (e, el) => { st.per = el.dataset.p; draw(); });
      draw();

      $('#mOk', body).onclick = () => {
        const name = $('#mName', body).value.trim();
        let kcal = num($('#mKcal', body).value);
        if (!name) { toast('Bitte einen Namen eingeben'); return; }
        if (!(kcal >= 0)) { toast('Bitte Kalorien eingeben'); return; }
        let protein = num($('#mProt', body).value) || 0, carbs = num($('#mCarb', body).value) || 0, fat = num($('#mFat', body).value) || 0;
        let portionG = num($('#mPortion', body).value);
        portionG = portionG > 0 ? portionG : null;
        let portionName = f.portionName || '';
        if (st.per === 'portion') {
          // Werte pro Portion auf 100 g umrechnen. Ohne Gewicht: 1 Portion = 100 g (rechnerisch)
          if (!portionG) { portionG = 100; portionName = '1 Portion'; }
          const k = 100 / portionG;
          kcal *= k; protein *= k; carbs *= k; fat *= k;
        }
        const r1 = (v) => Math.round(v * 10) / 10;
        const food = { name, brand: $('#mBrand', body).value.trim(), kcal: r1(kcal), protein: r1(protein), carbs: r1(carbs), fat: r1(fat), portionG, portionName, barcode: $('#mCode', body).value.replace(/\D/g, ''), drink: st.drink };

        if (opts.mode === 'favorite') {
          if (opts.food) Object.assign(opts.food, foodData(food)); else db.foods.push({ id: uid(), type: 'food', ...foodData(food) });
          save(); toast('Gespeichert'); goBack(); return;
        }
        let next = food;
        if ($('#mFav', body).checked) { const saved = saveFavorite(food); next = { ...saved, foodId: saved.id }; }
        if (st.per === 'portion') { next.portions = 1; next.grams = portionG; }
        pushScreen(opts.makeNext(next));
      };
      if (opts.food) $('#mDel', body).onclick = () => {
        if (!confirm(`„${opts.food.name}“ aus den Favoriten löschen?`)) return;
        db.foods = db.foods.filter((x) => x.id !== opts.food.id); save(); toast('Gelöscht'); goBack();
      };
    }
  };
}

// ---------- Rezepte ----------
function recipeScreen(recipe) {
  const st = {
    name: recipe ? recipe.name : '',
    ingredients: recipe ? JSON.parse(JSON.stringify(recipe.ingredients || [])) : [],
    totalWeight: recipe && recipe.totalWeight ? recipe.totalWeight : null,
    portions: recipe ? recipe.portionsCount || 1 : 1
  };
  let myDepth = 0;
  const screen = {
    title: recipe ? 'Rezept bearbeiten' : 'Neues Rezept',
    render(body) {
      myDepth = stack.indexOf(screen) + 1;
      const rawWeight = st.ingredients.reduce((a, i) => a + i.grams, 0);
      const total = sumNutr(st.ingredients);
      const weight = st.totalWeight || rawWeight;
      const perPortion = { kcal: total.kcal / st.portions, protein: total.protein / st.portions, carbs: total.carbs / st.portions, fat: total.fat / st.portions };
      body.innerHTML = `
        <label class="field"><span>Name des Rezepts *</span><input class="input" id="rName" value="${esc(st.name)}" placeholder="z. B. Protein-Porridge"></label>
        <h3 style="margin:4px 0 6px">Zutaten</h3>
        ${st.ingredients.length ? `<ul class="list">${st.ingredients.map((i, idx) => {
          const n = nutrOf(i, i.grams);
          return `<li><button class="item" data-ing="${idx}"><div class="item-main"><div class="item-name">${esc(i.name)}</div>
            <div class="item-sub">${(() => { const a = ingAmount(i.name, i.grams, { drink: i.drink }); return esc(a.main + (a.sub ? ' · ' + a.sub : '')); })()}</div></div><div class="item-val">${fmt(n.kcal)} kcal<small>${fmt(n.protein, 1)} g E</small></div></button></li>`;
        }).join('')}</ul>` : '<p class="empty">Noch keine Zutaten.</p>'}
        <button class="btn ghost" id="rAdd">＋ Zutat hinzufügen</button>
        <div class="fields2" style="margin-top:16px">
          <label class="field"><span>Anzahl Portionen</span><input class="input" id="rPortions" inputmode="decimal" value="${inputVal(st.portions)}"></label>
          <label class="field"><span>Gewicht fertig (g)</span><input class="input" id="rWeight" inputmode="decimal" value="${inputVal(st.totalWeight)}" placeholder="${fmt(rawWeight)}"></label>
        </div>
        <p class="hint" style="margin-top:-6px">Gewicht fertig: optional, z. B. nach dem Kochen gewogen (Wasser verdampft). Leer = Summe der Zutaten.</p>
        <h3 style="margin:16px 0 6px">Gesamt (${fmt(weight)} g)</h3>${nutrGrid(total)}
        <h3 style="margin:0 0 6px">Pro Portion (${fmt(weight / st.portions)} g)</h3>${nutrGrid(perPortion)}
        <button class="btn primary" id="rSave">Rezept speichern</button>
        ${recipe ? shopAddHtml(recipe.portionsCount || 1) : ''}
        ${recipe ? '<button class="btn danger" id="rDel">Rezept löschen</button>' : ''}`;

      $('#rName', body).oninput = (e) => { st.name = e.target.value; };
      $('#rPortions', body).onchange = (e) => { const v = num(e.target.value); st.portions = v > 0 ? v : 1; screen.render(body); };
      $('#rWeight', body).onchange = (e) => { const v = num(e.target.value); st.totalWeight = v > 0 ? v : null; screen.render(body); };
      $('#rAdd', body).onclick = () => pushScreen(sourceScreen('Zutat hinzufügen', (food) => amountScreen(food, {
        mode: 'ingredient',
        onConfirm(data) {
          st.ingredients.push({ ...foodData(data), grams: data.grams });
          goToDepth(myDepth);
        }
      }), { noRecent: false }));
      on(body, '[data-ing]', 'click', (e, el) => {
        const idx = +el.dataset.ing; const ing = st.ingredients[idx];
        const g = prompt(`Menge für „${ing.name}“ in Gramm (0 = entfernen):`, inputVal(ing.grams));
        if (g === null) return;
        const v = num(g);
        if (v > 0) ing.grams = v; else if (v === 0 || g.trim() === '') st.ingredients.splice(idx, 1);
        screen.render(body);
      });
      $('#rSave', body).onclick = () => {
        if (!st.name.trim()) { toast('Bitte einen Namen eingeben'); return; }
        if (!st.ingredients.length) { toast('Bitte mindestens eine Zutat hinzufügen'); return; }
        const w = st.totalWeight || rawWeight;
        const r1 = (v) => Math.round(v * 10) / 10;
        const data = {
          type: 'recipe', name: st.name.trim(), brand: '',
          kcal: r1(total.kcal / w * 100), protein: r1(total.protein / w * 100), carbs: r1(total.carbs / w * 100), fat: r1(total.fat / w * 100),
          portionG: r1(w / st.portions), portionName: 'Portion', barcode: '',
          ingredients: st.ingredients, totalWeight: st.totalWeight, portionsCount: st.portions
        };
        if (recipe) Object.assign(recipe, data); else db.foods.push({ id: uid(), ...data });
        save(); toast('Rezept gespeichert'); goBack();
      };
      if (recipe) bindShopAdd(body, recipe.portionsCount || 1, { foodId: recipe.id });
      if (recipe) $('#rDel', body).onclick = () => {
        if (!confirm(`Rezept „${recipe.name}“ löschen?`)) return;
        db.foods = db.foods.filter((x) => x.id !== recipe.id); save(); toast('Gelöscht'); goBack();
      };
    }
  };
  return screen;
}

// ================= Backup =================
async function exportData() {
  const json = JSON.stringify({ ...db, exportedAt: new Date().toISOString(), app: 'kalorien-tracker' }, null, 1);
  const who = (db.profile ? db.profile.name : '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '');
  const name = `kalorien-backup-${who ? who + '-' : ''}${dateKey()}.json`;
  const blob = new Blob([json], { type: 'application/json' });
  const done = () => { db.settings.lastExport = Date.now(); save(); if (state.tab === 'more') renderMain(); };
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
      await navigator.share({ files: [file], title: 'Kalorien-Backup' });
      done(); toast('Backup geteilt'); return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  done(); toast('Backup heruntergeladen');
}

function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const d = JSON.parse(reader.result);
      if (!d || !d.version || typeof d.days !== 'object') throw new Error('Format');
      const who = d.profile && d.profile.name ? ` von ${d.profile.name}` : '';
      const nDays = Object.keys(d.days || {}).length;
      if (!confirm(`Backup${who} mit ${nDays} Tagen, ${(d.foods || []).length} Favoriten/Rezepten und ${(d.weights || []).length} Gewichtswerten laden?\n\nDie aktuellen Daten werden dabei ERSETZT.`)) return;
      db = migrateDb(d);
      save(); ob.d = null; ob.step = 0;
      toast(db.profile ? 'Backup importiert' : 'Backup importiert – bitte noch kurz dein Profil einrichten');
      renderMain();
    } catch (e) {
      alert('Die Datei konnte nicht gelesen werden. Ist es ein Backup dieser App?');
    }
  };
  reader.readAsText(file);
  $('#importFile').value = '';
}

// ================= Start =================
$('#importFile').addEventListener('change', (e) => importData(e.target.files[0]));
readInviteFromUrl();
renderMain();
setTimeout(() => { handlePendingInvite(); checkBadges(); startAutoSync(); }, 500);

// Beim Zurückkehren in die App nach Mitternacht auf den neuen Tag springen
let lastSeenDay = dateKey();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && dateKey() !== lastSeenDay) {
    if (state.date === lastSeenDay) state.date = dateKey();
    lastSeenDay = dateKey();
    if (!stack.length) renderMain();
  }
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
// Browser bitten, die Daten dauerhaft zu behalten (nicht automatisch löschen)
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
