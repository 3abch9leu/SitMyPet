import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Animals } from './animals';
import { API_URL } from './api';

export interface Slot {
  heureDebut: string;
  heureFin: string | null;
}

export interface AnnouncementInput {
  animalId: number;
  typeGarde: string;
  adresse: string;
  dateDebut: string;
  dateFin: string;
  visitesParJour: number | null;
  services: string | null;
  remunerationMin: number;
  remunerationMax: number;
  horaires: Slot[];
}

export interface Announcement extends AnnouncementInput {
  id: number;
  ownerId: number;
  /** Prix affiché : le maximum. */
  prix: number;
  statut: 'OUVERTE' | 'POURVUE' | 'ANNULEE';
  /** Zone approximative, null si l'adresse n'a pas été trouvée sur la carte. */
  latitude?: number | null;
  longitude?: number | null;
}

const URL = `${API_URL}/announcements`;

@Injectable({ providedIn: 'root' })
export class Announcements {
  private http = inject(HttpClient);
  private animals = inject(Animals);

  /** Mes annonces, quel que soit leur statut. */
  mine() {
    return this.http.get<Announcement[]>(`${URL}/manage`);
  }

  get(id: number) {
    return this.http.get<Announcement>(`${URL}/${id}`);
  }

  save(announcement: AnnouncementInput, id?: number) {
    return id ? this.http.put<Announcement>(`${URL}/${id}`, announcement) : this.http.post<Announcement>(URL, announcement);
  }

  cancel(id: number) {
    return this.http.delete<void>(`${URL}/${id}`);
  }

  /** Annonces ouvertes avec leur animal (null si animal-service ne répond pas). */
  // shortcut: un appel par annonce, à remplacer par une liste d'animaux au-delà de quelques dizaines.
  withAnimals(params: Record<string, string | number>) {
    return this.http.get<Announcement[]>(URL, { params, observe: 'response' }).pipe(
      switchMap((response) => {
        const list = response.body ?? [];
        const total = Number(response.headers.get('X-Total-Count') ?? list.length);
        const pets = list.map((a) =>
          this.animals.get(a.animalId).pipe(
            catchError(() => of(null)),
            map((animal) => ({ ...a, animal })),
          ),
        );
        return (pets.length ? forkJoin(pets) : of([])).pipe(map((list) => ({ list, total })));
      }),
    );
  }
}
