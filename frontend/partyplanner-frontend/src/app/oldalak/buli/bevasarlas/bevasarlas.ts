import { Component, computed, inject, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, validate } from '@angular/forms/signals';
import { BevasarlasTetel, Tag, Vallalas } from '../../../modellek';
import { vegpontok } from '../../../api';
import { AuthStore } from '../../../auth/auth-store';
import { BevasarlasApi } from '../../../bevasarlas-api';
import { monogram, tartomany, tizedes } from '../../../segedek';
import { BuliAllapot } from '../buli-allapot';

@Component({
  imports: [FormField, FormRoot, RouterLink],
  selector: 'app-bevasarlas',
  templateUrl: './bevasarlas.html',
  styleUrl: './bevasarlas.css',
})
export class Bevasarlas {
  // Lezajlott buli: csak olvasható
  protected readonly lezajlott = inject(BuliAllapot).lezajlott;

  private readonly api = inject(BevasarlasApi);
  private readonly authStore = inject(AuthStore);

  readonly id = input.required<string>();

  // GET
  protected readonly lista = httpResource<BevasarlasTetel[]>(() => vegpontok.bevasarlas(this.id()), {
    defaultValue: [],
  });
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  // Saját tag
  protected readonly sajatTag = computed(() => {
    const felhasznalo = this.authStore.felhasznalo();
    const lista = this.tagok.hasValue() ? this.tagok.value() : [];
    return lista.find((t) => t.felhasznalo_id === felhasznalo?.felhasznalo_id);
  });

  // Étel / ital szétválogatás
  protected readonly teruletek = computed(() => {
    const lista = this.lista.hasValue() ? this.lista.value() : [];
    return [
      { cim: 'Étel', ikon: '🍕', tetelek: lista.filter((t) => t.tipus === 'etel') },
      { cim: 'Ital', ikon: '🥤', tetelek: lista.filter((t) => t.tipus === 'ital') },
    ].filter((t) => t.tetelek.length > 0);
  });

  protected readonly folyamatban = signal(false);
  protected readonly hiba = signal('');

  // ---------- Vállalás ----------

  protected readonly nyitottTetel = signal<BevasarlasTetel | null>(null);

  protected readonly modell = signal({ mennyiseg: 0 });

  protected readonly vallalasForm = form(
    this.modell,
    (path) => {
      validate(path.mennyiseg, ({ value }) =>
        value() > 0 ? null : { kind: 'keves', message: 'Adj meg egy mennyiséget.' },
      );
      // Legfeljebb ami még hiányzik
      validate(path.mennyiseg, ({ value }) => {
        const tetel = this.nyitottTetel();
        return tetel && value() > tetel.hianyzik_max
          ? { kind: 'tobb', message: `Legfeljebb ${tizedes(tetel.hianyzik_max)} ${tetel.egyseg} kell még.` }
          : null;
      });
    },
    {
      submission: {
        action: async (f) => {
          const tetel = this.nyitottTetel();
          const sajat = this.sajatTag();
          if (!tetel || !sajat) return null;
          try {
            await firstValueFrom(
              this.api.vallal(tetel.etel_ital_lehetoseg_id, sajat.tagok_id, f().value().mennyiseg),
            );
            this.lista.reload();
            this.nyitottTetel.set(null);
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.mennyiseg };
          }
        },
      },
    },
  );

  protected vallalasNyit(tetel: BevasarlasTetel): void {
    this.modell.set({ mennyiseg: tetel.hianyzik_min || tetel.hianyzik_max });
    this.vallalasForm().reset();
    this.nyitottTetel.set(tetel);
  }

  // Még nem vállalt belőle, és kell is még
  protected vallalhato(tetel: BevasarlasTetel): boolean {
    const sajat = this.sajatTag();
    return !!sajat && tetel.hianyzik_max > 0 && !tetel.vallalasok.some((v) => v.tagok_id === sajat.tagok_id);
  }

  // ---------- Saját vállalás ----------

  protected megvette(v: Vallalas): void {
    this.muvelet(this.api.megvette(v.bevasarlas_id, v.tagok_id, !v.bevasarlas_megvette));
  }

  protected visszavon(v: Vallalas): void {
    this.muvelet(this.api.visszavon(v.bevasarlas_id, v.tagok_id));
  }

  // Közös futtatás
  private async muvelet(keres: Observable<unknown>): Promise<void> {
    this.folyamatban.set(true);
    this.hiba.set('');
    try {
      await firstValueFrom(keres);
      this.lista.reload();
    } catch (hiba) {
      this.hiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  protected readonly monogram = monogram;
  protected readonly tartomany = tartomany;
  protected readonly szam = tizedes;
}
