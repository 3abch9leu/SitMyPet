import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '../core/api';
import { AnnouncementForm } from './announcement-form';

describe('AnnouncementForm', () => {
  it('reprend une annonce, envoie les champs vides comme absents et affiche le refus du service', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(AnnouncementForm);
    fixture.componentRef.setInput('id', '3');
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${API_URL}/animals`).flush([{ id: 2, nom: 'Rex' }]);
    http.expectOne(`${API_URL}/announcements/3`).flush({
      id: 3, animalId: 2, typeGarde: 'EN_CHENIL', adresse: 'Tunis', dateDebut: '2027-01-04', dateFin: '2027-01-08',
      visitesParJour: null, services: null, remunerationMin: 30, remunerationMax: 45,
      horaires: [{ heureDebut: '08:00:00', heureFin: null }],
    });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.slot').length).toBe(1);

    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    const put = http.expectOne({ method: 'PUT', url: `${API_URL}/announcements/3` });
    expect(put.request.body).toMatchObject({ animalId: 2, services: null, horaires: [{ heureDebut: '08:00:00', heureFin: null }] });
    put.flush({ detail: "Cette annonce n'est plus ouverte" }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('plus ouverte');
  });
});
