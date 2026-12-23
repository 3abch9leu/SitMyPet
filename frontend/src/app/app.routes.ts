import { Routes } from '@angular/router';
import { Home } from './home/home';
import { Pending } from './pending/pending';

const pending = (path: string, heading: string, by: string) => ({
  path,
  title: `${heading} | SitMyPet`,
  component: Pending,
  data: { heading, by },
});

export const routes: Routes = [
  { path: '', component: Home, title: 'SitMyPet' },
  pending('annonces', 'Annonces', 'Mehdi'),
  pending('animaux', 'Mes animaux', 'Nour'),
  pending('articles', 'Articles', 'Nour'),
  pending('connexion', 'Connexion', 'Amen'),
  pending('inscription', 'Inscription', 'Amen'),
  { path: '**', redirectTo: '' },
];
