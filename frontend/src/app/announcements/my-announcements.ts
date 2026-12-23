import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Animals } from '../core/animals';
import { Announcement, Announcements } from '../core/announcements';
import { problem } from '../core/api';

@Component({
  selector: 'app-my-announcements',
  imports: [DatePipe, RouterLink],
  template: `
    <header class="page-head">
      <h1>Mes annonces</h1>
      <a class="btn" routerLink="/annonces/nouvelle">Publier une annonce</a>
    </header>
    <section class="page">
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @if (list(); as announcements) {
        <ul>
          @for (a of announcements; track a.id) {
            <li [class.off]="a.statut !== 'OUVERTE'">
              <h2><a [routerLink]="['/annonces', a.id]">{{ names()[a.animalId] ?? 'Animal supprimé ou indisponible' }}</a></h2>
              <p>du {{ a.dateDebut | date: 'dd/MM/yyyy' }} au {{ a.dateFin | date: 'dd/MM/yyyy' }}, {{ a.prix }} DT maximum</p>
              <b>{{ labels[a.statut] }}</b>
              <p class="actions">
                @if (a.statut === 'OUVERTE') {
                  <a class="link" [routerLink]="['/annonces', a.id, 'modifier']">Modifier</a>
                  <button class="link" type="button" (click)="cancel(a)">Annuler l'annonce</button>
                }
              </p>
            </li>
          } @empty { <li class="empty">Aucune annonce pour l'instant.</li> }
        </ul>
      } @else if (!error()) { <p role="status">Chargement…</p> }
    </section>
  `,
  styles: `
    ul { list-style: none; margin: 0; padding: 0; }
    li { display: grid; grid-template-columns: 3fr 4fr 110px 230px; gap: 8px 28px; align-items: center; padding: 24px 0; border-bottom: 2px solid var(--lavender); }
    h2 { font-size: 32px; overflow-wrap: anywhere; }
    h2 a { text-decoration: none; } h2 a:hover { text-decoration: underline 3px var(--sun); }
    b { justify-self: start; padding: 5px 14px; border-radius: 99px; background: var(--sun); }
    .off b { background: var(--lavender); }
    .link { display: inline-flex; align-items: center; }
    .empty { display: block; border: 0; font-size: 22px; }
    @media (max-width: 960px) { li { grid-template-columns: 1fr; } }
  `,
})
export class MyAnnouncements {
  private announcements = inject(Announcements);
  readonly labels = { OUVERTE: 'Ouverte', POURVUE: 'Pourvue', ANNULEE: 'Annulée' };
  list = signal<Announcement[] | undefined>(undefined);
  names = signal<Partial<Record<number, string>>>({});
  error = signal('');

  constructor() {
    forkJoin([this.announcements.mine(), inject(Animals).list().pipe(catchError(() => of([])))]).subscribe({
      next: ([list, animals]) => {
        this.names.set(Object.fromEntries(animals.map((a) => [a.id, a.nom])));
        this.list.set(list);
      },
      error: (e) => this.error.set(problem(e)),
    });
  }

  cancel(announcement: Announcement) {
    if (!confirm('Annuler cette annonce ? Les gardiens ne la verront plus.')) return;
    this.error.set('');
    this.announcements.cancel(announcement.id).subscribe({
      next: () => this.list.update((l) => l?.map((a) => (a.id === announcement.id ? { ...a, statut: 'ANNULEE' } : a))),
      error: (e) => this.error.set(problem(e)),
    });
  }
}
