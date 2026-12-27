import { Component, computed, input } from '@angular/core';
import { AVATAROK, monogram } from '../../segedek';

// Profilkép: a választott figura, vagy ha nincs, a név monogramja
@Component({
  selector: 'app-profilkep',
  template: `
    @if (kep(); as k) {
      <img [src]="k" alt="" />
    } @else {
      {{ monogram(nev()) }}
    }
  `,
  styles: `
    :host {
      display: contents;
      border-radius: inherit;
    }

    img {
      display: block;
      width: 100%;
      height: 100%;
      border-radius: inherit;
      object-fit: cover;
    }
  `,
})
export class Profilkep {
  readonly nev = input<string | null | undefined>('');
  readonly avatar = input<string | null | undefined>(null);

  protected readonly kep = computed(() => {
    const a = this.avatar();
    return a && AVATAROK.includes(a) ? `avatarok/${a}.svg` : null;
  });

  protected readonly monogram = monogram;
}
