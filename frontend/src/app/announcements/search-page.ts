import { Component, inject } from '@angular/core';
import { PetSearch } from '../core/pet-search';
import { PetList } from '../shared/pet-list';
import { SearchForm } from '../shared/search-form';

@Component({
  selector: 'app-search-page',
  imports: [PetList, SearchForm],
  template: `
    <header class="page-head"><h1>Qui garderez-vous ?</h1></header>
    <section class="page">
      <app-search-form (found)="results.scrollIntoView()" />
      <div #results><app-pet-list heading="Les annonces" /></div>
    </section>
  `,
  styles: `
    :host { --c: var(--sun); }
    div { padding-top: 70px; }
  `,
})
export class SearchPage {
  constructor() {
    inject(PetSearch).load();
  }
}
