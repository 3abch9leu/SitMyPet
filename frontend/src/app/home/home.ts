import { Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Doors } from './doors';
import { Night } from './night';
import { Street } from './street';
import { clock, END, fade, momentAt, MOMENTS, START } from './day';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Street, Doors, Night],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  readonly start = START;
  readonly end = END;
  readonly moments = MOMENTS;
  readonly clock = clock;

  minute = signal(START);
  playing = signal(false);
  moment = computed(() => momentAt(this.minute()));
  sunset = computed(() => fade(this.minute(), 780, 1020));
  /** Les animaux changent de pose : fondu bref en CSS, jamais arrêté à mi-chemin. */
  night = computed(() => (this.minute() >= 1200 ? 1 : 0));

  private hero = viewChild.required<ElementRef<HTMLElement>>('hero');
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
    if (globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) this.play();
  }

  go(minute: number) {
    this.pause();
    this.minute.set(minute);
  }

  toggle() {
    if (this.playing()) return this.pause();
    if (this.minute() >= END) this.minute.set(START);
    this.play();
  }

  /** La photo glisse légèrement avec le pointeur, pour donner de la profondeur. */
  look(event: PointerEvent) {
    const el = this.hero().nativeElement;
    el.style.setProperty('--x', `${(0.5 - event.clientX / innerWidth) * 18}px`);
    el.style.setProperty('--y', `${(0.5 - event.clientY / innerHeight) * 10}px`);
  }

  private play() {
    this.playing.set(true);
    let last = performance.now();
    const tick = (now: number) => {
      // Un onglet resté en arrière-plan ne doit pas faire sauter la journée.
      const minute = Math.min(END, this.minute() + Math.min(now - last, 100) * 0.018);
      last = now;
      this.minute.set(minute);
      if (minute >= END) this.playing.set(false);
      else this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private pause() {
    cancelAnimationFrame(this.frame);
    this.playing.set(false);
  }
}
