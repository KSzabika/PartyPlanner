import { Component, computed, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Zene } from '../../../modellek';
import { vegpontok } from '../../../api';

@Component({
  selector: 'app-playlist',
  templateUrl: './playlist.html',
  styleUrl: './playlist.css',
})
export class Zenelista {
  readonly id = input.required<string>();

  // GET
  protected readonly zenek = httpResource<Zene[]>(() => vegpontok.zene(this.id()), { defaultValue: [] });

  protected readonly valasztott = signal('');

  protected readonly mufajok = computed(() =>
    this.zenek.hasValue() ? [...new Set(this.zenek.value().map((z) => z.zene_mufaj_neve))] : [],
  );

  // Szűrés
  protected readonly lista = computed(() => {
    const osszes = this.zenek.hasValue() ? this.zenek.value() : [];
    return osszes
      .filter((z) => this.valasztott() === '' || z.zene_mufaj_neve === this.valasztott())
      .map((z) => ({ ...z, igen_szavazatok: Number(z.igen_szavazatok) }))
      .sort((a, b) => b.igen_szavazatok - a.igen_szavazatok);
  });
}
