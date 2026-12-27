import { Component, computed, inject, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, maxLength, minLength, required } from '@angular/forms/signals';
import { httpResource } from '@angular/common/http';
import { API, profilValtozat } from '../../api';
import { Felhasznalo } from '../../modellek';
import { AuthStore } from '../../auth/auth-store';
import { FelhasznaloApi } from '../../auth/felhasznalo-api';
import { AVATAROK, AVATAR_SZINEK, avatarSzin, monogram } from '../../segedek';
import { Felugro } from '../felugro/felugro';
import { Profilkep } from '../profilkep/profilkep';

// Profil felugró: név, profilkép és a háttere
@Component({
  imports: [Profilkep, Felugro, FormField, FormRoot],
  selector: 'app-profil',
  templateUrl: './profil.html',
  styleUrl: './profil.css',
})
export class Profil {
  private readonly api = inject(FelhasznaloApi);
  protected readonly authStore = inject(AuthStore);

  readonly bezar = output<void>();

  protected readonly szinek = AVATAR_SZINEK;
  protected readonly avatarok = AVATAROK;

  // A születési dátum csak akkor adható meg, ha még hiányzik (régi fiókok)
  private readonly adatok = httpResource<Felhasznalo>(() => `${API}/felhasznalok/en`);
  protected readonly datumHianyzik = computed(
    () => this.adatok.hasValue() && !this.adatok.value().felhasznalo_szuletesi_datum,
  );
  protected readonly monogram = monogram;

  protected readonly modell = signal(this.alapAdatok());

  protected readonly profilForm = form(
    this.modell,
    (path) => {
      required(path.nev, { message: 'A név kötelező.' });
      minLength(path.nev, 3, { message: 'Legalább 3 karakter legyen.' });
      maxLength(path.nev, 50, { message: 'Legfeljebb 50 karakter lehet.' });
    },
    {
      submission: {
        action: async (f) => {
          const { nev, szin, avatar, szuletes } = f().value();
          try {
            this.authStore.frissit(await firstValueFrom(this.api.profil(nev.trim(), szin, avatar || null, szuletes || null)));
            profilValtozat.update((v) => v + 1);
            this.bezar.emit();
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.nev };
          }
        },
      },
    },
  );

  protected szinValaszt(szin: string): void {
    this.profilForm.szin().value.set(szin);
  }

  protected avatarValaszt(avatar: string): void {
    this.profilForm.avatar().value.set(avatar);
  }

  private alapAdatok(): { nev: string; szin: string; avatar: string; szuletes: string } {
    const f = this.authStore.felhasznalo();
    return {
      nev: f?.felhasznalo_nev ?? '',
      szin: avatarSzin(f?.felhasznalo_id, f?.felhasznalo_szin),
      avatar: AVATAROK.find((a) => a === f?.felhasznalo_avatar) ?? '',
      szuletes: '',
    };
  }
}
