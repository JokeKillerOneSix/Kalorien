'use strict';
/* Training: Wochenplan für Gym und Zuhause (Anfänger bis Experte), Übungsbibliothek,
   Training mit Satz-Häkchen und Pausentimer. Die Daten liegen in db.training (im Backup enthalten). */

// [id, Name, Muskelgruppe, Slot, Ort (g=Gym, h=Zuhause), Ausrüstung zu Hause, Level, Technik-Tipp, zeitbasiert]
const WO_EX = [
['sq','Langhantel-Kniebeuge','Beine','squat','g','',2,'Füße schulterbreit, Brust aufrecht, Hüfte bis unter Kniehöhe, Knie folgen den Zehen.'],
['lp','Beinpresse','Beine','squat','g','',1,'Füße hüftbreit auf der Platte, Knie nicht ganz durchstrecken, Rücken bleibt am Polster.'],
['gs','Goblet Squat','Beine','squat','gh','db',1,'Kurzhantel vor der Brust, tief sitzen, Ellbogen zwischen die Knie.'],
['bwsq','Kniebeuge (Körpergewicht)','Beine','squat','h','none',1,'Arme nach vorn, Gewicht auf den Fersen, so tief wie sauber möglich.'],
['lun','Ausfallschritte','Beine','squat','gh','none',1,'Großer Schritt nach vorn, hinteres Knie fast zum Boden, kontrolliert zurück.'],
['bss','Bulgarische Split Squats','Beine','squat','gh','none',2,'Hinterer Fuß auf Bank oder Stuhl, vorderes Knie stabil, Oberkörper aufrecht.'],
['fsq','Frontkniebeuge','Beine','squat','g','',3,'Stange auf den vorderen Schultern, Ellbogen hoch, sehr aufrecht bleiben.'],
['pis','Pistol Squat','Beine','squat','h','none',3,'Einbeinig tief gehen; anfangs am Türrahmen festhalten.'],
['rdl','Rumänisches Kreuzheben','Beine','hinge','gh','db',2,'Hüfte nach hinten schieben, Rücken gerade, Gewicht nah an den Beinen.'],
['dl','Kreuzheben','Rücken','hinge','g','',3,'Stange über Fußmitte, Rücken neutral, aus den Beinen drücken.'],
['ht','Hip Thrust','Beine','hinge','g','',2,'Schulterblätter an der Bank, Kinn zur Brust, oben den Po fest anspannen.'],
['lc','Beinbeuger (Maschine)','Beine','hinge','g','',1,'Langsam ablassen, Hüfte bleibt auf dem Polster.'],
['gb','Glute Bridge','Beine','hinge','h','none',1,'Rückenlage, Fersen nah am Po, Hüfte hoch bis Knie, Hüfte und Schulter eine Linie bilden.'],
['sgb','Einbeinige Glute Bridge','Beine','hinge','h','none',2,'Wie die Glute Bridge, ein Bein gestreckt in der Luft, Becken bleibt gerade.'],
['bp','Bankdrücken','Brust','push','g','',2,'Schulterblätter zusammen, Stange zur unteren Brust, Füße fest am Boden.'],
['cp','Brustpresse (Maschine)','Brust','push','g','',1,'Griffe auf Brusthöhe, beim Drücken ausatmen, langsam zurück.'],
['dbp','Kurzhantel-Bankdrücken','Brust','push','gh','db',1,'Hanteln über der Brust, Ellbogen etwa 45° zum Körper.'],
['ibp','Schrägbankdrücken','Brust','push','g','',2,'Bank auf 30°, Stange zur oberen Brust führen.'],
['dip','Dips','Brust','push','g','',3,'Leicht vorgebeugt, bis die Oberarme parallel zum Boden sind, kontrolliert hoch.'],
['kpu','Liegestütze auf den Knien','Brust','push','h','none',1,'Körper von Knie bis Kopf gerade, Brust bis knapp über den Boden.'],
['pu','Liegestütze','Brust','push','h','none',2,'Körper wie ein Brett, Hände unter den Schultern, Ellbogen nicht zur Seite.'],
['apu','Archer-Liegestütze','Brust','push','h','none',3,'Hände breit, Gewicht abwechselnd auf einen Arm verlagern.'],
['ohp','Schulterdrücken (Kurzhanteln)','Schultern','vpush','gh','db',1,'Hanteln auf Schulterhöhe, gerade nach oben drücken, kein Hohlkreuz.'],
['lr','Seitheben','Schultern','vpush','gh','db',1,'Leichte Hanteln, Arme leicht gebeugt bis Schulterhöhe heben.'],
['mp','Military Press','Schultern','vpush','g','',3,'Stehend, Po und Bauch fest, Stange am Gesicht vorbei nach oben.'],
['ppu','Pike Push-ups','Schultern','vpush','h','none',2,'Hüfte hoch wie ein umgedrehtes V, Kopf zwischen die Hände senken.'],
['hspu','Handstand-Liegestütze an der Wand','Schultern','vpush','h','none',3,'Rücken zur Wand, kontrolliert absenken, Kissen unter den Kopf.'],
['lpd','Latzug','Rücken','vpull','g','',1,'Stange zur oberen Brust ziehen, Brust raus, nicht weit zurücklehnen.'],
['npul','Negative Klimmzüge','Rücken','vpull','gh','bar',2,'Oben starten (Sprung oder Stuhl), 3–5 Sekunden langsam ablassen.'],
['pul','Klimmzüge','Rücken','vpull','gh','bar',3,'Aus dem Hang, Brust zur Stange, Schultern weg von den Ohren.'],
['bpd','Band-Latzug','Rücken','vpull','h','band',1,'Band hoch befestigen, Ellbogen nach unten zur Hüfte ziehen.'],
['cr','Rudern am Kabel','Rücken','pull','g','',1,'Aufrecht sitzen, Griff zum Bauch ziehen, Schulterblätter zusammen.'],
['bor','Langhantelrudern','Rücken','pull','g','',2,'Oberkörper etwa 45° vorgebeugt, Stange zum Bauchnabel ziehen.'],
['dbr','Einarmiges Kurzhantelrudern','Rücken','pull','gh','db',1,'Hand und Knie auf Bank oder Stuhl, Ellbogen nah am Körper hochziehen.'],
['br','Band-Rudern','Rücken','pull','h','band',1,'Band um einen festen Punkt, zum Bauch ziehen, 1 Sekunde halten.'],
['tr','Tischrudern','Rücken','pull','h','none',2,'Unter einen stabilen Tisch legen, Kante greifen, Brust zur Kante ziehen.'],
['sup','Superman','Rücken','pull','h','none',1,'Bauchlage, Arme und Beine gleichzeitig leicht anheben, 2 Sekunden halten.'],
['fp','Face Pulls','Schultern','pull','gh','band',1,'Seil oder Band auf Gesichtshöhe zu den Ohren ziehen.'],
['bc','Bizepscurls','Arme','arm','gh','db',1,'Ellbogen am Körper, langsam ablassen, nicht schwingen.'],
['tpd','Trizepsdrücken am Kabel','Arme','arm','g','',1,'Ellbogen fest am Körper, Arme ganz durchstrecken.'],
['cd','Stuhl-Dips','Arme','arm','h','none',1,'Hände an der Stuhlkante, Po nah am Stuhl, Ellbogen nach hinten beugen.'],
['dpu','Diamant-Liegestütze','Arme','arm','h','none',2,'Hände eng unter der Brust, Ellbogen am Körper.'],
['pl','Plank','Core','core','gh','none',1,'Unterarme unter den Schultern, Körper gerade, Bauch und Po fest.',1],
['db2','Dead Bug','Core','core','gh','none',1,'Rücken flach am Boden, gegengleich Arm und Bein strecken.'],
['spl','Seitstütz','Core','core','gh','none',1,'Ellbogen unter der Schulter, Hüfte hoch, je Seite halten.',1],
['hh','Hollow Hold','Core','core','gh','none',2,'Unterer Rücken am Boden, Arme und Beine gestreckt knapp über dem Boden.',1],
['hlr','Hängendes Beinheben','Core','core','gh','bar',3,'An der Stange hängen, Beine bis Hüfthöhe heben, nicht schwingen.'],
['jj','Hampelmänner','Cardio','cardio','gh','none',1,'Locker springen, Arme über den Kopf.',1],
['mc','Mountain Climbers','Cardio','cardio','gh','none',1,'Liegestützposition, Knie zügig abwechselnd zur Brust.',1],
['bur','Burpees','Cardio','cardio','gh','none',2,'Hocke, Beine zurück, Liegestütz, Beine vor, Strecksprung.',1],
['row','Rudergerät-Intervalle','Cardio','cardio','g','',2,'Kraft aus den Beinen, 30 Sekunden zügig, 30 Sekunden locker.',1],
['ws','Wandsitzen','Beine','squat','h','none',1,'Rücken an die Wand, Knie im rechten Winkel, Position halten.',1],
['stu','Step-ups auf einen Stuhl','Beine','squat','h','none',1,'Ganzen Fuß auf den stabilen Stuhl, aus dem vorderen Bein hochdrücken.'],
['gm','Good Mornings (Körpergewicht)','Beine','hinge','h','none',1,'Hände hinter dem Kopf, Hüfte nach hinten, Rücken gerade, bis du die Oberschenkel-Rückseite spürst.'],
['dk','Donkey Kicks','Beine','hinge','h','none',1,'Vierfüßlerstand, ein Bein angewinkelt nach oben drücken, Po anspannen.'],
['epu','Liegestütze erhöht (Hände auf Bank)','Brust','push','gh','none',1,'Hände auf Bank, Tisch oder Sofakante – je höher, desto leichter.'],
['wpu','Wand-Liegestütze','Brust','push','h','none',1,'Hände schulterbreit an die Wand, Körper gerade, Brust zur Wand.'],
['stp','Schulter-Taps im Stütz','Schultern','vpush','h','none',1,'Liegestützposition, abwechselnd die gegenüberliegende Schulter antippen, Hüfte ruhig.'],
['ytr','Y-T-Raises in Bauchlage','Schultern','vpush','gh','none',1,'Bauchlage, Arme als Y und dann als T anheben, Daumen zeigen nach oben.'],
['pw','W-Zug in Bauchlage','Rücken','vpull','h','none',1,'Bauchlage, Arme hoch, Ellbogen zur Hüfte ziehen und Schulterblätter zusammendrücken.'],
['rsa','Reverse Snow Angels','Rücken','pull','h','none',1,'Bauchlage, Arme knapp über dem Boden vom Po bis über den Kopf führen.'],
['twr','Handtuch-Curls (isometrisch)','Arme','arm','h','none',1,'Auf ein Handtuch treten, Enden greifen und 20–30 Sek. kräftig hochziehen.',1],
['cdk','Liegestütze eng auf den Knien','Arme','arm','h','none',1,'Hände eng, Ellbogen am Körper, Körper von Knie bis Kopf gerade.'],
['bd','Bird Dog','Core','core','gh','none',1,'Vierfüßlerstand, gegengleich Arm und Bein strecken, Rücken ruhig.'],
['cru','Crunches','Core','core','gh','none',1,'Rückenlage, Schultern langsam anheben, Kinn nicht zur Brust ziehen.']
].map((a) => ({ id: a[0], n: a[1], g: a[2], s: a[3], p: a[4], eq: a[5], lv: a[6], how: a[7], t: !!a[8] }));

