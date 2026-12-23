export const START = 8 * 60;
export const END = 22 * 60;

export interface Moment {
  from: number;
  title: string;
  message: string;
  /** Description de la photo pour les lecteurs d'écran. */
  scene: string;
}

export const MOMENTS: Moment[] = [
  { from: 480, title: 'Matin', message: 'Je suis arrivée. Milo a regardé la porte deux minutes, puis il est venu me voir.', scene: 'Un salon le matin, un chien assis sur un tapis et un chat devant la fenêtre, face à la mer' },
  { from: 1020, title: 'Fin de journée', message: 'Repas du soir donné, eau fraîche remplie. Il surveille le coucher du soleil.', scene: 'Le même salon au coucher du soleil, la lampe est allumée' },
  { from: 1200, title: 'Nuit', message: 'Tout va bien, ils dorment. À demain matin.', scene: 'Le même salon la nuit, le chien et le chat dorment' },
];

export function momentAt(minute: number): Moment {
  return MOMENTS.filter((m) => m.from <= minute).at(-1) ?? MOMENTS[0];
}

export function clock(minute: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(minute / 60))}:${pad(Math.floor(minute % 60))}`;
}

/** Passe de 0 à 1 entre deux heures : sert au fondu entre les photos. */
export function fade(minute: number, from: number, to: number): number {
  return Math.min(1, Math.max(0, (minute - from) / (to - from)));
}
