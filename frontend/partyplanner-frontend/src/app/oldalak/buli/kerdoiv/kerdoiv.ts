import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { applyEach, form, FormField, FormRoot, validate } from '@angular/forms/signals';
import { Kerdoiv, KerdoivTetel, MaradekValasz } from '../../../modellek';
import { vegpontok } from '../../../api';
import { KerdoivApi } from '../../../kerdoiv-api';
import { BuliAllapot } from '../buli-allapot';
import { statuszCimke, tartomany, tizedes } from '../../../segedek';

interface VendegSor {
  tagok_id: number;
  nev: string;
  statusz: number | null;
  ottVolt: boolean;
}

interface TetelSor {
  id: number;
  nev: string;
  egyseg: string;
  // Az ajánlott mennyiség alja és teteje, egy koppintással választható
  ajanlott: string[];
  vett: string;
  valasz: MaradekValasz | '';
  maradt: string;
}

interface KerdoivAdatok {
  vendegek: VendegSor[];
  tovabbi: number;
  tetelek: TetelSor[];
  hozzajarulas: boolean;
}

@Component({
  imports: [FormField, FormRoot],
  selector: 'app-kerdoiv',
  templateUrl: './kerdoiv.html',
  styleUrl: './kerdoiv.css',
})
export class KerdoivOldal {
  private readonly api = inject(KerdoivApi);
  private readonly allapot = inject(BuliAllapot);

  readonly id = input.required<string>();

  // GET
  protected readonly kerdoiv = httpResource<Kerdoiv>(() => vegpontok.kerdoiv(this.id()));

  protected readonly hibaSzoveg = computed(() => {
    const hiba = this.kerdoiv.error();
    if (hiba instanceof HttpErrorResponse && hiba.status === 403) return 'A kérdőívet csak a házigazda töltheti ki.';
    if (hiba instanceof HttpErrorResponse && hiba.status === 400) return 'A kérdőív a buli után tölthető ki.';
    return 'Nem sikerült betölteni a kérdőívet.';
  });

  // Kitöltés után az eredmény látszik, onnan lehet újra szerkeszteni
  protected readonly szerkesztes = signal(false);

  protected readonly valaszok: { ertek: MaradekValasz; szoveg: string }[] = [
    { ertek: 'hiany', szoveg: 'Idő előtt elfogyott' },
    { ertek: 'semmi', szoveg: 'Semmi, pont elég volt' },
    { ertek: 'keves', szoveg: 'Kevés' },
    { ertek: 'fele', szoveg: 'Kb. a fele' },
    { ertek: 'sok', szoveg: 'Sok' },
  ];

  // Űrlap adatai: a szerverről előtöltve
  protected readonly modell = linkedSignal<KerdoivAdatok>(() => this.alapAdatok());

  protected readonly urlap = form(
    this.modell,
    (path) => {
      validate(path.tovabbi, ({ value }) =>
        Number.isInteger(value()) && value() >= 0
          ? null
          : { kind: 'szam', message: 'Egész számot írj be (0, ha nem volt ilyen vendég).' },
      );
      validate(path.tovabbi, ({ value, valueOf }) =>
        value() + valueOf(path.vendegek).filter((v) => v.ottVolt).length > 0
          ? null
          : { kind: 'ures', message: 'Jelöld be, kik voltak ott.' },
      );
      applyEach(path.tetelek, (tetel) => {
        validate(tetel.vett, ({ value }) => {
          const vett = szamma(value());
          return vett === null || vett < 0
            ? { kind: 'vett', message: 'Írd be, mennyit vettetek (0, ha végül semennyit).' }
            : null;
        });
        validate(tetel.valasz, ({ value, valueOf }) =>
          value() === '' && szamma(valueOf(tetel.vett)) !== 0
            ? { kind: 'valasz', message: 'Válaszd ki, mennyi maradt.' }
            : null,
        );
        validate(tetel.maradt, ({ value, valueOf }) => {
          if (!value().trim()) return null; // nem kötelező
          const maradt = szamma(value());
          if (maradt === null || maradt < 0) return { kind: 'szam', message: 'Ez nem érvényes mennyiség.' };
          return maradt > (szamma(valueOf(tetel.vett)) ?? 0)
            ? { kind: 'tobb', message: 'Nem maradhatott több, mint amennyit vettetek.' }
            : null;
        });
      });
    },
    {
      submission: {
        action: async (f) => {
          const adatok = f().value();
          try {
            await firstValueFrom(
              this.api.mentes(Number(this.id()), {
                ott_voltak: adatok.vendegek.filter((v) => v.ottVolt).map((v) => v.tagok_id),
                tovabbi_vendegek: adatok.tovabbi,
                kutatasi_hozzajarulas: adatok.hozzajarulas,
                valaszok: adatok.tetelek.map((t) => ({
                  etel_ital_lehetoseg_id: t.id,
                  vett_mennyiseg: szamma(t.vett) ?? 0,
                  maradek_valasz: t.valasz || null,
                  maradt_mennyiseg: szamma(t.maradt),
                })),
              }),
            );
            this.kerdoiv.reload();
            this.allapot.kerdoivVar.set(false);
            this.szerkesztes.set(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.hozzajarulas };
          }
        },
      },
    },
  );

