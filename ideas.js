'use strict';
/* Rezeptideen: Browser, Detailansicht und „Idee für dich“-Karte.
   Nutzt Funktionen aus app.js (werden erst beim Aufruf benötigt). */

const IDEA_FILTERS = [
  { id: 'fits', label: '✅ Passt noch' },
  { id: 'protein', label: '💪 Viel Eiweiß' },
  { id: 'quick', label: '⏱️ Schnell' },
  { id: 'veggie', label: '🥕 Vegetarisch' },
  { id: 'vegan', label: '🌱 Vegan' }
];
const IDEA_SORTS = [
  { id: 'smart', label: 'Passend' },
  { id: 'protein', label: 'Eiweiß' },
  { id: 'kcal', label: 'Wenig kcal' }
];
const ideaUi = { cat: 'b', filters: new Set(), sort: 'smart', q: '' };

function catForMeal(meal) {
  return { breakfast: 'b', lunch: 'l', dinner: 'd', snack: 's' }[meal] || 'b';
}
/** Was heute noch übrig ist (kcal, Eiweiß) */
function remainingToday(date) {
  const g = goalsNow(), t = dayTotals(date || dateKey());
  return { kcal: (g.kcal || 0) - t.kcal, protein: (g.protein || 0) - t.protein, hasGoals: g.kcal > 0 };
}
/** Bewertung: Kalorien nah am sinnvollen Anteil + viel Eiweiß, wenn noch welches fehlt */
function ideaScore(r, rem) {
  const typ = RECIPE_CATS[r.cat].typ;
  const kc = r.perPortion.kcal;
  const target = rem.hasGoals ? Math.max(120, Math.min(rem.kcal > 0 ? rem.kcal : 150, typ * 1.3)) : typ;
  const closeness = 1 - Math.min(1.5, Math.abs(kc - target) / target);
  const pRatio = (r.perPortion.protein * 4) / Math.max(kc, 1); // Anteil der Kalorien aus Eiweiß
  const needProtein = !rem.hasGoals || rem.protein > 15 ? 1 : 0.3;
  let s = closeness + pRatio * 3 * needProtein;
  if (rem.hasGoals && kc > rem.kcal + 50) s -= 2;
  return s;
}
function filterIdeas(list, filters, rem, q) {
  const t = (q || '').trim().toLowerCase();
  return list.filter((r) =>
    (!filters.has('fits') || !rem.hasGoals || r.perPortion.kcal <= Math.max(rem.kcal, 0) + 50) &&
    (!filters.has('protein') || r.highProtein) &&
    (!filters.has('quick') || r.quick) &&
    (!filters.has('veggie') || r.veggie) &&
    (!filters.has('vegan') || r.vegan) &&
    (!t || r.name.toLowerCase().includes(t) || r.ingredients.some((i) => i.name.toLowerCase().includes(t))));
}
function sortIdeas(list, sort, rem) {
  const a = [...list];
  if (sort === 'protein') a.sort((x, y) => y.perPortion.protein - x.perPortion.protein);
  else if (sort === 'kcal') a.sort((x, y) => x.perPortion.kcal - y.perPortion.kcal);
  else a.sort((x, y) => ideaScore(y, rem) - ideaScore(x, rem));
  return a;
}
function ideaTags(r) {
  return [r.minutes ? `⏱️ ${r.minutes} Min.` : '', r.vegan ? '🌱 vegan' : r.veggie ? '🥕 vegetarisch' : '', r.highProtein ? '💪 eiweißreich' : ''].filter(Boolean).join(' · ');
}
function ideaItem(r, rem) {
  const over = rem && rem.hasGoals && r.perPortion.kcal > rem.kcal + 50;
  return `<li><button class="item" data-idea="${r.rid}">
    <div class="item-main"><div class="item-name">${RECIPE_CATS[r.cat].icon} ${esc(r.name)}</div>
      <div class="item-sub">${esc(ideaTags(r))}</div></div>
    <div class="item-val${over ? ' over' : ''}">${fmt(r.perPortion.kcal)} kcal<small>${fmt(r.perPortion.protein)} g E</small></div>
  </button></li>`;
}
const findIdea = (rid) => allRecipes().find((r) => r.rid === rid);

