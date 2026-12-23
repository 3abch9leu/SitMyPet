import { afterNextRender, Component, computed, ElementRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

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
  selector: 'app-street',
  imports: [RouterLink],
  templateUrl: './street.html',
  styleUrl: './street.css',
  host: { '(window:scroll)': 'walk()', '(window:resize)': 'walk()' },
})
export class Street {
  private el: HTMLElement = inject(ElementRef).nativeElement;

  role = signal<'owner' | 'sitter'>('owner');
  steps = computed(() => STEPS[this.role()]);
  stops = computed(() => (this.role() === 'owner' ? ['Animal', 'Prix', 'Gardien', 'Nouvelles'] : ['Profil', 'Garde', 'Contact', 'Paiement']));
  price = signal(40);
  /** Maison la plus proche du centre, -1 avant la première. */
  current = signal(-1);
  /** Position et silhouette de chaque maison dans la rue (4900 x 900). */
  readonly houses = [
    { x: 1000, top: 150, dome: true, door: '#2563c9', cat: false },
    { x: 1980, top: 110, dome: false, door: '#f0b32c', cat: true },
    { x: 2960, top: 165, dome: true, door: '#d9485f', cat: false },
    { x: 3940, top: 120, dome: false, door: '#2563c9', cat: false },
  ];

  constructor() {
    afterNextRender(() => this.walk());
  }

  /** --p va de 0 à 1 pendant la traversée : tout le décor en dépend. */
  walk() {
    const box = this.el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -box.top / (box.height - innerHeight || 1)));
    this.el.style.setProperty('--p', p.toFixed(4));
    this.current.set(this.houses.filter((_, i) => p >= this.stopAt(i) - 0.09).length - 1);
  }

  goTo(i: number) {
    scrollTo({ top: this.el.offsetTop + this.stopAt(i) * (this.el.offsetHeight - innerHeight) });
  }

  /** Au clavier, la rue avance jusqu'à la maison qui reçoit le focus. */
  follow(event: FocusEvent, i: number) {
    if ((event.target as Element).matches(':focus-visible')) this.goTo(i);
  }

  /** Avancement qui place la maison i bien en vue. */
  private stopAt(i: number) {
    const width = (innerHeight * 4900) / 900;
    const small = innerWidth <= 760;
    const house = ((this.houses[i].x + (small ? 44 : 330)) / 4900) * width;
    return Math.min(1, Math.max(0, (house - (small ? 20 : innerWidth * 0.6)) / (width - innerWidth)));
  }
}
