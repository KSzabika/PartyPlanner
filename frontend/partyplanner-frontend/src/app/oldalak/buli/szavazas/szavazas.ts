import { Component, computed, input } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { EtelItal } from '../../../modellek';
import { vegpontok } from '../../../api';
import { szazalek } from '../../../segedek';

interface Terulet {
  cim: string;
  ikon: string;
  lehetosegek: EtelItal[];
  osszes: number;
}

@Component({
  selector: 'app-szavazas',
  templateUrl: './szavazas.html',
  styleUrl: './szavazas.css',
})
export class Szavazas {
  readonly id = input.required<string>();

  // GET
  protected readonly etelital = httpResource<EtelItal[]>(() => vegpontok.etelital(this.id()), {
    defaultValue: [],
  });

  // Étel / ital szétválogatás
  protected readonly teruletek = computed<Terulet[]>(() => {
    const lista = this.etelital.hasValue() ? this.etelital.value() : [];
    const terulet = (cim: string, ikon: string, tipus: string): Terulet => {
      const lehetosegek = lista
        .filter((e) => normal(e.etel_ital_tipus) === tipus)
        .map((e) => ({ ...e, igen_szavazatok: Number(e.igen_szavazatok) }))
        .sort((a, b) => b.igen_szavazatok - a.igen_szavazatok);
      const osszes = lehetosegek.reduce((s, e) => s + e.igen_szavazatok, 0);
      return { cim, ikon, lehetosegek, osszes };
    };
    return [terulet('Étel', '🍕', 'etel'), terulet('Ital', '🥤', 'ital')];
  });

  protected readonly szazalek = szazalek;
}

function normal(szoveg: string): string {
  return (szoveg ?? '').toLowerCase().replace('é', 'e');
}
