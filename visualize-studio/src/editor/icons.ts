import {
  ArrowRight, Camera, Check, Coffee, Gift, Globe, Heart, Leaf, Lightbulb, Mail, MapPin, MessageCircle,
  Music, Phone, Rocket, ShoppingBag, Smile, Sparkles, Star, Sun, ThumbsUp, Trophy, Zap, Flame,
  Calendar, Clock, Hash, Moon, Cloud, Flower2, Palette, PenTool, Quote, Crown,
} from 'lucide';
import type { IconNode } from 'lucide';

const ICONS: Record<string, [IconNode, string]> = {
  Herz: [Heart, 'heart'], Stern: [Star, 'star'], Funkeln: [Sparkles, 'sparkles'], Blitz: [Zap, 'zap'],
  Flamme: [Flame, 'flame'], Sonne: [Sun, 'sun'], Mond: [Moon, 'moon'], Wolke: [Cloud, 'cloud'],
  Blatt: [Leaf, 'leaf'], Blume: [Flower2, 'flower'], Kaffee: [Coffee, 'coffee'], Geschenk: [Gift, 'gift'],
  Kamera: [Camera, 'camera'], Musik: [Music, 'music'], Rakete: [Rocket, 'rocket'], Idee: [Lightbulb, 'bulb'],
  Pokal: [Trophy, 'trophy'], Krone: [Crown, 'crown'], Daumen: [ThumbsUp, 'thumbs'], Lächeln: [Smile, 'smile'],
  Haken: [Check, 'check'], Pfeil: [ArrowRight, 'arrow'], Einkauf: [ShoppingBag, 'bag'], Ort: [MapPin, 'pin'],
  Kalender: [Calendar, 'calendar'], Uhr: [Clock, 'clock'], Mail: [Mail, 'mail'], Telefon: [Phone, 'phone'],
  Sprechblase: [MessageCircle, 'message'], Welt: [Globe, 'globe'], Hashtag: [Hash, 'hash'],
  Palette: [Palette, 'palette'], Stift: [PenTool, 'pen'], Zitat: [Quote, 'quote'],
};

function nodeToSvg(node: IconNode, stroke = '#111111') {
  const inner = node
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')} />`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
}

export const ICON_LIST = Object.entries(ICONS).map(([label, [node]]) => ({
  label,
  svg: nodeToSvg(node),
  preview: (color: string) => nodeToSvg(node, color),
}));
