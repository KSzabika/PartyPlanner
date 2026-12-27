import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { DatePipe, formatDate } from '@angular/common';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { NavigationEnd, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { filter, firstValueFrom, map } from 'rxjs';
import { form, FormField, FormRoot, required, validate, maxLength } from '@angular/forms/signals';
import { Buli, Tag } from '../../modellek';
import { vegpontok } from '../../api';
import { AuthStore } from '../../auth/auth-store';
import { BuliApi } from '../../buli-api';
import { Fejlec } from '../../komponensek/fejlec/fejlec';
import { Felugro } from '../../komponensek/felugro/felugro';
import { BuliAllapot } from './buli-allapot';
import { buliSzin, buliSzinKod, maiDatum } from '../../segedek';
import { SzinValaszto } from '../../komponensek/szin-valaszto/szin-valaszto';
import { DiszQr } from '../../komponensek/disz-qr/disz-qr';

interface Ful {
  utvonal: string;
  cim: string;
}

interface BuliAdatok {
  nev: string;
  datum: string;
  helyszin: string;
  szin: string;
}

@Component({
  imports: [Fejlec, Felugro, DiszQr, SzinValaszto, RouterLink, RouterLinkActive, RouterOutlet, DatePipe, FormField, FormRoot],
  selector: 'app-buli',
  templateUrl: './buli.html',
  styleUrl: './buli.css',
  providers: [BuliAllapot],
  host: {
    '(document:click)': 'magassagTart()',
    '(document:change)': 'magassagTart()',
    '(window:scroll)': 'magassagEnged()',
  },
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

  // A kérdőív csak a buli után, a házigazdának látszik
  protected readonly fulek = computed<Ful[]>(() => [
    ...(this.lezajlott() && this.host() ? [{ utvonal: 'kerdoiv', cim: '📝 Kérdőív' }] : []),
    { utvonal: 'attekintes', cim: 'Áttekintés' },
    { utvonal: 'resztvevok', cim: 'Résztvevők' },
    { utvonal: 'koltsegvetes', cim: 'Költségvetés' },
    { utvonal: 'teendok', cim: 'Teendők' },
    { utvonal: 'szavazas', cim: 'Szavazás' },
    { utvonal: 'bevasarlas', cim: 'Bevásárlólista' },
    { utvonal: 'playlist', cim: 'Playlist' },
  ]);

  // Aktuális fül
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  // Telefonon nem fér ki minden fül: a kiválasztott gördüljön középre (csak vízszintesen)
  private readonly fulKozepre = effect(() => {
    this.url();
    this.fulek();
    if (!this.buli.hasValue()) return;
    setTimeout(() => {
      const sav = document.querySelector<HTMLElement>('.fulek');
      const aktiv = sav?.querySelector<HTMLElement>('a.aktiv');
      if (!sav || !aktiv) return;
      const eltolas = aktiv.getBoundingClientRect().left - sav.getBoundingClientRect().left;
      sav.scrollLeft += eltolas - (sav.clientWidth - aktiv.offsetWidth) / 2;
    }, 50);
  });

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
        // rövidebb oldalnál is marad annyi hely, hogy ne ugorjon fel; felfelé görgetve ez eltűnik
        const teteje = fo.getBoundingClientRect().top + window.scrollY;
        fo.style.minHeight = y + window.innerHeight - teteje + 'px';
        requestAnimationFrame(() => window.scrollTo({ top: y }));
      }
    });

  // Kattintás után az oldal nem lehet rövidebb, különben a böngésző feljebb ugrana
  // (pl. ha egy teendő átkerül egy másik oszlopba, vagy bezárul egy űrlap)
  protected magassagTart(): void {
    const fo = document.querySelector<HTMLElement>('main.oldal');
    if (fo) fo.style.minHeight = fo.offsetHeight + 'px';
  }

  // Felfelé görgetve az alul maradt üres hely eltűnik: csak annyi marad, amennyi a mostani helyzethez kell
  protected magassagEnged(): void {
    const fo = document.querySelector<HTMLElement>('main.oldal');
    if (!fo?.style.minHeight) return;
    const kell = window.innerHeight - fo.getBoundingClientRect().top;
    if (kell < parseFloat(fo.style.minHeight)) fo.style.minHeight = Math.max(0, kell) + 'px';
  }

  protected readonly kerdoiven = computed(() => this.url().includes('/kerdoiv'));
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

  // Kérdőív: a buli megnyitásakor felugrik, amíg nincs kitöltve
  protected readonly kerdoivVar = this.allapot.kerdoivVar.asReadonly();
  private readonly kerdoivFigyelo = effect(() =>
    this.allapot.kerdoivVar.set(this.buli.hasValue() && !!this.buli.value().kerdoiv_var),
  );
  protected readonly kesobb = signal(false);
  protected readonly kerdoivFelugro = computed(() => this.kerdoivVar() && !this.kerdoiven() && !this.kesobb());

  protected readonly buliSzin = buliSzin;
  protected readonly ma = maiDatum();

  // Nincs ilyen buli, vagy csak a szervert nem érjük el?
  protected readonly nincsIlyen = computed(() => {
    const hiba = this.buli.error();
    return hiba instanceof HttpErrorResponse && hiba.status === 404;
  });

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
      validate(path.datum, ({ value }) =>
        value() && value() < maiDatum() ? { kind: 'mult', message: 'A buli napja nem lehet a múltban.' } : null,
      );
      maxLength(path.nev, 150, { message: 'Legfeljebb 150 karakter lehet.' });
      maxLength(path.helyszin, 255, { message: 'Legfeljebb 255 karakter lehet.' });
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
                adatok.szin,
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
    if (!this.buli.hasValue()) return { nev: '', datum: '', helyszin: '', szin: 'lila' };
    const b = this.buli.value();
    return {
      nev: b.buli_nev,
      datum: formatDate(b.buli_datum, 'yyyy-MM-dd', 'en-US'),
      helyszin: b.buli_helyszin ?? '',
      szin: buliSzinKod(b),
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
