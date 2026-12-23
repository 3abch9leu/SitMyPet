import { Component, inject, output } from '@angular/core';
import { PetSearch } from '../core/pet-search';
import { MAX_PRICE } from '../core/pets';

@Component({ selector: 'app-search-form', templateUrl: './search-form.html', styleUrl: './search-form.css' })
export class SearchForm {
  s = inject(PetSearch);
  found = output();
  readonly maxPrice = MAX_PRICE;
  readonly choices = [['', 'Tous'], ['chien', 'Chien'], ['chat', 'Chat'], ['lapin', 'Lapin']];
  readonly sorts = [['date', 'Date'], ['prix', 'Prix croissant'], ['prix_desc', 'Prix décroissant']];
}
