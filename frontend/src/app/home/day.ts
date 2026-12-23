export const START = 8 * 60;
export const END = 22 * 60;

export interface Moment {
  from: number;
  dog: 'sit' | 'walk' | 'eat' | 'play' | 'sleep';
  cat: 'sit' | 'sleep';
  title: string;
  message: string;
}

export const MOMENTS: Moment[] = [
  { from: 480, dog: 'sit', cat: 'sit', title: 'Vous fermez la porte', message: 'Je suis arrivée. Milo a regardé la porte deux minutes, puis il est venu me voir.' },
  { from: 570, dog: 'walk', cat: 'sit', title: 'Promenade', message: 'On est sur la colline. Il a salué tous les chiens du quartier.' },
  { from: 720, dog: 'eat', cat: 'sit', title: 'Repas', message: 'Gamelle vide. Et il en redemande, évidemment.' },
  { from: 810, dog: 'sleep', cat: 'sleep', title: 'Sieste', message: 'Plus un bruit ici. Les deux dorment.' },
  { from: 990, dog: 'play', cat: 'sit', title: 'Jeu', message: 'Trente lancers de balle. C’est moi qui suis fatiguée.' },
  { from: 1110, dog: 'eat', cat: 'sit', title: 'Dîner', message: 'Repas du soir donné, eau fraîche remplie.' },
  { from: 1200, dog: 'sleep', cat: 'sleep', title: 'Nuit', message: 'Tout va bien, ils dorment. À demain matin.' },
];

export function momentAt(minute: number): Moment {
  return MOMENTS.filter((m) => m.from <= minute).at(-1) ?? MOMENTS[0];
}

export function clock(minute: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(minute / 60))}:${pad(Math.floor(minute % 60))}`;
}

const LIGHT = [
  { at: 480, top: '#9cc0ff', low: '#ffe3cf', sea: '#5f8fe0', wall: '#5a3fc0', beam: 0.22, lamp: 0 },
  { at: 720, top: '#4f9dff', low: '#d3ecff', sea: '#2f7fd6', wall: '#6447cc', beam: 0.3, lamp: 0 },
  { at: 1020, top: '#7db0ff', low: '#ffe2a8', sea: '#4b78cf', wall: '#573bb8', beam: 0.26, lamp: 0 },
  { at: 1140, top: '#6b3fa8', low: '#ff8f6b', sea: '#7a4fa6', wall: '#432c96', beam: 0.12, lamp: 0.5 },
  { at: 1230, top: '#231a5e', low: '#6a3f9c', sea: '#2c226e', wall: '#2a1d66', beam: 0, lamp: 1 },
  { at: 1320, top: '#0d0a2b', low: '#2a2168', sea: '#17123f', wall: '#1b1440', beam: 0, lamp: 0.35 },
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function mixHex(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map((i) => Math.round(mix(channel(a, i), channel(b, i), t))).join(' ')})`;
}

/** Couleurs de la pièce et du ciel à une heure donnée. */
export function lightAt(minute: number) {
  const next = Math.max(1, LIGHT.findIndex((l) => l.at >= minute));
  const a = LIGHT[next - 1];
  const b = LIGHT[next];
  const t = (minute - a.at) / (b.at - a.at);
  return {
    top: mixHex(a.top, b.top, t),
    low: mixHex(a.low, b.low, t),
    sea: mixHex(a.sea, b.sea, t),
    wall: mixHex(a.wall, b.wall, t),
    beam: mix(a.beam, b.beam, t),
    lamp: mix(a.lamp, b.lamp, t),
  };
}