const WO_T = {
  FA: { n: 'Ganzkörper A', s: ['squat', 'push', 'pull', 'hinge', 'vpush', 'core', 'arm'] },
  FB: { n: 'Ganzkörper B', s: ['hinge', 'vpull', 'push', 'squat', 'pull', 'core', 'vpush'] },
  UP: { n: 'Oberkörper', s: ['push', 'pull', 'vpush', 'vpull', 'arm', 'core', 'push'] },
  LO: { n: 'Unterkörper', s: ['squat', 'hinge', 'squat', 'core', 'hinge', 'core', 'squat'] },
  PU: { n: 'Push: Brust, Schultern, Trizeps', s: ['push', 'vpush', 'push', 'vpush', 'arm', 'core', 'push'] },
  PL: { n: 'Pull: Rücken, Bizeps', s: ['vpull', 'pull', 'pull', 'arm', 'hinge', 'core', 'vpull'] },
  LG: { n: 'Beine & Core', s: ['squat', 'hinge', 'squat', 'hinge', 'core', 'core', 'squat'] }
};
const WO_SPLIT = { 2: ['FA', 'FB'], 3: ['FA', 'FB', 'FA'], 4: ['UP', 'LO', 'UP', 'LO'], 5: ['PU', 'PL', 'LG', 'UP', 'LO'], 6: ['PU', 'PL', 'LG', 'PU', 'PL', 'LG'] };
const WO_WD = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
const WO_DN = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const WO_FALL = { vpull: 'pull', pull: 'vpull', arm: 'push', vpush: 'push', hinge: 'squat', squat: 'hinge', push: 'vpush', core: 'cardio', cardio: 'core' };
const WO_LV = [
  ['Anfänger', 'Weniger als 6 Monate regelmäßig trainiert'],
  ['Fortgeschritten', '6 Monate bis 2 Jahre, die Grundübungen sitzen'],
  ['Experte', 'Über 2 Jahre, schwere Grundübungen mit sauberer Technik']
];
const WO_EQ = { db: 'Kurzhanteln', band: 'Widerstandsbänder', bar: 'Klimmzugstange' };
const woState = { sub: 'plan', draft: null, f: { p: 'a', g: 'a', l: 'a' }, timer: null, end: 0 };

