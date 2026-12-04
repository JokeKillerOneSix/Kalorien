'use strict';
/* Einkaufsliste: Rezepte mit Portionen sammeln, Zutaten zusammenrechnen,
   nach Supermarkt-Bereichen sortieren und als Text (z. B. in Notizen) teilen. */

const SHOP_AREAS = [
  { id: 'veg', name: 'Obst & Gemüse', icon: '🥦', ids: 'kartoffel skartoffel tomate gurke paprika zwiebel knoblauch moehre zucchini brokkoli blumenkohl spinat salat champignons aubergine kuerbis lauch sellerie gruenebohnen weisskohl avocado rucola fruehlingszwiebel spargel kohlrabi ingwer kraeuter banane apfel erdbeeren heidelbeeren himbeeren mango ananas orange kiwi birne weintrauben zitrone pfirsich kirschen wassermelone rotebete' },
  { id: 'cool', name: 'Kühlregal', icon: '🧀', ids: 'milch15 skyr magerquark griechjoghurt joghurt15 proteinpudding huettenkase feta mozzlight gouda parmesan frischkaeselight sahne kochsahne schmand saurerahm butter ei eiklar halloumi mascarpone tofu raeuchertofu sojajoghurt hummus pesto gnocchi wrap' },
  { id: 'meat', name: 'Fleisch & Fisch', icon: '🍗', ids: 'haehnchen pute rinderhack rindsteak schweinefilet lachs kabeljau garnelen schinken putenaufschnitt lachsschinken rauchlachs' },
  { id: 'bread', name: 'Brot & Backwaren', icon: '🍞', ids: 'vkbrot brot toast broetchen vkbroetchen knaeck reiswaffel loeffelbiskuit' },
  { id: 'frozen', name: 'Tiefkühl', icon: '🧊', ids: 'beeren erbsen wokgemuese edamame vanilleeis' },
  { id: 'dry', name: 'Vorrat & Konserven', icon: '🥫', ids: 'hafer reis vkreis nudeln vknudeln couscous bulgur quinoa mehl mais musli granola griess reisnudeln popcornmais kichererbsen kidney weissebohnen linsenrot linsen tomatendose passata tomatenmark oliven gewuerzgurke kokosmilchlight sojadrink datteln rosinen apfelmus erdnussbutter mandeln walnuss nussmix chia leinsamen kuerbiskerne sesam kokosraspeln whey' },
  { id: 'other', name: 'Sonstiges', icon: '🧂', ids: 'honig ahornsirup zucker kakao schoko puddingpulver marmelade oel sojasauce senf ketchup bruehe currypaste balsamico salsa' }
];
const SHOP_AREA_OF = {};
SHOP_AREAS.forEach((a) => a.ids.split(' ').forEach((id) => { SHOP_AREA_OF[id] = a.id; }));
// Flüssiges in ml, Stückware mit ungefährer Stückzahl
const SHOP_ML = new Set(['milch15', 'sojadrink', 'bruehe', 'kokosmilchlight', 'sahne', 'kochsahne', 'zitrone', 'oel', 'sojasauce', 'balsamico', 'ahornsirup']);
const SHOP_PIECE = {
  ei: [60, 'Ei', 'Eier'], banane: [120, 'Banane', 'Bananen'], apfel: [150, 'Apfel', 'Äpfel'], zwiebel: [80, 'Zwiebel', 'Zwiebeln'],
  knoblauch: [5, 'Zehe', 'Zehen'], paprika: [150, 'Paprika', 'Paprika'], avocado: [150, 'Avocado', 'Avocados'], wrap: [65, 'Wrap', 'Wraps'],
  broetchen: [80, 'Brötchen', 'Brötchen'], vkbroetchen: [80, 'Brötchen', 'Brötchen'], toast: [27, 'Scheibe', 'Scheiben'], vkbrot: [50, 'Scheibe', 'Scheiben'],
  brot: [50, 'Scheibe', 'Scheiben'], gurke: [400, 'Gurke', 'Gurken'], zucchini: [250, 'Zucchini', 'Zucchini'], moehre: [80, 'Möhre', 'Möhren'],
  orange: [180, 'Orange', 'Orangen'], kiwi: [75, 'Kiwi', 'Kiwis'], birne: [160, 'Birne', 'Birnen'], mango: [300, 'Mango', 'Mangos'],
  mozzlight: [125, 'Packung', 'Packungen'], tomatendose: [400, 'Dose', 'Dosen'], kichererbsen: [240, 'Dose (abgetropft)', 'Dosen (abgetropft)'],
  kidney: [250, 'Dose (abgetropft)', 'Dosen (abgetropft)'], weissebohnen: [250, 'Dose (abgetropft)', 'Dosen (abgetropft)'], mais: [140, 'Dose (abgetropft)', 'Dosen (abgetropft)'],
  kokosmilchlight: [400, 'Dose', 'Dosen'], thunfisch: [130, 'Dose', 'Dosen'], lauch: [200, 'Stange', 'Stangen'], kohlrabi: [300, 'Knolle', 'Knollen'],
  brokkoli: [450, 'Kopf', 'Köpfe'], blumenkohl: [800, 'Kopf', 'Köpfe']
};
SHOP_AREA_OF.thunfisch = 'dry';
SHOP_PIECE.eiklar = [33, 'Eiklar', 'Eiklar'];

