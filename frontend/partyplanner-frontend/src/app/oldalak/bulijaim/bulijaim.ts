import { Component, inject } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { Buli } from '../../modellek';
import { vegpontok } from '../../api';
import { AuthStore } from '../../auth/auth-store';
import { Fejlec } from '../../komponensek/fejlec/fejlec';
import { BuliKartya } from '../../komponensek/buli-kartya/buli-kartya';

@Component({
  imports: [Fejlec, BuliKartya],
  selector: 'app-bulijaim',
  templateUrl: './bulijaim.html',
  styleUrl: './bulijaim.css',
})
export class Bulijaim {
  private readonly authStore = inject(AuthStore);

  // GET – csak a bejelentkezett felhasználó bulijai
  protected readonly bulik = httpResource<Buli[]>(
    () => {
      const felhasznalo = this.authStore.felhasznalo();
      return felhasznalo ? vegpontok.sajatBulik(felhasznalo.felhasznalo_id) : undefined;
    },
    { defaultValue: [] },
  );
}
