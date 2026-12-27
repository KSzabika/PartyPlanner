import { Component, computed, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Buli } from '../../modellek';
import { vegpontok } from '../../api';
import { AuthStore } from '../../auth/auth-store';
import { Fejlec } from '../../komponensek/fejlec/fejlec';
import { BuliKartya } from '../../komponensek/buli-kartya/buli-kartya';

@Component({
  imports: [RouterLink, Fejlec, BuliKartya],
  selector: 'app-bulijaim',
  templateUrl: './bulijaim.html',
  styleUrl: './bulijaim.css',
})
export class Bulijaim {
  private readonly authStore = inject(AuthStore);

  // GET – csak a bejelentkezett felhasználó bulijai
  protected readonly bulik = httpResource<Buli[]>(
    () => (this.authStore.bejelentkezve() ? vegpontok.sajatBulik() : undefined),
    { defaultValue: [] },
  );

  protected readonly aktivFul = signal<'aktualis' | 'archivalt'>('aktualis');

  // Szétválogatás dátum szerint
  private readonly ma = computed(() => {
    const nap = new Date();
    nap.setHours(0, 0, 0, 0);
    return nap.getTime();
  });

  private lezajlott(buli: Buli): boolean {
    const buliNapja = new Date(buli.buli_datum);
    buliNapja.setHours(0, 0, 0, 0);
    return buliNapja.getTime() < this.ma();
  }

  protected readonly aktualis = computed(() =>
    (this.bulik.hasValue() ? this.bulik.value() : []).filter((b) => !this.lezajlott(b)),
  );

  protected readonly nev = computed(() => this.authStore.felhasznalo()?.felhasznalo_nev ?? '');

  // Napok a legközelebbi buliig (null, ha nincs ilyen)
  protected readonly kovetkezoNap = computed(() => {
    const napok = this.aktualis().map((b) => {
      const nap = new Date(b.buli_datum);
      nap.setHours(0, 0, 0, 0);
      return Math.round((nap.getTime() - this.ma()) / 86_400_000);
    });
    return napok.length ? Math.min(...napok) : null;
  });

  // Lezajlott bulik, amelyekhez még nem töltötted ki a kérdőívet
  protected readonly kerdoivre = computed(() => (this.bulik.hasValue() ? this.bulik.value() : []).filter((b) => b.kerdoiv_var));

  // Legutóbbi elöl
  protected readonly archivalt = computed(() =>
    (this.bulik.hasValue() ? this.bulik.value() : []).filter((b) => this.lezajlott(b)).reverse(),
  );
}
