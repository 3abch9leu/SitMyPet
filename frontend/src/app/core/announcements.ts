import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';

/** Seule adresse connue du frontend : la passerelle. */
export const API_URL = 'http://localhost:8085/api';

export interface Announcement {
  id: number;
  ownerId: number;
  animalId: number;
  dateDebut: string;
  dateFin: string;
  prix: number;
  statut: string;
}

export interface Animal {
  id: number;
  ownerId: number;
  nom: string;
  espece: string;
}

@Injectable({ providedIn: 'root' })
export class Announcements {
  private http = inject(HttpClient);

  list() {
    return this.http.get<Announcement[]>(`${API_URL}/announcements`);
  }

  /** Annonces avec leur animal (null si animal-service ne répond pas). */
  // shortcut: un appel par annonce, à remplacer par une liste d'animaux au-delà de quelques dizaines.
  withAnimals() {
    return this.list().pipe(
      switchMap((list) =>
        list.length
          ? forkJoin(
              list.map((a) =>
                this.http.get<Animal>(`${API_URL}/animals/${a.animalId}`).pipe(
                  catchError(() => of(null)),
                  map((animal) => ({ ...a, animal })),
                ),
              ),
            )
          : of([]),
      ),
    );
  }
}