function woData() {
  if (!db.training) {
    const d = Math.min(6, Math.max(2, (db.profile && +db.profile.training) || 3));
    db.training = { setup: false, level: 1, place: 'b', eq: [], days: d, gymDays: null, dayPlace: {}, swaps: {}, log: [], active: null };
  }
  return db.training;
}
const woGoal = () => { const g = db.profile && db.profile.goal; return g === 'lose' ? 'lose' : g === 'gain' ? 'gain' : 'fit'; };
const woPlaceName = (p) => (p === 'g' ? 'Gym' : 'Zuhause');

function woAvail(e, pl, eq) { return pl === 'g' ? e.p.includes('g') : e.p.includes('h') && (e.eq === 'none' || eq.includes(e.eq)); }
function woCands(slot, pl, T, used) {
  return WO_EX.filter((e) => e.s === slot && e.lv <= T.level && woAvail(e, pl, T.eq) && !used.has(e.id))
    .sort((a, b) => Math.abs(T.level - a.lv) - Math.abs(T.level - b.lv) || WO_EX.indexOf(a) - WO_EX.indexOf(b));
}
function woRecGym(T) { return Math.max(1, Math.round(T.days * [0.5, 0.6, 0.7][T.level - 1])); }
function woGymDays(T) { return T.gymDays == null ? woRecGym(T) : Math.min(T.gymDays, T.days); }
function woPlace(T, i) {
  if (T.dayPlace[i]) return T.dayPlace[i];
  if (T.place !== 'b') return T.place;
  const g = woGymDays(T);
  return Math.floor(((i + 1) * g) / T.days) > Math.floor((i * g) / T.days) ? 'g' : 'h';
}
function woRx(e, j, T, pl) {
  const L = T.level; let sets, reps, rest;
  if (e.s === 'cardio') return { sets: [4, 5, 6][L - 1], reps: '30/30 Sek.', rest: 30 };
  if (e.t) { sets = [3, 3, 4][L - 1]; reps = [30, 45, 60][L - 1] + ' Sek.'; rest = 60; }
  else if (pl === 'h' && e.eq === 'none') { sets = [3, 4, 4][L - 1]; reps = ['8–12', '10–15', '6–12'][L - 1]; rest = [60, 75, 90][L - 1]; }
  else {
    const big = j < 2 && e.s !== 'arm' && e.s !== 'core';
    if (L === 1) { sets = 3; reps = '10–12'; rest = 75; }
    else if (L === 2) { sets = big ? 4 : 3; reps = big ? '6–10' : '10–12'; rest = big ? 120 : 75; }
    else { sets = big ? 5 : 4; reps = big ? '4–6' : '8–12'; rest = big ? 180 : 90; }
  }
  if (woGoal() === 'lose') rest = Math.max(30, Math.round((rest * 0.75) / 15) * 15);
  return { sets, reps, rest };
}
function woSession(T, i) {
  const keys = WO_SPLIT[T.days], k = keys[i], tp = WO_T[k], pl = woPlace(T, i);
  const variant = keys.slice(0, i).filter((x) => x === k).length;
  let slots = tp.s.slice(0, [5, 6, 7][T.level - 1]);
  if (woGoal() === 'lose') slots = slots.concat('cardio');
  const used = new Set(), items = [];
  slots.forEach((sl, j) => {
    let c = woCands(sl, pl, T, used);
    if (!c.length && WO_FALL[sl]) c = woCands(WO_FALL[sl], pl, T, used);
    if (!c.length) return;
    const e = c[(variant + (T.swaps[i + '-' + j] || 0)) % c.length];
    used.add(e.id); items.push({ e, j, alt: c.length, rx: woRx(e, j, T, pl) });
  });
  const min = Math.round(items.reduce((a, x) => a + x.rx.sets * (x.rx.rest + 40), 0) / 60 / 5) * 5;
  return { i, title: tp.n, pl, items, wd: WO_WD[T.days][i], min };
}
const woWeekCount = (T) => { const w = mondayOf(dateKey()); return T.log.filter((l) => mondayOf(l.d) === w).length; };

