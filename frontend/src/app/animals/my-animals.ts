import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Animal, Animals, photoUrl } from '../core/animals';
import { problem } from '../core/api';

@Component({
  selector: 'app-my-animals',
  imports: [RouterLink],
  template: `
    <header class="page-head">
      <h1>Mes animaux</h1>
      <a class="btn" routerLink="/animaux/nouveau">Ajouter un animal</a>
    </header>
    <section class="page">
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @if (list(); as animals) {
        <ul class="cards">
          @for (a of animals; track a.id) {
            <li>
              @if (a.photos[0]; as photo) { <img class="photo" [src]="photoUrl(a.id, photo)" [alt]="a.nom"> } @else { <img class="photo none" src="paws.svg" alt=""> }
              <h2>{{ a.nom }}</h2>
              <p>{{ a.espece }}{{ a.race ? ', ' + a.race : '' }}</p>
              <p class="actions">
                <a class="link" [routerLink]="['/animaux', a.id]" [attr.aria-label]="'Modifier ' + a.nom">Modifier</a>
                <button class="link" type="button" (click)="remove(a)" [attr.aria-label]="'Supprimer ' + a.nom">Supprimer</button>
              </p>
            </li>
          } @empty { <li class="empty"><p>Aucun animal pour l'instant. Ajoutez le vôtre pour pouvoir publier une annonce.</p></li> }
        </ul>
      } @else if (!error()) { <p role="status">Chargement…</p> }
    </section>
  `,
  styles: `
    h2 { font-size: 30px; margin-top: 14px; overflow-wrap: anywhere; }
    p:first-letter { text-transform: uppercase; }
    .error { margin-bottom: 30px; }
    .empty { grid-column: 1 / -1; font-size: 22px; max-width: 34ch; }
    .actions { gap: 0 14px; }
    .link { display: inline-flex; align-items: center; }
  `,
})
export class MyAnimals {
  private animals = inject(Animals);
  readonly photoUrl = photoUrl;
  list = signal<Animal[] | undefined>(undefined);
  error = signal('');

  constructor() {
    this.animals.list().subscribe({ next: (l) => this.list.set(l), error: (e) => this.error.set(problem(e)) });
  }

  remove(animal: Animal) {
    if (!confirm(`Supprimer ${animal.nom} et ses photos ? Annulez d'abord ses annonces ouvertes.`)) return;
    this.error.set('');
    this.animals.delete(animal.id).subscribe({
      next: () => this.list.update((l) => l?.filter((a) => a.id !== animal.id)),
      error: (e) => this.error.set(problem(e)),
    });
  }
}
