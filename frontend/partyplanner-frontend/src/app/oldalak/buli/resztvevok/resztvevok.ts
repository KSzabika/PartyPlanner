import { Component, computed, inject, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Buli, Tag } from '../../../modellek';
import { vegpontok } from '../../../api';
import { AuthStore } from '../../../auth/auth-store';
import { TagokApi } from '../../../tagok-api';
import { avatarSzin, statuszCimke } from '../../../segedek';
import { BuliAllapot } from '../buli-allapot';
import { Profilkep } from '../../../komponensek/profilkep/profilkep';

@Component({
  imports: [Profilkep],
  selector: 'app-resztvevok',
  templateUrl: './resztvevok.html',
  styleUrl: './resztvevok.css',
})
export class Resztvevok {
  // Lezajlott buli: csak olvasható
  protected readonly lezajlott = inject(BuliAllapot).lezajlott;

  private readonly api = inject(TagokApi);
  private readonly authStore = inject(AuthStore);

  readonly id = input.required<string>();

  // GET
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });
  protected readonly buli = httpResource<Buli>(() => vegpontok.buli(this.id()));

  // Saját tag
  protected readonly sajatTag = computed(() => {
    const felhasznalo = this.authStore.felhasznalo();
    const lista = this.tagok.hasValue() ? this.tagok.value() : [];
    return lista.find((t) => t.felhasznalo_id === felhasznalo?.felhasznalo_id);
  });

  protected readonly host = computed(() => this.sajatTag()?.tagok_szervezo === 1);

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

  protected readonly valaszok = [
    { statusz: 1, szoveg: 'Ott leszek' },
    { statusz: 2, szoveg: 'Talán' },
    { statusz: 0, szoveg: 'Nem megyek' },
  ];

  protected readonly meghivasLatszik = signal(false);
  protected readonly folyamatban = signal(false);
  protected readonly hiba = signal('');

  protected readonly statuszCimke = statuszCimke;
  protected readonly avatarSzin = avatarSzin;

  // Részvétel mentése
  protected async reszvetel(statusz: number): Promise<void> {
    const sajat = this.sajatTag();
    if (!sajat) return;
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(this.api.statuszModosit(sajat.tagok_id, statusz));
      this.tagok.reload();
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  // Tag eltávolítása
  protected async eltavolit(tag: Tag): Promise<void> {
    if (!confirm(`Biztosan eltávolítod ${tag.felhasznalo_nev} tagot a buliból?`)) return;
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(this.api.eltavolit(tag.tagok_id));
      this.tagok.reload();
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  // Buli létrehozója
  protected letrehozo(tag: Tag): boolean {
    return this.buli.hasValue() && this.buli.value().felhasznalo_id === tag.felhasznalo_id;
  }

  // Szervező kinevezése / visszavonása
  protected async szervezo(tag: Tag, legyen: boolean): Promise<void> {
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(this.api.szervezo(tag.tagok_id, legyen));
      this.tagok.reload();
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }
}
