import { Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Doors } from './doors';
import { Night } from './night';
import { Street } from './street';
import { clock, END, lightAt, momentAt, MOMENTS, START } from './day';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Street, Doors, Night],
  templateUrl: './home.html',
  styleUrls: ['./home.css', './scene.css'],
})
export class Home {
  readonly start = START;
  readonly end = END;
  readonly moments = MOMENTS;
  readonly clock = clock;

  minute = signal(START);
  playing = signal(false);
  moment = computed(() => momentAt(this.minute()));
  light = computed(() => lightAt(this.minute()));
  /** Avancement du soleil puis de la lune, de 0 à 1. */
  sun = computed(() => (this.minute() - 480) / 720);
  moon = computed(() => (this.minute() - 1170) / 260);
  walk = computed(() => (this.minute() - 570) / 150);

  arc = (t: number) => 4 * t * (1 - t);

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

  /** Les animaux suivent le pointeur du regard. */
  look(event: PointerEvent) {
    const box = this.hero().nativeElement.getBoundingClientRect();
    const style = this.hero().nativeElement.style;
    style.setProperty('--ex', `${((event.clientX - box.left) / box.width - 0.68) * 12}px`);
    style.setProperty('--ey', `${((event.clientY - box.top) / box.height - 0.6) * 9}px`);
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
