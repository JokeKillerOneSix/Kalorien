/**
 * Visualize Studio – Konfiguration
 * ================================
 * Hier trägst du die API-Schlüssel für die KI-Funktionen ein.
 * Ohne Schlüssel läuft die App trotzdem; KI-Funktionen, die einen Dienst
 * brauchen, zeigen dann einen Hinweis. Farbpalette-Auslesen und die
 * lokalen Layout-Vorschläge funktionieren immer, auch ohne Schlüssel.
 *
 * Schlüssel lassen sich auch in der App unter KI → Einstellungen setzen.
 * Sie werden dann nur im Browser (LocalStorage) gespeichert und
 * überschreiben die Werte aus dieser Datei.
 *
 * WICHTIG: Alles in dieser Datei landet im ausgelieferten JavaScript.
 * Für eine öffentlich erreichbare Version solltest du die Anfragen über
 * einen eigenen Server (Proxy) leiten und dort die Schlüssel halten.
 * Dafür gibt es bei jedem Dienst das Feld `baseUrl`.
 */

export type ImageProvider = 'openai' | 'stability' | 'none';
export type BackgroundProvider = 'removebg' | 'none';
export type LayoutProvider = 'anthropic' | 'local';

export interface VisualizeConfig {
  imageGeneration: {
    provider: ImageProvider;
    apiKey: string;
    /** OpenAI: z. B. "gpt-image-1"; Stability: "core" oder "ultra" */
    model: string;
    baseUrl: string;
  };
  backgroundRemoval: {
    provider: BackgroundProvider;
    apiKey: string;
    baseUrl: string;
  };
  layoutSuggestions: {
    /** "local" braucht keinen Schlüssel, "anthropic" nutzt Claude */
    provider: LayoutProvider;
    apiKey: string;
    model: string;
    baseUrl: string;
  };
  googleFonts: {
    /** Optional: lädt die komplette Google-Fonts-Liste statt der Auswahl */
    apiKey: string;
  };
}

const config: VisualizeConfig = {
  imageGeneration: {
    provider: 'openai',
    apiKey: '',
    model: 'gpt-image-1',
    baseUrl: 'https://api.openai.com/v1',
  },
  backgroundRemoval: {
    provider: 'removebg',
    apiKey: '',
    baseUrl: 'https://api.remove.bg/v1.0',
  },
  layoutSuggestions: {
    provider: 'local',
    apiKey: '',
    model: 'claude-sonnet-5-5',
    baseUrl: 'https://api.anthropic.com/v1',
  },
  googleFonts: {
    apiKey: '',
  },
};

export default config;
