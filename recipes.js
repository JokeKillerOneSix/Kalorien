'use strict';
/* Rezeptideen: Zutaten mit Nährwerten pro 100 g und 350 Rezepte.
   Die Nährwerte der Rezepte werden aus den Zutaten berechnet (Durchschnittswerte, ohne Gewähr). */

// id: [Name, kcal, Eiweiß, Kohlenhydrate, Fett] pro 100 g
const ING = {
  hafer: ['Haferflocken', 372, 13.5, 58.7, 7], reis: ['Reis (roh)', 350, 7, 77, 0.6], vkreis: ['Vollkornreis (roh)', 350, 7.5, 72, 2.5],
  nudeln: ['Nudeln (roh)', 355, 12.5, 70, 1.5], vknudeln: ['Vollkornnudeln (roh)', 340, 13.5, 63, 2.5], couscous: ['Couscous (roh)', 355, 12, 72, 1.9],
  bulgur: ['Bulgur (roh)', 345, 12, 69, 1.5], quinoa: ['Quinoa (roh)', 365, 14, 64, 6], kartoffel: ['Kartoffeln', 72, 2, 15.6, 0.1],
  skartoffel: ['Süßkartoffel', 86, 1.6, 20, 0.1], vkbrot: ['Vollkornbrot', 220, 7, 41, 1.5], brot: ['Mischbrot', 240, 7, 47, 1.2],
  toast: ['Vollkorntoast', 250, 9, 43, 4], broetchen: ['Brötchen', 260, 9, 52, 1.5], vkbroetchen: ['Vollkornbrötchen', 240, 9.5, 43, 3],
  wrap: ['Tortilla-Wrap', 300, 8.5, 50, 7], knaeck: ['Knäckebrot', 340, 10, 66, 1.5], reiswaffel: ['Reiswaffeln', 385, 8, 81, 3],
  mehl: ['Weizenmehl', 340, 10, 71, 1], gnocchi: ['Gnocchi', 150, 3.5, 32, 0.3], mais: ['Mais (Dose)', 85, 3, 15, 1.2],
  musli: ['Müsli ohne Zucker', 360, 10, 60, 7], granola: ['Granola/Knuspermüsli', 450, 9, 62, 17], griess: ['Grieß', 330, 11, 68, 1],
  reisnudeln: ['Reisnudeln (roh)', 360, 6, 81, 0.6], popcornmais: ['Popcornmais', 360, 11, 64, 4.5],
  milch15: ['Milch 1,5 %', 47, 3.4, 4.8, 1.5], skyr: ['Skyr', 63, 11, 4, 0.2], magerquark: ['Magerquark', 67, 12, 4, 0.3],
  griechjoghurt: ['Griech. Joghurt 10 %', 125, 5, 4, 10], joghurt15: ['Naturjoghurt 1,5 %', 50, 4.3, 5.5, 1.5], proteinpudding: ['Proteinpudding', 75, 10, 6, 1.5],
  huettenkase: ['Hüttenkäse', 100, 13, 3, 4], feta: ['Feta', 270, 17, 0.5, 22], mozzlight: ['Mozzarella light', 160, 18, 1, 9.5],
  gouda: ['Gouda', 360, 25, 0, 29], parmesan: ['Parmesan', 390, 35, 0, 28], frischkaeselight: ['Frischkäse leicht', 110, 9, 4, 6],
  sahne: ['Sahne 30 %', 290, 2.4, 3.2, 30], kochsahne: ['Kochsahne 15 %', 160, 3, 4, 15], schmand: ['Schmand', 240, 2.8, 3.5, 24],
  saurerahm: ['Saure Sahne', 115, 3, 4, 10], butter: ['Butter', 740, 0.7, 0.6, 82], ei: ['Ei', 145, 12.5, 0.7, 10],
  eiklar: ['Eiklar', 48, 11, 0.7, 0.2], whey: ['Proteinpulver (Whey)', 380, 75, 8, 6], halloumi: ['Halloumi', 320, 21, 2, 25],
  mascarpone: ['Mascarpone', 450, 4.5, 3.5, 47], tofu: ['Tofu natur', 125, 13, 1.5, 7.5], raeuchertofu: ['Räuchertofu', 160, 16, 2.5, 9.5],
  sojadrink: ['Sojadrink', 40, 3.3, 2.5, 1.8], sojajoghurt: ['Sojajoghurt natur', 55, 4, 2.5, 3], vanilleeis: ['Vanilleeis', 200, 3.5, 25, 9],
  haehnchen: ['Hähnchenbrust', 105, 23.5, 0, 1.2], pute: ['Putenbrust', 107, 24, 0, 1], rinderhack: ['Rinderhack mager', 125, 21, 0, 4.5],
  rindsteak: ['Rindersteak (mager)', 125, 22, 0, 4], schweinefilet: ['Schweinefilet', 105, 22, 0, 2], lachs: ['Lachsfilet', 200, 20, 0, 13],
  thunfisch: ['Thunfisch (eigener Saft)', 110, 25, 0, 1], kabeljau: ['Kabeljau/Seelachs', 80, 18, 0, 0.7], garnelen: ['Garnelen', 70, 16, 0, 0.8],
  schinken: ['Kochschinken', 115, 20, 1, 3.5], putenaufschnitt: ['Putenbrust-Aufschnitt', 105, 21, 1, 1.5], lachsschinken: ['Lachsschinken', 120, 22, 0.5, 3.5],
  rauchlachs: ['Räucherlachs', 180, 22, 0, 10],
  kichererbsen: ['Kichererbsen (Dose)', 125, 7, 16, 2.6], kidney: ['Kidneybohnen (Dose)', 100, 7.5, 14, 0.6], weissebohnen: ['Weiße Bohnen (Dose)', 95, 7, 13, 0.5],
  linsenrot: ['Rote Linsen (roh)', 340, 24, 50, 1.5], linsen: ['Linsen (Dose)', 85, 6.5, 12, 0.5], edamame: ['Edamame', 120, 11, 7, 5],
  erbsen: ['Erbsen (TK)', 80, 5.5, 11, 0.4], erdnussbutter: ['Erdnussbutter', 600, 25, 13, 50], mandeln: ['Mandeln', 600, 21, 6, 52],
  walnuss: ['Walnüsse', 680, 15, 7, 65], nussmix: ['Nussmix', 610, 20, 12, 53], chia: ['Chiasamen', 480, 17, 8, 31],
  leinsamen: ['Leinsamen', 520, 20, 2, 37], kuerbiskerne: ['Kürbiskerne', 590, 30, 5, 49], sesam: ['Sesam', 580, 18, 10, 50],
  kokosmilchlight: ['Kokosmilch light', 75, 0.8, 2, 7], hummus: ['Hummus', 250, 7, 13, 18], kokosraspeln: ['Kokosraspeln', 650, 6, 7, 63],
  tomate: ['Tomaten', 18, 0.9, 2.6, 0.2], gurke: ['Gurke', 13, 0.6, 1.8, 0.2], paprika: ['Paprika', 30, 1, 5, 0.3],
  zwiebel: ['Zwiebel', 30, 1.2, 5, 0.2], knoblauch: ['Knoblauch', 140, 6, 28, 0.1], moehre: ['Möhren', 36, 1, 7, 0.2],
  zucchini: ['Zucchini', 19, 1.6, 2, 0.4], brokkoli: ['Brokkoli', 34, 3.6, 3, 0.4], blumenkohl: ['Blumenkohl', 25, 2.4, 2.5, 0.3],
  spinat: ['Spinat', 20, 2.7, 0.6, 0.4], salat: ['Blattsalat', 15, 1.3, 1.5, 0.2], champignons: ['Champignons', 22, 3, 0.5, 0.3],
  aubergine: ['Aubergine', 20, 1.2, 3, 0.2], kuerbis: ['Hokkaido-Kürbis', 60, 1.7, 12, 0.6], lauch: ['Lauch', 30, 2, 3.5, 0.3],
  sellerie: ['Staudensellerie', 20, 1.2, 2.5, 0.3], gruenebohnen: ['Grüne Bohnen', 30, 2, 5, 0.2], weisskohl: ['Weißkohl', 25, 1.4, 4, 0.2],
  avocado: ['Avocado', 160, 2, 2, 15], tomatendose: ['Tomaten (Dose)', 22, 1.2, 3.5, 0.2], passata: ['Passierte Tomaten', 30, 1.4, 5, 0.2],
  tomatenmark: ['Tomatenmark', 85, 4.5, 13, 0.5], rucola: ['Rucola', 25, 2.6, 2, 0.7], fruehlingszwiebel: ['Frühlingszwiebeln', 30, 1.8, 5, 0.3],
  oliven: ['Oliven', 145, 1.2, 0.5, 15], gewuerzgurke: ['Gewürzgurken', 20, 0.6, 3, 0.2], rotebete: ['Rote Bete (gekocht)', 45, 1.6, 8.5, 0.1],
  spargel: ['Spargel', 20, 2, 2, 0.2], kohlrabi: ['Kohlrabi', 25, 2, 4, 0.1], ingwer: ['Ingwer', 80, 1.8, 15, 0.8],
  wokgemuese: ['Wokgemüse (TK)', 40, 2, 6, 0.4], kraeuter: ['Frische Kräuter', 30, 3, 3, 0.7],
  banane: ['Banane', 95, 1.1, 21, 0.2], apfel: ['Apfel', 54, 0.3, 12, 0.3], beeren: ['Beerenmix (TK)', 40, 1, 7, 0.4],
  erdbeeren: ['Erdbeeren', 32, 0.8, 5.5, 0.4], heidelbeeren: ['Heidelbeeren', 45, 0.7, 9, 0.6], himbeeren: ['Himbeeren', 35, 1.3, 5, 0.3],
  mango: ['Mango', 60, 0.6, 13, 0.4], ananas: ['Ananas', 55, 0.5, 12, 0.2], orange: ['Orange', 45, 1, 9, 0.2],
  kiwi: ['Kiwi', 55, 1, 10, 0.6], birne: ['Birne', 55, 0.4, 12, 0.3], weintrauben: ['Weintrauben', 70, 0.7, 16, 0.3],
  datteln: ['Datteln (getrocknet)', 280, 2.5, 65, 0.5], rosinen: ['Rosinen', 300, 2.5, 68, 0.5], zitrone: ['Zitronensaft', 25, 0.4, 2.5, 0.1],
  pfirsich: ['Pfirsich', 40, 0.8, 9, 0.1], kirschen: ['Kirschen', 60, 1, 13, 0.3], apfelmus: ['Apfelmus ungesüßt', 70, 0.3, 16, 0.2],
  wassermelone: ['Wassermelone', 30, 0.6, 7, 0.2],
  honig: ['Honig', 305, 0.4, 75, 0], ahornsirup: ['Ahornsirup', 260, 0, 65, 0], zucker: ['Zucker', 400, 0, 100, 0],
  kakao: ['Backkakao', 350, 20, 11, 22], schoko: ['Zartbitterschokolade', 550, 8, 34, 41], puddingpulver: ['Puddingpulver/Stärke', 350, 0.5, 85, 0.1],
  marmelade: ['Marmelade', 250, 0.4, 60, 0.1], loeffelbiskuit: ['Löffelbiskuits', 390, 8, 80, 4],
  oel: ['Olivenöl', 880, 0, 0, 100], pesto: ['Pesto', 450, 5, 6, 45], sojasauce: ['Sojasauce', 60, 8, 5, 0.5],
  senf: ['Senf', 80, 6, 5, 4], ketchup: ['Ketchup', 100, 1, 23, 0.1], bruehe: ['Gemüsebrühe', 5, 0.3, 0.6, 0.2],
  currypaste: ['Currypaste', 120, 2, 12, 7], balsamico: ['Balsamico', 90, 0.5, 18, 0], salsa: ['Tomatensalsa', 35, 1.5, 6, 0.3],
  wasser: ['Wasser', 0, 0, 0, 0]
};

