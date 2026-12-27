import { Routes } from '@angular/router';
import { Kezdolap } from './oldalak/kezdolap/kezdolap';
import { Bulijaim } from './oldalak/bulijaim/bulijaim';
import { BuliOldal } from './oldalak/buli/buli';
import { Attekintes } from './oldalak/buli/attekintes/attekintes';
import { Resztvevok } from './oldalak/buli/resztvevok/resztvevok';
import { Teendok } from './oldalak/buli/teendok/teendok';
import { Koltsegvetes } from './oldalak/buli/koltsegvetes/koltsegvetes';
import { Szavazas } from './oldalak/buli/szavazas/szavazas';
import { Bevasarlas } from './oldalak/buli/bevasarlas/bevasarlas';
import { KerdoivOldal } from './oldalak/buli/kerdoiv/kerdoiv';
import { Zenelista } from './oldalak/buli/playlist/playlist';
import { Bejelentkezes } from './oldalak/bejelentkezes/bejelentkezes';
import { Regisztracio } from './oldalak/regisztracio/regisztracio';
import { UjBuli } from './oldalak/uj-buli/uj-buli';
import { Csatlakozas } from './oldalak/csatlakozas/csatlakozas';
import { authGuard, vendegGuard } from './auth/auth-guard';

export const routes: Routes = [
  { path: '', component: Kezdolap, title: 'PartyPlanner' },
  {
    // Belépés nélkül
    path: 'bejelentkezes',
    component: Bejelentkezes,
    canActivate: [vendegGuard],
    title: 'Bejelentkezés – PartyPlanner',
  },
  {
    path: 'regisztracio',
    component: Regisztracio,
    canActivate: [vendegGuard],
    title: 'Regisztráció – PartyPlanner',
  },
  // Csak belépve
  { path: 'bulik', component: Bulijaim, canActivate: [authGuard], title: 'Bulijaim – PartyPlanner' },
  { path: 'uj-buli', component: UjBuli, canActivate: [authGuard], title: 'Új buli – PartyPlanner' },
  {
    path: 'csatlakozas',
    component: Csatlakozas,
    canActivate: [authGuard],
    title: 'Csatlakozás – PartyPlanner',
  },
  {
    path: 'buli/:id',
    component: BuliOldal,
    canActivate: [authGuard],
    // Fülek
    children: [
      { path: '', redirectTo: 'attekintes', pathMatch: 'full' },
      { path: 'attekintes', component: Attekintes, title: 'Áttekintés – PartyPlanner' },
      { path: 'resztvevok', component: Resztvevok, title: 'Résztvevők – PartyPlanner' },
      { path: 'teendok', component: Teendok, title: 'Teendők – PartyPlanner' },
      { path: 'koltsegvetes', component: Koltsegvetes, title: 'Költségvetés – PartyPlanner' },
      { path: 'szavazas', component: Szavazas, title: 'Szavazás – PartyPlanner' },
      // Az Ételajánló beolvadt a bevásárlólistába
      { path: 'ajanlo', redirectTo: 'bevasarlas' },
      { path: 'bevasarlas', component: Bevasarlas, title: 'Bevásárlólista – PartyPlanner' },
      { path: 'kerdoiv', component: KerdoivOldal, title: 'Kérdőív – PartyPlanner' },
      { path: 'playlist', component: Zenelista, title: 'Playlist – PartyPlanner' },
    ],
  },
  // Ismeretlen cím
  { path: '**', redirectTo: '' },
];
