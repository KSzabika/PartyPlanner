import { Component, computed, input, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { EtelItal, Kiadas, NaploBejegyzes, Osszesites, PlaylistDal, Tag, Teendo } from '../../../modellek';
import { vegpontok } from '../../../api';
import { avatarSzin, ezres, hataridoCimke, szazalek, tagNeve, tagKep, tagSzin, tetelSzin, vezetok } from '../../../segedek';
import { Felugro } from '../../../komponensek/felugro/felugro';
import { Profilkep } from '../../../komponensek/profilkep/profilkep';

// Látványterv színei
const HONAPOK = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
// Gyűrű kerülete (r = 48)
const KERULET = 2 * Math.PI * 48;

@Component({
  imports: [Profilkep, RouterLink, DatePipe, NgTemplateOutlet, Felugro],
  selector: 'app-attekintes',
  templateUrl: './attekintes.html',
  styleUrl: './attekintes.css',
})
export class Attekintes {
  readonly id = input.required<string>();

  // GET kérések
  protected readonly tagok = httpResource<Tag[]>(() => vegpontok.tagok(this.id()), { defaultValue: [] });
  protected readonly osszesites = httpResource<Osszesites>(() => vegpontok.osszesites(this.id()));
  protected readonly kiadasok = httpResource<Kiadas[]>(() => vegpontok.kiadasok(this.id()), { defaultValue: [] });
  protected readonly teendok = httpResource<Teendo[]>(() => vegpontok.teendok(this.id()), {
    defaultValue: [],
  });
  protected readonly etelital = httpResource<EtelItal[]>(() => vegpontok.etelital(this.id()), {
    defaultValue: [],
  });
  protected readonly dalok = httpResource<PlaylistDal[]>(() => vegpontok.playlist(this.id()), { defaultValue: [] });
  protected readonly naplo = httpResource<NaploBejegyzes[]>(() => vegpontok.naplo(this.id()), {
    defaultValue: [],
  });

  // Résztvevők
  private readonly tagLista = computed(() => (this.tagok.hasValue() ? this.tagok.value() : []));
  protected readonly elfogadta = computed(() => this.tagLista().filter((t) => t.tagok_statusz === 1).length);
  protected readonly nincsValasz = computed(() => this.tagLista().filter((t) => t.tagok_statusz === null).length);
  protected readonly reszvetelSzazalek = computed(() => szazalek(this.elfogadta(), this.tagLista().length));
  protected readonly gyuruIv = computed(() => `${(this.reszvetelSzazalek() / 100) * KERULET} ${KERULET}`);

  // Költségvetés
  protected readonly befizetesSzazalek = computed(() =>
    this.osszesites.hasValue()
      ? szazalek(this.osszesites.value().teljes_befizetett, this.osszesites.value().teljes_koltseg)
      : 0,
  );

  // Teendők
  private readonly teendoLista = computed(() => (this.teendok.hasValue() ? this.teendok.value() : []));
  protected readonly nyitottTeendok = computed(() => this.teendoLista().filter((t) => t.teendo_statusz !== 1));
  protected readonly keszLista = computed(() => this.teendoLista().filter((t) => t.teendo_statusz === 1));
  protected readonly keszTeendok = computed(() => this.keszLista().length);
  protected readonly teendoSzazalek = computed(() => szazalek(this.keszTeendok(), this.teendoLista().length));
  protected readonly hataridoCimke = hataridoCimke;

  // Szavazás
  private readonly etelLista = computed(() => (this.etelital.hasValue() ? this.etelital.value() : []));
  protected readonly vezetoEtel = computed(() => vezetok(this.etelLista()));
  protected readonly osszesSzavazat = computed(() =>
    this.etelLista().reduce((ossz, e) => ossz + Number(e.igen_szavazatok), 0),
  );
  protected readonly topEtelek = computed(() =>
    [...this.etelLista()].sort((a, b) => Number(b.igen_szavazatok) - Number(a.igen_szavazatok)).slice(0, 3),
  );

  // Playlist
  protected readonly vezetoDal = computed(() => vezetok(this.dalok.hasValue() ? this.dalok.value() : []));

  protected readonly esemenyekLatszik = signal(false);

  protected readonly ezres = ezres;
  protected readonly koltsegSzin = tetelSzin;

  protected szavazatSzazalek(szavazat: number): number {
    return szazalek(szavazat, this.osszesSzavazat());
  }

  protected felelos(tagokId: number | null): string | null {
    return tagNeve(this.tagLista(), tagokId);
  }

  protected lejart(t: Teendo): boolean {
    return !!t.teendo_hatarido && new Date(t.teendo_hatarido) < new Date();
  }

  protected readonly avatarSzin = avatarSzin;

  protected felelosSzin(tagokId: number | null): string {
    return tagSzin(this.tagLista(), tagokId);
  }

  protected felelosKep(tagokId: number | null): string | null {
    return tagKep(this.tagLista(), tagokId);
  }

  protected jel(statusz: number | null): string {
    return statusz === 1 ? '✓' : statusz === 0 ? '✕' : '?';
  }

  // 2027-01-16 → jan. 16.
  protected rovidDatum(datum: string): string {
    const d = new Date(datum);
    return `${HONAPOK[d.getMonth()]} ${d.getDate()}.`;
  }
}
