import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api';

export interface AnimalInput {
  nom: string;
  espece: string;
  race: string | null;
  dateNaissance: string | null;
  poids: number | null;
  description: string | null;
  sexe: string;
  sterilise: boolean;
  vaccine: boolean;
  maladieContagieuse: boolean;
  dossierMedical: boolean;
  etatCritique: boolean;
}

export interface Animal extends AnimalInput {
  id: number;
  ownerId: number;
  photos: number[];
}

export const ESPECES = ['chat', 'chien', 'lapin', 'oiseau', 'poisson', 'souris', 'tortue'];

const URL = `${API_URL}/animals`;

export const photoUrl = (animalId: number, photo: number) => `${URL}/${animalId}/photos/${photo}`;

@Injectable({ providedIn: 'root' })
export class Animals {
  private http = inject(HttpClient);

  /** Mes animaux. */
  list() {
    return this.http.get<Animal[]>(URL);
  }

  get(id: number) {
    return this.http.get<Animal>(`${URL}/${id}`);
  }

  save(animal: AnimalInput, id?: number) {
    return id ? this.http.put<Animal>(`${URL}/${id}`, animal) : this.http.post<Animal>(URL, animal);
  }

  delete(id: number) {
    return this.http.delete<void>(`${URL}/${id}`);
  }

  addPhoto(id: number, photo: Blob) {
    const body = new FormData();
    body.append('photo', photo, 'photo.jpg');
    return this.http.post<Animal>(`${URL}/${id}/photos`, body);
  }

  deletePhoto(id: number, photo: number) {
    return this.http.delete<void>(photoUrl(id, photo));
  }
}

/** Réduit une photo de téléphone avant l'envoi. La redessiner retire aussi le lieu de prise de vue. */
export async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error(`« ${file.name} » n'est pas une photo lisible (JPEG, PNG ou WebP).`);
  });
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((done, fail) =>
    canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('Photo illisible.'))), 'image/jpeg', 0.85),
  );
}
