'use strict';
/* Berechnung von Grundumsatz, Gesamtverbrauch, Tageskalorien und Eiweißziel.
   Reine Rechenfunktionen ohne Zugriff auf die Oberfläche. */

const ACTIVITY = {
  low: { label: 'Wenig', desc: 'Überwiegend sitzend, z. B. Büro, Homeoffice, Studium', base: 1.2 },
  mid: { label: 'Mittel', desc: 'Viel auf den Beinen, z. B. Verkauf, Pflege, Lehrerin', base: 1.35 },
  high: { label: 'Viel', desc: 'Körperlich anstrengend, z. B. Handwerk, Bau, Lager', base: 1.5 }
};
const TRAINING_FACTOR = 0.05;   // pro Trainingseinheit (ca. 45–60 min) pro Woche
const KCAL_PER_KG = 7700;       // Energie in 1 kg Körperfett (Näherung)
const MAX_LOSS_PER_WEEK = 0.01; // höchstens 1 % des Körpergewichts pro Woche
const MAX_GAIN_PER_WEEK = 0.005;// Muskelaufbau: höchstens 0,5 % pro Woche
const MAX_SURPLUS = 500;        // kcal Überschuss beim Muskelaufbau
const MIN_KCAL = { m: 1500, f: 1200 };

function gDateKey(d) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
function gParse(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function gAddDays(k, n) { const d = gParse(k); d.setDate(d.getDate() + n); return gDateKey(d); }
function gDaysBetween(a, b) { return Math.round((gParse(b) - gParse(a)) / 86400000); }

/** Grundumsatz nach Mifflin-St Jeor */
function calcBmr(p, kg) {
  return 10 * kg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'm' ? 5 : -161);
}
/** Aktivitätsfaktor (PAL) aus Alltag + Training */
function activityFactor(p) {
  const base = (ACTIVITY[p.activity] || ACTIVITY.low).base;
  const t = Math.min(7, Math.max(0, +p.training || 0));
  return Math.round(Math.min(1.9, base + TRAINING_FACTOR * t) * 1000) / 1000;
}

/**
 * Berechnet alle Ziele.
 * @param p Profil {sex, age, heightCm, activity, training, goal, targetKg, targetDate, proteinPerKg}
 * @param kg aktuelles Gewicht
 * @param today Datum "YYYY-MM-DD"
 */
function calcGoals(p, kg, today) {
  const bmr = calcBmr(p, kg);
  const factor = activityFactor(p);
  const tdee = bmr * factor;
  const floor = MIN_KCAL[p.sex] || 1200;
  const r = {
    bmr: Math.round(bmr), factor, tdee: Math.round(tdee), kcal: tdee, protein: 0,
    weeklyRate: 0,        // geplante Veränderung kg/Woche (negativ = abnehmen)
    neededRate: 0,        // nötiges Tempo für das gewünschte Datum (kg/Woche, Betrag)
    maxRate: 0,           // erlaubtes Höchsttempo (kg/Woche)
    tooFast: false, floorApplied: false, reached: false,
    suggestedDate: null,  // realistisches Datum, falls Ziel zu schnell
    planDate: null,       // voraussichtliches Erreichen laut Plan
    floor, calcWeight: kg, computedAt: today
  };
  const goal = p.goal || 'maintain';
  const targetKg = goal === 'maintain' ? kg : +p.targetKg;
  r.protein = Math.round(targetKg * (+p.proteinPerKg || 1.8));

  if (goal === 'lose' || goal === 'gain') {
    const diff = goal === 'lose' ? kg - targetKg : targetKg - kg;
    if (!(diff > 0)) {
      r.reached = true;
    } else {
      const days = p.targetDate ? gDaysBetween(today, p.targetDate) : 0;
      const weeks = days / 7;
      r.neededRate = weeks > 0 ? diff / weeks : Infinity;
      if (goal === 'lose') {
        r.maxRate = kg * MAX_LOSS_PER_WEEK;
        let rate = Math.min(r.neededRate, r.maxRate);
        let kcal = tdee - (rate * KCAL_PER_KG) / 7;
        if (kcal < floor) {
          r.floorApplied = true;
          kcal = floor;
          rate = Math.max(0, ((tdee - floor) * 7) / KCAL_PER_KG);
        }
        r.kcal = kcal;
        r.weeklyRate = -rate;
      } else {
        r.maxRate = Math.min(kg * MAX_GAIN_PER_WEEK, (MAX_SURPLUS * 7) / KCAL_PER_KG);
        const rate = Math.min(r.neededRate, r.maxRate);
        r.kcal = tdee + (rate * KCAL_PER_KG) / 7;
        r.weeklyRate = rate;
      }
      const rate = Math.abs(r.weeklyRate);
      if (rate + 1e-9 < r.neededRate) {
        r.tooFast = true;
        r.suggestedDate = rate > 0.02 ? gAddDays(today, Math.ceil((diff / rate) * 7)) : null;
      }
      r.planDate = r.tooFast ? r.suggestedDate : p.targetDate;
    }
  }
  if (goal !== 'gain' && r.kcal < floor) { r.kcal = floor; r.floorApplied = true; }
  r.kcal = Math.round(r.kcal / 10) * 10;
  return r;
}

