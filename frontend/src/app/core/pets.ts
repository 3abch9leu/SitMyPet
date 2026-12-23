export interface Pet {
  id: number;
  nom: string;
  espece: string;
  dateDebut: string;
  dateFin: string;
  prix: number;
  /** Adresse de la photo du propriétaire, ou nom d'une photo d'illustration du site. */
  photo?: string;
}

export interface Search {
  espece: string;
  from: string;
  to: string;
  max: number;
}

export const MAX_PRICE = 100;

export const PHOTOS: Record<string, string[]> = {
  chien: ['corgi', 'golden', 'bouledogue'],
  chat: ['roux', 'chaton'],
  lapin: ['belier', 'lapin'],
};

export const EXAMPLES: Pet[] = [
  { id: -1, nom: 'Biscuit', espece: 'chien', dateDebut: '2027-01-04', dateFin: '2027-01-08', prix: 40, photo: 'corgi' },
  { id: -2, nom: 'Paprika', espece: 'chat', dateDebut: '2027-01-15', dateFin: '2027-01-17', prix: 55, photo: 'roux' },
  { id: -3, nom: 'Noisette', espece: 'lapin', dateDebut: '2027-01-22', dateFin: '2027-01-29', prix: 35, photo: 'belier' },
  { id: -4, nom: 'Oscar', espece: 'chien', dateDebut: '2027-02-06', dateFin: '2027-02-07', prix: 60, photo: 'golden' },
  { id: -5, nom: 'Plume', espece: 'chat', dateDebut: '2027-02-10', dateFin: '2027-02-14', prix: 45, photo: 'chaton' },
  { id: -6, nom: 'Banane', espece: 'chien', dateDebut: '2027-02-19', dateFin: '2027-02-21', prix: 70, photo: 'bouledogue' },
  { id: -7, nom: 'Gris-Gris', espece: 'lapin', dateDebut: '2027-03-01', dateFin: '2027-03-05', prix: 30, photo: 'lapin' },
];

export const src = (photo: string) => (photo.startsWith('http') ? photo : `photos/${photo}.webp`);

/** Les dates sont en AAAA-MM-JJ : l'ordre alphabétique est l'ordre du calendrier. */
export function search(pets: Pet[], s: Search) {
  return pets.filter(
    (p) =>
      (!s.espece || p.espece === s.espece) &&
      (!s.from || p.dateDebut >= s.from) &&
      (!s.to || p.dateFin <= s.to) &&
      (s.max >= MAX_PRICE || p.prix <= s.max),
  );
}
