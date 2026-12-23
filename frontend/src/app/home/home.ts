import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Announcements } from '../core/announcements';
import { EXAMPLES, MAX_PRICE, Pet, PHOTOS, search } from './pets';

const STEPS = {
  owner: [
    { title: 'Présentez votre animal', text: 'Son caractère, ses habitudes, ce qui lui fait peur.' },
    { title: 'Fixez votre prix', text: 'Publiez vos dates et le montant qui vous convient.' },
    { title: 'Choisissez son gardien', text: 'Des profils vérifiés, et une conversation avant de décider.' },
    { title: 'Suivez sa journée', text: 'Chaque repas et chaque promenade vous sont racontés.' },
  ],
  sitter: [
    { title: 'Créez votre profil', text: 'Il est vérifié : on sait à qui on ouvre la porte.' },
    { title: 'Trouvez une garde', text: 'Parcourez les annonces qui collent à vos dates.' },
    { title: 'Postulez', text: 'Votre candidature ouvre directement une conversation.' },
    { title: 'Gardez, soyez payé', text: 'Le montant est connu avant de commencer.' },
  ],
};

@Component({
  selector: 'app-home',
  imports: [DatePipe, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
  host: { '[attr.data-scene]': 'scene()' },
})
export class Home {
  readonly maxPrice = MAX_PRICE;
  readonly choices = [['', 'Tous'], ['chien', 'Chien'], ['chat', 'Chat'], ['lapin', 'Lapin']];
  readonly scenes = [
    { espece: 'chien', words: ['Gardez-', 'moi !'] },
    { espece: 'chat', words: ['Moi,', 'moi !'] },
    { espece: 'lapin', words: ['Et', 'moi ?'] },
  ];

  espece = signal('');
  from = signal('');
  to = signal('');
  max = signal(MAX_PRICE);
  scene = computed(() => this.espece() || 'chien');

  /** undefined : chargement, null : service injoignable. */
  private real = toSignal(
    inject(Announcements)
      .withAnimals()
      .pipe(
        map((list) =>
          list.map((a, i): Pet => {
            const espece = a.animal?.espece?.toLowerCase() ?? '';
            const photos = PHOTOS[espece];
            return { ...a, espece, nom: a.animal?.nom ?? 'Animal à garder', photo: photos?.[i % photos.length] };
          }),
        ),
        catchError(() => of(null)),
      ),
  );
  isExample = computed(() => this.real() === null);
  loading = computed(() => this.real() === undefined);
  pets = computed(() =>
    search(this.real() ?? (this.isExample() ? EXAMPLES : []), { espece: this.espece(), from: this.from(), to: this.to(), max: this.max() }),
  );

  role = signal<'owner' | 'sitter'>('owner');
  steps = computed(() => STEPS[this.role()]);

  reset() {
    this.espece.set('');
    this.from.set('');
    this.to.set('');
    this.max.set(MAX_PRICE);
  }
}
