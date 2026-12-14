import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Buli, Osszesites, Tag } from '../../modellek';
import { vegpontok } from '../../api';
import { ezres } from '../../segedek';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-buli-kartya',
  templateUrl: './buli-kartya.html',
  styleUrl: './buli-kartya.css',
})
export class BuliKartya {
  readonly buli = input.required<Buli>();

  // GET kérések
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.buli().buli_id), {
    defaultValue: [],
  });

  protected readonly osszesites = httpResource<Osszesites>(() =>
    vegpontok.osszesites(this.buli().buli_id),
  );

  protected readonly tagokSzama = computed(() => (this.tagok.hasValue() ? this.tagok.value().length : 0));

  protected readonly elfogadta = computed(() =>
    this.tagok.hasValue() ? this.tagok.value().filter((t) => t.tagok_statusz === 1).length : 0,
  );

  // Hátralévő napok
  protected readonly hatralevoNapok = computed(() => {
    const buliNapja = new Date(this.buli().buli_datum);
    buliNapja.setHours(0, 0, 0, 0);
    const ma = new Date();
    ma.setHours(0, 0, 0, 0);
    return Math.round((buliNapja.getTime() - ma.getTime()) / 86_400_000);
  });

  // Látványterv: minden buli saját színt kap
  protected readonly szinIndex = computed(() => this.buli().buli_id % 3);

  protected readonly napSzama = computed(() => new Date(this.buli().buli_datum).getDate());

  protected readonly ezres = ezres;

  protected readonly befizetesSzazalek = computed(() => {
    if (!this.osszesites.hasValue()) return 0;
    const teljes = Number(this.osszesites.value().teljes_koltseg);
    const befizetett = Number(this.osszesites.value().teljes_befizetett);
    return teljes > 0 ? Math.min(100, Math.round((befizetett / teljes) * 100)) : 0;
  });
}
