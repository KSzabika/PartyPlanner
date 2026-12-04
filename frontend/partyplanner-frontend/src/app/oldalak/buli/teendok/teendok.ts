import { Component, computed, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Tag, Teendo } from '../../../modellek';
import { vegpontok } from '../../../api';
import { monogram, tagNeve } from '../../../segedek';

type Allapot = 'nyitott' | 'hozzarendelve' | 'kesz';

@Component({
  imports: [DatePipe],
  selector: 'app-teendok',
  templateUrl: './teendok.html',
  styleUrl: './teendok.css',
})
export class Teendok {
  readonly id = input.required<string>();

  // GET kérések
  protected readonly teendok = httpResource<Teendo[]>(() => vegpontok.teendok(this.id()), {
    defaultValue: [],
  });

  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  protected readonly aktivFul = signal<Allapot>('nyitott');

  // Oszlopokra bontás
  protected readonly oszlopok = computed(() => {
    const lista = this.teendok.hasValue() ? this.teendok.value() : [];
    return [
      {
        kulcs: 'nyitott' as Allapot,
        cim: 'Nyitott',
        elemek: lista.filter((t) => t.teendo_statusz !== 1 && t.tagok_id === null),
      },
      {
        kulcs: 'hozzarendelve' as Allapot,
        cim: 'Hozzárendelve',
        elemek: lista.filter((t) => t.teendo_statusz !== 1 && t.tagok_id !== null),
      },
      {
        kulcs: 'kesz' as Allapot,
        cim: 'Kész',
        elemek: lista.filter((t) => t.teendo_statusz === 1),
      },
    ];
  });

  protected felelos(tagokId: number | null): string | null {
    return tagNeve(this.tagok.hasValue() ? this.tagok.value() : [], tagokId);
  }

  protected readonly monogram = monogram;
}
