import { Injectable, signal } from '@angular/core';

// A buli oldal adja a füleinek: lezajlott bulin már semmi sem módosítható
@Injectable()
export class BuliAllapot {
  readonly lezajlott = signal(false);
}
