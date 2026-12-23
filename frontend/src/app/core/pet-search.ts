import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { photoUrl } from './animals';
import { Announcements } from './announcements';
import { EXAMPLES, MAX_PRICE, Pet, PHOTOS, search } from './pets';

/** Recherche partagée par l'accueil et la page Annonces : les choix restent d'une page à l'autre. */
@Injectable({ providedIn: 'root' })
export class PetSearch {
  private announcements = inject(Announcements);

  espece = signal('');
  from = signal('');
  to = signal('');
  max = signal(MAX_PRICE);

  /** undefined : chargement, null : service injoignable. */
  private real = signal<Pet[] | null | undefined>(undefined);
  isExample = computed(() => this.real() === null);
  loading = computed(() => this.real() === undefined);
  pets = computed(() =>
    search(this.real() ?? (this.isExample() ? EXAMPLES : []), { espece: this.espece(), from: this.from(), to: this.to(), max: this.max() }),
  );

  load() {
    this.announcements
      .withAnimals()
      .pipe(
        map((list) =>
          list.map((a, i): Pet => {
            const espece = a.animal?.espece?.toLowerCase() ?? '';
            const examples = PHOTOS[espece];
            const own = a.animal?.photos?.[0];
            return {
              ...a,
              espece,
              nom: a.animal?.nom ?? 'Animal à garder',
              photo: own ? photoUrl(a.animalId, own) : examples?.[i % examples.length],
            };
          }),
        ),
        catchError(() => of(null)),
      )
      .subscribe((pets) => this.real.set(pets));
  }

  reset() {
    this.espece.set('');
    this.from.set('');
    this.to.set('');
    this.max.set(MAX_PRICE);
  }
}
