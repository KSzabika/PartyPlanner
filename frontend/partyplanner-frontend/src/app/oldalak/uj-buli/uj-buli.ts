import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, required, validate, maxLength } from '@angular/forms/signals';
import { AuthStore } from '../../auth/auth-store';
import { BuliApi } from '../../buli-api';
import { Fejlec } from '../../komponensek/fejlec/fejlec';
import { SzinValaszto } from '../../komponensek/szin-valaszto/szin-valaszto';
import { maiDatum, mentesTorles, mentettModell } from '../../segedek';

interface UjBuliAdatok {
  nev: string;
  datum: string;
  helyszin: string;
  szin: string;
}

@Component({
  imports: [FormField, FormRoot, RouterLink, Fejlec, SzinValaszto, DatePipe],
  selector: 'app-uj-buli',
  templateUrl: './uj-buli.html',
  styleUrl: './uj-buli.css',
})
export class UjBuli {
  private readonly api = inject(BuliApi);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  // Frissítéskor megmarad
  protected readonly modell = mentettModell<UjBuliAdatok>('uj-buli-urlap', {
    nev: '',
    datum: '',
    helyszin: '',
    szin: 'lila',
  });

  protected readonly ma = maiDatum();

  // Előnézet
  protected readonly napSzama = computed(() => {
    const datum = this.modell().datum;
    return datum ? new Date(datum).getDate() : '';
  });

  protected readonly hatralevo = computed(() => {
    const datum = this.modell().datum;
    if (!datum) return null;
    const nap = new Date(datum);
    nap.setHours(0, 0, 0, 0);
    const ma = new Date();
    ma.setHours(0, 0, 0, 0);
    const kulonbseg = Math.round((nap.getTime() - ma.getTime()) / 86_400_000);
    return Number.isFinite(kulonbseg) ? Math.max(0, kulonbseg) : null;
  });

  // Űrlap
  protected readonly buliForm = form(
    this.modell,
    (path) => {
      required(path.nev, { message: 'A buli neve kötelező.' });
      required(path.datum, { message: 'A dátum kötelező.' });
      validate(path.datum, ({ value }) =>
        value() && value() < maiDatum() ? { kind: 'mult', message: 'A buli napja nem lehet a múltban.' } : null,
      );
      maxLength(path.nev, 150, { message: 'Legfeljebb 150 karakter lehet.' });
      maxLength(path.helyszin, 255, { message: 'Legfeljebb 255 karakter lehet.' });
    },
    {
      // Beküldés
      submission: {
        action: async (f) => {
          const adatok = f().value();
          const felhasznalo = this.authStore.felhasznalo();
          if (!felhasznalo) return null;
          try {
            const uj = await firstValueFrom(
              this.api.letrehoz(
                adatok.nev.trim(),
                felhasznalo.felhasznalo_id,
                adatok.datum,
                adatok.helyszin.trim(),
                adatok.szin,
              ),
            );
            mentesTorles('uj-buli-urlap');
            await this.router.navigate(['/buli', uj.buli_id]);
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.nev };
          }
        },
      },
    },
  );
}
