import { Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '../core/session';

/** Provisoire : à remplacer par la vraie page Connexion, qui appellera aussi session.open(jeton). */
@Component({
  selector: 'app-test-login',
  template: `
    <header class="page-head"><h1>Connexion</h1></header>
    <section class="page">
      <p>La vraie connexion arrive, Mehdi y travaille. En attendant, créez un jeton de test d'une heure à la racine du projet :</p>
      <p><code>node --env-file=.env scripts/jeton.mjs 7 OWNER</code></p>
      <form class="sheet" (submit)="$event.preventDefault(); open(token.value.trim())">
        <label class="field wide">Jeton de test<textarea #token rows="4" required spellcheck="false"></textarea></label>
        @if (invalid()) { <p class="error wide" role="alert">Jeton illisible ou expiré.</p> }
        <p class="wide"><button class="btn dark">Se connecter</button></p>
      </form>
    </section>
  `,
  styles: `p { margin-bottom: 18px; max-width: 60ch; } code { padding: 8px 12px; border-radius: 10px; background: var(--lavender); overflow-wrap: anywhere; }`,
})
export class TestLogin {
  private session = inject(Session);
  private router = inject(Router);
  /** Page demandée avant la connexion. */
  suite = input<string>();
  invalid = signal(false);

  open(token: string) {
    this.invalid.set(!this.session.open(token));
    if (!this.invalid()) this.router.navigateByUrl(this.suite()?.startsWith('/') ? this.suite()! : '/animaux');
  }
}
