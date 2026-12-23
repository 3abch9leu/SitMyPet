import { Component, inject, input, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AnimalInput, Animals, ESPECES, photoUrl, shrink } from '../core/animals';
import { blankToNull, problem } from '../core/api';

@Component({
  selector: 'app-animal-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './animal-form.html',
  styles: `
    .photos { display: flex; flex-wrap: wrap; gap: 14px; }
    figure { margin: 0; width: 150px; }
    figure img { display: block; width: 150px; height: 180px; object-fit: cover; border-radius: 18px; }
    .add { display: inline-flex; position: relative; }
    .add input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .add:focus-within { outline: 3px solid var(--violet); outline-offset: 3px; }
  `,
})
export class AnimalForm implements OnInit {
  private animals = inject(Animals);
  private router = inject(Router);

  /** Numéro dans l'adresse ; absent pour un nouvel animal. */
  id = input<string>();
  /** Reste connu si l'envoi d'une photo échoue : réessayer ne crée pas un deuxième animal. */
  saved = signal<number | undefined>(undefined);
  photos = signal<number[]>([]);
  waiting = signal<{ blob: Blob; url: string }[]>([]);
  busy = signal(false);
  error = signal('');

  readonly especes = ESPECES;
  readonly photoUrl = photoUrl;
  readonly today = new Date().toLocaleDateString('en-CA');
  readonly checks = [
    ['sterilise', 'Stérilisé'],
    ['vaccine', 'Vacciné'],
    ['dossierMedical', 'A un dossier médical'],
    ['maladieContagieuse', 'Maladie contagieuse'],
    ['etatCritique', 'État critique'],
  ];
  form = inject(NonNullableFormBuilder).group({
    nom: '',
    espece: '',
    race: '',
    dateNaissance: '',
    poids: null as number | null,
    description: '',
    sexe: '',
    sterilise: false,
    vaccine: false,
    maladieContagieuse: false,
    dossierMedical: false,
    etatCritique: false,
  });

  ngOnInit() {
    const id = Number(this.id());
    if (!id) return;
    this.busy.set(true);
    this.animals.get(id).subscribe({
      next: (a) => {
        this.saved.set(id);
        this.photos.set(a.photos);
        this.form.patchValue({
          ...a,
          race: a.race ?? '',
          dateNaissance: a.dateNaissance ?? '',
          description: a.description ?? '',
        });
        this.busy.set(false);
      },
      // busy reste vrai : ne pas enregistrer un formulaire vide par-dessus l'animal.
      error: (e) => this.error.set(problem(e)),
    });
  }

  async choose(field: HTMLInputElement) {
    this.error.set('');
    try {
      for (const file of Array.from(field.files ?? [])) {
        if (this.photos().length + this.waiting().length >= 6) throw new Error('6 photos au maximum.');
        const blob = await shrink(file);
        this.waiting.update((w) => [...w, { blob, url: URL.createObjectURL(blob) }]);
      }
    } catch (e) {
      this.error.set(problem(e));
    }
    field.value = '';
  }

  forget(url: string) {
    URL.revokeObjectURL(url);
    this.waiting.update((w) => w.filter((p) => p.url !== url));
  }

  removePhoto(photo: number) {
    if (!confirm('Supprimer cette photo ?')) return;
    this.animals.deletePhoto(this.saved()!, photo).subscribe({
      next: () => this.photos.update((p) => p.filter((x) => x !== photo)),
      error: (e) => this.error.set(problem(e)),
    });
  }

  async save() {
    this.busy.set(true);
    this.error.set('');
    try {
      const animal = await firstValueFrom(this.animals.save(blankToNull(this.form.getRawValue()) as AnimalInput, this.saved()));
      this.saved.set(animal.id);
      for (const p of this.waiting()) {
        this.photos.set((await firstValueFrom(this.animals.addPhoto(animal.id, p.blob))).photos);
        this.forget(p.url);
      }
      this.router.navigateByUrl('/animaux');
    } catch (e) {
      this.error.set(problem(e));
    }
    this.busy.set(false);
  }
}
