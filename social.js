'use strict';
/* Freunde-Vergleich über Google Firebase (kostenloser Tarif).
   Hochgeladen wird nur eine kleine Zusammenfassung – nie Gewicht, Mahlzeiten, Größe oder Alter.
   Wird vor app.js geladen und nutzt dessen Helfer erst beim Aufruf. */

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const fbCfg = () => window.FIREBASE_CONFIG || {};
const fbReady = () => !!(fbCfg().apiKey && fbCfg().projectId);
const social = () => {
  db.social = db.social || { groupId: null, groupName: '', shareKg: false, uid: null, refreshToken: null, members: [], hidden: [], lastSync: 0 };
  return db.social;
};

function newGroupCode() {
  const a = new Uint32Array(10);
  crypto.getRandomValues(a);
  return Array.from(a, (n) => CODE_ALPHABET[n % CODE_ALPHABET.length]).join('');
}
const normCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const prettyCode = (c) => c.slice(0, 5) + '-' + c.slice(5);
const inviteLink = () => {
  const s = social();
  return `${location.origin}${location.pathname}#gruppe=${s.groupId}&name=${encodeURIComponent(s.groupName)}`;
};

// ---------- Anmeldung (anonym) ----------
let fbToken = null, fbTokenExp = 0;
async function fbPost(url, body, form) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
    body: form ? new URLSearchParams(body).toString() : JSON.stringify(body)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.message) || 'HTTP ' + r.status);
  return d;
}
async function fbAuth() {
  if (fbToken && Date.now() < fbTokenExp - 60000) return fbToken;
  const s = social(), key = fbCfg().apiKey;
  let d;
  if (s.refreshToken) {
    try {
      d = await fbPost(`https://securetoken.googleapis.com/v1/token?key=${key}`, { grant_type: 'refresh_token', refresh_token: s.refreshToken }, true);
      fbToken = d.id_token; s.refreshToken = d.refresh_token; s.uid = d.user_id;
      fbTokenExp = Date.now() + (+d.expires_in || 3600) * 1000;
      persist();
      return fbToken;
    } catch (e) {
      if (!/TOKEN_EXPIRED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|USER_DISABLED/.test(e.message)) throw e;
    }
  }
  d = await fbPost(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${key}`, { returnSecureToken: true });
  fbToken = d.idToken; s.refreshToken = d.refreshToken; s.uid = d.localId;
  fbTokenExp = Date.now() + (+d.expiresIn || 3600) * 1000;
  persist();
  return fbToken;
}

// ---------- Firestore (REST) ----------
const fsBase = () => `https://firestore.googleapis.com/v1/projects/${fbCfg().projectId}/databases/(default)/documents`;
async function fsFetch(path, opts = {}) {
  const token = await fbAuth();
  const r = await fetch(fsBase() + path, { ...opts, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' } });
  if (r.status === 404 && opts.method === 'DELETE') return {};
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.message) || 'HTTP ' + r.status);
  return d;
}

// ---------- Zusammenfassung für Freunde ----------
function weekStats(weekStart) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).filter((k) => k <= dateKey());
  return {
    daysLogged: days.filter(hasEntries).length,
    daysInGoal: days.filter(dayInGoal).length,
    daysProtein: days.filter(dayProteinOk).length
  };
}
function goalPercent() {
  const p = db.profile, cw = currentWeight();
  if (!p || p.goal === 'maintain' || cw == null) return null;
  const total = Math.abs(p.targetKg - p.startWeight);
  if (!total) return 100;
  return Math.round(Math.max(0, Math.min(100, (weightProgressKg() / total) * 100)));
}
function mySummary() {
  const s = social(), ms = mascotSettings(), p = db.profile;
  const week = mondayOf(dateKey());
  const sum = {
    v: 1, name: p.name, sex: ms.sex, color: ms.color, outfit: ms.outfit, mood: moodFor(dateKey()),
    goal: p.goal, group: s.groupName, streak: currentStreak(),
    badges: Object.keys(db.badges || {}), week, ...weekStats(week), pct: goalPercent()
  };
  if (s.shareKg && p.goal !== 'maintain') sum.kg = Math.round(weightProgressKg() * 10) / 10;
  return sum;
}

