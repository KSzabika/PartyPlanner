import { Component, computed, input } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Tag } from '../../../modellek';
import { vegpontok } from '../../../api';
import { monogram, statuszCimke } from '../../../segedek';

@Component({
  selector: 'app-resztvevok',
  templateUrl: './resztvevok.html',
  styleUrl: './resztvevok.css',
})
export class Resztvevok {
  readonly id = input.required<string>();

  // GET
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  // Összesítő
  protected readonly osszesito = computed(() => {
    const lista = this.tagok.hasValue() ? this.tagok.value() : [];
    return {
      elfogadta: lista.filter((t) => t.tagok_statusz === 1).length,
      talan: lista.filter((t) => t.tagok_statusz === 2).length,
      nemMegy: lista.filter((t) => t.tagok_statusz === 0).length,
      nincsValasz: lista.filter((t) => t.tagok_statusz === null).length,
    };
  });

  protected readonly statuszCimke = statuszCimke;
  protected readonly monogram = monogram;
}
