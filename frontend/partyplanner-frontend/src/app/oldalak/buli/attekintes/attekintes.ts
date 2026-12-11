import { Component, computed, input, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { EtelItal, Kiadas, NaploBejegyzes, Osszesites, PlaylistDal, Tag, Teendo } from '../../../modellek';
import { vegpontok } from '../../../api';
import { monogram, szazalek, vezetok } from '../../../segedek';
import { Felugro } from '../../../komponensek/felugro/felugro';

@Component({
  imports: [RouterLink, DatePipe, NgTemplateOutlet, Felugro],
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
  protected readonly dalok = httpResource<PlaylistDal[]>(() => vegpontok.playlist(this.id()), { defaultValue: [] });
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

  protected readonly vezetoEtel = computed(() => vezetok(this.etelital.hasValue() ? this.etelital.value() : []));
  protected readonly vezetoDal = computed(() => vezetok(this.dalok.hasValue() ? this.dalok.value() : []));

  protected readonly esemenyekLatszik = signal(false);

  protected readonly monogram = monogram;
}