// ---------- Darstellung ----------
function renderTraining(main) {
  const T = woData();
  if (!T.setup) { woState.draft = woState.draft || { ...T, eq: [...T.eq] }; return woSetup(main, true); }
  if (woState.sub === 'workout' && !T.active) woState.sub = 'plan';
  const tabs = [['plan', 'Plan'], ['ex', 'Übungen'], ['log', 'Verlauf'], ['set', 'Einstellungen']];
  if (T.active) tabs.unshift(['workout', 'Läuft gerade']);
  const nav = `<div class="chips wo-nav">${tabs.map(([k, t]) => `<button class="chip ${woState.sub === k ? 'on' : ''}" data-wsub="${k}">${t}</button>`).join('')}</div>`;
  if (woState.sub === 'set') { woState.draft = woState.draft || { ...T, eq: [...T.eq] }; woSetup(main, false, nav); }
  else if (woState.sub === 'workout') woWorkout(main, nav);
  else if (woState.sub === 'ex') woExercises(main, nav);
  else if (woState.sub === 'log') woLog(main, nav);
  else woPlan(main, nav);
  on(main, '[data-wsub]', 'click', (e, el) => { woState.sub = el.dataset.wsub; woState.draft = null; window.scrollTo(0, 0); renderMain(); });
}