/** Menge einer Zutat lesbar machen: Eier als Stückzahl, sonst g/ml plus ungefähre Stückzahl.
    Liefert { main, sub } – z. B. { main: '3 Eier', sub: '180 g' } oder { main: '150 g', sub: 'ca. 1 Paprika' } */
function ingAmount(idOrName, grams, opts = {}) {
  const id = ING[idOrName] ? idOrName : ING_BY_NAME()[idOrName] || null;
  const g = opts.round ? shopRound(grams) : grams;
  const unit = (id && SHOP_ML.has(id)) || opts.drink ? 'ml' : 'g';
  const gTxt = `${fmt(g, g < 10 ? 1 : 0)} ${unit}`;
  const pc = id && SHOP_PIECE[id];
  if (id === 'ei') {
    const n = grams / 60;
    // Einkauf: aufrunden auf ganze Eier; Rezept: auf halbe Eier runden
    const cnt = opts.round ? Math.max(1, Math.ceil(n - 0.2)) : Math.max(0.5, Math.round(n * 2) / 2);
    return { main: `${fmt(cnt, 1)} ${cnt > 1 ? 'Eier' : 'Ei'}`, sub: gTxt };
  }
  if (pc) {
    const n = grams / pc[0];
    const nr = n < 1 ? (n <= 0.35 ? 0.25 : n <= 0.6 ? 0.5 : 1) : Math.round(n * 2) / 2;
    const nTxt = nr === 0.25 ? '¼' : nr === 0.5 ? '½' : fmt(nr, 1);
    return { main: gTxt, sub: `ca. ${nTxt} ${nr > 1 ? pc[2] : pc[1]}` };
  }
  return { main: gTxt, sub: '' };
}
const ING_BY_NAME = () => {
  if (!ING_BY_NAME.m) { ING_BY_NAME.m = {}; Object.entries(ING).forEach(([id, d]) => { ING_BY_NAME.m[d[0]] = id; }); }
  return ING_BY_NAME.m;
};

function shopping() {
  if (!db.shopping) db.shopping = { recipes: [], checked: {} };
  return db.shopping;
}
/** Rezeptquelle auflösen: eingebaut (nach Name) oder eigenes Rezept (nach id) */
function shopRecipeSource(e) {
  if (e.foodId) {
    const f = db.foods.find((x) => x.id === e.foodId && x.type === 'recipe');
    return f ? { name: f.name, servings: f.portionsCount || 1, ingredients: f.ingredients || [] } : null;
  }
  const r = allRecipes().find((x) => x.name === e.idea);
  return r ? { name: r.name, servings: r.servings, ingredients: r.ingredients } : null;
}
function addToShopping(entry, portions) {
  const s = shopping();
  const same = s.recipes.find((x) => (entry.foodId ? x.foodId === entry.foodId : x.idea === entry.idea));
  if (same) same.portions = Math.round((same.portions + portions) * 10) / 10;
  else s.recipes.push({ ...entry, portions });
  save();
}
const shopRound = (g) => (g < 20 ? Math.max(1, Math.round(g)) : g < 250 ? Math.round(g / 5) * 5 : Math.round(g / 10) * 10);

