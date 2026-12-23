import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Announcements } from '../core/announcements';

const EXAMPLES = [
  { id: -1, dateDebut: '2027-01-04', dateFin: '2027-01-08', prix: 40 },
  { id: -2, dateDebut: '2027-01-15', dateFin: '2027-01-17', prix: 55 },
  { id: -3, dateDebut: '2027-01-22', dateFin: '2027-01-29', prix: 35 },
  { id: -4, dateDebut: '2027-02-06', dateFin: '2027-02-07', prix: 60 },
];

@Component({
  selector: 'app-doors',
  imports: [DatePipe, RouterLink],
  templateUrl: './doors.html',
  styleUrl: './doors.css',
})
export class Doors {
  readonly pets = ['chien', 'chat', 'duo', 'lapin'];
  /** undefined : chargement, null : service injoignable. */
  private real = toSignal(
    inject(Announcements).list().pipe(
      map((list) => list.slice(0, 4)),
      catchError(() => of(null)),
    ),
  );
  isExample = computed(() => this.real() === null);
  doors = computed(() => (this.isExample() ? EXAMPLES : this.real()));
}