// Kategorie|Name|Minuten|Tags (v = vegetarisch, g = vegan)|Portionen|Zutaten (id Gramm, …)|Zubereitung
const RECIPE_DATA = `
b|Protein-Porridge mit Beeren|10|v|1|hafer 50, milch15 250, whey 25, beeren 100|Haferflocken mit Milch aufkochen und 3 Min. quellen lassen. Vom Herd nehmen, Proteinpulver einrühren und mit Beeren toppen.
b|Overnight Oats Apfel-Zimt|5|v|1|hafer 50, skyr 150, milch15 100, apfel 100, walnuss 10|Haferflocken, Skyr, Milch und geriebenen Apfel mit Zimt verrühren und über Nacht kalt stellen. Morgens mit Walnüssen toppen.
b|Skyr-Bowl mit Beeren und Granola|5|v|1|skyr 250, beeren 120, granola 30, honig 8|Skyr in eine Schale geben, Beeren und Granola darauf verteilen, mit Honig beträufeln.
b|Rührei mit Vollkornbrot|10|v|1|ei 180, milch15 30, vkbrot 80, tomate 100, butter 5|Eier mit Milch, Salz und Pfeffer verquirlen und in Butter bei mittlerer Hitze stocken lassen. Mit Brot und Tomaten servieren.
b|Omelett mit Spinat und Feta|10|v|1|ei 180, spinat 80, feta 30, oel 5, vkbrot 50|Spinat in Öl zusammenfallen lassen, verquirlte Eier darübergießen, Feta darüberbröseln und zugedeckt stocken lassen.
b|Eiweiß-Omelett mit Gemüse|10|v|1|eiklar 200, ei 60, paprika 80, champignons 80, fruehlingszwiebel 20, oel 5, toast 40|Gemüse klein schneiden und anbraten. Eiklar mit Ei verquirlen, darübergießen und stocken lassen. Mit Toast servieren.
b|Quarkbrötchen mit Marmelade|5|v|1|vkbroetchen 80, magerquark 100, marmelade 25|Brötchen aufschneiden, dick mit Magerquark bestreichen und Marmelade darauf verteilen.
b|Lachsbrot mit Frischkäse|5||1|vkbrot 100, frischkaeselight 40, rauchlachs 60, gurke 50|Brot mit Frischkäse bestreichen, mit Räucherlachs und Gurkenscheiben belegen. Mit Pfeffer und etwas Zitrone würzen.
b|Protein-Pancakes|15|v|1|hafer 40, ei 120, magerquark 100, banane 60, beeren 80, oel 3|Haferflocken, Eier, Quark und Banane pürieren. Kleine Pancakes in wenig Öl ausbacken und mit Beeren servieren.
b|Vegane Bananen-Pfannkuchen|15|g|1|hafer 60, banane 100, sojadrink 120, leinsamen 10, oel 5, ahornsirup 10|Haferflocken, Banane, Sojadrink und Leinsamen mixen, 5 Min. quellen lassen und in Öl kleine Pfannkuchen ausbacken.
b|Hüttenkäse-Toast mit Tomate|5|v|1|toast 60, huettenkase 150, tomate 100, kraeuter 5|Toast rösten, Hüttenkäse darauf verteilen, mit Tomatenscheiben und Kräutern belegen, salzen und pfeffern.
b|Avocado-Toast mit Ei|10|v|1|vkbrot 80, avocado 60, ei 120, tomate 50|Avocado zerdrücken und würzen, auf das Brot streichen. Eier pochieren oder braten und darauflegen.
b|Chia-Pudding mit Mango|5|v|1|chia 30, milch15 200, skyr 100, mango 100|Chiasamen mit Milch verrühren und über Nacht quellen lassen. Morgens Skyr unterheben und mit Mangowürfeln toppen.
b|Müsli mit Milch und Banane|3|v|1|musli 60, milch15 200, banane 80|Müsli in eine Schale geben, Milch darübergießen und mit Bananenscheiben toppen.
b|Frühstücks-Burrito|15||1|wrap 65, ei 120, schinken 40, paprika 60, gouda 20, salsa 30|Paprika anbraten, Eier und Schinkenwürfel dazugeben und stocken lassen. Mit Käse und Salsa in den Wrap rollen.
b|Shakshuka|20|v|2|ei 240, tomatendose 400, paprika 150, zwiebel 80, knoblauch 5, oel 10, feta 40, vkbrot 120|Zwiebel, Knoblauch und Paprika in Öl anbraten, Tomaten dazugeben und 10 Min. köcheln. Mulden formen, Eier hineingleiten lassen und zugedeckt stocken lassen. Mit Feta und Brot servieren.
b|Tofu-Rührei|10|g|1|tofu 200, spinat 50, tomate 80, zwiebel 30, oel 5, vkbrot 60|Zwiebel anbraten, Tofu hineinbröseln, mit Kurkuma, Salz und Pfeffer würzen. Spinat und Tomaten unterheben. Mit Brot servieren.
b|Griechischer Joghurt mit Honig und Erdbeeren|3|v|1|griechjoghurt 150, honig 10, walnuss 15, erdbeeren 100|Joghurt mit Erdbeeren und Walnüssen anrichten und mit Honig beträufeln.
b|Bananen-Erdnuss-Shake|3|v|1|milch15 300, whey 30, banane 100, erdnussbutter 15, hafer 20|Alle Zutaten im Mixer cremig pürieren.
b|Grüner Smoothie mit Skyr|5|v|1|skyr 150, spinat 40, banane 100, ananas 100, wasser 100, hafer 20|Alles im Mixer fein pürieren, bei Bedarf mit etwas Wasser verdünnen.
b|Bircher Müsli|5|v|1|hafer 50, joghurt15 150, milch15 50, apfel 120, mandeln 10, rosinen 10|Haferflocken mit Joghurt und Milch verrühren, Apfel grob reiben und unterheben. Am besten über Nacht ziehen lassen, mit Mandeln toppen.
b|Vollkornbrot mit Putenbrust und Ei|5||1|vkbrot 100, frischkaeselight 20, putenaufschnitt 60, ei 60, gurke 50|Brot mit Frischkäse bestreichen, mit Putenbrust, Eischeiben und Gurke belegen.
b|Käse-Schinken-Toast|10||1|toast 80, schinken 50, mozzlight 40, tomate 60|Toast mit Schinken, Tomate und Mozzarella belegen und im Ofen oder Sandwichmaker überbacken.
b|Quark mit Kiwi und Heidelbeeren|5|v|1|magerquark 250, milch15 50, kiwi 100, heidelbeeren 80, honig 8|Quark mit Milch cremig rühren, Obst klein schneiden und darauf verteilen, mit Honig beträufeln.
b|Eier-Muffins zum Vorbereiten|25|v|3|ei 360, paprika 120, spinat 60, feta 60, fruehlingszwiebel 30|Gemüse klein schneiden und in 6 Muffinförmchen verteilen. Verquirlte, gewürzte Eier und Feta darauf geben und bei 180 °C ca. 18 Min. backen. 2 Muffins = 1 Portion.
b|Herzhaftes Porridge mit Ei|15|v|1|hafer 50, bruehe 250, ei 60, spinat 50, parmesan 10|Haferflocken in Brühe köcheln, Spinat unterrühren. Mit Spiegelei und Parmesan servieren.
b|Veganes Apfel-Zimt-Porridge|10|g|1|hafer 60, sojadrink 250, apfel 100, mandeln 10|Haferflocken mit Sojadrink und Zimt aufkochen, Apfelstücke mitgaren. Mit Mandeln toppen.
b|Erdbeer-Quark-Bowl|5|v|1|magerquark 200, erdbeeren 150, granola 30|Quark glatt rühren, Erdbeeren und Granola darauf verteilen.
b|Bohnen in Tomatensauce mit Spiegelei|15|v|1|toast 60, ei 120, weissebohnen 120, tomatendose 100|Bohnen mit Tomaten, Salz, Pfeffer und Paprikapulver einkochen. Spiegeleier braten und mit Toast servieren.
b|Frühstücks-Quesadilla mit Bohnen|10|v|1|wrap 65, ei 120, mozzlight 40, paprika 60, kidney 60|Eier mit Paprika zu Rührei braten. Auf eine Wraphälfte geben, Bohnen und Käse darauf, zuklappen und von beiden Seiten knusprig braten.
b|Lachs-Rührei|10||1|ei 180, rauchlachs 50, kraeuter 5, vkbrot 60, butter 5|Eier verquirlen und in Butter cremig stocken lassen. Lachsstreifen und Kräuter unterheben, mit Brot servieren.
b|Grießbrei mit Proteinpulver|10|v|1|griess 50, milch15 300, whey 20, beeren 100|Milch aufkochen, Grieß einrühren und 3 Min. quellen lassen. Proteinpulver unterrühren und mit Beeren servieren.
b|Milchreis mit Kirschen|30|v|2|reis 120, milch15 700, zucker 20, kirschen 200|Reis mit Milch und Zucker aufkochen und bei kleiner Hitze 25 Min. unter Rühren quellen lassen. Mit Kirschen servieren.
b|Hüttenkäse mit Pfirsich und Mandeln|3|v|1|huettenkase 200, pfirsich 150, mandeln 10|Pfirsich klein schneiden, mit Hüttenkäse anrichten und Mandeln darüberstreuen.
b|Frühstücksbrot mit Hummus und Ei|5|v|1|vkbrot 100, hummus 40, ei 60, tomate 60|Brot mit Hummus bestreichen, mit Eischeiben und Tomate belegen.
b|Knäckebrot mit Kräuterquark und Gurke|5|v|1|knaeck 40, magerquark 150, gurke 80, kraeuter 5|Quark mit Kräutern, Salz und Pfeffer verrühren, auf Knäckebrot streichen und mit Gurke belegen.
b|Gebackene Banana-Bread-Oats|30|v|2|hafer 120, banane 200, ei 120, milch15 150, walnuss 20|Bananen zerdrücken, mit Eiern, Milch, Haferflocken und Zimt verrühren. In eine Form geben, Walnüsse darüber und bei 180 °C 25 Min. backen.
b|Protein-Waffeln|20|v|2|hafer 80, ei 120, magerquark 200, milch15 50, oel 5, beeren 150|Haferflocken, Eier, Quark und Milch zu einem Teig mixen, im gefetteten Waffeleisen ausbacken und mit Beeren servieren.
b|Joghurt-Parfait mit Mango|5|v|1|griechjoghurt 100, skyr 100, mango 120, granola 25|Joghurt und Skyr verrühren, abwechselnd mit Mango und Granola in ein Glas schichten.
b|Spinat-Feta-Wrap mit Ei|10|v|1|wrap 65, ei 120, spinat 50, feta 30|Spinat kurz anbraten, Eier dazugeben und stocken lassen. Mit Feta in den Wrap rollen.
b|Räucherlachs-Avocado-Toast|5||1|vkbrot 80, avocado 50, rauchlachs 50, zitrone 5|Avocado mit Zitrone zerdrücken, aufs Brot streichen und mit Räucherlachs belegen.
b|Erdnussbutter-Bananen-Toast|5|g|1|toast 60, erdnussbutter 20, banane 100|Toast rösten, mit Erdnussbutter bestreichen und mit Bananenscheiben belegen.
b|Schoko-Protein-Porridge|10|v|1|hafer 50, milch15 250, whey 25, kakao 8, banane 80|Haferflocken in Milch kochen, Kakao und Proteinpulver einrühren, mit Banane toppen.
b|Tomaten-Mozzarella-Brot|5|v|1|vkbrot 100, mozzlight 60, tomate 120, pesto 10|Brot dünn mit Pesto bestreichen, mit Tomaten und Mozzarella belegen, salzen und pfeffern.
b|Overnight Oats Himbeere-Chia|5|v|1|hafer 40, chia 10, skyr 150, milch15 100, himbeeren 100|Alles außer den Himbeeren verrühren und über Nacht kalt stellen. Morgens mit Himbeeren toppen.
b|Kartoffel-Frittata|25|v|2|ei 300, kartoffel 300, zwiebel 60, paprika 120, oel 10, gouda 30|Kartoffeln in Scheiben mit Zwiebel und Paprika in Öl garen. Verquirlte Eier und Käse darübergeben und zugedeckt stocken lassen.
b|Sojajoghurt-Bowl|5|g|1|sojajoghurt 200, beeren 100, musli 40, chia 10|Sojajoghurt mit Beeren, Müsli und Chiasamen anrichten.
b|Pilz-Rührei mit Toast|10|v|1|ei 180, champignons 120, zwiebel 30, oel 5, toast 60|Champignons und Zwiebel scharf anbraten, verquirlte Eier dazugeben und cremig stocken lassen.
b|Frühstücks-Couscous mit Datteln|10|v|1|couscous 50, milch15 150, datteln 20, joghurt15 100, mandeln 10|Couscous mit heißer Milch übergießen und 5 Min. quellen lassen. Mit gehackten Datteln, Joghurt und Mandeln servieren.
b|Herzhafte Pfannkuchen mit Schinken|20||2|mehl 100, ei 120, milch15 250, schinken 80, gouda 40, oel 10|Mehl, Eier und Milch zu einem Teig verrühren. Pfannkuchen ausbacken, mit Schinken und Käse füllen und kurz weiterbraten.
b|Bauernfrühstück|25||2|kartoffel 400, ei 240, schinken 80, zwiebel 80, oel 10|Gekochte Kartoffeln in Scheiben mit Zwiebel und Schinken knusprig braten. Verquirlte Eier darübergießen und stocken lassen.
b|Brötchen mit Kräuterquark und Putenbrust|5||1|vkbroetchen 80, magerquark 80, putenaufschnitt 50, gurke 40|Quark mit Kräutern würzen, Brötchen damit bestreichen und mit Putenbrust und Gurke belegen.
b|Beeren-Smoothie-Bowl|5|v|1|beeren 200, banane 80, skyr 150, granola 20, kokosraspeln 5|Gefrorene Beeren, Banane und Skyr dick pürieren, in eine Schale geben und mit Granola und Kokos toppen.
b|Mango-Lassi-Shake|3|v|1|joghurt15 200, mango 150, milch15 100, whey 20|Alles im Mixer cremig pürieren, nach Wunsch mit Kardamom würzen.
b|Kaffee-Protein-Shake|3|v|1|milch15 300, whey 30, banane 80, hafer 20|Einen Espresso abkühlen lassen und mit allen Zutaten im Mixer pürieren.
b|Quinoa-Frühstück mit Beeren|20|g|1|quinoa 50, sojadrink 200, beeren 100, mandeln 10, ahornsirup 8|Quinoa waschen und im Sojadrink 15 Min. weich köcheln. Mit Beeren, Mandeln und Ahornsirup servieren.
b|Tofu-Scramble-Wrap|10|g|1|tofu 150, wrap 65, paprika 60, spinat 30, oel 5, salsa 20|Tofu mit Paprika anbraten und würzen, Spinat unterheben. Mit Salsa in den Wrap rollen.
b|Eiersalat-Brot mit Joghurt|10|v|1|ei 120, joghurt15 40, senf 5, vkbrot 80, gurke 40|Hartgekochte Eier hacken, mit Joghurt, Senf, Salz und Pfeffer verrühren und aufs Brot streichen. Mit Gurke belegen.
b|Thunfisch-Toast|5||1|toast 80, thunfisch 80, joghurt15 30, mais 30, tomate 50|Thunfisch mit Joghurt und Mais verrühren, würzen, auf Toast streichen und mit Tomate belegen.
b|Hüttenkäse-Eier-Bowl mit Avocado|10|v|1|ei 120, huettenkase 150, avocado 50, tomate 80|Eier wachsweich kochen. Mit Hüttenkäse, Avocado und Tomaten in einer Schale anrichten und würzen.
b|Blaubeer-Protein-Muffins|30|v|3|hafer 120, magerquark 250, ei 120, heidelbeeren 150, honig 30|Haferflocken mahlen, mit Quark, Eiern, Honig und 1 TL Backpulver verrühren. Blaubeeren unterheben, in 6 Förmchen bei 180 °C 22 Min. backen. 2 Muffins = 1 Portion.
b|Porridge mit Erdnussbutter und Banane|10|v|1|hafer 60, milch15 250, erdnussbutter 15, banane 80|Haferflocken in Milch kochen, mit Bananenscheiben und Erdnussbutter toppen.
b|French Toast mit Beeren|15|v|1|toast 80, ei 120, milch15 50, beeren 100, ahornsirup 10, butter 5|Eier mit Milch und Zimt verquirlen, Toast darin wenden und in Butter goldbraun braten. Mit Beeren und Ahornsirup servieren.
b|Skyr mit Apfel und Zimt|3|v|1|skyr 250, apfel 120, walnuss 10|Apfel würfeln, mit Skyr und Zimt mischen und Walnüsse darüberstreuen.
b|Avocado-Bohnen-Toast|10|g|1|vkbrot 80, avocado 50, kidney 80, tomate 60, zitrone 5|Bohnen grob zerdrücken und würzen, mit Avocado auf das Brot geben und mit Tomaten belegen.
b|Proteinpudding mit Beeren|3|v|1|proteinpudding 200, beeren 100, granola 20|Pudding in eine Schale geben, mit Beeren und Granola toppen.
b|Overnight Oats Schoko-Kirsch|5|v|1|hafer 50, skyr 150, milch15 100, kakao 8, kirschen 100|Haferflocken, Skyr, Milch und Kakao verrühren und über Nacht kalt stellen. Mit Kirschen servieren.
b|Käse-Omelett mit Schinken|10||1|ei 180, schinken 40, gouda 20, oel 5, toast 40|Eier verquirlen und in Öl stocken lassen. Schinken und Käse auf eine Hälfte geben, zuklappen und mit Toast servieren.
b|Knäckebrot mit Hüttenkäse und Lachs|5||1|knaeck 40, huettenkase 150, rauchlachs 40, gurke 50|Knäckebrot mit Hüttenkäse bestreichen und mit Lachs und Gurke belegen. Mit Pfeffer und Dill würzen.
b|Süßkartoffel-Bowl mit Ei|25|v|1|skartoffel 200, ei 120, spinat 50, avocado 40, oel 5|Süßkartoffel würfeln und in Öl weich braten. Spinat kurz mitgaren. Mit Spiegeleiern und Avocado anrichten.
l|Hähnchen-Reis-Bowl mit Brokkoli|25||1|haehnchen 180, reis 75, brokkoli 200, sojasauce 15, oel 5|Reis kochen. Hähnchen in Streifen anbraten, Brokkoli dämpfen. Alles mit Sojasauce in einer Schale anrichten.
l|Spaghetti Bolognese (mageres Hack)|30||2|nudeln 200, rinderhack 300, passata 400, zwiebel 80, moehre 100, knoblauch 5, oel 10, parmesan 20|Hack mit Zwiebel, Möhre und Knoblauch anbraten, Tomaten dazugeben und 20 Min. köcheln. Mit Spaghetti und Parmesan servieren.
l|Chili con Carne mit Reis|40||3|rinderhack 400, kidney 400, mais 150, tomatendose 400, paprika 200, zwiebel 100, oel 10, reis 180|Hack mit Zwiebel anbraten, Paprika, Tomaten, Bohnen und Mais dazugeben, mit Chili und Kreuzkümmel würzen und 25 Min. köcheln. Mit Reis servieren.
l|Rotes Linsen-Curry mit Reis|30|g|3|linsenrot 200, kokosmilchlight 400, tomatendose 400, zwiebel 100, currypaste 30, spinat 100, reis 180|Zwiebel mit Currypaste anschwitzen, Linsen, Tomaten und Kokosmilch dazugeben und 15 Min. köcheln. Spinat unterheben, mit Reis servieren.
l|Lachs mit Kartoffeln und Brokkoli|30||1|lachs 150, kartoffel 300, brokkoli 200, zitrone 10, oel 5|Kartoffeln kochen. Lachs in Öl von beiden Seiten braten, Brokkoli dämpfen. Mit Zitrone beträufeln.
l|Putengeschnetzeltes mit Reis|25||2|pute 350, champignons 250, zwiebel 80, kochsahne 100, bruehe 150, reis 150, oel 10|Pute in Streifen scharf anbraten, Pilze und Zwiebel mitbraten. Mit Brühe und Kochsahne ablöschen, kurz einkochen und mit Reis servieren.
l|Hähnchen-Wrap mit Joghurtsauce|15||1|wrap 65, haehnchen 120, salat 40, tomate 60, gurke 50, joghurt15 50|Hähnchen würzen und braten. Joghurt mit Knoblauch und Kräutern verrühren. Alles mit Salat und Gemüse in den Wrap rollen.
l|Gemüse-Pfanne mit Tofu und Reis|25|g|2|tofu 400, wokgemuese 500, sojasauce 30, reis 150, oel 15, ingwer 10|Tofu würfeln und knusprig braten. Wokgemüse mit Ingwer kurz mitbraten, mit Sojasauce ablöschen und mit Reis servieren.
l|Thunfisch-Pasta mit Tomaten|20||2|nudeln 180, thunfisch 200, passata 400, zwiebel 60, oliven 40, oel 10|Zwiebel anbraten, Tomaten und Oliven dazugeben und 10 Min. köcheln. Thunfisch unterheben und mit den Nudeln mischen.
l|Kichererbsen-Spinat-Curry|30|g|3|kichererbsen 500, kokosmilchlight 400, tomatendose 400, spinat 150, zwiebel 100, currypaste 30, reis 180|Zwiebel mit Currypaste anbraten, Tomaten, Kokosmilch und Kichererbsen dazugeben, 15 Min. köcheln. Spinat unterheben und mit Reis servieren.
l|Steak mit Süßkartoffel und Bohnen|30||1|rindsteak 200, skartoffel 250, gruenebohnen 200, oel 5|Süßkartoffel in Spalten im Ofen bei 200 °C 25 Min. backen. Bohnen blanchieren. Steak scharf anbraten und ruhen lassen.
l|Couscous-Salat mit Hähnchen|20||2|couscous 140, haehnchen 300, gurke 200, tomate 200, paprika 150, feta 60, oel 15, zitrone 20|Couscous mit heißem Wasser quellen lassen. Hähnchen braten und schneiden. Mit Gemüse, Feta, Öl und Zitrone vermengen.
l|Ofengemüse mit Feta und Kichererbsen|40|v|2|kartoffel 400, zucchini 250, paprika 250, zwiebel 100, kichererbsen 250, feta 100, oel 20|Gemüse und Kichererbsen mit Öl und Kräutern mischen und bei 200 °C 30 Min. backen. Feta darüberbröseln und 5 Min. weiterbacken.
l|Knoblauch-Garnelen-Spaghetti|20||2|nudeln 180, garnelen 300, knoblauch 10, tomate 250, oel 20, rucola 40|Garnelen mit Knoblauch in Öl braten, halbierte Tomaten kurz mitschwenken. Mit Spaghetti und Rucola mischen.
l|Burrito-Bowl mit Hähnchen|25||2|reis 140, haehnchen 300, kidney 200, mais 150, tomate 150, salat 80, salsa 60, saurerahm 60|Reis kochen, Hähnchen mit Paprika und Kreuzkümmel braten. Mit Bohnen, Mais, Salat, Tomaten, Salsa und saurer Sahne anrichten.
l|Gefüllte Paprika mit Hack und Reis|50||2|paprika 400, rinderhack 250, reis 70, passata 300, zwiebel 60, mozzlight 60|Hack mit Zwiebel anbraten, mit gekochtem Reis mischen und in die Paprika füllen. In Tomatensoße bei 180 °C 30 Min. garen, mit Käse überbacken.
l|Vollkornnudeln mit Pesto und Hähnchen|20||2|vknudeln 180, haehnchen 300, pesto 50, tomate 200, rucola 40|Nudeln kochen, Hähnchen braten. Alles mit Pesto, Tomaten und Rucola vermischen.
l|Rote-Linsen-Suppe|30|g|3|linsenrot 200, moehre 200, kartoffel 200, zwiebel 100, bruehe 1000, kokosmilchlight 200, oel 10|Zwiebel anschwitzen, Gemüse und Linsen dazugeben, mit Brühe 20 Min. kochen. Kokosmilch dazu, pürieren und mit Kreuzkümmel und Zitrone abschmecken.
l|Kartoffelsuppe mit Kochschinken|35||3|kartoffel 700, moehre 200, lauch 200, bruehe 1000, schinken 150, kochsahne 100|Gemüse würfeln und in Brühe 20 Min. weich kochen. Teilweise pürieren, Kochsahne und Schinkenwürfel unterrühren, mit Majoran würzen.
l|Hähnchen-Curry mit Reis|30||3|haehnchen 450, kokosmilchlight 400, paprika 200, brokkoli 200, currypaste 40, zwiebel 100, reis 200|Hähnchen anbraten, Zwiebel und Currypaste dazu. Mit Kokosmilch ablöschen, Gemüse dazugeben und 12 Min. köcheln. Mit Reis servieren.
l|Gnocchi-Pfanne mit Spinat und Tomaten|20|v|2|gnocchi 500, spinat 200, tomate 250, mozzlight 100, knoblauch 5, oel 10|Gnocchi in Öl goldbraun braten. Knoblauch, Tomaten und Spinat dazugeben, mit Mozzarella belegen und schmelzen lassen.
l|Leichte Lasagne mit Hack|60||4|nudeln 250, rinderhack 500, passata 700, zwiebel 100, moehre 150, magerquark 250, mozzlight 125, milch15 100|Bolognese kochen. Quark mit Milch glatt rühren. Abwechselnd Platten, Soße und Quarkcreme schichten, mit Mozzarella bei 180 °C 35 Min. backen.
l|Seelachs mit Reis und Gemüse|25||1|kabeljau 200, reis 70, zucchini 150, paprika 100, oel 5, zitrone 10|Reis kochen, Gemüse anbraten. Fisch salzen, in der Pfanne 3–4 Min. pro Seite braten und mit Zitrone servieren.
l|Quinoa-Bowl mit Halloumi|25|v|2|quinoa 140, halloumi 150, gurke 150, tomate 150, avocado 100, rucola 40, zitrone 20, oel 10|Quinoa kochen. Halloumi in Scheiben goldbraun braten. Mit Gemüse, Avocado und Zitronen-Öl-Dressing anrichten.
l|Asia-Nudeln mit Hähnchen|20||2|reisnudeln 150, haehnchen 300, wokgemuese 400, sojasauce 40, ingwer 10, sesam 10, oel 10|Reisnudeln einweichen. Hähnchen und Gemüse im Wok braten, Nudeln und Sojasauce dazugeben, mit Sesam bestreuen.
l|Pizza-Wrap aus dem Ofen|20|v|1|wrap 65, passata 50, mozzlight 60, paprika 50, champignons 50|Wrap mit Tomatensoße bestreichen, mit Gemüse und Mozzarella belegen und bei 220 °C 8–10 Min. knusprig backen.
l|Puten-Bulgur-Pfanne|25||2|pute 300, bulgur 140, paprika 200, zucchini 200, tomatenmark 30, bruehe 300, oel 10|Pute anbraten, Gemüse und Tomatenmark dazugeben. Bulgur und Brühe hinzufügen und 12 Min. zugedeckt quellen lassen.
l|Schweinefilet mit Rahm-Champignons|30||2|schweinefilet 350, kartoffel 500, champignons 250, kochsahne 100, zwiebel 60, oel 10|Kartoffeln kochen. Filet in Medaillons braten, Pilze und Zwiebel anbraten, mit Kochsahne ablöschen und einkochen.
l|Geröstete Kichererbsen-Bowl mit Hummus|25|g|2|kichererbsen 400, couscous 120, gurke 200, tomate 200, hummus 80, salat 80, oel 10|Kichererbsen mit Öl und Paprika knusprig rösten. Couscous quellen lassen. Alles mit Gemüse und Hummus anrichten.
l|Nudelsalat mit Pute und Erbsen|20||2|nudeln 160, putenaufschnitt 150, erbsen 150, paprika 150, joghurt15 150, senf 10, gewuerzgurke 80|Nudeln kochen und abkühlen. Joghurt mit Senf zu einem Dressing rühren, alles vermengen und durchziehen lassen.
l|Teriyaki-Lachs mit Reis|25||2|lachs 300, reis 150, brokkoli 300, sojasauce 40, honig 15, sesam 8|Sojasauce mit Honig verrühren. Lachs braten, mit der Soße glasieren. Mit Reis und Brokkoli servieren, mit Sesam bestreuen.
l|Linsen-Bolognese mit Vollkornnudeln|35|g|3|linsenrot 150, vknudeln 270, passata 700, moehre 150, zwiebel 100, sellerie 100, oel 15|Gemüse fein würfeln und anbraten, Linsen und Tomaten dazugeben und 20 Min. köcheln. Mit den Nudeln servieren.
l|Hähnchen-Caesar-Salat|20||1|haehnchen 150, salat 150, parmesan 15, toast 30, joghurt15 50, senf 5, zitrone 10|Hähnchen braten, Toast würfeln und rösten. Joghurt mit Senf, Zitrone und Parmesan zu Dressing rühren und alles vermengen.
l|Ofenkartoffel mit Kräuterquark|45|v|1|kartoffel 400, magerquark 200, kraeuter 10, oel 5, gurke 100|Kartoffeln halbieren, mit Öl bestreichen und bei 200 °C 40 Min. backen. Quark mit Kräutern würzen und mit Gurke servieren.
l|Bratkartoffeln mit Spiegelei und Salat|25|v|1|kartoffel 350, ei 120, zwiebel 50, oel 10, salat 80|Gekochte Kartoffeln in Scheiben mit Zwiebel knusprig braten. Spiegeleier braten und mit Salat servieren.
l|Hühnersuppe mit Nudeln|45||4|haehnchen 500, nudeln 150, moehre 300, sellerie 150, lauch 200, bruehe 1500|Hähnchen in Brühe 25 Min. garen, herausnehmen und zerpflücken. Gemüse und Nudeln in der Brühe garen, Fleisch zurückgeben.
l|Fischcurry mit Kokos|25||2|kabeljau 400, kokosmilchlight 400, paprika 200, spinat 100, currypaste 30, reis 150|Currypaste anrösten, Kokosmilch und Paprika dazugeben. Fisch in Stücken 5 Min. darin garziehen lassen, Spinat unterheben. Mit Reis servieren.
l|Gemüse-Risotto mit Parmesan|35|v|2|reis 160, zucchini 200, champignons 200, erbsen 100, bruehe 700, parmesan 40, zwiebel 60, oel 10|Zwiebel und Reis anschwitzen, nach und nach Brühe angießen und rühren. Gemüse nach 10 Min. dazugeben. Zum Schluss Parmesan unterrühren.
l|Rindfleisch-Brokkoli-Pfanne|20||2|rindsteak 350, brokkoli 400, reis 150, sojasauce 40, knoblauch 5, ingwer 10, oel 10|Rindfleisch in dünnen Streifen scharf anbraten. Brokkoli, Knoblauch und Ingwer dazugeben, mit Sojasauce ablöschen. Mit Reis servieren.
l|Hähnchen-Gemüse-Spieße mit Couscous|30||2|haehnchen 350, paprika 200, zucchini 200, zwiebel 100, couscous 140, joghurt15 100, oel 10|Hähnchen und Gemüse auf Spieße stecken, würzen und grillen oder braten. Mit Couscous und Joghurt-Dip servieren.
l|Pasta Primavera|20|v|2|nudeln 180, brokkoli 200, erbsen 100, zucchini 150, parmesan 30, kochsahne 80, oel 5|Gemüse kurz mit den Nudeln mitkochen. Abgießen und mit Kochsahne und Parmesan vermengen, mit Zitrone und Pfeffer würzen.
l|Süßkartoffel-Kichererbsen-Curry|30|g|3|skartoffel 500, kichererbsen 400, kokosmilchlight 400, spinat 100, currypaste 30, zwiebel 80, reis 150|Zwiebel mit Currypaste anbraten, Süßkartoffelwürfel, Kichererbsen und Kokosmilch dazugeben und 20 Min. köcheln. Spinat unterheben.
l|Salat Niçoise mit Thunfisch|15||1|thunfisch 120, ei 60, gruenebohnen 100, kartoffel 150, tomate 100, salat 60, oliven 20, oel 5|Kartoffeln, Bohnen und Ei kochen. Mit Salat, Tomaten, Thunfisch und Oliven anrichten, mit Öl und Essig beträufeln.
l|Hähnchen mit Ofenkartoffeln und Kräuterquark|40||1|haehnchen 180, kartoffel 300, magerquark 100, oel 5|Kartoffelspalten mit Öl bei 200 °C 35 Min. backen. Hähnchen würzen und braten. Mit Kräuterquark servieren.
l|Mediterrane Hähnchen-Pfanne|25||2|haehnchen 350, zucchini 200, tomate 200, oliven 40, feta 50, reis 140, oel 10|Hähnchen anbraten, Zucchini und Tomaten mitbraten, mit Oregano würzen. Oliven und Feta darüber und mit Reis servieren.
l|Gemüse-Paella mit Garnelen|35||3|reis 210, garnelen 300, paprika 200, erbsen 150, tomatendose 200, bruehe 600, zwiebel 80, oel 15|Zwiebel und Paprika anbraten, Reis und Paprikapulver dazu. Tomaten und Brühe angießen, 15 Min. köcheln. Garnelen und Erbsen dazugeben und 5 Min. garen.
l|Weißkohl-Hack-Pfanne mit Kartoffeln|30||3|weisskohl 600, rinderhack 400, zwiebel 100, tomatenmark 40, bruehe 200, kartoffel 600|Hack mit Zwiebel anbraten, Kohlstreifen und Tomatenmark dazu, mit Brühe 15 Min. schmoren. Mit Kümmel würzen und mit Kartoffeln servieren.
l|Rote-Bete-Linsen-Salat mit Feta|15|v|2|rotebete 300, linsen 300, feta 80, rucola 60, walnuss 20, oel 10, balsamico 15|Rote Bete würfeln, mit Linsen, Rucola, Feta und Walnüssen mischen und mit Balsamico und Öl anmachen.
l|Leichte Käsenudeln|20|v|2|vknudeln 180, gouda 60, zwiebel 100, magerquark 150, milch15 100, oel 5|Zwiebeln goldbraun braten. Nudeln kochen, mit Quark, Milch und Käse cremig verrühren und mit den Röstzwiebeln servieren.
l|Gyros-Pfanne mit Tzatziki|25||2|pute 350, zwiebel 100, paprika 150, joghurt15 200, gurke 150, knoblauch 5, reis 140, oel 10|Pute mit Gyrosgewürz scharf anbraten, Zwiebeln und Paprika mitbraten. Joghurt mit geriebener Gurke und Knoblauch verrühren. Mit Reis servieren.
l|Minestrone mit Bohnen|35|g|4|kidney 400, nudeln 120, zucchini 200, moehre 200, sellerie 100, tomatendose 400, bruehe 1200, oel 15|Gemüse anbraten, Tomaten und Brühe dazugeben und 15 Min. kochen. Nudeln und Bohnen hinzufügen und weitere 10 Min. garen.
l|Kabeljau in Senfsoße mit Kartoffeln|30||2|kabeljau 400, kartoffel 500, milch15 200, senf 30, mehl 15, butter 10, spinat 200|Butter und Mehl anschwitzen, mit Milch aufkochen, Senf einrühren. Fisch darin 8 Min. garziehen lassen. Mit Kartoffeln und Spinat servieren.
l|Ramen mit Hähnchen und Ei|20||2|nudeln 150, ei 120, haehnchen 200, bruehe 900, sojasauce 30, spinat 100, fruehlingszwiebel 30, champignons 100|Brühe mit Sojasauce und Ingwer aufkochen, Pilze darin garen. Nudeln kochen, Hähnchen braten, Eier wachsweich kochen. Alles in Schalen anrichten.
l|Halloumi-Burger|15|v|1|broetchen 80, halloumi 80, salat 30, tomate 60, joghurt15 30|Halloumi in Scheiben braten. Brötchen rösten und mit Joghurtsoße, Salat, Tomate und Halloumi belegen.
l|Hähnchen-Burger|20||1|vkbroetchen 80, haehnchen 150, salat 30, tomate 60, gurke 30, ketchup 15|Hähnchenbrust flach klopfen, würzen und braten. Mit Salat, Tomate, Gurke und Ketchup ins Brötchen legen.
l|Tofu-Bowl mit Erdnusssoße|25|g|2|tofu 400, reis 140, brokkoli 200, moehre 150, edamame 100, erdnussbutter 30, sojasauce 30, oel 10|Tofu knusprig braten. Erdnussbutter mit Sojasauce und warmem Wasser verrühren. Mit Reis, Gemüse und Edamame anrichten.
l|Kartoffel-Linsen-Eintopf|40|g|4|linsen 800, kartoffel 600, moehre 300, lauch 200, bruehe 1200, oel 15|Gemüse würfeln und anbraten, Brühe dazugeben und 20 Min. kochen. Linsen hinzufügen, erhitzen und mit Essig und Majoran abschmecken.
l|Penne Arrabbiata mit Hähnchen|20||2|nudeln 180, haehnchen 250, passata 400, knoblauch 5, oel 10, parmesan 20|Knoblauch und Chili in Öl anschwitzen, Tomaten dazu und 10 Min. köcheln. Gebratenes Hähnchen und Penne unterheben, mit Parmesan servieren.
l|Ofenlachs mit Gemüse und Quinoa|30||2|lachs 280, quinoa 120, zucchini 200, paprika 200, tomate 150, oel 10, zitrone 15|Gemüse mit Öl auf ein Blech geben, Lachs darauflegen und bei 200 °C 18 Min. garen. Mit Quinoa und Zitrone servieren.
l|Hackbällchen in Tomatensoße|35||3|rinderhack 450, ei 60, hafer 30, passata 600, zwiebel 80, reis 200, oel 10|Hack mit Ei, Haferflocken und Gewürzen verkneten und Bällchen formen. Anbraten, in Tomatensoße 15 Min. köcheln und mit Reis servieren.
l|Thai-Curry mit grünen Bohnen|25||2|haehnchen 300, kokosmilchlight 400, gruenebohnen 200, zucchini 150, currypaste 30, reis 140|Currypaste anrösten, Hähnchen anbraten, mit Kokosmilch ablöschen. Gemüse 8 Min. mitköcheln und mit Reis servieren.
l|Gefüllte Zucchini mit Couscous und Feta|40|v|2|zucchini 600, couscous 100, feta 100, tomate 200, zwiebel 60, oel 10|Zucchini halbieren und aushöhlen. Couscous quellen lassen und mit Fruchtfleisch, Tomaten, Zwiebel und Feta mischen. Füllen und bei 200 °C 25 Min. backen.
l|Taco-Pfanne mit Reis|25||3|rinderhack 400, reis 180, paprika 200, mais 150, kidney 200, passata 300, oel 10|Hack mit Taco-Gewürz anbraten, Paprika, Bohnen, Mais und Tomaten dazugeben. Gekochten Reis unterheben.
l|Spargel mit Kartoffeln und Schinken|30||2|spargel 1000, kartoffel 500, schinken 150, joghurt15 100, senf 10, butter 10|Spargel schälen und 12 Min. in Salzwasser garen. Kartoffeln kochen. Joghurt mit Senf und Kräutern verrühren. Mit Schinken und etwas Butter servieren.
l|Hähnchen-Fajitas|25||2|wrap 260, haehnchen 300, paprika 300, zwiebel 100, salsa 80, saurerahm 60, oel 10|Hähnchen und Gemüse in Streifen mit Fajita-Gewürz braten. Mit Salsa und saurer Sahne in warmen Wraps servieren.
l|Kürbissuppe mit Kichererbsen-Topping|35|g|3|kuerbis 800, kartoffel 200, zwiebel 80, kokosmilchlight 400, bruehe 600, kichererbsen 200, ingwer 10, oel 10|Kürbis, Kartoffel, Zwiebel und Ingwer in Brühe 20 Min. kochen, mit Kokosmilch pürieren. Geröstete Kichererbsen darüberstreuen.
l|Reis mit Lachs-Spinat-Soße|25||2|lachs 250, spinat 300, kochsahne 100, reis 140, zwiebel 50, oel 5|Zwiebel anschwitzen, Spinat zusammenfallen lassen, Kochsahne dazu. Lachswürfel darin 5 Min. garziehen lassen. Mit Reis servieren.
l|Pute mit Brokkoli-Kartoffelpüree|30||2|pute 350, kartoffel 500, brokkoli 300, milch15 100, butter 10, oel 5|Kartoffeln und Brokkoli weich kochen, mit Milch und Butter zu Püree stampfen. Pute in Scheiben braten und dazu servieren.
l|Tomaten-Mozzarella-Pasta|15|v|2|nudeln 180, tomate 400, mozzlight 125, oel 15, knoblauch 5|Tomaten würfeln, mit Knoblauch, Öl, Salz und Basilikum marinieren. Mit heißen Nudeln und Mozzarellawürfeln mischen.
l|Vegane Bolognese mit Räuchertofu|25|g|3|raeuchertofu 400, nudeln 270, passata 700, zwiebel 100, moehre 150, oel 15|Räuchertofu fein zerbröseln und knusprig braten. Zwiebel und Möhre dazu, Tomaten angießen und 15 Min. köcheln. Mit Nudeln servieren.
d|Vollkornbrot mit Hüttenkäse und Tomaten|5|v|1|vkbrot 100, huettenkase 150, tomate 150|Brot mit Hüttenkäse bestreichen, mit Tomatenscheiben belegen, mit Salz, Pfeffer und Schnittlauch würzen.
d|Abendbrot-Platte mit Käse und Gemüse|10|v|1|vkbrot 100, gouda 30, frischkaeselight 30, paprika 100, gurke 100, ei 60|Brot, Käse und ein gekochtes Ei mit Gemüsesticks auf einem Brett anrichten.
d|Griechischer Salat mit Feta|10|v|1|tomate 200, gurke 150, paprika 100, zwiebel 30, feta 60, oliven 20, oel 10, vkbrot 50|Gemüse grob schneiden, mit Oliven und Feta mischen, mit Öl, Oregano, Salz und Pfeffer anmachen. Mit Brot servieren.
d|Thunfisch-Salat mit Ei|10||1|thunfisch 120, salat 100, tomate 100, gurke 100, mais 50, ei 60, joghurt15 40|Salat und Gemüse schneiden, mit Thunfisch, Mais und Ei anrichten. Joghurt mit Senf und Zitrone als Dressing.
d|Champignon-Käse-Omelett|10|v|1|ei 180, champignons 100, gouda 20, oel 5|Pilze anbraten, verquirlte Eier darübergießen, mit Käse bestreuen und zugedeckt stocken lassen.
d|Caprese mit Vollkornbrot|5|v|1|mozzlight 125, tomate 200, pesto 10, vkbrot 60|Tomaten und Mozzarella in Scheiben schneiden, abwechselnd anrichten und mit Pesto beträufeln.
d|Wrap mit Pute und Frischkäse|10||1|wrap 65, putenaufschnitt 80, frischkaeselight 30, salat 30, gurke 50|Wrap mit Frischkäse bestreichen, mit Putenbrust, Salat und Gurke belegen und fest aufrollen.
d|Linsensalat mit Feta|15|v|2|linsen 400, paprika 150, gurke 150, fruehlingszwiebel 30, feta 80, oel 15, balsamico 15|Linsen abspülen, Gemüse würfeln und alles mit Feta, Öl und Balsamico vermengen.
d|Hähnchen-Salat mit Avocado|15||1|haehnchen 130, salat 100, avocado 60, tomate 100, mais 40, oel 5, zitrone 10|Hähnchen braten und in Streifen schneiden. Mit Salat, Avocado, Tomate und Mais anrichten, mit Zitronen-Öl-Dressing beträufeln.
d|Kartoffel mit Kräuterquark und Gurke|30|v|1|kartoffel 350, magerquark 150, joghurt15 50, gurke 80|Kartoffeln kochen. Quark mit Joghurt, Kräutern, Salz und Pfeffer verrühren und mit Gurke servieren.
d|Gemüse-Omelett-Wrap|10|v|1|ei 120, wrap 65, paprika 60, spinat 30, salsa 20|Gemüse anbraten, Eier dazugeben und stocken lassen. Mit Salsa in den Wrap rollen.
d|Tomatensuppe mit Mozzarella|20|v|2|passata 700, zwiebel 60, bruehe 300, mozzlight 125, oel 10, vkbrot 100|Zwiebel anschwitzen, Tomaten und Brühe dazugeben und 10 Min. köcheln. Mit Mozzarellawürfeln und Brot servieren.
d|Rührei mit Schnittlauch und Brot|10|v|1|ei 180, milch15 30, vkbrot 80, butter 5, tomate 80|Eier mit Milch verquirlen, in Butter cremig stocken lassen, mit Schnittlauch bestreuen und mit Brot servieren.
d|Hüttenkäse-Bowl mit Gemüse|5|v|1|huettenkase 200, gurke 100, paprika 100, tomate 100, knaeck 20|Gemüse würfeln, mit Hüttenkäse mischen, würzen und mit Knäckebrot servieren.
d|Lachs-Kartoffel-Gurkensalat|15||1|rauchlachs 80, gurke 200, joghurt15 80, kartoffel 150|Kartoffeln kochen und in Scheiben schneiden. Mit Gurke und Joghurt-Dill-Dressing mischen und mit Lachs servieren.
d|Eiersalat auf Knäckebrot|10|v|1|ei 180, joghurt15 60, senf 5, gewuerzgurke 40, knaeck 30|Eier hart kochen und hacken, mit Joghurt, Senf und Gurkenwürfeln verrühren und auf Knäckebrot geben.
d|Zucchini-Nudeln mit Garnelen|15||1|zucchini 350, garnelen 150, tomate 150, knoblauch 5, oel 10, parmesan 10|Zucchini in Streifen schneiden. Garnelen mit Knoblauch braten, Tomaten und Zucchini 2 Min. mitschwenken. Mit Parmesan servieren.
d|Bohnen-Käse-Quesadillas|15|v|1|wrap 130, kidney 100, mais 40, gouda 30, salsa 40|Bohnen zerdrücken, mit Mais auf einen Wrap streichen, Käse darüber, zweiten Wrap darauf und von beiden Seiten knusprig braten.
d|Flammkuchen aus dem Wrap|15||1|wrap 65, saurerahm 40, schinken 40, zwiebel 40|Wrap mit saurer Sahne bestreichen, mit Schinken und Zwiebelringen belegen und bei 220 °C 8 Min. backen.
d|Pizza-Toast|10||1|toast 80, passata 40, schinken 40, mozzlight 50, paprika 40|Toast mit Tomatensoße bestreichen, mit Schinken, Paprika und Mozzarella belegen und 8 Min. überbacken.
d|Thunfisch-Avocado-Wrap|10||1|wrap 65, thunfisch 80, avocado 40, salat 30, tomate 50, joghurt15 20|Thunfisch mit Joghurt verrühren, mit Avocado, Salat und Tomate in den Wrap rollen.
d|Spinat-Feta-Quiche ohne Boden|40|v|3|ei 300, spinat 300, feta 120, milch15 150, zwiebel 60|Spinat mit Zwiebel andünsten. Eier mit Milch verquirlen, mit Spinat und Feta in eine Form geben und bei 180 °C 30 Min. backen.
d|Leichte Kürbissuppe|30|g|3|kuerbis 800, moehre 200, zwiebel 80, bruehe 800, kokosmilchlight 200, ingwer 10|Gemüse in Brühe 20 Min. weich kochen, mit Kokosmilch pürieren und mit Salz, Pfeffer und Muskat abschmecken.
d|Gemüsesuppe mit Hähnchen|30||3|haehnchen 300, moehre 200, zucchini 200, lauch 150, sellerie 100, bruehe 1200|Hähnchen würfeln und anbraten, Gemüse und Brühe dazugeben und 20 Min. köcheln. Mit Petersilie servieren.
d|Brokkoli-Cremesuppe|25|v|2|brokkoli 500, kartoffel 150, zwiebel 60, bruehe 700, frischkaeselight 60|Gemüse in Brühe 15 Min. kochen, Frischkäse dazugeben und fein pürieren. Mit Muskat abschmecken.
d|Knäckebrot mit Lachs und Frischkäse|5||1|knaeck 40, frischkaeselight 40, rauchlachs 60, gurke 50|Knäckebrot mit Frischkäse bestreichen, mit Lachs und Gurke belegen und mit Dill bestreuen.
d|Schinken-Käse-Brot mit Salat|5||1|vkbrot 100, schinken 50, gouda 25, salat 40, tomate 80|Brot mit Schinken, Käse, Salat und Tomaten belegen.
d|Gebratener Tofu mit Gurkensalat|15|g|1|tofu 200, gurke 200, sojasauce 15, sesam 5, oel 10|Tofu würfeln und knusprig braten, mit Sojasauce ablöschen. Gurke mit Essig und Sesam anmachen.
d|Ofengemüse mit Halloumi|30|v|2|halloumi 200, zucchini 300, paprika 300, zwiebel 100, oel 15|Gemüse mit Öl und Kräutern bei 200 °C 20 Min. backen, Halloumischeiben darauflegen und 8 Min. weiterbacken.
d|Rucola-Salat mit Hähnchen und Parmesan|10||1|haehnchen 130, rucola 60, tomate 150, parmesan 15, balsamico 10, oel 8|Hähnchen braten und aufschneiden. Mit Rucola, Tomaten und Parmesan anrichten, mit Balsamico und Öl beträufeln.
d|Kichererbsen-Salat|10|g|2|kichererbsen 400, gurke 200, tomate 200, zwiebel 50, zitrone 20, oel 15, kraeuter 10|Kichererbsen abspülen, Gemüse würfeln und alles mit Zitrone, Öl und Kräutern vermengen.
d|Skyr-Dip mit Gemüsesticks und Brot|10|v|1|skyr 200, kraeuter 10, moehre 150, paprika 150, gurke 100, vkbrot 50|Skyr mit Kräutern, Salz und Knoblauch verrühren. Gemüse in Sticks schneiden und mit Brot dazu servieren.
d|Kartoffel-Rösti mit Räucherlachs|25||2|kartoffel 500, ei 60, rauchlachs 120, saurerahm 60, oel 15|Kartoffeln reiben, ausdrücken und mit Ei und Salz mischen. Flache Rösti in Öl knusprig braten, mit Lachs und saurer Sahne servieren.
d|Champignon-Rührei|10|v|1|champignons 250, ei 120, zwiebel 40, oel 5, vkbrot 50|Pilze und Zwiebel scharf anbraten, Eier dazugeben und cremig stocken lassen.
d|Putensalat mit Erdbeeren|10||1|pute 130, salat 100, erdbeeren 120, balsamico 10, oel 8, walnuss 10|Pute braten und in Streifen schneiden. Mit Salat, Erdbeeren und Walnüssen anrichten, mit Balsamico und Öl beträufeln.
d|Zucchini-Puffer mit Joghurt-Dip|25|v|2|zucchini 500, ei 120, mehl 50, feta 60, oel 15, joghurt15 150|Zucchini reiben und ausdrücken, mit Ei, Mehl und Feta mischen. Kleine Puffer in Öl braten und mit Kräuter-Joghurt servieren.
d|Warmer Hähnchen-Gemüse-Wrap|15||1|wrap 65, haehnchen 120, paprika 80, zwiebel 30, joghurt15 40, oel 5|Hähnchen und Gemüse in Streifen braten, würzen und mit Joghurt in den Wrap rollen.
d|Ei-Avocado-Sandwich|5|v|1|toast 80, ei 60, avocado 40, salat 20, tomate 50|Toast mit Avocado bestreichen, mit Eischeiben, Salat und Tomate belegen.
d|Tomaten-Rührei mit Feta|10|v|1|ei 180, tomate 150, feta 30, oel 5, vkbrot 50|Tomaten kurz anbraten, verquirlte Eier dazugeben, Feta darüberbröseln und stocken lassen.
d|Quinoa-Gemüse-Salat|20|g|2|quinoa 120, gurke 200, paprika 200, tomate 150, kichererbsen 150, zitrone 20, oel 15|Quinoa kochen und abkühlen lassen. Mit Gemüse, Kichererbsen, Zitrone und Öl vermengen.
d|Sushi-Bowl mit Lachs|20||1|reis 70, rauchlachs 80, gurke 100, avocado 50, edamame 50, sojasauce 15, sesam 5|Reis kochen und mit etwas Reisessig würzen. Mit Lachs, Gurke, Avocado und Edamame anrichten, mit Sojasauce und Sesam servieren.
d|Erbsensuppe mit Schinken|30||3|erbsen 600, kartoffel 300, moehre 150, zwiebel 80, bruehe 1000, schinken 150|Gemüse in Brühe 20 Min. kochen, teilweise pürieren und Schinkenwürfel unterrühren.
d|Spargelsalat mit Ei|15|v|1|spargel 300, ei 120, tomate 80, oel 5, balsamico 10, vkbrot 50|Spargel in Stücken bissfest garen. Mit Eiern, Tomaten und Balsamico-Dressing anrichten.
d|Kohlrabi-Carpaccio mit Schinken|10||1|kohlrabi 250, lachsschinken 50, parmesan 15, rucola 30, oel 5, zitrone 10|Kohlrabi hauchdünn hobeln, mit Zitrone und Öl beträufeln. Mit Schinken, Rucola und Parmesan anrichten.
d|Garnelen-Mango-Salat|10||1|garnelen 150, salat 100, mango 100, avocado 40, zitrone 10, oel 5|Garnelen braten. Mit Salat, Mango und Avocado anrichten und mit Zitrone und Öl beträufeln.
d|Vollkornbrot mit Hummus und Gemüse|5|g|1|vkbrot 100, hummus 60, gurke 80, paprika 80|Brot mit Hummus bestreichen und mit Gurke und Paprika belegen.
d|Gemüse-Frittata|20|v|2|ei 300, zucchini 200, paprika 150, zwiebel 60, parmesan 20, oel 10|Gemüse anbraten, verquirlte Eier mit Parmesan darübergießen und zugedeckt bei kleiner Hitze stocken lassen.
d|Feldsalat mit Apfel, Walnuss und Feta|10|v|1|salat 80, apfel 100, walnuss 15, feta 40, balsamico 10, oel 5|Salat waschen, Apfel in Spalten schneiden. Mit Walnüssen und Feta anrichten und mit Dressing beträufeln.
d|Asia-Gurkensalat mit Hähnchen|15||1|haehnchen 150, gurke 250, sojasauce 15, sesam 5, oel 5|Gurke in Scheiben schneiden, mit Sojasauce, Essig und Sesam marinieren. Hähnchen braten und dazugeben.
d|Tomaten-Bohnen-Salat|10|g|1|weissebohnen 200, tomate 200, zwiebel 30, oel 10, balsamico 10, vkbrot 50|Bohnen abspülen, mit Tomaten und Zwiebel mischen, mit Öl, Balsamico und Kräutern anmachen.
d|Nudelsalat mit Rucola und Mozzarella|20|v|2|nudeln 140, tomate 250, rucola 60, mozzlight 125, pesto 30|Nudeln kochen und abkühlen. Mit Tomaten, Rucola, Mozzarella und Pesto vermengen.
d|Blumenkohl-Pizza|40|v|2|blumenkohl 500, ei 120, mozzlight 125, passata 100, paprika 100, champignons 100, parmesan 20|Blumenkohl fein reiben, ausdrücken und mit Eiern und Parmesan zu einem Boden formen. 15 Min. vorbacken, belegen und weitere 12 Min. backen.
d|Rote-Bete-Suppe mit Schmand|30|v|3|rotebete 500, kartoffel 300, zwiebel 80, bruehe 800, schmand 60|Gemüse in Brühe 20 Min. kochen und pürieren. Mit einem Klecks Schmand servieren.
d|Avocado-Ei-Salat|10|v|1|ei 120, avocado 70, tomate 80, zitrone 5, knaeck 20|Eier hart kochen, mit Avocado und Tomate würfeln und mit Zitrone, Salz und Pfeffer anmachen.
d|Mini-Pizzen mit Thunfisch|15||1|toast 80, passata 40, thunfisch 60, mozzlight 40, zwiebel 20|Toast mit Tomatensoße bestreichen, mit Thunfisch, Zwiebel und Mozzarella belegen und 8 Min. überbacken.
d|Kabeljau mit Ofengemüse|25||1|kabeljau 200, zucchini 150, tomate 150, paprika 100, oel 8, zitrone 10|Gemüse mit Öl auf ein Blech geben, Fisch darauflegen und bei 200 °C 18 Min. garen.
d|Hähnchen-Spinat-Pfanne|15||1|haehnchen 180, spinat 200, tomate 100, frischkaeselight 30, oel 5, knoblauch 3|Hähnchen anbraten, Knoblauch, Tomaten und Spinat dazugeben, Frischkäse unterrühren.
d|Gemüse-Couscous mit Feta|15|v|1|couscous 60, zucchini 150, paprika 100, tomate 100, feta 40, oel 5|Couscous quellen lassen. Gemüse anbraten und mit Couscous und Feta mischen.
d|Bohnen-Mais-Salat mit Thunfisch|10||1|thunfisch 100, kidney 100, mais 60, paprika 80, zwiebel 20, oel 5, balsamico 10|Alles abspülen bzw. würfeln und mit Öl, Balsamico, Salz und Pfeffer vermengen.
d|Gefüllte Champignons|25|v|2|champignons 400, frischkaeselight 100, spinat 100, parmesan 20, vkbrot 80|Stiele herauslösen und hacken, mit Spinat und Frischkäse mischen. In die Pilze füllen, mit Parmesan bestreuen und bei 200 °C 15 Min. backen.
d|Tofu-Wrap mit Erdnusssoße|10|g|1|wrap 65, raeuchertofu 100, moehre 60, gurke 50, salat 30, erdnussbutter 10, sojasauce 5|Erdnussbutter mit Sojasauce und Wasser verrühren. Tofu und Gemüse in Streifen mit der Soße in den Wrap rollen.
d|Pute mit Tzatziki und Brot|10||1|pute 120, joghurt15 150, gurke 100, knoblauch 3, vkbrot 60|Pute braten. Joghurt mit geriebener Gurke und Knoblauch zu Tzatziki verrühren und mit Brot servieren.
d|Kartoffelsalat mit Joghurt und Ei|25|v|2|kartoffel 500, ei 120, joghurt15 150, gewuerzgurke 80, zwiebel 40, senf 10|Kartoffeln kochen und schneiden. Joghurt mit Senf und Gurkenwasser verrühren, mit Eiern, Gurken und Zwiebel untermischen.
d|Hähnchen-Salatwraps (Low Carb)|10||1|haehnchen 150, salat 80, paprika 60, joghurt15 40, mais 30|Hähnchen braten und schneiden. Mit Paprika, Mais und Joghurt in große Salatblätter wickeln.
d|Taco-Salat mit Hack|15||1|rinderhack 120, salat 100, tomate 100, mais 40, kidney 50, salsa 30, saurerahm 20|Hack mit Taco-Gewürz krümelig braten. Mit Salat, Tomaten, Mais und Bohnen anrichten, mit Salsa und saurer Sahne toppen.
d|Brokkoli-Salat mit Ei und Mandeln|15|v|1|brokkoli 250, ei 60, mandeln 10, joghurt15 50, zitrone 5|Brokkoli kurz blanchieren. Mit gehacktem Ei, Joghurt-Zitronen-Dressing und gerösteten Mandeln mischen.
d|Sandwich mit Hähnchen und Pesto|5||1|toast 80, haehnchen 100, pesto 10, tomate 60, rucola 15|Toast mit Pesto bestreichen, mit Hähnchen, Tomate und Rucola belegen.
d|Antipasti-Teller mit Brot|10|v|1|paprika 100, zucchini 100, oliven 30, mozzlight 60, oel 5, brot 60, champignons 80|Gemüse in Scheiben grillen oder braten, mit Oliven und Mozzarella anrichten und mit Brot servieren.
d|Gemüsesuppe mit Ei und Nudeln|20|v|2|bruehe 1000, moehre 150, lauch 100, nudeln 60, ei 120|Gemüse in Brühe 10 Min. kochen, Nudeln dazugeben. Verquirlte Eier langsam einrühren, sodass Eierflocken entstehen.
d|Skyr-Kräuter-Kartoffeln|30|v|1|kartoffel 300, skyr 150, gurke 100, kraeuter 10|Kartoffeln kochen. Skyr mit Kräutern, Salz und Knoblauch verrühren und mit Gurke servieren.
s|Apfel mit Erdnussbutter|2|g|1|apfel 150, erdnussbutter 15|Apfel in Spalten schneiden und in Erdnussbutter dippen.
s|Skyr mit Beeren|2|v|1|skyr 150, beeren 80|Skyr mit Beeren in eine Schale geben.
s|Hüttenkäse mit Gurke|3|v|1|huettenkase 150, gurke 100|Gurke würfeln, mit Hüttenkäse mischen, salzen und pfeffern.
s|Zwei gekochte Eier|10|v|1|ei 120|Eier 8–10 Min. kochen, abschrecken und mit Salz genießen.
s|Handvoll Nüsse|1|g|1|nussmix 30|Einfach genießen – eine Handvoll reicht.
s|Protein-Shake mit Milch|2|v|1|whey 30, milch15 250|Proteinpulver mit Milch im Shaker kräftig schütteln.
s|Reiswaffeln mit Frischkäse und Gurke|3|v|1|reiswaffel 25, frischkaeselight 40, gurke 50|Reiswaffeln mit Frischkäse bestreichen und mit Gurke belegen.
s|Gemüsesticks mit Hummus|5|g|1|moehre 100, paprika 100, gurke 80, hummus 50|Gemüse in Sticks schneiden und mit Hummus dippen.
s|Banane|1|g|1|banane 120|Schälen und genießen.
s|Magerquark mit Honig|2|v|1|magerquark 150, honig 10|Quark mit einem Schuss Wasser cremig rühren und mit Honig süßen.
s|Edamame mit Meersalz|5|g|1|edamame 150|Edamame 4 Min. in Salzwasser kochen und mit grobem Salz bestreuen.
s|Geröstete Kichererbsen|30|g|2|kichererbsen 400, oel 10|Kichererbsen trocken tupfen, mit Öl und Paprikapulver mischen und bei 200 °C 25 Min. knusprig rösten.
s|Proteinpudding|1|v|1|proteinpudding 200|Gekühlt genießen.
s|Thunfisch auf Knäckebrot|5||1|knaeck 30, thunfisch 80, joghurt15 20|Thunfisch mit Joghurt verrühren, würzen und auf Knäckebrot geben.
s|Tomate-Mozzarella-Spieße|5|v|1|mozzlight 60, tomate 120|Tomaten und Mozzarella abwechselnd auf Spieße stecken, mit Basilikum und Pfeffer würzen.
s|Putenröllchen mit Frischkäse|5||1|putenaufschnitt 80, frischkaeselight 30, gurke 50|Putenbrust mit Frischkäse bestreichen, mit Gurkenstiften belegen und aufrollen.
s|Dattel-Energiebällchen (2 Stück)|15|g|6|datteln 150, hafer 100, mandeln 60, kakao 15|Alles im Mixer zu einer klebrigen Masse verarbeiten und 12 Bällchen formen. 2 Bällchen = 1 Portion.
s|Selbstgemachte Protein-Riegel|20|v|8|hafer 160, whey 120, erdnussbutter 100, honig 60, milch15 100|Alles verkneten, in eine Form drücken, 1 Std. kühlen und in 8 Riegel schneiden.
s|Griechischer Joghurt mit Walnüssen|2|v|1|griechjoghurt 150, walnuss 10|Joghurt mit gehackten Walnüssen und etwas Zimt bestreuen.
s|Studentenfutter|1|g|1|nussmix 20, rosinen 15|Nüsse und Rosinen mischen.
s|Apfel mit Käsewürfeln|2|v|1|apfel 120, gouda 25|Apfel und Käse würfeln und zusammen genießen.
s|Oliven und Feta|2|v|1|oliven 40, feta 40|Feta würfeln und mit Oliven und Oregano anrichten.
s|Beeren-Bananen-Smoothie|3|v|1|beeren 100, banane 80, joghurt15 150|Alles im Mixer pürieren.
s|Paprika mit Kräuterquark|3|v|1|paprika 150, magerquark 100|Quark mit Kräutern würzen, Paprika in Streifen dazu dippen.
s|Selbstgemachtes Popcorn|5|g|1|popcornmais 30, oel 5|Mais mit Öl in einem Topf mit Deckel erhitzen, bis es aufhört zu poppen. Leicht salzen.
s|Knäckebrot mit Avocado|3|g|1|knaeck 30, avocado 50, tomate 40|Avocado zerdrücken, würzen, auf Knäckebrot streichen und mit Tomaten belegen.
s|Banane mit Erdnussbutter|2|g|1|banane 100, erdnussbutter 10|Banane in Scheiben schneiden und mit Erdnussbutter genießen.
s|Ei mit Gemüsesticks|10|v|1|ei 60, moehre 100, gurke 100|Ei hart kochen und mit Gemüsesticks genießen.
s|Hüttenkäse mit Ananas|2|v|1|huettenkase 150, ananas 100|Ananas würfeln und unter den Hüttenkäse heben.
s|Joghurt mit Leinsamen und Apfel|3|v|1|joghurt15 150, leinsamen 10, apfel 80|Apfel würfeln, mit Joghurt und Leinsamen mischen.
s|Lachsröllchen mit Frischkäse|5||1|rauchlachs 50, frischkaeselight 30, gurke 60|Lachs mit Frischkäse bestreichen, Gurkenstifte darauflegen und aufrollen.
s|Schoko-Protein-Shake|2|v|1|whey 30, milch15 250, kakao 5|Alles im Shaker kräftig schütteln.
s|Kleiner Chia-Pudding|5|v|1|chia 15, milch15 120, beeren 50|Chia mit Milch verrühren, mind. 30 Min. quellen lassen und mit Beeren toppen.
s|Reiswaffeln mit Erdnussbutter|2|g|1|reiswaffel 20, erdnussbutter 15|Reiswaffeln dünn mit Erdnussbutter bestreichen.
s|Obstsalat|5|g|1|apfel 80, orange 80, kiwi 60, weintrauben 60|Obst klein schneiden, mischen und mit etwas Zitrone beträufeln.
s|Skyr-Eis am Stiel (1 Stück)|10|v|4|skyr 400, beeren 200, honig 30|Alles pürieren, in 4 Eisformen füllen und mindestens 4 Std. einfrieren.
s|Zucchini-Chips aus dem Ofen|30|g|1|zucchini 250, oel 5|Zucchini in sehr dünne Scheiben schneiden, mit Öl und Salz mischen und bei 120 °C ca. 25 Min. trocknen.
s|Mini-Pizza auf Reiswaffel|8|v|1|reiswaffel 25, passata 20, mozzlight 30|Reiswaffeln mit Tomatensoße und Mozzarella belegen und kurz überbacken.
s|Thunfisch-Dip mit Gurke|5||1|thunfisch 80, joghurt15 40, gurke 150|Thunfisch mit Joghurt pürieren, würzen und mit Gurkenscheiben dippen.
s|Datteln mit Mandeln|2|g|1|datteln 30, mandeln 15|Datteln entkernen und mit Mandeln füllen.
s|Bananen-Hafer-Kekse (3 Stück)|20|g|5|banane 200, hafer 150, rosinen 40, walnuss 30|Bananen zerdrücken, mit den übrigen Zutaten mischen, 15 Kekse formen und bei 180 °C 15 Min. backen.
s|Erdbeeren mit Skyr-Dip|3|v|1|erdbeeren 200, skyr 100, honig 5|Skyr mit Honig verrühren und Erdbeeren hineindippen.
s|Parmesan-Chips|10|v|2|parmesan 60|Parmesan in kleinen Häufchen auf Backpapier geben und bei 200 °C 5–6 Min. backen.
s|Wassermelone mit Feta|3|v|1|wassermelone 300, feta 30|Melone würfeln, Feta darüberbröseln und mit Minze bestreuen.
s|Kohlrabi-Sticks mit Hummus|5|g|1|kohlrabi 150, hummus 40|Kohlrabi in Sticks schneiden und mit Hummus dippen.
s|Schoko-Quark|2|v|1|magerquark 200, kakao 5, milch15 30|Quark mit Kakao, Milch und etwas Süße cremig rühren.
s|Würziger Räuchertofu-Snack|15|g|1|raeuchertofu 100, sojasauce 5|Tofu würfeln, in einer Pfanne knusprig braten und mit Sojasauce ablöschen.
s|Brot mit Tomate|5|g|1|brot 60, tomate 80, oel 5|Brot rösten, mit einer halbierten Tomate einreiben, salzen und mit Öl beträufeln.
s|Kürbiskerne|1|g|1|kuerbiskerne 25|Pur oder kurz in der Pfanne geröstet genießen.
s|Birne mit Walnüssen|2|g|1|birne 150, walnuss 15|Birne in Spalten schneiden und mit Walnüssen genießen.
s|Mango-Lassi light|3|v|1|joghurt15 150, mango 100, milch15 50|Alles im Mixer pürieren.
s|Gefüllte Eier (2 Hälften)|15|v|2|ei 240, joghurt15 40, senf 5|Eier hart kochen und halbieren. Eigelb mit Joghurt und Senf verrühren und wieder einfüllen. 4 Hälften = 2 Portionen.
s|Hummus-Röllchen|5|g|1|wrap 35, hummus 30, salat 20, gurke 40|Einen halben Wrap mit Hummus bestreichen, mit Salat und Gurke belegen, aufrollen und in Stücke schneiden.
s|Schinken-Gurken-Happen|3||1|schinken 60, gurke 120, frischkaeselight 20|Gurkenscheiben mit Frischkäse und Schinken belegen.
s|Protein-Eiskaffee|3|v|1|milch15 250, whey 20|Kalten Kaffee mit Milch, Proteinpulver und Eiswürfeln mixen.
s|Rohkost mit Joghurt-Dip|5|v|1|moehre 100, kohlrabi 100, paprika 100, joghurt15 100|Gemüse in Sticks schneiden. Joghurt mit Kräutern und Salz würzen und dazu dippen.
s|Apfelmus mit Quark|2|v|1|apfelmus 120, magerquark 100|Apfelmus und Quark verrühren, mit Zimt bestreuen.
s|Sojajoghurt mit Beeren|2|g|1|sojajoghurt 150, beeren 80|Sojajoghurt mit Beeren anrichten.
s|Bananen-Hafer-Smoothie|3|v|1|banane 100, milch15 200, hafer 20|Alles im Mixer pürieren.
s|Knäckebrot mit Hüttenkäse und Tomate|3|v|1|knaeck 30, huettenkase 100, tomate 60|Knäckebrot mit Hüttenkäse bestreichen und mit Tomate belegen.
s|Erdnuss-Protein-Kugeln (2 Stück)|15|v|8|hafer 120, whey 80, erdnussbutter 120, honig 50|Alles verkneten und 16 Kugeln formen. Kühl lagern. 2 Kugeln = 1 Portion.
s|Mini-Frikadellen (3 Stück)|25||4|rinderhack 400, ei 60, hafer 30, zwiebel 60, oel 10|Hack mit Ei, Haferflocken, Zwiebel und Gewürzen verkneten, 12 kleine Frikadellen formen und braten. 3 Stück = 1 Portion.
s|Süßkartoffel-Pommes aus dem Ofen|30|g|2|skartoffel 400, oel 10|Süßkartoffeln in Stifte schneiden, mit Öl und Paprika mischen und bei 220 °C 25 Min. backen.
s|Joghurt mit Granola|2|v|1|joghurt15 150, granola 25|Joghurt mit Granola bestreuen.
s|Kiwi und Mandeln|2|g|1|kiwi 150, mandeln 15|Kiwi halbieren und auslöffeln, dazu Mandeln.
s|Toast mit Frischkäse und Kirschtomaten|3|v|1|toast 40, frischkaeselight 30, tomate 80|Toast mit Frischkäse bestreichen und mit Tomaten belegen.
s|Zartbitterschokolade mit Mandeln|1|g|1|schoko 20, mandeln 10|Zwei Stückchen Schokolade mit ein paar Mandeln genießen.
s|Gefrorene Weintrauben|2|g|1|weintrauben 150|Trauben waschen und mindestens 2 Std. einfrieren – wie Mini-Eis.
s|Garnelen-Cocktail light|5||1|garnelen 100, joghurt15 40, ketchup 10, salat 30|Joghurt mit Ketchup verrühren und mit Garnelen auf Salat anrichten.
s|Orange mit Mandeln|1|g|1|orange 180, mandeln 10|Orange schälen und mit Mandeln genießen.
n|Skyr-Mousse mit Himbeeren|10|v|2|skyr 400, himbeeren 200, honig 20|Skyr mit Honig cremig aufschlagen, Himbeeren zur Hälfte pürieren und schichtweise ins Glas geben.
n|Schoko-Proteinpudding|10|v|2|milch15 500, puddingpulver 37, whey 30, kakao 10|Pudding mit Milch und Kakao nach Packung kochen, etwas abkühlen lassen und Proteinpulver einrühren.
n|Bratapfel mit Haferflocken-Füllung|30|v|2|apfel 400, hafer 30, walnuss 15, honig 15, rosinen 15, joghurt15 100|Äpfel entkernen, mit Haferflocken, Nüssen, Rosinen, Honig und Zimt füllen und bei 180 °C 25 Min. backen. Mit Joghurt servieren.
n|Orangen-Quarkspeise|5|v|2|magerquark 500, orange 200, milch15 50, honig 25|Quark mit Milch und Honig cremig rühren, Orangenfilets unterheben.
n|Tiramisu light|20|v|4|magerquark 500, mascarpone 100, loeffelbiskuit 100, zucker 30, kakao 10|Quark, Mascarpone und Zucker verrühren. Löffelbiskuits in Kaffee tränken und abwechselnd mit der Creme schichten. Mit Kakao bestäuben und kalt stellen.
n|Erdbeer-Joghurt-Eis|10|v|3|erdbeeren 400, griechjoghurt 200, honig 30|Gefrorene Erdbeeren mit Joghurt und Honig im Mixer zu Softeis pürieren und sofort genießen.
n|Bananen-Nicecream|5|g|1|banane 150, sojadrink 30, kakao 5|Gefrorene Bananenstücke mit Sojadrink und Kakao cremig pürieren.
n|Grießpudding mit Beeren|15|v|2|griess 60, milch15 500, zucker 20, beeren 200|Milch mit Zucker aufkochen, Grieß einrühren und 5 Min. quellen lassen. Mit warmen Beeren servieren.
n|Panna Cotta light mit Mango|20|v|4|milch15 400, sahne 100, zucker 30, mango 300|Milch, Sahne und Zucker mit Vanille erhitzen, eingeweichte Gelatine (3 Blatt) auflösen. In Gläser füllen, 4 Std. kühlen und mit Mangopüree servieren.
n|Schoko-Avocado-Mousse|10|g|2|avocado 150, banane 100, kakao 20, ahornsirup 20, sojadrink 50|Alles im Mixer zu einer glatten Creme pürieren und 30 Min. kühlen.
n|Apfel-Crumble|35|v|4|apfel 600, hafer 100, butter 40, zucker 40, mehl 40|Äpfel würfeln und in eine Form geben. Hafer, Mehl, Zucker und Butter zu Streuseln kneten, darüber verteilen und bei 180 °C 25 Min. backen.
n|Protein-Käsekuchen ohne Boden (Stück)|60|v|8|magerquark 750, ei 180, puddingpulver 37, zucker 80, milch15 100, zitrone 20|Alles glatt rühren, in eine Springform füllen und bei 170 °C 50 Min. backen. Im Ofen abkühlen lassen.
n|Beerengrütze mit Joghurt|15|v|4|beeren 500, kirschen 200, zucker 40, puddingpulver 20, joghurt15 300|Früchte mit Zucker aufkochen, mit angerührter Stärke binden und abkühlen lassen. Mit Joghurt servieren.
n|Schokoladen-Erdbeeren|10|g|2|erdbeeren 300, schoko 40|Schokolade schmelzen, Erdbeeren eintauchen und auf Backpapier fest werden lassen.
n|Vanille-Quark mit Pfirsich|5|v|1|magerquark 150, pfirsich 150, honig 8|Quark mit Vanille und Honig cremig rühren, Pfirsichwürfel darauf verteilen.
n|Gebackene Banane mit Joghurt|15|v|1|banane 120, joghurt15 100, honig 5, walnuss 5|Banane längs halbieren, mit Zimt bestreuen und in der Pfanne karamellisieren. Mit Joghurt, Honig und Nüssen servieren.
n|Kaiserschmarrn light|20|v|2|mehl 80, ei 180, milch15 200, zucker 15, rosinen 20, apfelmus 150, butter 10|Eigelb, Mehl und Milch verrühren, Eischnee unterheben. In Butter backen, mit Rosinen zerreißen und karamellisieren. Mit Apfelmus servieren.
n|Mango-Kokos-Chia-Pudding|5|g|2|chia 50, kokosmilchlight 300, mango 200, ahornsirup 15|Chia mit Kokosmilch und Ahornsirup verrühren und über Nacht quellen lassen. Mit Mangopüree schichten.
n|Zitronen-Skyr-Creme|5|v|1|skyr 200, zitrone 15, honig 10, loeffelbiskuit 15|Skyr mit Zitrone und Honig verrühren und mit zerbröselten Löffelbiskuits bestreuen.
n|Schoko-Bananen-Muffins (Stück)|30|v|8|banane 250, hafer 150, ei 120, kakao 25, schoko 40, honig 40|Bananen zerdrücken, mit allen Zutaten und 1 TL Backpulver verrühren, in 8 Förmchen füllen und bei 180 °C 20 Min. backen.
n|Erdbeer-Tiramisu|20|v|4|magerquark 400, skyr 200, loeffelbiskuit 100, erdbeeren 400, zucker 30|Quark, Skyr und Zucker verrühren. Löffelbiskuits mit Erdbeerpüree tränken und mit Creme und Erdbeeren schichten. Kalt stellen.
n|Vanilleeis mit heißen Himbeeren|5|v|1|vanilleeis 75, himbeeren 100|Himbeeren kurz erhitzen und über eine Kugel Eis geben.
n|Apfelpfannkuchen|20|v|2|mehl 80, ei 120, milch15 200, apfel 200, zucker 10, oel 10|Teig aus Mehl, Eiern und Milch rühren. Apfelscheiben in die Pfanne legen, Teig darübergießen und goldbraun backen. Mit Zimtzucker bestreuen.
n|Bananen-Split light|5|v|1|banane 120, vanilleeis 50, skyr 50, schoko 10|Banane längs halbieren, mit Eis und Skyr anrichten und mit geraspelter Schokolade bestreuen.
n|Kokos-Milchreis mit Mango|30|g|3|reis 120, kokosmilchlight 400, sojadrink 300, zucker 25, mango 250|Reis mit Kokosmilch, Sojadrink und Zucker 25 Min. sanft köcheln. Mit Mangowürfeln servieren.
n|Protein-Brownies (Stück)|30|v|9|hafer 100, whey 60, kakao 30, banane 200, ei 120, magerquark 200, schoko 40, honig 40|Alles außer Schokolade mixen, gehackte Schokolade unterheben und in einer kleinen Form bei 180 °C 20 Min. backen. In 9 Stücke schneiden.
n|Beeren-Crumble|35|v|4|beeren 600, hafer 80, mandeln 30, butter 30, zucker 30|Beeren in eine Form geben. Hafer, gehackte Mandeln, Butter und Zucker zu Streuseln verkneten, darüber streuen und bei 180 °C 25 Min. backen.
n|Mascarpone-Quark-Creme mit Beeren|10|v|4|mascarpone 125, magerquark 375, beeren 300, zucker 30|Mascarpone, Quark und Zucker cremig rühren und mit Beeren schichten.
n|Schoko-Quark-Creme|5|v|1|magerquark 200, kakao 8, milch15 30, honig 10|Alle Zutaten cremig rühren und kühl genießen.
n|Birne Helene light|15|v|2|birne 300, schoko 30, vanilleeis 100|Birnen schälen, halbieren und kurz dünsten. Mit Eis und geschmolzener Schokolade servieren.
n|Gefrorene Joghurt-Beeren-Tafel|10|v|4|griechjoghurt 400, beeren 150, honig 20, mandeln 20|Joghurt mit Honig auf Backpapier streichen, Beeren und Mandeln darauf verteilen, 3 Std. einfrieren und in Stücke brechen.
n|Espresso-Protein-Mousse|10|v|2|skyr 300, whey 30, kakao 5, honig 10|Skyr mit einem abgekühlten Espresso, Proteinpulver und Honig aufschlagen, mit Kakao bestäuben.
n|Ofen-Pfirsiche mit Skyr|20|v|2|pfirsich 300, skyr 200, mandeln 20, honig 15|Pfirsiche halbieren, mit Honig beträufeln und bei 200 °C 15 Min. backen. Mit Skyr und Mandeln servieren.
n|Schwarzwälder Becher|10|v|2|magerquark 250, kirschen 200, kakao 10, schoko 15, sahne 40, zucker 15|Quark mit Kakao und Zucker verrühren, Sahne steif schlagen. Mit Kirschen schichten und Schokoraspeln darüberstreuen.
n|Grießflammeri mit Kirschen|20|v|4|griess 80, milch15 700, zucker 40, ei 60, kirschen 400|Milch mit Zucker aufkochen, Grieß einrühren, Eigelb unterziehen und Eischnee unterheben. In Förmchen kühlen und mit Kirschen servieren.
n|Bananen-Schoko-Pancakes|15|v|1|banane 100, ei 60, hafer 30, schoko 10|Banane, Ei und Haferflocken pürieren, kleine Pancakes ausbacken und mit geraspelter Schokolade bestreuen.
n|Kokos-Joghurt mit Ananas|3|v|1|joghurt15 150, ananas 120, kokosraspeln 8|Joghurt mit Ananasstücken und Kokosraspeln anrichten.
n|Veganer Schokopudding|10|g|2|sojadrink 500, puddingpulver 37, kakao 10, zucker 30|Pudding mit Sojadrink, Kakao und Zucker nach Packung kochen und abkühlen lassen.
n|Vanillepudding mit Beeren|10|v|2|milch15 500, puddingpulver 37, zucker 30, beeren 200|Pudding nach Packung kochen, in Schälchen füllen und mit Beeren servieren.
n|Mini-Käsekuchen im Glas|10|v|2|magerquark 250, frischkaeselight 100, loeffelbiskuit 30, honig 25, beeren 100|Löffelbiskuits zerbröseln und ins Glas geben. Quark, Frischkäse und Honig verrühren, daraufschichten und mit Beeren toppen.
n|Dattel-Schoko-Trüffel (2 Stück)|20|g|6|datteln 150, mandeln 80, kakao 20, kokosraspeln 20|Datteln, Mandeln und Kakao mixen, 12 Kugeln formen und in Kokos wälzen. 2 Stück = 1 Portion.
n|Apfel-Zimt-Muffins (Stück)|30|v|8|mehl 150, apfel 250, ei 120, joghurt15 150, zucker 60, oel 40|Eier, Joghurt, Zucker und Öl verrühren, Mehl mit Backpulver und Zimt unterheben, Apfelwürfel dazu. In 8 Förmchen bei 180 °C 25 Min. backen.
n|Himbeer-Joghurt-Creme mit Crunch|10|v|2|griechjoghurt 200, skyr 200, himbeeren 200, granola 40, honig 15|Joghurt, Skyr und Honig verrühren, mit Himbeeren schichten und mit Granola bestreuen.
n|Mango-Sorbet|5|g|2|mango 400, zitrone 20, ahornsirup 20|Gefrorene Mango mit Zitrone und Ahornsirup cremig pürieren und sofort servieren.
n|Erdnuss-Bananen-Eis|5|g|2|banane 300, erdnussbutter 30, kakao 5|Gefrorene Bananen mit Erdnussbutter und Kakao cremig mixen.
n|Schoko-Proteineis|5|v|1|magerquark 150, banane 100, kakao 8, whey 15|Gefrorene Banane mit Quark, Kakao und Proteinpulver cremig mixen.
n|Kirsch-Clafoutis|40|v|4|kirschen 500, ei 180, milch15 300, mehl 60, zucker 50|Kirschen in eine Form geben. Eier, Milch, Mehl und Zucker verrühren, darübergießen und bei 180 °C 35 Min. backen.
n|Joghurt-Waffeln|20|v|4|mehl 200, ei 120, joghurt15 200, milch15 100, zucker 30, oel 30|Alle Zutaten mit 1 TL Backpulver zu einem Teig verrühren und im Waffeleisen goldbraun backen.
n|Crêpes mit Beeren|20|v|3|mehl 120, ei 120, milch15 300, beeren 300, zucker 15, oel 10|Dünnen Teig rühren, Crêpes in wenig Öl ausbacken und mit Beeren füllen.
n|Bananenbrot (Scheibe)|60|v|10|banane 400, mehl 200, ei 120, joghurt15 100, honig 60, walnuss 50, oel 40|Bananen zerdrücken, mit allen Zutaten und 2 TL Backpulver verrühren, in eine Kastenform füllen und bei 175 °C 50 Min. backen.
n|Karottenkuchen light (Stück)|60|v|12|moehre 300, mehl 200, ei 180, joghurt15 150, zucker 100, walnuss 60, oel 50, frischkaeselight 150|Teig aus allen Zutaten außer Frischkäse rühren, bei 175 °C 45 Min. backen. Abgekühlt mit gesüßtem Frischkäse bestreichen.
n|Zitronen-Joghurt-Kuchen (Stück)|50|v|12|mehl 250, ei 180, joghurt15 250, zucker 120, oel 60, zitrone 40|Alle Zutaten mit Backpulver und Zitronenabrieb verrühren, in eine Form füllen und bei 175 °C 40 Min. backen.
n|Heidelbeer-Quark-Auflauf|40|v|4|magerquark 500, ei 120, griess 60, heidelbeeren 300, zucker 50, milch15 100|Quark, Eier, Grieß, Zucker und Milch verrühren, Heidelbeeren unterheben und bei 180 °C 35 Min. backen.
n|Schoko-Haferkekse (2 Stück)|25|v|12|hafer 200, mehl 80, butter 80, zucker 70, ei 60, schoko 60|Butter und Zucker cremig rühren, Ei, Hafer, Mehl und gehackte Schokolade unterkneten. 24 Kekse bei 180 °C 12 Min. backen.
n|Apfel-Quark-Strudel aus dem Wrap|25|v|2|wrap 130, apfel 300, magerquark 150, rosinen 20, zucker 15, butter 10|Äpfel raspeln, mit Quark, Rosinen, Zucker und Zimt mischen, auf die Wraps streichen, aufrollen, mit Butter bestreichen und bei 200 °C 15 Min. backen.
n|Melonen-Beeren-Salat|5|g|2|wassermelone 600, heidelbeeren 100, zitrone 10|Melone würfeln, mit Beeren, Zitrone und frischer Minze mischen.
n|Karamell-Banane mit Joghurt|10|v|1|banane 120, ahornsirup 10, butter 5, griechjoghurt 100|Bananenscheiben in Butter und Ahornsirup karamellisieren und auf Joghurt servieren.
n|Schoko-Chia-Pudding|5|v|2|chia 50, milch15 400, kakao 15, ahornsirup 20, himbeeren 100|Chia, Milch, Kakao und Ahornsirup verrühren und über Nacht quellen lassen. Mit Himbeeren servieren.
n|Affogato light|3|v|1|vanilleeis 60|Eine Kugel Vanilleeis mit einem heißen Espresso übergießen.
n|Quarkbällchen aus dem Ofen (3 Stück)|25|v|5|magerquark 250, mehl 150, ei 60, zucker 40, oel 20|Alles mit 1 TL Backpulver verkneten, 15 Bällchen formen und bei 180 °C 18 Min. backen. In Zimtzucker wälzen.
n|Erdbeer-Kompott mit Vanille-Skyr|10|v|2|erdbeeren 400, zucker 20, skyr 300|Erdbeeren mit Zucker kurz aufkochen und abkühlen lassen. Skyr mit Vanille verrühren und mit dem Kompott servieren.
n|Kokos-Quark-Bällchen (2 Stück)|15|v|8|kokosraspeln 100, magerquark 150, honig 40, mandeln 40|Alles verkneten, 16 Kugeln formen und kühl stellen. 2 Stück = 1 Portion.
n|Mousse au Chocolat light|15|v|4|schoko 100, magerquark 250, eiklar 120, zucker 20|Schokolade schmelzen und mit Quark verrühren. Eiklar mit Zucker steif schlagen und unterheben. Mindestens 2 Std. kühlen.
n|Apfel-Hafer-Auflauf|35|v|4|apfel 400, hafer 160, milch15 400, ei 120, honig 40, rosinen 30|Haferflocken mit Milch, Eiern, Honig und Zimt verrühren, Apfelwürfel und Rosinen unterheben und bei 180 °C 30 Min. backen.
n|Joghurt-Beeren-Becher mit Löffelbiskuit|10|v|2|joghurt15 300, beeren 250, loeffelbiskuit 40, honig 15|Joghurt mit Honig verrühren und abwechselnd mit Beeren und Löffelbiskuits schichten.
n|Schoko-Bananen-Shake|3|v|1|milch15 250, banane 100, kakao 8, whey 15|Alles im Mixer cremig pürieren.
n|Gegrillte Ananas mit Kokos-Joghurt|10|v|2|ananas 400, joghurt15 200, kokosraspeln 15, honig 10|Ananasscheiben in der Grillpfanne bräunen. Joghurt mit Kokos und Honig verrühren und dazu servieren.
n|Zimt-Apfel-Quark|5|v|1|magerquark 200, apfel 80, honig 10, walnuss 8|Quark mit Zimt und Honig verrühren, Apfelwürfel und Walnüsse darüber geben.
n|Dunkle Schokolade mit Himbeeren|2|g|1|schoko 20, himbeeren 100|Himbeeren mit zwei Stückchen dunkler Schokolade genießen.
n|Schoko-Tassenkuchen|5|v|1|mehl 30, kakao 10, ei 60, milch15 40, zucker 15, oel 5, schoko 10|Alles in einer großen Tasse verrühren und 70–90 Sekunden in der Mikrowelle garen.
`;

