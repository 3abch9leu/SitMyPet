import { Type } from '@angular/core';
import { CanActivateFn, Routes } from '@angular/router';
import { AnimalForm } from './animals/animal-form';
import { MyAnimals } from './animals/my-animals';
import { AnnouncementForm } from './announcements/announcement-form';
import { Details } from './announcements/details';
import { MyAnnouncements } from './announcements/my-announcements';
import { SearchPage } from './announcements/search-page';
import { connected } from './core/session';
import { Home } from './home/home';
import { Pending } from './pending/pending';
import { TestLogin } from './pending/test-login';

const pending = (path: string, heading: string, by: string) => ({
  path,
  title: `${heading} | SitMyPet`,
  component: Pending,
  data: { heading, by },
});

const page = (path: string, heading: string, component: Type<unknown>, canActivate: CanActivateFn[] = []) => ({
  path,
  title: `${heading} | SitMyPet`,
  component,
  canActivate,
});

export const routes: Routes = [
  { path: '', component: Home, title: 'SitMyPet' },
  page('annonces', 'Annonces', SearchPage),
  page('annonces/nouvelle', 'Publier une annonce', AnnouncementForm, [connected]),
  page('annonces/:id', 'Annonce', Details),
  page('annonces/:id/modifier', 'Modifier mon annonce', AnnouncementForm, [connected]),
  page('mes-annonces', 'Mes annonces', MyAnnouncements, [connected]),
  page('animaux', 'Mes animaux', MyAnimals, [connected]),
  page('animaux/nouveau', 'Ajouter un animal', AnimalForm, [connected]),
  page('animaux/:id', 'Modifier un animal', AnimalForm, [connected]),
  pending('articles', 'Articles', 'Ines'),
  page('connexion', 'Connexion', TestLogin),
  pending('inscription', 'Inscription', 'Mehdi'),
  { path: '**', redirectTo: '' },
];