function woSetup(main, first, nav = '') {
  const d = woState.draft;
  main.innerHTML = `${nav}<div class="card">
    <h3>${first ? 'Dein Trainingsplan' : 'Trainings-Einstellungen'}</h3>
    <p class="muted small" style="margin-top:4px">${first ? 'Ein paar Fragen, dann bekommst du einen Wochenplan für Gym und Zuhause – passend zu deinem Ziel aus dem Profil.' : 'Änderungen passen deinen Plan sofort an.'}</p>
    <h4 class="wo-h">Dein Level</h4>
    ${WO_LV.map(([t, s], i) => `<button class="option ${d.level === i + 1 ? 'on' : ''}" data-wlv="${i + 1}"><b>${t}</b><span>${s}</span></button>`).join('')}
    <h4 class="wo-h">Wo trainierst du?</h4>
    <div class="seg">${[['g', 'Gym'], ['h', 'Zuhause'], ['b', 'Beides']].map(([v, t]) => `<button class="${d.place === v ? 'on' : ''}" data-wpl="${v}">${t}</button>`).join('')}</div>
    <h4 class="wo-h">Trainingstage pro Woche</h4>
    <div class="seg">${[2, 3, 4, 5, 6].map((n) => `<button class="${d.days === n ? 'on' : ''}" data-wdays="${n}">${n}</button>`).join('')}</div>
    <h4 class="wo-h">Ausrüstung zu Hause</h4>
    <div class="chips">${Object.entries(WO_EQ).map(([v, t]) => `<button class="chip ${d.eq.includes(v) ? 'on' : ''}" data-weq="${v}">${t}</button>`).join('')}</div>
    <p class="hint" style="margin-top:-8px">Nichts ausgewählt? Dann gibt es reine Körpergewichtsübungen.</p>
    <button class="btn primary" id="woSave" style="margin-top:16px">${first ? 'Plan erstellen' : 'Speichern'}</button>
  </div>`;
  const re = () => renderMain();
  on(main, '[data-wlv]', 'click', (e, el) => { d.level = +el.dataset.wlv; re(); });
  on(main, '[data-wpl]', 'click', (e, el) => { d.place = el.dataset.wpl; re(); });
  on(main, '[data-wdays]', 'click', (e, el) => { d.days = +el.dataset.wdays; re(); });
  on(main, '[data-weq]', 'click', (e, el) => { const v = el.dataset.weq; d.eq = d.eq.includes(v) ? d.eq.filter((x) => x !== v) : d.eq.concat(v); re(); });
  $('#woSave', main).onclick = () => {
    const T = woData();
    if (T.days !== d.days || T.place !== d.place || T.level !== d.level) { T.dayPlace = {}; T.swaps = {}; T.gymDays = null; T.active = null; }
    Object.assign(T, { level: d.level, place: d.place, days: d.days, eq: d.eq, setup: true });
    woState.draft = null; woState.sub = 'plan'; save(); toast(first ? 'Dein Plan ist fertig' : 'Gespeichert'); window.scrollTo(0, 0); renderMain();
  };
}