let lastPushed = '', lastPushAt = 0, syncing = false;
async function syncNow(force = false) {
  const s = social();
  if (!fbReady() || !s.groupId || !db.profile || syncing || !navigator.onLine) return false;
  syncing = true;
  try {
    const sum = JSON.stringify(mySummary());
    if (force || sum !== lastPushed || Date.now() - lastPushAt > 10 * 60000) {
      await fbAuth();
      await fsFetch(`/groups/${s.groupId}/members/${s.uid}`, {
        method: 'PATCH',
        body: JSON.stringify({ fields: { data: { stringValue: sum }, updatedAt: { integerValue: String(Date.now()) } } })
      });
      lastPushed = sum; lastPushAt = Date.now();
    }
    const d = await fsFetch(`/groups/${s.groupId}/members?pageSize=100`);
    s.members = (d.documents || []).map((doc) => {
      try {
        const uid = doc.name.split('/').pop();
        const data = JSON.parse(doc.fields.data.stringValue);
        return { uid, updatedAt: +doc.fields.updatedAt.integerValue || 0, ...data };
      } catch (e) { return null; }
    }).filter(Boolean);
    s.lastSync = Date.now();
    s.lastError = '';
    persist();
    if (state.tab === 'friends' && !stack.length) renderMain();
    return true;
  } catch (e) {
    console.warn('Sync', e);
    s.lastError = e.message;
    persist();
    if (state.tab === 'friends' && !stack.length) renderMain();
    return false;
  } finally { syncing = false; }
}
let pushTimer = null;
function schedulePush() { clearTimeout(pushTimer); pushTimer = setTimeout(() => syncNow(), 2500); }

async function joinGroup(code, name) {
  const s = social();
  code = normCode(code);
  if (code.length !== 10) { toast('Der Code hat 10 Zeichen, z. B. ABCDE-FGH23'); return false; }
  if (s.groupId && s.groupId !== code) await leaveGroup(true);
  s.groupId = code; s.groupName = (name || s.groupName || 'Freunde').slice(0, 30); s.members = []; s.hidden = [];
  persist();
  const ok = await syncNow(true);
  if (!ok) toast('Beitritt gespeichert – Verbindung klappt gerade nicht, ich versuche es später erneut');
  else toast(`Willkommen in „${s.groupName}“! 🎉`);
  checkBadges();
  return true;
}
async function leaveGroup(silent) {
  const s = social();
  if (s.groupId && s.uid && fbReady()) {
    try { await fsFetch(`/groups/${s.groupId}/members/${s.uid}`, { method: 'DELETE' }); } catch (e) { /* egal */ }
  }
  s.groupId = null; s.groupName = ''; s.members = []; s.hidden = [];
  persist();
  if (!silent) { toast('Gruppe verlassen'); renderMain(); }
}

// Einladungslink beim Öffnen erkennen (#gruppe=CODE&name=…)
function readInviteFromUrl() {
  const m = location.hash.match(/gruppe=([A-Za-z0-9-]+)(?:&name=([^&]*))?/);
  if (!m) return;
  db.pendingInvite = { code: normCode(m[1]), name: m[2] ? decodeURIComponent(m[2]) : 'Freunde' };
  persist();
  history.replaceState({ depth: 0 }, '', location.pathname + location.search);
}
function handlePendingInvite() {
  const inv = db.pendingInvite;
  if (!inv || !db.profile) return;
  delete db.pendingInvite;
  persist();
  if (!fbReady()) { toast('Der Freunde-Vergleich ist noch nicht eingerichtet.'); return; }
  const s = social();
  if (s.groupId === inv.code) { toast(`Du bist schon in „${s.groupName}“`); return; }
  const msg = s.groupId
    ? `Zur Gruppe „${inv.name}“ wechseln? Du verlässt dann „${s.groupName}“.`
    : `Der Gruppe „${inv.name}“ beitreten?\n\nGeteilt werden nur Name, Männchen, Serie, Abzeichen, Tage im Ziel und Fortschritt in Prozent – kein Gewicht, keine Mahlzeiten.`;
  if (confirm(msg)) joinGroup(inv.code, inv.name).then(() => { state.tab = 'friends'; setTab('friends'); });
}

