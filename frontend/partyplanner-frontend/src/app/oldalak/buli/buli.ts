import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { DatePipe, formatDate } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { NavigationEnd, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { filter, firstValueFrom, map } from 'rxjs';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Buli, Tag } from '../../modellek';
import { vegpontok } from '../../api';
import { AuthStore } from '../../auth/auth-store';
import { BuliApi } from '../../buli-api';
import { Fejlec } from '../../komponensek/fejlec/fejlec';
import { Felugro } from '../../komponensek/felugro/felugro';
import { BuliAllapot } from './buli-allapot';
import { DiszQr } from '../../komponensek/disz-qr/disz-qr';

interface Ful {
  utvonal: string;
  cim: string;
}

interface BuliAdatok {
  nev: string;
  datum: string;
  helyszin: string;
}

@Component({
  imports: [Fejlec, Felugro, DiszQr, RouterLink, RouterLinkActive, RouterOutlet, DatePipe, FormField, FormRoot],
  selector: 'app-buli',
  templateUrl: './buli.html',
  styleUrl: './buli.css',
  providers: [BuliAllapot],
})
export class BuliOldal {
  private readonly api = inject(BuliApi);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  // GET
  protected readonly buli = httpResource<Buli>(() => vegpontok.buli(this.id()));
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  // Host
  protected readonly host = computed(() => {
    const felhasznalo = this.authStore.felhasznalo();
    const lista = this.tagok.hasValue() ? this.tagok.value() : [];
    const sajat = lista.find((t) => t.felhasznalo_id === felhasznalo?.felhasznalo_id);
    return sajat?.tagok_szervezo === 1;
  });

  protected readonly fulek: Ful[] = [
    { utvonal: 'attekintes', cim: 'Áttekintés' },
    { utvonal: 'resztvevok', cim: 'Résztvevők' },
    { utvonal: 'koltsegvetes', cim: 'Költségvetés' },
    { utvonal: 'teendok', cim: 'Teendők' },
    { utvonal: 'szavazas', cim: 'Szavazás' },
    { utvonal: 'ajanlo', cim: 'Ételajánló' },
    { utvonal: 'bevasarlas', cim: 'Bevásárlólista' },
    { utvonal: 'playlist', cim: 'Playlist' },
  ];

  // Fülváltáskor maradjon a görgetés
  private readonly gorgetesMegtartas = this.router.events
    .pipe(
      filter((e) => e instanceof NavigationStart || e instanceof NavigationEnd),
      takeUntilDestroyed(),
    )
    .subscribe((e) => {
      const fo = document.querySelector<HTMLElement>('main.oldal');
      if (!fo) return;
      if (e instanceof NavigationStart) {
        fo.dataset['gorgetes'] = String(window.scrollY);
        fo.style.minHeight = fo.offsetHeight + 'px';
      } else {
        const y = Number(fo.dataset['gorgetes'] ?? 0);
        requestAnimationFrame(() => window.scrollTo({ top: y }));
        setTimeout(() => (fo.style.minHeight = ''), 1500);
      }
    });

  // Aktuális fül
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly attekintesen = computed(() => this.url().includes('/attekintes'));

  // Visszaszámlálás
  protected readonly hatralevoNapok = computed(() => {
    if (!this.buli.hasValue()) return -1;
    const buliNapja = new Date(this.buli.value().buli_datum);
    buliNapja.setHours(0, 0, 0, 0);
    const ma = new Date();
    ma.setHours(0, 0, 0, 0);
    return Math.round((buliNapja.getTime() - ma.getTime()) / 86_400_000);
  });

  protected readonly hatralevoHetek = computed(() => Math.max(0, Math.floor(this.hatralevoNapok() / 7)));

  // Lezajlott buli: csak megtekinthető
  private readonly allapot = inject(BuliAllapot);
  protected readonly lezajlott = this.allapot.lezajlott.asReadonly();
  private readonly lezajlottFigyelo = effect(() =>
    this.allapot.lezajlott.set(this.buli.hasValue() && this.hatralevoNapok() < 0),
  );

  protected readonly szerkesztes = signal(false);
  protected readonly torlesKerdes = signal(false);
  protected readonly torlesFolyamatban = signal(false);
  protected readonly torlesHiba = signal('');

  // Űrlap adatai
  protected readonly modell = linkedSignal<BuliAdatok>(() => this.alapAdatok());

  // Szerkesztő űrlap
  protected readonly buliForm = form(
    this.modell,
    (path) => {
      required(path.nev, { message: 'A buli neve kötelező.' });
      required(path.datum, { message: 'A dátum kötelező.' });
    },
    {
      submission: {
        action: async (f) => {
          const adatok = f().value();
          const felhasznalo = this.authStore.felhasznalo();
          if (!felhasznalo || !this.buli.hasValue()) return null;
          try {
            await firstValueFrom(
              this.api.modosit(
                this.buli.value().buli_id,
                adatok.nev.trim(),
                adatok.datum,
                adatok.helyszin.trim(),
                felhasznalo.felhasznalo_id,
              ),
            );
            this.buli.reload();
            this.szerkesztes.set(false);
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.nev };
          }
        },
      },
    },
  );

  // Szerkesztés nyitása
  protected szerkesztesNyit(): void {
    this.modell.set(this.alapAdatok());
    this.buliForm().reset();
    this.szerkesztes.set(true);
  }

  // Mégse
  protected megse(): void {
    this.modell.set(this.alapAdatok());
    this.buliForm().reset();
    this.szerkesztes.set(false);
  }

  // Betöltött adatok
  private alapAdatok(): BuliAdatok {
    if (!this.buli.hasValue()) return { nev: '', datum: '', helyszin: '' };
    const b = this.buli.value();
    return {
      nev: b.buli_nev,
      datum: formatDate(b.buli_datum, 'yyyy-MM-dd', 'en-US'),
      helyszin: b.buli_helyszin ?? '',
    };
  }

  // Törlés
  protected async torles(): Promise<void> {
    if (!this.buli.hasValue()) return;
    this.torlesFolyamatban.set(true);
    this.torlesHiba.set('');
    try {
      await firstValueFrom(this.api.torol(this.buli.value().buli_id));
      await this.router.navigateByUrl('/bulik');
    } catch (hiba) {
      this.torlesHiba.set((hiba as Error).message);
      this.torlesFolyamatban.set(false);
    }
  }
}