function woPlan(main, nav) {
  const T = woData(), done = Math.min(woWeekCount(T), T.days), ti = (new Date().getDay() + 6) % 7;
  let h = `${nav}<div class="card wo-week"><div><b class="wo-big">${done}<span> / ${T.days}</span></b><span class="muted small">Einheiten diese Woche</span></div>
    <div class="wo-dots">${Array.from({ length: T.days }, (_, k) => `<i class="${k < done ? 'on' : ''}"></i>`).join('')}</div></div>`;
  const pt = db.profile && +db.profile.training;
  if (pt && pt !== T.days) h += `<p class="note wo-note">Dein Kalorienziel rechnet mit ${pt} Trainings pro Woche, dein Plan hat ${T.days}. Pass die Zahl unter „Mehr“ → Profil an, damit dein Kalorienziel stimmt.</p>`;
  if (T.place === 'b') {
    const g = woGymDays(T), r = woRecGym(T);
    h += `<div class="card"><h3>Gym oder Zuhause</h3><div class="wo-ratio"><button class="btn-icon" data-wgym="-1" aria-label="Weniger Gym-Tage">−</button><b>${g} Gym · ${T.days - g} Zuhause</b><button class="btn-icon" data-wgym="1" aria-label="Mehr Gym-Tage">+</button></div>
      <p class="hint">${['Zum Einstieg reichen 1–2 Gym-Tage: dort lernst du die Grundübungen mit Gewicht, zu Hause festigst du sie.', 'Etwa 60 % im Gym: schwere Grundübungen dort, Volumen und Core zu Hause.', 'Rund zwei Drittel im Gym für schwere Steigerung; Heimtage für Technik, Core und Kondition.'][T.level - 1]} Empfehlung: ${r} Gym-Tag${r > 1 ? 'e' : ''}.</p>
      ${g !== r ? '<button class="btn ghost small-btn" id="woRec" style="margin-top:10px">Empfehlung übernehmen</button>' : ''}</div>`;
  }
  for (let i = 0; i < T.days; i++) {
    const s = woSession(T, i), today = s.wd === ti;
    h += `<div class="card wo-day ${today ? 'today' : ''}"><div class="wo-wd">${WO_DN[s.wd]}</div><div class="wo-body">
      <div class="wo-head"><h3>${s.title}</h3><button class="pill wo-pl ${s.pl}" data-wplace="${i}" aria-label="Ort wechseln">${woPlaceName(s.pl)} ⇄</button></div>
      <p class="hint" style="margin-top:2px">${today ? 'Heute · ' : ''}${s.items.length} Übungen · ca. ${s.min} Min.</p>
      <ul class="wo-list">${s.items.map((x) => `<li><span class="wo-n">${esc(x.e.n)}</span><span class="wo-rx">${x.rx.sets} × ${x.rx.reps}</span>${x.alt > 1 ? `<button class="wo-swap" data-wswap="${i}-${x.j}" aria-label="${esc(x.e.n)} tauschen">↻</button>` : ''}</li>`).join('')}</ul>
      <button class="btn ${today ? 'primary' : 'ghost'} small-btn" data-wstart="${i}">${T.active && T.active.i === i ? 'Weitertrainieren' : 'Training starten'}</button></div></div>`;
  }
  h += `<p class="hint">Die übrigen Tage sind Ruhetage – Spazieren oder Dehnen tut gut. Steigere das Gewicht, sobald du alle Sätze am oberen Ende der Wiederholungen schaffst. Mit ↻ tauschst du eine Übung.</p>`;
  main.innerHTML = h;
  const T2 = T;
  on(main, '[data-wgym]', 'click', (e, el) => { T2.gymDays = Math.max(0, Math.min(T2.days, woGymDays(T2) + +el.dataset.wgym)); T2.dayPlace = {}; save(); renderMain(); });
  if ($('#woRec', main)) $('#woRec', main).onclick = () => { T2.gymDays = null; T2.dayPlace = {}; save(); renderMain(); };
  on(main, '[data-wplace]', 'click', (e, el) => { const i = +el.dataset.wplace; T2.dayPlace[i] = woPlace(T2, i) === 'g' ? 'h' : 'g'; save(); renderMain(); });
  on(main, '[data-wswap]', 'click', (e, el) => { const k = el.dataset.wswap; T2.swaps[k] = (T2.swaps[k] || 0) + 1; save(); renderMain(); });
  on(main, '[data-wstart]', 'click', (e, el) => {
    const i = +el.dataset.wstart;
    if (!T2.active || T2.active.i !== i) T2.active = { i, done: {}, start: Date.now() };
    woState.sub = 'workout'; save(); window.scrollTo(0, 0); renderMain();
  });
}

