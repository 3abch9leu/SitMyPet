import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-night',
  imports: [RouterLink],
  templateUrl: './night.html',
  styleUrl: './night.css',
})
export class Night {
  readonly promises = [
    { name: 'Votre prix', text: 'Vous le fixez dans l’annonce. Aucune surprise à la fin.' },
    { name: 'Un profil vérifié', text: 'Vous savez à qui vous ouvrez la porte.' },
    { name: 'Un paiement clair', text: 'Le montant est convenu avant la garde.' },
    { name: 'Des nouvelles', text: 'Repas, promenades, siestes : on vous écrit.' },
  ];
  lit = signal(3);
}
