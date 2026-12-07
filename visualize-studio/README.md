# Visualize Studio

Web-App zum Gestalten von Social-Media-Posts, Postern, Moodboards und Folien: Texte, Bilder, Formen und KI-Werkzeuge auf einer Arbeitsfläche. Die Oberfläche ist komplett auf Deutsch, mit Hell- und Dunkelmodus.

## Starten

Voraussetzung: [Node.js](https://nodejs.org) ab Version 18.

```bash
cd visualize-studio
npm install
npm run dev
```

Dann im Browser die angezeigte Adresse öffnen (meist http://localhost:5173).

Fertige Version bauen: `npm run build`. Das Ergebnis liegt in `dist/` und ist eine statische Website, die man auf jedem Webspace oder auf GitHub Pages ablegen kann. Mit `npm run preview` lässt sie sich vorher lokal ansehen.

## Funktionen

**Arbeitsfläche**
- Formate: Instagram-Post (1080×1080), Story (1080×1920), A4, 16:9-Folie oder eigene Größe
- Zoom (auch mit Strg + Mausrad), Raster und Hilfslinien, an denen Elemente einrasten
- Verschieben, Skalieren, Drehen (rastet bei 0°/45°/90° ein), Ebenen umsortieren, sperren und ausblenden
- Rückgängig/Wiederherstellen (Strg+Z / Strg+Y), Kopieren, Einfügen, Duplizieren, Pfeiltasten

**Text**
- Google Fonts mit Suche, Kategorien und Live-Vorschau
- Größe, Stärke, Zeilen- und Zeichenabstand, Ausrichtung, Großbuchstaben
- Schatten, Kontur (auch hohl), Farbverlauf, Text auf Kurve, Fläche oder Markierung hinter dem Text
- 8 passende Kombinationen aus Überschrift und Untertitel
- Kontrastprüfung nach WCAG direkt beim Text

**Bilder**
- Hochladen per Klick, Drag & Drop oder Einfügen aus der Zwischenablage (JPG, PNG, WebP, SVG)
- Zuschneiden, Spiegeln, Ecken abrunden, Masken (Kreis, Blob, Bogen, Sechseck), Rahmen
- Filter: Helligkeit, Kontrast, Sättigung, Unschärfe, Schwarzweiß, Duotone und Filter-Vorlagen
- Bild als Hintergrund mit Farb-Overlay und einstellbarer Transparenz

**KI-Werkzeuge**
- Text zu Bild (OpenAI oder Stability AI)
- Hintergrund entfernen (remove.bg)
- Farbpalette aus einem Bild auslesen und auf das Design anwenden (läuft lokal, ohne Schlüssel)
- Drei Layout-Vorschläge aus Text und Bild (lokal ohne Schlüssel, mit Claude individueller)

**Design-Hilfen**
- Paletten-Generator (harmonisch, komplementär, monochrom, triadisch) und fertige Paletten
- Formen, Linien, Pfeile und 34 Symbole
- 7 Startvorlagen, die sich an jedes Format anpassen

**Export & Speichern**
- PNG, JPG, PDF und SVG, in 0,5- bis 3-facher Größe, PNG/SVG auch mit transparentem Hintergrund
- Projekte werden automatisch im Browser gespeichert (IndexedDB)
- Eigene Designs als Vorlage speichern

## KI-Schlüssel einrichten

Die Schlüssel gehören in `src/visualize.config.ts`. Dort wählst du auch den Anbieter. Alternativ kannst du sie in der App unter **KI → Einstellungen** eintragen. Dann bleiben sie nur in deinem Browser gespeichert.

| Funktion | Anbieter | Schlüssel bekommst du bei |
|---|---|---|
| Text zu Bild | OpenAI oder Stability AI | platform.openai.com / platform.stability.ai |
| Hintergrund entfernen | remove.bg | remove.bg/api |
| Layout-Vorschläge | lokal oder Claude | console.anthropic.com |
| Komplette Schriftliste (optional) | Google Fonts | Google Cloud Console |

**Wichtig:** Alles in `visualize.config.ts` landet im ausgelieferten JavaScript und ist damit für jeden Besucher sichtbar. Das ist für die eigene, lokale Nutzung in Ordnung. Für eine öffentliche Website solltest du die Anfragen über einen eigenen kleinen Server leiten, der die Schlüssel hält. Dafür hat jeder Dienst in der Konfiguration das Feld `baseUrl`.

Einen weiteren Anbieter ergänzt du in `src/ai/providers.ts`: Jede Funktion (`textToImage`, `removeBackground`, `suggestLayouts`) hat einen Zweig pro Anbieter.

## Aufbau

```
src/
  visualize.config.ts      KI-Anbieter und Schlüssel
  editor/Editor.ts         Kern: Arbeitsfläche, Historie, Elemente, Effekte
  editor/snapping.ts       Hilfslinien und Einrasten
  editor/spec.ts           Vorlagen, Text-Kombinationen, Layout-Beschreibungen
  editor/export.ts         PNG, JPG, PDF, SVG
  editor/storage.ts        Speichern in IndexedDB
  ai/providers.ts          austauschbare KI-Anbindungen
  components/              Oberfläche (React + Tailwind)
```

Technik: React 18, TypeScript, Tailwind CSS 4, Fabric.js 6, Vite.
