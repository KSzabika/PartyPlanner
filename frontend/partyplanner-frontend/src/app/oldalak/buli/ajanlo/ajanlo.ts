import { Component, computed, inject, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Ajanlas, AjanloTetel, MaradekValasz, Tag } from '../../../modellek';
import { vegpontok } from '../../../api';
import { AuthStore } from '../../../auth/auth-store';
import { AjanloApi } from '../../../ajanlo-api';
import { tartomany, tizedes } from '../../../segedek';
import { BuliAllapot } from '../buli-allapot';

@Component({
  imports: [RouterLink],
  selector: 'app-ajanlo',
  templateUrl: './ajanlo.html',
  styleUrl: './ajanlo.css',
})
export class Ajanlo {
  // Lezajlott buli: ilyenkor jön a „Maradt?” kérdés
  protected readonly lezajlott = inject(BuliAllapot).lezajlott;

  private readonly api = inject(AjanloApi);
  private readonly authStore = inject(AuthStore);

  readonly id = input.required<string>();

  // GET
  protected readonly ajanlas = httpResource<Ajanlas>(() => vegpontok.ajanlo(this.id()));
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  // Saját tag
  protected readonly sajatTag = computed(() => {
    const felhasznalo = this.authStore.felhasznalo();
    const lista = this.tagok.hasValue() ? this.tagok.value() : [];
    return lista.find((t) => t.felhasznalo_id === felhasznalo?.felhasznalo_id);
  });

  protected readonly host = computed(() => this.sajatTag()?.tagok_szervezo === 1);

  // Étel / ital szétválogatás; előzetes, amíg a házigazda nem választott
  protected readonly teruletek = computed(() => {
    const lista = this.ajanlas.hasValue() ? this.ajanlas.value().tetelek : [];
    return [
      { cim: 'Étel', ikon: '🍕', tetelek: lista.filter((t) => t.szamit && t.tipus === 'etel') },
      { cim: 'Ital', ikon: '🥤', tetelek: lista.filter((t) => t.szamit && t.tipus === 'ital') },
    ].map((t) => ({
      ...t,
      elozetes: t.tetelek.length > 0 && !t.tetelek.some((e) => e.kivalasztva),
      // Legalább két étel osztozik a létszámon
      osztozik: t.tetelek.filter((e) => !e.alkohol && e.ajanlott_max !== 0).length > 1,
    }));
  });

  protected readonly valaszok: { ertek: MaradekValasz; szoveg: string }[] = [
    { ertek: 'semmi', szoveg: 'Semmi' },
    { ertek: 'keves', szoveg: 'Kevés' },
    { ertek: 'fele', szoveg: 'Kb. a fele' },
    { ertek: 'sok', szoveg: 'Sok' },
  ];

  protected readonly folyamatban = signal(false);
  protected readonly hiba = signal('');

  // „Maradt?” mentése / visszavonása
  protected async maradek(tetel: AjanloTetel, valasz: MaradekValasz): Promise<void> {
    const sajat = this.sajatTag();
    if (!sajat) return;
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(
        this.api.maradek(
          tetel.etel_ital_lehetoseg_id,
          sajat.tagok_id,
          tetel.maradek_valasz === valasz ? null : valasz,
        ),
      );
      this.ajanlas.reload();
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  protected readonly tartomany = tartomany;
  protected readonly szam = tizedes;

  // Tanult eltérés: 0.85 → −15%
  protected tanulas(szorzo: number): string {
    const szazalek = Math.round((szorzo - 1) * 100);
    if (szazalek === 0) return '';
    return `${szazalek > 0 ? '+' : '−'}${Math.abs(szazalek)}% a korábbi maradék alapján`;
  }
}
