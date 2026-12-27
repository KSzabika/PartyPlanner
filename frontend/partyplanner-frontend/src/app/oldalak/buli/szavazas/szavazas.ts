import { Component, computed, inject, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, required, maxLength } from '@angular/forms/signals';
import { EtelItal, Tag } from '../../../modellek';
import { vegpontok } from '../../../api';
import { AuthStore } from '../../../auth/auth-store';
import { SzavazasApi } from '../../../szavazas-api';
import { szazalek, vezetok } from '../../../segedek';
import { BuliAllapot } from '../buli-allapot';

type Tipus = 'etel' | 'ital';

// Alkoholból fajtánként más az egy főre jutó mennyiség
const ALKOHOL_FAJTAK = [
  { kod: '', nev: 'Nem alkoholos' },
  { kod: 'sor', nev: 'Alkoholos: sör, cider' },
  { kod: 'bor', nev: 'Alkoholos: bor, pezsgő' },
  { kod: 'tomeny', nev: 'Alkoholos: tömény' },
  { kod: 'koktel', nev: 'Alkoholos: koktél' },
];

interface Terulet {
  tipus: Tipus;
  cim: string;
  ikon: string;
  lehetosegek: EtelItal[];
  osszes: number;
  vezetoIdk: number[];
}

@Component({
  imports: [FormField, FormRoot],
  selector: 'app-szavazas',
  templateUrl: './szavazas.html',
  styleUrl: './szavazas.css',
})
export class Szavazas {
  // Lezajlott buli: csak olvasható
  protected readonly lezajlott = inject(BuliAllapot).lezajlott;

  private readonly api = inject(SzavazasApi);
  private readonly authStore = inject(AuthStore);

  readonly id = input.required<string>();

  // GET
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  // Saját szavazattal
  protected readonly etelital = httpResource<EtelItal[]>(
    () => vegpontok.etelital(this.id(), this.sajatTag()?.tagok_id ?? 0),
    { defaultValue: [] },
  );

  // Saját tag
  protected readonly sajatTag = computed(() => {
    const felhasznalo = this.authStore.felhasznalo();
    const lista = this.tagok.hasValue() ? this.tagok.value() : [];
    return lista.find((t) => t.felhasznalo_id === felhasznalo?.felhasznalo_id);
  });

  protected readonly host = computed(() => this.sajatTag()?.tagok_szervezo === 1);

  // Étel / ital szétválogatás
  protected readonly teruletek = computed<Terulet[]>(() => {
    const lista = this.etelital.hasValue() ? this.etelital.value() : [];
    const terulet = (cim: string, ikon: string, tipus: Tipus): Terulet => {
      const lehetosegek = lista
        .filter((e) => normal(e.etel_ital_tipus) === tipus)
        .map((e) => ({ ...e, igen_szavazatok: Number(e.igen_szavazatok) }))
        .sort((a, b) => b.igen_szavazatok - a.igen_szavazatok);
      const osszes = lehetosegek.reduce((s, e) => s + e.igen_szavazatok, 0);
      const vezetoIdk = vezetok(lehetosegek).map((e) => e.etel_ital_lehetoseg_id);
      return { tipus, cim, ikon, lehetosegek, osszes, vezetoIdk };
    };
    return [terulet('Étel', '🍕', 'etel'), terulet('Ital', '🥤', 'ital')];
  });

  // Melyik űrlap nyitva
  protected readonly nyitottTipus = signal<Tipus | null>(null);
  protected readonly folyamatban = signal(false);
  protected readonly hiba = signal('');

  protected readonly modell = signal({ nev: '', alkohol: '' });

  // Új opció űrlap
  protected readonly opcioForm = form(
    this.modell,
    (path) => {
      required(path.nev, { message: 'Az opció neve kötelező.' });
      maxLength(path.nev, 100, { message: 'Legfeljebb 100 karakter lehet.' });
    },
    {
      submission: {
        action: async (f) => {
          const tipus = this.nyitottTipus();
          if (!tipus) return null;
          try {
            const { nev, alkohol } = f().value();
            await firstValueFrom(this.api.ujLehetoseg(Number(this.id()), tipus, nev.trim(), alkohol));
            this.etelital.reload();
            this.urlapBezar();
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.nev };
          }
        },
      },
    },
  );

  protected urlapNyit(tipus: Tipus): void {
    this.modell.set({ nev: '', alkohol: '' });
    this.opcioForm().reset();
    this.nyitottTipus.set(tipus);
  }

  protected urlapBezar(): void {
    this.nyitottTipus.set(null);
  }

  // Szavazás / visszavonás
  protected async szavaz(lehetoseg: EtelItal): Promise<void> {
    const sajat = this.sajatTag();
    if (!sajat) return;
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(
        this.api.etelItalSzavazat(lehetoseg.etel_ital_lehetoseg_id, sajat.tagok_id, lehetoseg.sajat_szavazat ? 0 : 1),
      );
      this.etelital.reload();
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  // Házigazda: ez lesz a bulin / mégsem
  protected async kivalaszt(lehetoseg: EtelItal): Promise<void> {
    const sajat = this.sajatTag();
    if (!sajat) return;
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(
        this.api.kivalasztas(
          lehetoseg.etel_ital_lehetoseg_id,
          sajat.tagok_id,
          !lehetoseg.etel_ital_kivalasztva,
        ),
      );
      this.etelital.reload();
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  // Házigazda: opció törlése (pl. elírás)
  protected async torles(lehetoseg: EtelItal): Promise<void> {
    if (!confirm(`Biztosan törlöd: ${lehetoseg.etel_ital_nev}? A szavazatok és a bevásárlólistán a vállalások is törlődnek.`)) return;
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(this.api.lehetosegTorles(lehetoseg.etel_ital_lehetoseg_id));
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.etelital.reload();
    this.folyamatban.set(false);
  }

  // Házigazda: alkoholos-e
  protected async alkoholJelol(lehetoseg: EtelItal, fajta: string): Promise<void> {
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(this.api.alkohol(lehetoseg.etel_ital_lehetoseg_id, fajta));
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.etelital.reload();
    this.folyamatban.set(false);
  }

  protected readonly alkoholFajtak = ALKOHOL_FAJTAK;
  protected readonly szazalek = szazalek;
}

function normal(szoveg: string): string {
  return (szoveg ?? '').toLowerCase().replace('é', 'e');
}
