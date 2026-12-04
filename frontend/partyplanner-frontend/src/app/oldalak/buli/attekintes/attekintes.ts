import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { EtelItal, Kiadas, NaploBejegyzes, Osszesites, Tag, Teendo, Zene } from '../../../modellek';
import { vegpontok } from '../../../api';
import { monogram, szazalek } from '../../../segedek';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-attekintes',
  templateUrl: './attekintes.html',
  styleUrl: './attekintes.css',
})
export class Attekintes {
  readonly id = input.required<string>();

  // GET kérések
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });
  protected readonly osszesites = httpResource<Osszesites>(() => vegpontok.osszesites(this.id()));
  protected readonly teendok = httpResource<Teendo[]>(() => vegpontok.teendok(this.id()), {
    defaultValue: [],
  });
  protected readonly etelital = httpResource<EtelItal[]>(() => vegpontok.etelital(this.id()), {
    defaultValue: [],
  });
  protected readonly zenek = httpResource<Zene[]>(() => vegpontok.zene(this.id()), { defaultValue: [] });
  protected readonly naplo = httpResource<NaploBejegyzes[]>(() => vegpontok.naplo(this.id()), {
    defaultValue: [],
  });

  protected readonly elfogadta = computed(() =>
    this.tagok.hasValue() ? this.tagok.value().filter((t) => t.tagok_statusz === 1).length : 0,
  );

  protected readonly befizetesSzazalek = computed(() =>
    this.osszesites.hasValue()
      ? szazalek(this.osszesites.value().teljes_befizetett, this.osszesites.value().teljes_koltseg)
      : 0,
  );

  protected readonly keszTeendok = computed(() =>
    this.teendok.hasValue() ? this.teendok.value().filter((t) => t.teendo_statusz === 1).length : 0,
  );

  protected readonly vezetoEtel = computed(() => vezeto(this.etelital.hasValue() ? this.etelital.value() : []));
  protected readonly vezetoZene = computed(() => vezeto(this.zenek.hasValue() ? this.zenek.value() : []));

  protected readonly monogram = monogram;
}

function vezeto<T extends { igen_szavazatok: number }>(lista: T[]): T | null {
  return lista.reduce<T | null>(
    (legjobb, e) => (legjobb === null || Number(e.igen_szavazatok) > Number(legjobb.igen_szavazatok) ? e : legjobb),
    null,
  );
}
