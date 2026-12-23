import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PetSearch } from '../core/pet-search';
import { src } from '../core/pets';

@Component({ selector: 'app-pet-list', imports: [DatePipe, RouterLink], templateUrl: './pet-list.html', styleUrl: './pet-list.css' })
export class PetList {
  s = inject(PetSearch);
  heading = input.required<string>();
  readonly src = src;
}