// ---------- Browser ----------
// ctx: { meal, date } – wenn gesetzt, kann direkt eingetragen werden
function ideasScreen(ctx = {}) {
  if (ctx.meal) ideaUi.cat = catForMeal(ctx.meal);
  else if (ctx.cat) ideaUi.cat = ctx.cat;
  let shown = 30;
  return {
    title: '💡 Rezeptideen',
    render(body) {
      const rem = remainingToday(ctx.date);
      body.innerHTML = `
        <div class="seg ideacats" id="iCat">${Object.entries(RECIPE_CATS).map(([k, c]) =>
          `<button data-c="${k}">${c.icon}<br>${{ l: 'Mittag', d: 'Abend' }[k] || c.name}</button>`).join('')}</div>
        <input class="input" id="iq" type="search" placeholder="Suchen, z. B. Hähnchen, Quark …" value="${esc(ideaUi.q)}" style="margin-bottom:12px">
        <div class="chips" id="iFilt">${IDEA_FILTERS.map((f) => `<button class="chip" data-f="${f.id}">${f.label}</button>`).join('')}</div>
        <div class="sortrow"><span class="muted small">Sortieren:</span>
          ${IDEA_SORTS.map((s) => `<button class="chip small-chip" data-s="${s.id}">${s.label}</button>`).join('')}</div>
        <p class="hint" id="iInfo" style="margin:8px 0 4px"></p>
        ${shopping().recipes.length ? `<button class="btn ghost small-btn" id="iShop">🛒 Einkaufsliste (${shopping().recipes.length} ${shopping().recipes.length === 1 ? 'Rezept' : 'Rezepte'})</button>` : ''}
        <div id="iOut"></div>`;
      const draw = () => {
        $$('#iCat button', body).forEach((b) => b.classList.toggle('on', b.dataset.c === ideaUi.cat));
        $$('#iFilt .chip', body).forEach((b) => b.classList.toggle('on', ideaUi.filters.has(b.dataset.f)));
        $$('[data-s]', body).forEach((b) => b.classList.toggle('on', b.dataset.s === ideaUi.sort));
        const base = allRecipes().filter((r) => r.cat === ideaUi.cat);
        const list = sortIdeas(filterIdeas(base, ideaUi.filters, rem, ideaUi.q), ideaUi.sort, rem);
        $('#iInfo', body).innerHTML = `${list.length} von ${base.length} Rezepten` +
          (rem.hasGoals ? ` · heute noch <b>${fmt(Math.max(0, rem.kcal))} kcal</b> und <b>${fmt(Math.max(0, rem.protein))} g Eiweiß</b> offen` : '');
        $('#iOut', body).innerHTML = list.length
          ? `<ul class="list">${list.slice(0, shown).map((r) => ideaItem(r, rem)).join('')}</ul>
             ${list.length > shown ? `<button class="btn ghost" id="iMore">Weitere ${Math.min(30, list.length - shown)} anzeigen</button>` : ''}`
          : '<p class="empty">Kein Rezept passt zu diesen Filtern. Nimm einen Filter heraus.</p>';
        on(body, '#iOut [data-idea]', 'click', (e, el) => pushScreen(ideaDetailScreen(findIdea(el.dataset.idea), ctx)));
        const more = $('#iMore', body);
        if (more) more.onclick = () => { shown += 30; draw(); };
      };
      on(body, '#iCat button', 'click', (e, el) => { ideaUi.cat = el.dataset.c; shown = 30; draw(); });
      on(body, '#iFilt .chip', 'click', (e, el) => {
        const f = el.dataset.f;
        if (ideaUi.filters.has(f)) ideaUi.filters.delete(f); else ideaUi.filters.add(f);
        shown = 30; draw();
      });
      on(body, '[data-s]', 'click', (e, el) => { ideaUi.sort = el.dataset.s; draw(); });
      if ($('#iShop', body)) $('#iShop', body).onclick = () => pushScreen(shoppingScreen());
      $('#iq', body).oninput = (e) => { ideaUi.q = e.target.value; shown = 30; draw(); };
      draw();
    }
  };
}