const RECIPE_CATS = {
  b: { name: 'Frühstück', icon: '🍳', meal: 'breakfast', typ: 450 },
  l: { name: 'Mittagessen', icon: '🍝', meal: 'lunch', typ: 600 },
  d: { name: 'Abendbrot', icon: '🥪', meal: 'dinner', typ: 500 },
  s: { name: 'Snacks', icon: '🍎', meal: 'snack', typ: 200 },
  n: { name: 'Nachtisch', icon: '🍨', meal: 'snack', typ: 250 }
};

let _recipes = null;
/** Alle Rezeptideen mit berechneten Nährwerten */
function allRecipes() {
  if (_recipes) return _recipes;
  _recipes = RECIPE_DATA.trim().split('\n').map((line, i) => {
    const [cat, name, minutes, tags, servings, ingStr, steps] = line.split('|');
    const ingredients = ingStr.split(',').map((s) => {
      const [id, g] = s.trim().split(/\s+/);
      const d = ING[id];
      if (!d) throw new Error('Unbekannte Zutat: ' + id + ' in ' + name);
      return { id, name: d[0], grams: +g, kcal: d[1], protein: d[2], carbs: d[3], fat: d[4] };
    });
    const n = +servings || 1;
    const tot = ingredients.reduce((a, x) => {
      const f = x.grams / 100;
      a.kcal += x.kcal * f; a.protein += x.protein * f; a.carbs += x.carbs * f; a.fat += x.fat * f; a.g += x.grams; return a;
    }, { kcal: 0, protein: 0, carbs: 0, fat: 0, g: 0 });
    const r1 = (v) => Math.round(v * 10) / 10;
    const per = { kcal: Math.round(tot.kcal / n), protein: r1(tot.protein / n), carbs: r1(tot.carbs / n), fat: r1(tot.fat / n) };
    const vegan = tags.includes('g');
    return {
      rid: 'r' + i, cat, name, minutes: +minutes, servings: n, ingredients, steps,
      vegan, veggie: vegan || tags.includes('v'),
      perPortion: per,
      highProtein: per.protein >= 20 || (per.protein * 4) / Math.max(per.kcal, 1) >= 0.3,
      quick: +minutes <= 15,
      // als „Lebensmittel“ (pro 100 g) für das Eintragen
      type: 'recipe', kcal: r1((tot.kcal / tot.g) * 100), protein: r1((tot.protein / tot.g) * 100),
      carbs: r1((tot.carbs / tot.g) * 100), fat: r1((tot.fat / tot.g) * 100),
      portionG: r1(tot.g / n), portionName: 'Portion'
    };
  });
  return _recipes;
}

if (typeof module !== 'undefined') module.exports = { allRecipes, RECIPE_CATS };