function woWorkout(main, nav) {
  const T = woData(), s = woSession(T, T.active.i), dn = T.active.done;
  let tot = 0, ok = 0;
  s.items.forEach((x) => { tot += x.rx.sets; ok += (dn[x.e.id] || []).filter(Boolean).length; });
  main.innerHTML = `${nav}<div class="card"><div class="wo-head"><h3>${s.title}</h3><span class="pill wo-pl ${s.pl}">${woPlaceName(s.pl)}</span></div>
    <div class="track" style="margin-top:12px"><div class="fill" style="width:${tot ? (ok / tot) * 100 : 0}%;background:var(--good)"></div></div>
    <p class="hint">${ok} von ${tot} Sätzen · vorher 5 Minuten aufwärmen: Hampelmänner, Armkreisen, leichte Kniebeugen.</p></div>
    ${s.items.map((x) => `<div class="card"><div class="wo-head"><h3>${esc(x.e.n)}</h3><span class="wo-rx">${x.rx.sets} × ${x.rx.reps}</span></div>
      <p class="hint">${esc(x.e.how)} Pause: ${x.rx.rest} Sek.</p>
      <div class="wo-sets">${Array.from({ length: x.rx.sets }, (_, k) => { const on1 = !!(dn[x.e.id] || [])[k]; return `<button class="wo-set ${on1 ? 'on' : ''}" data-wset="${x.e.id}|${k}|${x.rx.rest}" aria-pressed="${on1}" aria-label="Satz ${k + 1}">${on1 ? '✓' : k + 1}</button>`; }).join('')}</div></div>`).join('')}
    <button class="btn primary" id="woFin">Training abschließen</button><button class="btn ghost" id="woCancel">Abbrechen</button>`;
  on(main, '[data-wset]', 'click', (e, el) => {
    const [id, k, r] = el.dataset.wset.split('|'); const arr = dn[id] || (dn[id] = []);
    arr[k] = !arr[k]; if (arr[k]) woRest(+r); save(); renderMain();
  });
  $('#woFin', main).onclick = () => {
    T.log.push({ d: dateKey(), t: s.title, p: s.pl, sets: ok, min: Math.max(1, Math.round((Date.now() - (T.active.start || Date.now())) / 60000)) });
    if (T.log.length > 400) T.log = T.log.slice(-400);
    T.active = null; woStopRest(); woState.sub = 'log'; save(); toast('Stark! Einheit gespeichert 💪'); window.scrollTo(0, 0); renderMain();
  };
  $('#woCancel', main).onclick = () => { T.active = null; woStopRest(); woState.sub = 'plan'; save(); renderMain(); };
}

function woExercises(main, nav) {
  const T = woData(), f = woState.f, groups = [...new Set(WO_EX.map((e) => e.g))];
  const L = WO_EX.filter((e) => (f.p === 'a' || e.p.includes(f.p)) && (f.g === 'a' || e.g === f.g) && (f.l === 'a' || e.lv === +f.l));
  main.innerHTML = `${nav}
    <div class="seg">${[['a', 'Alle'], ['g', 'Gym'], ['h', 'Zuhause']].map(([v, t]) => `<button class="${f.p === v ? 'on' : ''}" data-wf="p|${v}">${t}</button>`).join('')}</div>
    <div class="seg">${[['a', 'Alle Level'], ['1', 'Anfänger'], ['2', 'Fortgeschr.'], ['3', 'Experte']].map(([v, t]) => `<button class="${f.l === v ? 'on' : ''}" data-wf="l|${v}">${t}</button>`).join('')}</div>
    <div class="chips">${[['a', 'Alle']].concat(groups.map((g) => [g, g])).map(([v, t]) => `<button class="chip ${f.g === v ? 'on' : ''}" data-wf="g|${v}">${t}</button>`).join('')}</div>
    <p class="hint" style="margin:-6px 0 10px">${L.length} Übungen</p>
    ${L.map((e) => `<div class="card wo-ex"><div class="wo-head"><h3>${esc(e.n)}</h3><span class="pill">${WO_LV[e.lv - 1][0]}</span></div>
      <p class="hint" style="margin-top:2px">${e.g} · ${e.p === 'g' ? 'Gym' : e.p === 'h' ? 'Zuhause' : 'Gym & Zuhause'}${e.eq && e.eq !== 'none' ? ' · ' + ({ db: 'Kurzhanteln', band: 'Band', bar: 'Klimmzugstange' })[e.eq] : ''}${e.p.includes('h') && e.p !== 'g' && !woAvail(e, 'h', T.eq) ? ' · fehlt dir zu Hause' : ''}</p>
      <p style="margin:8px 0 0">${esc(e.how)}</p></div>`).join('') || '<p class="empty">Keine Übung passt zu diesem Filter.</p>'}`;
  on(main, '[data-wf]', 'click', (e, el) => { const [k, v] = el.dataset.wf.split('|'); f[k] = v; renderMain(); });
}

