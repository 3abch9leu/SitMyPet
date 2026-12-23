import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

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

@Injectable({ providedIn: 'root' })
export class Announcements {
  private http = inject(HttpClient);

  list() {
    return this.http.get<Announcement[]>(`${API_URL}/announcements`);
  }
}