  protected readonly ottVoltak = computed(
    () => this.modell().vendegek.filter((v) => v.ottVolt).length + (this.modell().tovabbi || 0),
  );

  protected szerkesztesNyit(): void {
    this.modell.set(this.alapAdatok());
    this.urlap().reset();
    this.szerkesztes.set(true);
  }

  private alapAdatok(): KerdoivAdatok {
    if (!this.kerdoiv.hasValue()) return { vendegek: [], tovabbi: 0, tetelek: [], hozzajarulas: false };
    const k = this.kerdoiv.value();
    return {
      vendegek: k.tagok.map((t) => ({
        tagok_id: t.tagok_id,
        nev: t.felhasznalo_nev,
        statusz: t.tagok_statusz,
        ottVolt: t.ott_volt,
      })),
      tovabbi: k.tovabbi_vendegek,
      tetelek: k.tetelek.map((t) => ({
        id: t.etel_ital_lehetoseg_id,
        nev: t.etel_ital_nev,
        egyseg: t.egyseg,
        ajanlott:
          t.ajanlas_elore && t.ajanlott_max > 0
            ? [...new Set([tizedes(t.ajanlott_min), tizedes(t.ajanlott_max)])]
            : [],
        vett: t.vett_mennyiseg === null ? '' : tizedes(t.vett_mennyiseg),
        valasz: t.maradek_valasz ?? '',
        maradt: t.maradt_mennyiseg === null ? '' : tizedes(t.maradt_mennyiseg),
      })),
      hozzajarulas: k.kutatasi_hozzajarulas,
    };
  }

  // ---------- Eredmény ----------

  protected valaszSzoveg(t: KerdoivTetel): string {
    const valasz = this.valaszok.find((v) => v.ertek === t.maradek_valasz)?.szoveg.toLowerCase() ?? '';
    return t.maradek_valasz === 'hiany' ? valasz : `maradt: ${valasz}`;
  }

  protected kovetkezo(valtozas: number): { szoveg: string; osztaly: string } {
    if (valtozas === 0) return { szoveg: 'Legközelebb is ennyit ajánlunk', osztaly: 'cimke-zold' };
    return valtozas < 0
      ? { szoveg: `Legközelebb ${-valtozas}%-kal kevesebbet ajánlunk`, osztaly: 'cimke-sarga' }
      : { szoveg: `Legközelebb ${valtozas}%-kal többet ajánlunk`, osztaly: 'cimke-lila' };
  }

  // Miért változik? Csak akkor írjuk ki, ha nem maga a válasz magyarázza
  protected indok(t: KerdoivTetel): string {
    if (!t.valtozas || !this.kerdoiv.hasValue()) return '';
    const okok: string[] = [];
    const vett = t.vett_mennyiseg ?? 0;
    if (vett > t.ajanlott_max) okok.push('a javasoltnál többet vettetek');
    if (vett < t.ajanlott_min) okok.push('a javasoltnál kevesebbet vettetek');
    const { letszam_tenyleges: jott, letszam_becsult: vart } = this.kerdoiv.value();
    if (t.maradek_valasz !== 'semmi' && jott !== null && Math.abs(jott - vart) >= 1) {
      okok.push(`${jott} vendég jött a várt ${tizedes(vart)} helyett`);
    }
    return okok.length ? `Figyelembe vettük, hogy ${okok.join(', és ')}.` : '';
  }

  protected readonly tartomany = tartomany;
  protected readonly szam = tizedes;
  protected readonly statuszCimke = statuszCimke;
}

// "2,5" → 2.5; üres vagy hibás → null
function szamma(szoveg: string): number | null {
  const s = szoveg.trim().replace(',', '.');
  return s !== '' && Number.isFinite(Number(s)) ? Number(s) : null;
}
