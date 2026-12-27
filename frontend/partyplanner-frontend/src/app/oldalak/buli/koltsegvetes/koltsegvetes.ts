import { Component, computed, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, min, required, validate, max, maxLength } from '@angular/forms/signals';
import { Buli, Kiadas, Osszesites, Tag } from '../../../modellek';
import { vegpontok } from '../../../api';
import { AuthStore } from '../../../auth/auth-store';
import { BuliApi } from '../../../buli-api';
import { PenzugyekApi } from '../../../penzugyek-api';
import { ezres, szazalek, tagNeve, tagKep, tagSzin, tetelSzin } from '../../../segedek';
import { BuliAllapot } from '../buli-allapot';
import { Profilkep } from '../../../komponensek/profilkep/profilkep';

// Bárki elvállalhatja
const VALLALHATO = 'vallalhato';

interface UjKiadasAdatok {
  megnevezes: string;
  osszeg: number;
  fizeto: string;
  befizetett: number;
}

interface SzerkesztesAdatok {
  megnevezes: string;
  osszeg: number;
  fizeto: string;
}

interface BefizetesAdatok {
  osszeg: number;
}

@Component({
  imports: [Profilkep, FormField, FormRoot, NgTemplateOutlet],
  selector: 'app-koltsegvetes',
  templateUrl: './koltsegvetes.html',
  styleUrl: './koltsegvetes.css',
})
export class Koltsegvetes {
  // Lezajlott buli: csak olvasható
  protected readonly lezajlott = inject(BuliAllapot).lezajlott;

  private readonly api = inject(PenzugyekApi);
  private readonly buliApi = inject(BuliApi);
  private readonly authStore = inject(AuthStore);

  readonly id = input.required<string>();

  // GET kérések
  protected readonly kiadasok = httpResource<Kiadas[]>(() => vegpontok.kiadasok(this.id()), {
    defaultValue: [],
  });

  protected readonly osszesites = httpResource<Osszesites>(() => vegpontok.osszesites(this.id()));

  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  protected readonly buli = httpResource<Buli>(() => vegpontok.buli(this.id()));

  protected readonly folyamatban = signal(false);
  protected readonly hiba = signal('');

  protected readonly VALLALHATO = VALLALHATO;

  // Saját tag
  protected readonly sajatTag = computed(() => {
    const felhasznalo = this.authStore.felhasznalo();
    const lista = this.tagok.hasValue() ? this.tagok.value() : [];
    return lista.find((t) => t.felhasznalo_id === felhasznalo?.felhasznalo_id);
  });

  protected readonly host = computed(() => this.sajatTag()?.tagok_szervezo === 1);

  protected readonly befizetesSzazalek = computed(() =>
    this.osszesites.hasValue()
      ? szazalek(this.osszesites.value().teljes_befizetett, this.osszesites.value().teljes_koltseg)
      : 0,
  );

  // ---------- Egyenlő elosztás ----------

  protected readonly elosztasBe = computed(() => this.buli.hasValue() && this.buli.value().buli_egyenlo_elosztas === 1);

  // Aki nem mondta le
  protected readonly fizetok = computed(() =>
    (this.tagok.hasValue() ? this.tagok.value() : []).filter((t) => t.tagok_statusz !== 0),
  );

  protected readonly egyFore = computed(() => {
    const fo = this.fizetok().length;
    const teljes = this.osszesites.hasValue() ? Number(this.osszesites.value().teljes_koltseg) : 0;
    return fo > 0 ? Math.ceil(teljes / fo) : 0;
  });

  // Kapcsoló
  protected async elosztasValt(bekapcsolva: boolean): Promise<void> {
    await this.muvelet(this.buliApi.elosztas(Number(this.id()), bekapcsolva));
    this.buli.reload();
  }

  // ---------- Új kiadás ----------

  protected readonly urlapLatszik = signal(false);

