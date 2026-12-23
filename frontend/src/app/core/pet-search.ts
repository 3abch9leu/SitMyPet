import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, of, Subscription } from 'rxjs';
import { photoUrl } from './animals';
import { Announcements } from './announcements';
import { EXAMPLES, MAX_PRICE, Pet, PHOTOS, search } from './pets';

const PAGE = 12;

/** Recherche partagée par l'accueil et la page Annonces : les choix restent d'une page à l'autre.
 *  C'est l'API qui filtre ; les exemples (service arrêté) sont filtrés ici. */
@Injectable({ providedIn: 'root' })
export class PetSearch {
  private announcements = inject(Announcements);

  espece = signal('');
  from = signal('');
  to = signal('');
  max = signal(MAX_PRICE);
  ville = signal('');
  tri = signal('date');
  // shortcut: « Voir plus » agrandit la page, jusqu'aux 100 que l'API accepte.
  private taille = signal(PAGE);
  private total = signal(0);
  private request?: Subscription;

  /** undefined : chargement, null : service injoignable. */
  private real = signal<Pet[] | null | undefined>(undefined);
  isExample = computed(() => this.real() === null);
  loading = computed(() => this.real() === undefined);
  pets = computed(
    () =>
      this.real() ??
      (this.isExample() ? search(EXAMPLES, { espece: this.espece(), from: this.from(), to: this.to(), max: this.max() }) : []),
  );
  count = computed(() => (this.isExample() ? this.pets().length : this.total()));
  hasMore = computed(() => !this.isExample() && this.pets().length < this.total() && this.taille() < 100);

  load() {
    const filters = {
      espece: this.espece(),
      ville: this.ville().trim(),
      du: this.from(),
      au: this.to(),
      prixMax: this.max() < MAX_PRICE ? this.max() : '',
      tri: this.tri(),
      taille: this.taille(),
    };
    // Une réponse en retard ne doit pas remplacer la recherche la plus récente.
    this.request?.unsubscribe();
    this.request = this.announcements
      .withAnimals(Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')))
      .pipe(
        map(({ list, total }) => {
          this.total.set(total);
          return list.map((a, i): Pet => {
            const espece = a.animal?.espece?.toLowerCase() ?? '';
            const examples = PHOTOS[espece];
            const own = a.animal?.photos?.[0];
            return {
              ...a,
              espece,
              nom: a.animal?.nom ?? 'Animal à garder',
              photo: own ? photoUrl(a.animalId, own) : examples?.[i % examples.length],
            };
          });
        }),
        catchError(() => of(null)),
      )
      .subscribe((pets) => this.real.set(pets));
  }

  more() {
    this.taille.update((n) => Math.min(n + PAGE, 100));
    this.load();
  }

  reset() {
    this.ville.set('');
    this.tri.set('date');
    this.espece.set('');
    this.from.set('');
    this.to.set('');
    this.max.set(MAX_PRICE);
    this.load();
  }
}