// ---------- Detail ----------
function ideaDetailScreen(r, ctx = {}) {
  const st = { meal: ctx.meal || RECIPE_CATS[r.cat].meal, portions: r.servings };
  const ingsHtml = (p) => `<h3 style="margin:22px 0 6px">Zutaten für ${fmt(p, 1)} ${p === 1 ? 'Portion' : 'Portionen'}</h3>
    <ul class="list ings">${r.ingredients.map((i) => {
      const a = ingAmount(i.id, (i.grams * p) / r.servings);
      return `<li><div class="item static"><div class="item-main"><div class="item-name">${esc(i.name)}</div></div>
        <div class="item-val">${esc(a.main)}${a.sub ? `<small class="muted">${esc(a.sub)}</small>` : ''}</div></div></li>`;
    }).join('')}</ul>`;
  const screen = {
    title: RECIPE_CATS[r.cat].name,
    render(body) {
      const rem = remainingToday(ctx.date);
      const n = r.servings;
      const saved = db.foods.find((f) => f.type === 'recipe' && f.ideaId === r.name);
      const fitTxt = !rem.hasGoals ? '' : r.perPortion.kcal <= rem.kcal + 50
        ? `<p class="note">✅ Passt noch in dein Tagesziel – danach sind noch ca. ${fmt(Math.max(0, rem.kcal - r.perPortion.kcal))} kcal frei.</p>`
        : `<p class="note warnbox">Eine Portion hat ca. ${fmt(r.perPortion.kcal - Math.max(0, rem.kcal))} kcal mehr, als heute noch übrig ist. Vielleicht eine halbe Portion?</p>`;
      body.innerHTML = `
        <div class="product-head">
          <h3 style="margin-bottom:4px">${esc(r.name)}</h3>
          <div class="muted small">${esc(ideaTags(r))}${n > 1 ? ` · ergibt ${n} Portionen` : ''}</div>
        </div>
        <h3 style="margin:0 0 6px">Pro Portion (${fmt(r.portionG)} g)</h3>
        ${nutrGrid(r.perPortion)}
        ${fitTxt}
        <label class="field"><span>Eintragen bei</span></label>
        <div class="seg meals" id="dMeal">${MEALS.map((m) => `<button data-m="${m.id}">${m.icon}<br>${m.name}</button>`).join('')}</div>
        <button class="btn primary" id="dAdd">＋ Eintragen</button>
        <div id="dIngs">${ingsHtml(st.portions)}</div>
        ${shopAddHtml(st.portions)}
        ${shopping().recipes.length ? `<button class="btn ghost" id="dShopList">Einkaufsliste ansehen (${shopping().recipes.length})</button>` : ''}
        <h3 style="margin:18px 0 6px">Zubereitung</h3>
        <p class="steps">${esc(r.steps)}</p>
        <button class="btn" id="dSave">${saved ? '🍲 In meinen Rezepten ansehen' : '🍲 In meine Rezepte übernehmen'}</button>
        <p class="hint">Übernehmen = du kannst Zutaten und Mengen anpassen und das Rezept findest du unter „Favoriten &amp; Rezepte“. Nährwerte sind Durchschnittswerte.</p>`;
      const drawMeal = () => $$('#dMeal button', body).forEach((b) => b.classList.toggle('on', b.dataset.m === st.meal));
      on(body, '#dMeal button', 'click', (e, el) => { st.meal = el.dataset.m; drawMeal(); });
      drawMeal();
      bindShopAdd(body, st.portions, { idea: r.name }, (p) => { st.portions = p; $('#dIngs', body).innerHTML = ingsHtml(p); });
      const sl = () => { const b = $('#dShopList', body); if (b) b.onclick = () => pushScreen(shoppingScreen()); };
      sl();
      $('#shAdd', body).addEventListener('click', () => {
        if (!$('#dShopList', body)) $('#shAdd', body).closest('.sh-add').insertAdjacentHTML('afterend', '<button class="btn ghost" id="dShopList">Einkaufsliste ansehen</button>');
        sl();
      });
      $('#dAdd', body).onclick = () => pushScreen(amountScreen({ ...r, portions: 1 }, { mode: 'log', meal: st.meal, date: ctx.date || state.date }));
      $('#dSave', body).onclick = () => {
        if (saved) { pushScreen(recipeScreen(saved)); return; }
        const f = {
          id: uid(), type: 'recipe', ideaId: r.name, name: r.name, brand: '',
          kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat,
          portionG: r.portionG, portionName: 'Portion', barcode: '',
          ingredients: r.ingredients.map((i) => ({ ...foodData(i), grams: i.grams })),
          totalWeight: null, portionsCount: n
        };
        db.foods.push(f); save(); toast('In deine Rezepte übernommen');
        screen.render(body);
      };
    }
  };
  return screen;
}

