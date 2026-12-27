import { Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, required, validate, maxLength } from '@angular/forms/signals';
import { Tag, Teendo } from '../../../modellek';
import { vegpontok } from '../../../api';
import { AuthStore } from '../../../auth/auth-store';
import { TeendokApi } from '../../../teendok-api';
import { hataridoCimke, idoNormal, tagKep, tagNeve, tagSzin } from '../../../segedek';
import { BuliAllapot } from '../buli-allapot';
import { Profilkep } from '../../../komponensek/profilkep/profilkep';

type Allapot = 'nyitott' | 'hozzarendelve' | 'kesz';

interface UjTeendoAdatok {
  nev: string;
  datum: string;
  ido: string;
  felelos: string;
}

const URES: UjTeendoAdatok = { nev: '', datum: '', ido: '', felelos: '' };

// Gyűrű kerülete (r = 48)
const KERULET = 2 * Math.PI * 48;

@Component({
  imports: [Profilkep, DatePipe, FormField, FormRoot, RouterLink],
  selector: 'app-teendok',
  templateUrl: './teendok.html',
  styleUrl: './teendok.css',
})
export class Teendok {
  // Lezajlott buli: csak olvasható
  protected readonly lezajlott = inject(BuliAllapot).lezajlott;

  private readonly api = inject(TeendokApi);
  private readonly authStore = inject(AuthStore);

  readonly id = input.required<string>();

  // GET kérések
  protected readonly teendok = httpResource<Teendo[]>(() => vegpontok.teendok(this.id()), {
    defaultValue: [],
  });

  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  protected readonly aktivFul = signal<Allapot>('nyitott');

  // Saját tag
  protected readonly sajatTag = computed(() => {
    const felhasznalo = this.authStore.felhasznalo();
    const lista = this.tagok.hasValue() ? this.tagok.value() : [];
    return lista.find((t) => t.felhasznalo_id === felhasznalo?.felhasznalo_id);
  });

  protected readonly host = computed(() => this.sajatTag()?.tagok_szervezo === 1);

  // Oszlopokra bontás
  protected readonly oszlopok = computed(() => {
    const lista = this.teendok.hasValue() ? this.teendok.value() : [];
    return [
      {
        kulcs: 'nyitott' as Allapot,
        cim: 'Nyitott',
        elemek: lista.filter((t) => t.teendo_statusz !== 1 && !this.vanGazdaja(t)),
      },
      {
        kulcs: 'hozzarendelve' as Allapot,
        cim: 'Hozzárendelve',
        elemek: lista.filter((t) => t.teendo_statusz !== 1 && this.vanGazdaja(t)),
      },
      {
        kulcs: 'kesz' as Allapot,
        cim: 'Kész',
        elemek: lista.filter((t) => t.teendo_statusz === 1),
      },
    ];
  });

  // A bevásárlásnak akkor van gazdája, ha minden tételét elvállalták
  private vanGazdaja(t: Teendo): boolean {
    return t.bevasarlas ? t.bevasarlas.vallalt === t.bevasarlas.osszes : t.tagok_id !== null;
  }

  // ---------- Összegző ----------

  private readonly lista = computed(() => (this.teendok.hasValue() ? this.teendok.value() : []));

  protected readonly keszDb = computed(() => this.lista().filter((t) => t.teendo_statusz === 1).length);

  protected readonly keszSzazalek = computed(() =>
    this.lista().length ? Math.round((this.keszDb() / this.lista().length) * 100) : 0,
  );

  protected readonly gyuruIv = computed(() => `${(this.keszSzazalek() / 100) * KERULET} ${KERULET}`);

  private readonly nyitottak = computed(() => this.lista().filter((t) => t.teendo_statusz !== 1));

  protected readonly lejartDb = computed(
    () => this.nyitottak().filter((t) => t.teendo_hatarido && new Date(t.teendo_hatarido) < new Date()).length,
  );

  // Legközelebbi, még nem lejárt határidő
  protected readonly kovetkezo = computed(() => {
    const most = Date.now();
    return (
      this.nyitottak()
        .filter((t) => t.teendo_hatarido && new Date(t.teendo_hatarido).getTime() >= most)
        .sort((a, b) => new Date(a.teendo_hatarido!).getTime() - new Date(b.teendo_hatarido!).getTime())[0] ??
      null
    );
  });

  // Határidő szövege és színe
  protected hataridoCimke(t: Teendo): { szoveg: string; osztaly: string } {
    return hataridoCimke(t.teendo_hatarido);
  }

  protected readonly urlapLatszik = signal(false);
  protected readonly folyamatban = signal(false);
  protected readonly hiba = signal('');

  protected readonly modell = signal<UjTeendoAdatok>({ ...URES });

  // Új teendő űrlap
  protected readonly teendoForm = form(
    this.modell,
    (path) => {
      required(path.nev, { message: 'A teendő neve kötelező.' });
      maxLength(path.nev, 255, { message: 'Legfeljebb 255 karakter lehet.' });
      // Időpont formátum
      validate(path.ido, ({ value }) =>
        value().trim() && !idoNormal(value())
          ? { kind: 'ido', message: 'Adj meg érvényes időpontot, pl. 18:30.' }
          : null,
      );
      // Időponthoz dátum
      validate(path.datum, ({ value, valueOf }) =>
        !value() && valueOf(path.ido).trim()
          ? { kind: 'datum', message: 'Az időponthoz dátumot is adj meg.' }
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
                adatok.nev.trim(),
                // MySQL formátum
                adatok.datum ? `${adatok.datum} ${idoNormal(adatok.ido) ?? '00:00'}` : null,
                adatok.felelos ? Number(adatok.felelos) : null,
              ),
            );
            this.teendok.reload();
            this.urlapBezar();
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.nev };
          }
        },
      },
    },
  );

  // Űrlap bezárása
  protected urlapBezar(): void {
    this.modell.set({ ...URES });
    this.teendoForm().reset();
    this.urlapLatszik.set(false);
  }

  // Vállalom
  protected vallal(teendo: Teendo): void {
    const sajat = this.sajatTag();
    if (!sajat) return;
    this.muvelet(this.api.vallal(teendo.teendo_id, sajat.tagok_id));
  }

  // Mégsem vállalom
  protected lemond(teendo: Teendo): void {
    this.muvelet(this.api.lemond(teendo.teendo_id));
  }

  // Kiosztás: a szervező bárkinek adhatja
  protected kioszt(teendo: Teendo, tagokId: string): void {
    this.muvelet(this.api.kioszt(teendo.teendo_id, tagokId ? Number(tagokId) : null));
  }

  // Késznek a felelős vagy a szervező jelölheti
  protected jelolheti(teendo: Teendo): boolean {
    return this.host() || (teendo.tagok_id !== null && teendo.tagok_id === this.sajatTag()?.tagok_id);
  }

  // Kész / Mégsem kész
  protected statuszValtas(teendo: Teendo): void {
    this.muvelet(this.api.statuszModosit(teendo.teendo_id, teendo.teendo_statusz === 1 ? 0 : 1));
  }

  // Törlés
  protected torles(teendo: Teendo): void {
    if (!confirm(`Biztosan törlöd ezt a teendőt: ${teendo.teendo_nev}?`)) return;
    this.muvelet(this.api.torol(teendo.teendo_id));
  }

  // Közös futtatás
  private async muvelet(keres: Observable<unknown>): Promise<void> {
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(keres);
      this.teendok.reload();
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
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

}
