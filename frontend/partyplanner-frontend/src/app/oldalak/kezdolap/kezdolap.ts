import { Component, signal } from '@angular/core';

import { RouterLink } from '@angular/router';

interface Funkcio {
  ikon: string;
  cim: string;
}

@Component({
  imports: [RouterLink],
  selector: 'app-kezdolap',
  styleUrl: './kezdolap.css',
  templateUrl: './kezdolap.html',
})
export class Kezdolap {
  protected readonly funkciok = signal<Funkcio[]>([
    { ikon: '🎉', cim: 'Buli létrehozása' },
    { ikon: '🔑', cim: 'Meghívókód' },
    { ikon: '✅', cim: 'Visszajelzés' },
    { ikon: '💰', cim: 'Költségek' },
    { ikon: '🍕', cim: 'Szavazások' },
    { ikon: '📝', cim: 'Teendők' },
  ]);
}
