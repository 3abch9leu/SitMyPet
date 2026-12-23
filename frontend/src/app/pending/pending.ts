import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Page provisoire : chaque membre la remplace par son écran dans app.routes.ts. */
@Component({
  selector: 'app-pending',
  imports: [RouterLink],
  template: `
    <section class="band">
      <h1>{{ heading() }}</h1>
      <p>Cette page arrive. {{ by() }} y travaille.</p>
      <a class="btn" routerLink="/">Retour à l'accueil</a>
    </section>
  `,
  styles: `
    section { min-height: 78svh; background: var(--violet); color: #fff; padding-top: 190px; }
    h1 { font-size: clamp(44px, 8vw, 110px); }
    p { font-size: 20px; margin: 22px 0 34px; }
  `,
})
export class Pending {
  heading = input.required<string>();
  by = input.required<string>();
}