  protected readonly kiadasModell = signal<UjKiadasAdatok>({ megnevezes: '', osszeg: 0, fizeto: '', befizetett: 0 });

  protected readonly kiadasForm = form(
    this.kiadasModell,
    (path) => {
      required(path.megnevezes, { message: 'A megnevezés kötelező.' });
      maxLength(path.megnevezes, 150, { message: 'Legfeljebb 150 karakter lehet.' });
      min(path.osszeg, 1, { message: 'Az összeg legalább 1 Ft legyen.' });
      max(path.osszeg, 100_000_000, { message: 'Az összeg legfeljebb 100 millió Ft lehet.' });
      required(path.fizeto, { message: 'Válaszd ki, ki fizeti.' });
      min(path.befizetett, 0, { message: 'A befizetett összeg nem lehet negatív.' });
      // Befizetett ≤ összeg
      validate(path.befizetett, ({ value, valueOf }) =>
        value() > valueOf(path.osszeg)
          ? { kind: 'tobb', message: 'A befizetett összeg nem lehet több a kiadásnál.' }
          : null,
      );
    },
    {
      submission: {
        action: async (f) => {
          const adatok = f().value();
          try {
            await firstValueFrom(
              this.api.letrehoz(
                Number(this.id()),
                fizetoId(adatok.fizeto),
                adatok.megnevezes.trim(),
                adatok.osszeg,
                adatok.befizetett,
              ),
            );
            this.frissit();
            this.urlapBezar();
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.megnevezes };
          }
        },
      },
    },
  );

  // Űrlap nyitása
  protected urlapNyit(): void {
    const sajat = this.sajatTag();
    // Alapból saját
    this.kiadasModell.set({ megnevezes: '', osszeg: 0, fizeto: sajat ? String(sajat.tagok_id) : '', befizetett: 0 });
    this.kiadasForm().reset();
    this.urlapLatszik.set(true);
  }

  protected urlapBezar(): void {
    this.urlapLatszik.set(false);
  }

  // ---------- Szerkesztés ----------

  protected readonly szerkesztettTetel = signal<Kiadas | null>(null);

  protected readonly szerkesztesModell = signal<SzerkesztesAdatok>({ megnevezes: '', osszeg: 0, fizeto: '' });

  protected readonly szerkesztesForm = form(
    this.szerkesztesModell,
    (path) => {
      required(path.megnevezes, { message: 'A megnevezés kötelező.' });
      maxLength(path.megnevezes, 150, { message: 'Legfeljebb 150 karakter lehet.' });
      min(path.osszeg, 1, { message: 'Az összeg legalább 1 Ft legyen.' });
      max(path.osszeg, 100_000_000, { message: 'Az összeg legfeljebb 100 millió Ft lehet.' });
      required(path.fizeto, { message: 'Válaszd ki, ki fizeti.' });
    },
    {
      submission: {
        action: async (f) => {
          const tetel = this.szerkesztettTetel();
          if (!tetel) return null;
          const adatok = f().value();
          try {
            await firstValueFrom(
              this.api.modosit(tetel.penzugy_id, adatok.megnevezes.trim(), adatok.osszeg, fizetoId(adatok.fizeto)),
            );
            this.frissit();
            this.szerkesztettTetel.set(null);
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.megnevezes };
          }
        },
      },
    },
  );

  protected szerkesztesNyit(tetel: Kiadas): void {
    this.befizetettTetel.set(null);
    this.szerkesztesModell.set({
      megnevezes: tetel.penzugy_megnevezes,
      osszeg: Number(tetel.penzugy_osszeg),
      fizeto: tetel.tagok_id === null ? VALLALHATO : String(tetel.tagok_id),
    });
    this.szerkesztesForm().reset();
    this.szerkesztettTetel.set(tetel);
  }

  // Szerkesztheti: host vagy a felelős
  protected szerkesztheti(tetel: Kiadas): boolean {
    return this.host() || (tetel.tagok_id !== null && tetel.tagok_id === this.sajatTag()?.tagok_id);
  }

  // Törlés: aki szerkesztheti, az törölheti is
  protected torles(tetel: Kiadas): void {
    const befizetve = tetel.penzugy_befizetett ? ` Már befizettek rá ${ezres(tetel.penzugy_befizetett)} Ft-ot.` : '';
    if (!confirm(`Biztosan törlöd ezt a kiadást: ${tetel.penzugy_megnevezes}?${befizetve}`)) return;
    this.muvelet(this.api.torol(tetel.penzugy_id));
  }

  // ---------- Vállalás ----------

  protected vallal(tetel: Kiadas): void {
    const sajat = this.sajatTag();
    if (!sajat) return;
    this.muvelet(this.api.vallal(tetel.penzugy_id, sajat.tagok_id));
  }

  // Mégsem vállalom (amíg nem fizetett bele)
  protected lemond(tetel: Kiadas): void {
    this.muvelet(this.api.lemond(tetel.penzugy_id));
  }

  // ---------- Befizetés ----------

  protected readonly befizetettTetel = signal<Kiadas | null>(null);

  protected readonly befizetesModell = signal<BefizetesAdatok>({ osszeg: 0 });

  protected readonly befizetesForm = form(
    this.befizetesModell,
    (path) => {
      min(path.osszeg, 1, { message: 'Legalább 1 Ft-ot adj meg.' });
      // Legfeljebb a hátralék
      validate(path.osszeg, ({ value }) => {
        const tetel = this.befizetettTetel();
        return tetel && value() > this.hatralek(tetel)
          ? { kind: 'tobb', message: `Legfeljebb ${this.hatralek(tetel)} Ft van még hátra.` }
          : null;
      });
    },
    {
      submission: {
        action: async (f) => {
          const tetel = this.befizetettTetel();
          if (!tetel) return null;
          try {
            // Hozzáadás az eddigihez
            await firstValueFrom(
              this.api.befizetes(tetel.penzugy_id, Number(tetel.penzugy_befizetett) + f().value().osszeg),
            );
            this.frissit();
            this.befizetettTetel.set(null);
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.osszeg };
          }
        },
      },
    },
  );

  protected befizetesNyit(tetel: Kiadas): void {
    this.szerkesztettTetel.set(null);
    this.befizetesModell.set({ osszeg: this.hatralek(tetel) });
    this.befizetesForm().reset();
    this.befizetettTetel.set(tetel);
  }

  // Csak a felelős fizethet
  protected sajatTetel(tetel: Kiadas): boolean {
    return tetel.tagok_id !== null && tetel.tagok_id === this.sajatTag()?.tagok_id;
  }

  protected hatralek(tetel: Kiadas): number {
    return Number(tetel.penzugy_osszeg) - Number(tetel.penzugy_befizetett);
  }

  // ---------- Közös ----------

  private async muvelet(keres: Observable<unknown>): Promise<void> {
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(keres);
      this.frissit();
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  // Újratöltés
  private frissit(): void {
    this.kiadasok.reload();
    this.osszesites.reload();
  }

  protected felelos(tagokId: number | null): string | null {
    return tagNeve(this.tagok.hasValue() ? this.tagok.value() : [], tagokId);
  }

  protected felelosSzin(tagokId: number | null): string {
    return tagSzin(this.tagok.hasValue() ? this.tagok.value() : [], tagokId);
  }

  protected felelosKep(tagokId: number | null): string | null {
    return tagKep(this.tagok.hasValue() ? this.tagok.value() : [], tagokId);
  }

  protected readonly szazalek = szazalek;
  protected readonly ezres = ezres;
  protected readonly tetelSzin = tetelSzin;
}

// Select értéke → tagok_id
function fizetoId(fizeto: string): number | null {
  return fizeto === VALLALHATO ? null : Number(fizeto);
}
