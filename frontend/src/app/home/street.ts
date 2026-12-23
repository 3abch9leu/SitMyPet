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
  current = signal(0);
  readonly photos = ['rue-animal', 'rue-prix', 'rue-gardien', 'rue-nouvelles'];

  constructor() {
    afterNextRender(() => this.walk());
  }

  /** --p va de 0 à 4 (une unité par étape) : les photos s'ouvrent au rythme du défilement. */
  walk() {
    const box = this.el.getBoundingClientRect();
    const p = 4 * Math.min(1, Math.max(0, -box.top / (box.height - innerHeight || 1)));
    this.el.style.setProperty('--p', p.toFixed(3));
    this.current.set(Math.min(3, Math.floor(p)));
  }

  goTo(i: number) {
    scrollTo({ top: this.el.offsetTop + ((i + 0.5) / 4) * (this.el.offsetHeight - innerHeight) });
  }

  /** Au clavier, la page avance jusqu'à l'étape qui reçoit le focus. */
  follow(event: FocusEvent, i: number) {
    if ((event.target as Element).matches(':focus-visible')) this.goTo(i);
  }
}
