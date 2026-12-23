import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Animal, Animals, photoUrl } from '../core/animals';
import { Announcement, Announcements } from '../core/announcements';
import { problem } from '../core/api';
import { Session } from '../core/session';

@Component({
  selector: 'app-details',
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <header class="page-head"><h1>{{ animal()?.nom ?? 'Animal à garder' }}</h1></header>
    <section class="page">
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @if (announcement(); as a) {
        <div class="photos">
          @for (p of animal()?.photos; track p) { <img class="photo" [src]="photoUrl(a.animalId, p)" [alt]="animal()?.nom ?? ''"> } @empty { <img class="photo none" src="paws.svg" alt=""> }
        </div>
        <div>
          <p class="price">{{ a.remunerationMin | number }} à {{ a.remunerationMax | number }} DT</p>
          @if (a.statut !== 'OUVERTE') { <p class="error">Cette annonce n'est plus ouverte.</p> }
          <dl>
            <dt>Dates</dt><dd>du {{ a.dateDebut | date: 'dd/MM/yyyy' }} au {{ a.dateFin | date: 'dd/MM/yyyy' }}</dd>
            <dt>Garde</dt><dd>{{ a.typeGarde === 'EN_CHENIL' ? 'en chenil' : 'chez le propriétaire' }}, {{ a.adresse }}</dd>
            @if (a.visitesParJour) { <dt>Visites</dt><dd>{{ a.visitesParJour }} par jour</dd> }
            @if (a.horaires.length) { <dt>Horaires</dt><dd>@for (h of a.horaires; track $index) { <span>{{ h.heureDebut.slice(0, 5) }}{{ h.heureFin ? ' à ' + h.heureFin.slice(0, 5) : '' }}</span> }</dd> }
            @if (a.services) { <dt>À faire</dt><dd class="text">{{ a.services }}</dd> }
            @if (animal(); as pet) {
              <dt>Animal</dt><dd>{{ pet.espece }}{{ pet.race ? ', ' + pet.race : '' }}, {{ pet.sexe === 'MALE' ? 'mâle' : 'femelle' }}{{ pet.poids ? ', ' + pet.poids + ' kg' : '' }}</dd>
              @if (health(pet)) { <dt>Santé</dt><dd>{{ health(pet) }}</dd> }
              @if (pet.description) { <dt>Caractère</dt><dd class="text">{{ pet.description }}</dd> }
            }
          </dl>
          @if (map(); as url) {
            <figure>
              <iframe [src]="url" title="Carte : zone approximative de la garde" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups"></iframe>
              <figcaption>Zone approximative, pas l'adresse exacte. Carte © les contributeurs d'<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>.</figcaption>
            </figure>
          }
          @if (a.ownerId === session.user()?.id && a.statut === 'OUVERTE') { <a class="btn dark" [routerLink]="['/annonces', a.id, 'modifier']">Modifier mon annonce</a> }
        </div>
      }
    </section>
  `,
  styles: `
    .page { display: grid; grid-template-columns: 5fr 6fr; gap: 40px 5vw; }
    .page > .error { grid-column: 1 / -1; }
    .photos { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-content: start; }
    .photo:first-child { grid-column: 1 / -1; aspect-ratio: 1; }
    .price { font: 400 clamp(34px, 4vw, 60px)/1.1 var(--display); color: var(--violet); }
    dl { display: grid; grid-template-columns: auto 1fr; gap: 16px 28px; margin: 34px 0; font-size: 19px; }
    dt { font-weight: 700; } dd { margin: 0; overflow-wrap: anywhere; } dd span { display: block; }
    .text { white-space: pre-line; }
    figure { margin: 0 0 34px; font-size: 14px; }
    iframe { width: 100%; height: 300px; border: 0; border-radius: 18px; background: #e9e4f5; }
    @media (max-width: 860px) { .page { grid-template-columns: 1fr; } }
  `,
})
export class Details implements OnInit {
  private announcements = inject(Announcements);
  private animals = inject(Animals);
  session = inject(Session);
  readonly photoUrl = photoUrl;

  id = input.required<string>();
  announcement = signal<Announcement | undefined>(undefined);
  animal = signal<Animal | undefined>(undefined);
  error = signal('');

  private sanitizer = inject(DomSanitizer);
  /** Carte d'OpenStreetMap autour de la zone, sans repère. L'adresse ne contient que des nombres : sûre pour l'iframe. */
  map = computed(() => {
    const { latitude, longitude } = this.announcement() ?? {};
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
    const box = [longitude - 0.015, latitude - 0.01, longitude + 0.015, latitude + 0.01].map((n) => n.toFixed(3)).join(',');
    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.openstreetmap.org/export/embed.html?bbox=${box}&layer=mapnik`);
  });

  ngOnInit() {
    this.announcements.get(Number(this.id())).subscribe({
      next: (a) => {
        this.announcement.set(a);
        // L'annonce reste lisible si animal-service ne répond pas.
        this.animals.get(a.animalId).subscribe({ next: (x) => this.animal.set(x), error: () => {} });
      },
      error: (e) => this.error.set(problem(e)),
    });
  }

  health(a: Animal) {
    return [
      a.vaccine ? 'vacciné' : 'non vacciné',
      a.sterilise && 'stérilisé',
      a.dossierMedical && 'dossier médical',
      a.maladieContagieuse && 'maladie contagieuse',
      a.etatCritique && 'état critique',
    ].filter(Boolean).join(', ');
  }
}