async function shareInvite() {
  const s = social();
  const url = inviteLink();
  const text = `Mach mit beim Kalorien-Vergleich „${s.groupName}“! 💪\n\n1. App öffnen: ${url}\n2. Auf den Startbildschirm legen\n3. In der App unter „Freunde“ → „Mit Code beitreten“: ${prettyCode(s.groupId)}`;
  try {
    if (navigator.share) { await navigator.share({ title: 'Kalorien-Vergleich', text }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Einladung kopiert – jetzt in WhatsApp einfügen'); }
  catch (e) { prompt('Diesen Text kopieren und verschicken:', text); }
}

// ---------- Ansicht „Freunde“ ----------
function agoText(ts) {
  if (!ts) return 'noch nie';
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'gerade eben';
  if (m < 60) return `vor ${m} Min.`;
  const h = Math.round(m / 60);
  if (h < 24) return `vor ${h} Std.`;
  const d = Math.round(h / 24);
  return d === 1 ? 'gestern' : `vor ${d} Tagen`;
}

function renderFriends(main) {
  const s = social();
  if (!fbReady()) {
    main.innerHTML = `<section class="card center">
      ${mascotSvg({ ...mascotSettings(), mood: 'wave', size: 100 })}
      <h3 style="margin-top:8px">Freunde-Vergleich ist noch nicht eingerichtet</h3>
      <p class="muted">Die Person, die die App veröffentlicht hat, muss dafür einmal ein kostenloses Firebase-Projekt anlegen.</p></section>`;
    return;
  }
  if (!s.groupId) {
    main.innerHTML = `
      <section class="card center">
        ${mascotSvg({ ...mascotSettings(), mood: 'cheer', size: 100 })}
        <h3 style="margin-top:8px">Gemeinsam macht’s mehr Spaß!</h3>
        <p class="muted" style="margin-bottom:0">Gründe eine Gruppe und vergleicht euch jede Woche – wer bleibt am besten dran?</p>
      </section>
      <section class="card">
        <button class="btn primary" id="grpNew">👥 Neue Gruppe gründen</button>
        <button class="btn" id="grpJoin">🔑 Mit Code beitreten</button>
        <p class="hint">Geteilt werden nur: Name, Männchen, Serie, Abzeichen, Tage im Ziel und Fortschritt in Prozent. <b>Nie</b> geteilt: Gewicht, Größe, Alter, Mahlzeiten.</p>
      </section>`;
    $('#grpNew').onclick = async () => {
      const name = prompt('Wie soll eure Gruppe heißen?', 'Familie');
      if (name === null) return;
      await joinGroup(newGroupCode(), name.trim() || 'Freunde');
      renderMain();
      shareInvite();
    };
    $('#grpJoin').onclick = async () => {
      const code = prompt('Gib den Einladungscode ein (10 Zeichen):', '');
      if (code === null) return;
      if (await joinGroup(code, 'Freunde')) renderMain();
    };
    return;
  }

  const week = mondayOf(dateKey());
  const me = s.uid;
  const list = s.members.filter((m) => !s.hidden.includes(m.uid)).map((m) => {
    const cur = m.week === week;
    const w = cur ? m : { daysInGoal: 0, daysProtein: 0, daysLogged: 0 };
    return { ...m, w, points: (w.daysInGoal || 0) + (w.daysProtein || 0) };
  }).sort((a, b) => b.points - a.points || (b.streak || 0) - (a.streak || 0));
  // Gruppenname vom Ersteller übernehmen, falls über Code beigetreten
  const named = s.members.find((m) => m.group && m.uid !== me);
  if (s.groupName === 'Freunde' && named) { s.groupName = named.group; persist(); }
  const medals = ['🥇', '🥈', '🥉'];

  main.innerHTML = `
    <section class="card">
      <div class="card-head"><h3>👥 ${esc(s.groupName)}</h3><span class="sum">${list.length} ${list.length === 1 ? 'Person' : 'Personen'}</span></div>
      <button class="btn primary" id="grpInvite">📨 Freunde einladen</button>
      <p class="hint">Code: <b style="color:var(--text);letter-spacing:1px">${prettyCode(s.groupId)}</b> · aktualisiert ${agoText(s.lastSync)}${s.lastError ? ' · <span class="warn">offline?</span>' : ''}</p>
    </section>
    <section class="card">
      <h3>🏆 Rangliste dieser Woche</h3>
      <p class="hint" style="margin:-4px 0 10px">1 Punkt pro Tag im Kalorienziel + 1 Punkt pro Tag mit Eiweißziel. Es zählt Dranbleiben, nicht wer am meisten abnimmt.</p>
      ${list.length ? list.map((m, i) => `
        <div class="friend ${m.uid === me ? 'me' : ''}">
          <div class="friend-rank">${medals[i] || i + 1}</div>
          <div class="friend-mascot">${mascotSvg({ sex: m.sex, color: m.color, outfit: m.outfit, mood: m.week === week ? m.mood : 'sleepy', size: 52, anim: false })}</div>
          <div class="friend-main">
            <div class="friend-name">${esc(m.name)}${m.uid === me ? ' <span class="muted small">(du)</span>' : ''}</div>
            <div class="friend-sub">🎯 ${m.w.daysInGoal || 0} · 💪 ${m.w.daysProtein || 0} · 🔥 ${m.streak || 0}${m.pct != null ? ` · 📈 ${m.pct} %` : ''}${m.kg != null ? ` · ${m.kg > 0 ? '−' : ''}${fmt(Math.abs(m.kg), 1)} kg` : ''}</div>
            <div class="friend-sub">🏅 ${(m.badges || []).length} · ${m.uid === me ? 'Stand: jetzt' : 'Stand: ' + agoText(m.updatedAt)}</div>
          </div>
          <div class="friend-points"><b>${m.points}</b><span>Pkt.</span></div>
        </div>`).join('') : '<p class="empty">Noch niemand da – lade jemanden ein!</p>'}
      <p class="hint">🎯 Tage im Kalorienziel · 💪 Tage mit Eiweißziel · 🔥 Serie · 📈 Weg zum Zielgewicht</p>
    </section>
    <section class="card">
      <h3>🔒 Was teile ich?</h3>
      <p class="muted small" style="margin-top:0">Name, Männchen, Stimmung, Serie, Abzeichen, Tage im Ziel diese Woche und Fortschritt in Prozent. Nie: Gewicht, Größe, Alter, Mahlzeiten.</p>
      <label class="check"><input type="checkbox" id="shareKg" ${s.shareKg ? 'checked' : ''}> Auch meine geschafften Kilo zeigen</label>
      <button class="btn" id="grpSync">🔄 Jetzt aktualisieren</button>
      <button class="btn danger" id="grpLeave">Gruppe verlassen</button>
    </section>`;

  $('#grpInvite').onclick = shareInvite;
  $('#shareKg').onchange = (e) => { s.shareKg = e.target.checked; persist(); syncNow(true); };
  $('#grpSync').onclick = async () => { toast('Aktualisiere …'); toast((await syncNow(true)) ? 'Aktualisiert ✔️' : 'Keine Verbindung – später nochmal versuchen'); };
  $('#grpLeave').onclick = () => { if (confirm(`Gruppe „${s.groupName}“ wirklich verlassen? Deine Werte werden aus der Gruppe gelöscht.`)) leaveGroup(); };
}

// Regelmäßig aktualisieren, solange die App offen ist
function startAutoSync() {
  syncNow();
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 45000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  window.addEventListener('online', () => syncNow());
}