function woLog(main, nav) {
  const T = woData(), w0 = mondayOf(dateKey()), weeks = [];
  for (let k = 7; k >= 0; k--) { const key = addDays(w0, -7 * k); weeks.push([key, T.log.filter((l) => mondayOf(l.d) === key).length]); }
  let streak = 0;
  for (let k = weeks.length - 1; k >= 0; k--) { if (weeks[k][1] >= T.days) streak++; else if (k !== weeks.length - 1) break; }
  const mx = Math.max(T.days, ...weeks.map((x) => x[1]));
  const fd = (k) => { const d = parseKey(k); return `${d.getDate()}.${d.getMonth() + 1}.`; };
  main.innerHTML = `${nav}<div class="stats" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">
      <div class="stat"><b>${woWeekCount(T)}/${T.days}</b><span>diese Woche</span></div><div class="stat"><b>${T.log.length}</b><span>gesamt</span></div><div class="stat"><b>${streak}</b><span>Wochen-Serie</span></div></div>
    <div class="card"><h3>Letzte 8 Wochen</h3><div class="wo-bars">${weeks.map(([k, c], i) => `<div><span>${c || ''}</span><i class="${i === 7 ? 'cur' : ''}" style="height:${(c / mx) * 100}%"></i><span>${fd(k)}</span></div>`).join('')}</div>
      <p class="hint">Ziel: ${T.days} Einheiten pro Woche. Die Serie zählt Wochen, in denen du alle geschafft hast.</p></div>
    <div class="card"><h3>Verlauf</h3>${T.log.length ? `<ul class="wo-list">${T.log.slice().reverse().slice(0, 20).map((l, ri) => `<li><span class="wo-rx">${fd(l.d)}</span><span class="wo-n">${esc(l.t)}${l.min ? ` <span class="muted small">· ${l.min} Min.</span>` : ''}</span><span class="pill wo-pl ${l.p}">${woPlaceName(l.p)}</span><button class="wo-swap" data-wdel="${T.log.length - 1 - ri}" aria-label="Eintrag löschen">✕</button></li>`).join('')}</ul>` : '<p class="empty">Noch keine Einheit erledigt. Starte dein erstes Training im Plan.</p>'}</div>`;
  on(main, '[data-wdel]', 'click', (e, el) => { T.log.splice(+el.dataset.wdel, 1); save(); renderMain(); });
}

// ---------- Pausentimer ----------
function woRestEl() {
  let el = document.getElementById('woRest');
  if (!el) {
    el = document.createElement('div'); el.id = 'woRest'; el.className = 'wo-rest'; el.setAttribute('role', 'status');
    el.innerHTML = '<span>Pause</span><b id="woRestT">0:00</b><button class="btn ghost small-btn" id="woSkip">Weiter</button>';
    document.body.appendChild(el); el.querySelector('#woSkip').onclick = woStopRest;
  }
  return el;
}
function woRest(sec) { const el = woRestEl(); woState.end = Date.now() + sec * 1000; el.classList.add('show'); clearInterval(woState.timer); woTick(); woState.timer = setInterval(woTick, 250); }
function woTick() {
  const r = Math.max(0, Math.ceil((woState.end - Date.now()) / 1000));
  const t = document.getElementById('woRestT'); if (t) t.textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
  if (!r) { woStopRest(); if (navigator.vibrate) navigator.vibrate([120, 80, 120]); }
}
function woStopRest() { clearInterval(woState.timer); const el = document.getElementById('woRest'); if (el) el.classList.remove('show'); }
