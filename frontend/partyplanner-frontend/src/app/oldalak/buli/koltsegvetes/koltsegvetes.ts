import { Component, computed, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Kiadas, Osszesites, Tag } from '../../../modellek';
import { vegpontok } from '../../../api';
import { monogram, szazalek, tagNeve } from '../../../segedek';

@Component({
  selector: 'app-koltsegvetes',
  templateUrl: './koltsegvetes.html',
  styleUrl: './koltsegvetes.css',
})
export class Koltsegvetes {
  readonly id = input.required<string>();

  // GET kérések
  protected readonly kiadasok = httpResource<Kiadas[]>(() => vegpontok.kiadasok(this.id()), {
    defaultValue: [],
  });

  protected readonly osszesites = httpResource<Osszesites>(() => vegpontok.osszesites(this.id()));

  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  protected readonly mutatElosztas = signal(false);

  protected readonly befizetesSzazalek = computed(() =>
    this.osszesites.hasValue()
      ? szazalek(this.osszesites.value().teljes_befizetett, this.osszesites.value().teljes_koltseg)
      : 0,
  );

  // Egyenlő elosztás
  protected readonly egyFore = computed(() => {
    const fo = this.tagok.hasValue() ? this.tagok.value().length : 0;
    const teljes = this.osszesites.hasValue() ? Number(this.osszesites.value().teljes_koltseg) : 0;
    return fo > 0 ? Math.ceil(teljes / fo) : 0;
  });

  protected felelos(tagokId: number): string | null {
    return tagNeve(this.tagok.hasValue() ? this.tagok.value() : [], tagokId);
  }

  protected readonly monogram = monogram;
  protected readonly szazalek = szazalek;
}