/** Alle Zutaten zusammengerechnet und nach Bereich gruppiert */
function shoppingItems() {
  const s = shopping();
  const byKey = {};
  for (const e of s.recipes) {
    const src = shopRecipeSource(e);
    if (!src) continue;
    const factor = e.portions / (src.servings || 1);
    for (const i of src.ingredients) {
      const id = i.id || ING_BY_NAME()[i.name] || null;
      if (id === 'wasser') continue;
      const key = id || 'n:' + i.name.toLowerCase();
      const it = byKey[key] || (byKey[key] = { key, id, name: i.name, grams: 0, ml: id ? SHOP_ML.has(id) : !!i.drink, area: (id && SHOP_AREA_OF[id]) || 'other' });
      it.grams += i.grams * factor;
    }
  }
  const items = Object.values(byKey);
  items.forEach((it) => {
    const a = ingAmount(it.id || it.name, it.grams, { round: true, drink: it.ml });
    it.amount = a.main;
    it.piece = a.sub ? `(${a.sub})` : '';
  });
  return SHOP_AREAS.map((a) => ({ ...a, items: items.filter((x) => x.area === a.id).sort((x, y) => x.name.localeCompare(y.name, 'de')) }))
    .filter((a) => a.items.length);
}
function shoppingText() {
  const s = shopping();
  const groups = shoppingItems();
  const lines = [`🛒 Einkaufsliste (${new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })})`, ''];
  lines.push('Für: ' + s.recipes.map((e) => { const src = shopRecipeSource(e); return src ? `${src.name} (${fmt(e.portions, 1)} ${e.portions === 1 ? 'Portion' : 'Portionen'})` : null; }).filter(Boolean).join(', '));
  for (const g of groups) {
    const open = g.items.filter((it) => !s.checked[it.key]);
    if (!open.length) continue;
    lines.push('', `${g.icon} ${g.name}`);
    open.forEach((it) => lines.push(`☐ ${it.name}: ${it.amount}${it.piece ? ' ' + it.piece : ''}`));
  }
  return lines.join('\n');
}
async function shareShopping() {
  const text = shoppingText();
  if (navigator.share) {
    try { await navigator.share({ title: 'Einkaufsliste', text }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text); toast('Kopiert – jetzt in Notizen einfügen'); }
  catch (e) { prompt('Zum Kopieren markieren:', text); }
}

// ---------- Bildschirm ----------
function shoppingScreen() {
  const screen = {
    title: '🛒 Einkaufsliste',
    render(body) {
      const s = shopping();
      if (!s.recipes.length) {
        body.innerHTML = `<p class="empty">Deine Einkaufsliste ist leer. Öffne ein Rezept und tippe auf „🛒 Auf die Einkaufsliste“ – du kannst beliebig viele Rezepte sammeln, die Zutaten werden zusammengerechnet.</p>
          <button class="btn primary" id="shIdeas">💡 Rezeptideen ansehen</button>`;
        $('#shIdeas', body).onclick = () => pushScreen(ideasScreen({}));
        return;
      }
      const groups = shoppingItems();
      const total = groups.reduce((a, g) => a + g.items.length, 0);
      const done = groups.reduce((a, g) => a + g.items.filter((it) => s.checked[it.key]).length, 0);
      body.innerHTML = `
        <h3 class="sh-h">Rezepte</h3>
        <ul class="list sh-recipes">${s.recipes.map((e, idx) => {
          const src = shopRecipeSource(e);
          return `<li><div class="item static">
            <div class="item-main"><div class="item-name">${esc(src ? src.name : 'Gelöschtes Rezept')}</div></div>
            <div class="sh-stepper">
              <button class="btn-icon" data-dec="${idx}" aria-label="Weniger Portionen">−</button>
              <span><b>${fmt(e.portions, 1)}</b><small>Port.</small></span>
              <button class="btn-icon" data-inc="${idx}" aria-label="Mehr Portionen">＋</button>
            </div></div></li>`;
        }).join('')}</ul>
        <button class="btn primary" id="shShare">📝 In Notizen teilen</button>
        <p class="hint">Öffnet das Teilen-Menü deines Handys – dort „Notizen“ (oder z. B. WhatsApp) wählen. Abgehakte Zutaten werden weggelassen.</p>
        <h3 class="sh-h">Zutaten <span class="muted small">${done}/${total} im Korb</span></h3>
        ${groups.map((g) => `<div class="sh-group"><h4>${g.icon} ${g.name}</h4>
          <ul class="list">${g.items.map((it) => `<li><label class="sh-item${s.checked[it.key] ? ' done' : ''}">
            <input type="checkbox" data-key="${esc(it.key)}" ${s.checked[it.key] ? 'checked' : ''}>
            <span class="sh-name">${esc(it.name)}</span>
            <span class="sh-amt">${esc(it.amount)}${it.piece ? `<small>${esc(it.piece)}</small>` : ''}</span></label></li>`).join('')}</ul></div>`).join('')}
        <button class="btn" id="shCopy">📋 Als Text kopieren</button>
        <button class="btn danger" id="shClear">Liste leeren</button>`;
      const step = (idx, d) => {
        const e = s.recipes[idx];
        e.portions = Math.round((e.portions + d) * 10) / 10;
        if (e.portions <= 0) s.recipes.splice(idx, 1);
        save(); screen.render(body);
      };
      on(body, '[data-dec]', 'click', (ev, el) => step(+el.dataset.dec, -1));
      on(body, '[data-inc]', 'click', (ev, el) => step(+el.dataset.inc, 1));
      on(body, '.sh-item input', 'change', (ev, el) => {
        if (el.checked) s.checked[el.dataset.key] = true; else delete s.checked[el.dataset.key];
        save(); el.closest('.sh-item').classList.toggle('done', el.checked);
      });
      $('#shShare', body).onclick = shareShopping;
      $('#shCopy', body).onclick = async () => {
        try { await navigator.clipboard.writeText(shoppingText()); toast('Kopiert – jetzt in Notizen einfügen'); }
        catch (e) { prompt('Zum Kopieren markieren:', shoppingText()); }
      };
      $('#shClear', body).onclick = () => {
        if (!confirm('Einkaufsliste wirklich leeren?')) return;
        db.shopping = { recipes: [], checked: {} }; save(); screen.render(body);
      };
    }
  };
  return screen;
}

/** Baustein für Rezept-Detail: Portionen wählen + auf die Liste */
function shopAddHtml(defaultPortions) {
  return `<div class="sh-add">
    <div class="sh-stepper"><button class="btn-icon" id="shMinus" aria-label="Weniger">−</button>
      <span><b id="shN">${fmt(defaultPortions, 1)}</b><small>Portionen</small></span>
      <button class="btn-icon" id="shPlus" aria-label="Mehr">＋</button></div>
    <button class="btn primary" id="shAdd">🛒 Auf die Einkaufsliste</button>
  </div>`;
}
function bindShopAdd(body, defaultPortions, entry, onPortions) {
  let n = defaultPortions;
  const show = () => { $('#shN', body).textContent = fmt(n, 1); if (onPortions) onPortions(n); };
  $('#shMinus', body).onclick = () => { n = Math.max(1, n - 1); show(); };
  $('#shPlus', body).onclick = () => { n = Math.min(20, n + 1); show(); };
  $('#shAdd', body).onclick = () => {
    addToShopping(entry, n);
    const c = shopping().recipes.length;
    toast(`Auf der Einkaufsliste (${c} ${c === 1 ? 'Rezept' : 'Rezepte'})`);
  };
}