// ---------- Karte „Idee für dich“ auf dem Heute-Bildschirm ----------
function nextMealNow() {
  const h = new Date().getHours();
  if (h < 10) return { cat: 'b', meal: 'breakfast' };
  if (h < 14) return { cat: 'l', meal: 'lunch' };
  if (h < 17) return { cat: 's', meal: 'snack' };
  if (h < 21) return { cat: 'd', meal: 'dinner' };
  return { cat: 'n', meal: 'snack' };
}
function ideaCardHtml(date) {
  const rem = remainingToday(date);
  if (!rem.hasGoals) return '';
  const nm = nextMealNow();
  if (rem.kcal < 80) {
    return `<section class="card ideacard"><div class="card-head"><h3>💡 Idee für dich</h3></div>
      <p class="muted small" style="margin:0">Dein Kalorienziel für heute ist so gut wie erreicht – stark! 💪 Wenn noch Hunger da ist: Gemüsesticks, Gurke oder ein Tee.</p></section>`;
  }
  const pool = sortIdeas(filterIdeas(allRecipes().filter((r) => r.cat === nm.cat), new Set(['fits']), rem, ''), 'smart', rem).slice(0, 12);
  if (!pool.length) return '';
  // täglich wechselnde Auswahl aus den besten Treffern
  const seed = date.split('-').reduce((a, x) => a * 31 + +x, 7);
  const pick = [pool[seed % pool.length], pool[(seed * 7 + 3) % pool.length]].filter((x, i, a) => a.indexOf(x) === i);
  return `<section class="card ideacard">
    <div class="card-head"><h3>💡 Idee für ${RECIPE_CATS[nm.cat].name === 'Snacks' ? 'einen Snack' : RECIPE_CATS[nm.cat].name}</h3>
      <span class="sum">noch ${fmt(rem.kcal)} kcal</span></div>
    <ul class="list">${pick.map((r) => ideaItem(r, rem)).join('')}</ul>
    <button class="btn ghost" id="moreIdeas" data-cat="${nm.cat}" data-meal="${nm.meal}">Alle Rezeptideen ansehen</button>
  </section>`;
}
function bindIdeaCard(root, date) {
  on(root, '.ideacard [data-idea]', 'click', (e, el) => {
    const nm = nextMealNow();
    pushScreen(ideaDetailScreen(findIdea(el.dataset.idea), { meal: nm.meal, date }));
  });
  const b = $('#moreIdeas', root);
  if (b) b.onclick = () => pushScreen(ideasScreen({ cat: b.dataset.cat, date }));
}
