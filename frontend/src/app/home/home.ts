import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PetSearch } from '../core/pet-search';
import { PetList } from '../shared/pet-list';
import { SearchForm } from '../shared/search-form';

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
  imports: [PetList, RouterLink, SearchForm],
  templateUrl: './home.html',
  styleUrl: './home.css',
  host: { '[attr.data-scene]': 'scene()' },
})
export class Home {
  readonly scenes = [
    { espece: 'chien', words: ['Gardez-', 'moi !'] },
    { espece: 'chat', words: ['Moi,', 'moi !'] },
    { espece: 'lapin', words: ['Et', 'moi ?'] },
  ];

  private search = inject(PetSearch);
  scene = computed(() => this.search.espece() || 'chien');

  constructor() {
    this.search.load();
  }

  role = signal<'owner' | 'sitter'>('owner');
  steps = computed(() => STEPS[this.role()]);
}