/** Realistisches Zieldatum mit gesundem Tempo (für den Vorschlags-Button) */
function suggestTargetDate(p, kg, today) {
  const g = calcGoals({ ...p, targetDate: gAddDays(today, 3650) }, kg, today);
  // Mit 10 Jahren Zeit ist das Tempo sehr niedrig – deshalb Höchsttempo direkt verwenden
  const diff = p.goal === 'lose' ? kg - p.targetKg : p.targetKg - kg;
  if (!(diff > 0)) return null;
  let rate;
  if (p.goal === 'lose') {
    rate = kg * MAX_LOSS_PER_WEEK * 0.75; // etwas Puffer: 0,75 % pro Woche
    const kcal = g.tdee - (rate * KCAL_PER_KG) / 7;
    if (kcal < g.floor) rate = Math.max(0, ((g.tdee - g.floor) * 7) / KCAL_PER_KG);
  } else {
    rate = Math.min(kg * MAX_GAIN_PER_WEEK, (MAX_SURPLUS * 7) / KCAL_PER_KG) * 0.75;
  }
  if (rate < 0.02) return null;
  return gAddDays(today, Math.ceil((diff / rate) * 7));
}

/**
 * Prognose aus dem Gewichtstrend (lineare Regression über die letzten 28 Tage).
 * Liefert {date, ratePerWeek} oder null, wenn zu wenig Daten / falsche Richtung.
 */
function trendForecast(weights, targetKg, today) {
  const from = gAddDays(today, -28);
  const pts = weights.filter((w) => w.date >= from && w.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  if (pts.length < 3 || gDaysBetween(pts[0].date, pts[pts.length - 1].date) < 7) return null;
  const xs = pts.map((w) => gDaysBetween(pts[0].date, w.date));
  const ys = pts.map((w) => w.kg);
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
  if (!den) return null;
  const slope = num / den; // kg pro Tag
  const lastX = xs[n - 1];
  const nowKg = my + slope * (lastX - mx);
  const res = { ratePerWeek: slope * 7, date: null };
  const remaining = targetKg - nowKg;
  if (Math.abs(slope) > 1e-4 && Math.sign(remaining) === Math.sign(slope)) {
    const days = remaining / slope;
    if (days < 365 * 5) res.date = gAddDays(pts[n - 1].date, Math.ceil(days));
  }
  return res;
}

if (typeof module !== 'undefined') module.exports = { calcBmr, activityFactor, calcGoals, suggestTargetDate, trendForecast, MIN_KCAL };
