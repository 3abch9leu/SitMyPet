import { Component, inject, input, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { Animal, Animals } from '../core/animals';
import { AnnouncementInput, Announcements, Slot } from '../core/announcements';
import { blankToNull, problem } from '../core/api';

@Component({
  selector: 'app-announcement-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './announcement-form.html',
  styles: `
    .slot { display: flex; flex-wrap: wrap; align-items: end; gap: 14px; margin-bottom: 14px; }
    .slot .field { width: 150px; }
    .none { font-size: 22px; max-width: 34ch; margin-bottom: 24px; }
  `,
})
export class AnnouncementForm implements OnInit {
  private announcements = inject(Announcements);
  private animalsApi = inject(Animals);
  private router = inject(Router);
  private fb = inject(NonNullableFormBuilder);

  /** Numéro dans l'adresse ; absent pour une nouvelle annonce. */
  id = input<string>();
  animals = signal<Animal[] | undefined>(undefined);
  busy = signal(false);
  error = signal('');

  readonly today = new Date().toLocaleDateString('en-CA');
  form = this.fb.group({
    animalId: null as number | null,
    typeGarde: 'CHEZ_PROPRIETAIRE',
    adresse: '',
    dateDebut: '',
    dateFin: '',
    visitesParJour: null as number | null,
    services: '',
    remunerationMin: null as number | null,
    remunerationMax: null as number | null,
    horaires: this.fb.array([] as ReturnType<AnnouncementForm['slot']>[]),
  });

  ngOnInit() {
    const id = Number(this.id());
    forkJoin([this.animalsApi.list(), id ? this.announcements.get(id) : of(null)]).subscribe({
      next: ([animals, a]) => {
        if (a) {
          const { horaires, ...fields } = a;
          horaires.forEach((h) => this.addSlot(h));
          this.form.patchValue({ ...fields, services: a.services ?? '' });
        }
        this.animals.set(animals);
      },
      error: (e) => this.error.set(problem(e)),
    });
  }

  private slot(s?: Slot) {
    return this.fb.group({ heureDebut: s?.heureDebut ?? '', heureFin: s?.heureFin ?? '' });
  }

  addSlot(s?: Slot) {
    this.form.controls.horaires.push(this.slot(s));
  }

  save() {
    this.busy.set(true);
    this.error.set('');
    const value = this.form.getRawValue();
    const body = blankToNull({ ...value, horaires: value.horaires.map(blankToNull) }) as AnnouncementInput;
    this.announcements.save(body, Number(this.id()) || undefined).subscribe({
      next: () => this.router.navigateByUrl('/mes-annonces'),
      error: (e) => {
        this.error.set(problem(e));
        this.busy.set(false);
      },
    });
  }
}
