import { Component, computed, inject, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { PlaylistDal, Tag, ZeneTalalat } from '../../../modellek';
import { vegpontok } from '../../../api';
import { AuthStore } from '../../../auth/auth-store';
import { SzavazasApi } from '../../../szavazas-api';
import { szazalek } from '../../../segedek';
import { BuliAllapot } from '../buli-allapot';

@Component({
  selector: 'app-playlist',
  templateUrl: './playlist.html',
  styleUrl: './playlist.css',
})
export class Zenelista {
  // Lezajlott buli: csak olvasható
  protected readonly lezajlott = inject(BuliAllapot).lezajlott;

  private readonly api = inject(SzavazasApi);
  private readonly authStore = inject(AuthStore);

  readonly id = input.required<string>();

  // GET
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });

  protected readonly folyamatban = signal(false);

  // Saját tag
  protected readonly sajatTag = computed(() => {
    const felhasznalo = this.authStore.felhasznalo();
    const lista = this.tagok.hasValue() ? this.tagok.value() : [];
    return lista.find((t) => t.felhasznalo_id === felhasznalo?.felhasznalo_id);
  });

  // ---------- Dalok (Deezer keresés) ----------

  protected readonly dalok = httpResource<PlaylistDal[]>(
    () => vegpontok.playlist(this.id(), this.sajatTag()?.tagok_id ?? 0),
    { defaultValue: [] },
  );

  protected readonly dalLista = computed(() =>
    (this.dalok.hasValue() ? this.dalok.value() : [])
      .map((d) => ({ ...d, igen_szavazatok: Number(d.igen_szavazatok), sajat_szavazat: Number(d.sajat_szavazat) }))
      .sort((a, b) => b.igen_szavazatok - a.igen_szavazatok || a.dal_id - b.dal_id),
  );

  protected readonly dalOsszes = computed(() => this.dalLista().reduce((s, d) => s + d.igen_szavazatok, 0));

  protected readonly keresoSzoveg = signal('');
  protected readonly talalatok = signal<{ dalok: ZeneTalalat[]; albumok: ZeneTalalat[] } | null>(null);
  protected readonly keresesFolyamatban = signal(false);
  protected readonly dalHiba = signal('');

  private keresesIdozito?: ReturnType<typeof setTimeout>;
  private keresesSorszam = 0;

  // Gépelés közben keres, kis késleltetéssel
  protected keresesGepeles(szoveg: string): void {
    this.keresoSzoveg.set(szoveg);
    clearTimeout(this.keresesIdozito);
    if (szoveg.trim().length < 2) {
      this.talalatok.set(null);
      return;
    }
    this.keresesIdozito = setTimeout(() => this.keres(szoveg.trim()), 400);
  }

  private async keres(szoveg: string): Promise<void> {
    const sorszam = ++this.keresesSorszam;
    this.keresesFolyamatban.set(true);
    this.dalHiba.set('');
    try {
      const eredmeny = await firstValueFrom(this.api.zeneKereses(szoveg));
      if (sorszam === this.keresesSorszam) this.talalatok.set(eredmeny);
    } catch (hiba) {
      if (sorszam === this.keresesSorszam) this.dalHiba.set((hiba as Error).message);
    }
    if (sorszam === this.keresesSorszam) this.keresesFolyamatban.set(false);
  }

  protected keresesBezar(): void {
    clearTimeout(this.keresesIdozito);
    this.keresesSorszam++;
    this.keresoSzoveg.set('');
    this.talalatok.set(null);
    this.keresesFolyamatban.set(false);
  }

  protected marRajta(t: ZeneTalalat): boolean {
    return this.dalLista().some((d) => d.forras_id === t.forras_id && d.dal_tipus === t.dal_tipus);
  }

  protected async hozzaad(t: ZeneTalalat): Promise<void> {
    const sajat = this.sajatTag();
    if (!sajat) return;
    this.folyamatban.set(true);
    this.dalHiba.set('');
    try {
      await firstValueFrom(this.api.playlistHozzaad(Number(this.id()), sajat.tagok_id, t));
      // a találatok nyitva maradnak, így nem ugrik el az oldal, és több dal is hozzáadható egymás után
      this.dalok.reload();
    } catch (hiba) {
      this.dalHiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  protected async dalSzavaz(d: PlaylistDal): Promise<void> {
    const sajat = this.sajatTag();
    if (!sajat) return;
    this.folyamatban.set(true);
    this.dalHiba.set('');
    try {
      await firstValueFrom(this.api.playlistSzavazat(d.dal_id, sajat.tagok_id));
      this.dalok.reload();
    } catch (hiba) {
      this.dalHiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  // Ugyanez a dal a Spotify keresőjében (ehhez nem kell API)
  protected spotifyLink(d: PlaylistDal): string {
    return 'https://open.spotify.com/search/' + encodeURIComponent(`${d.dal_cim} ${d.dal_eloado ?? ''}`.trim());
  }

  protected torolheto(d: PlaylistDal): boolean {
    const sajat = this.sajatTag();
    return !!sajat && (d.tagok_id === sajat.tagok_id || !!sajat.tagok_szervezo);
  }

  protected async torol(d: PlaylistDal): Promise<void> {
    const sajat = this.sajatTag();
    if (!sajat || !confirm(`Törlöd a playlistről: ${d.dal_cim}?`)) return;
    this.folyamatban.set(true);
    this.dalHiba.set('');
    try {
      await firstValueFrom(this.api.playlistTorles(d.dal_id, sajat.tagok_id));
      this.dalok.reload();
    } catch (hiba) {
      this.dalHiba.set((hiba as Error).message);
    }
    this.folyamatban.set(false);
  }

  protected readonly szazalek = szazalek;
}
