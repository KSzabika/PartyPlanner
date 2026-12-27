import { signal } from '@angular/core';

export const API = '/api';

// Profil mentésekor nő: a tagokat mutató listák ettől újratöltődnek az új névvel és színnel
export const profilValtozat = signal(0);

function profillal(url: string): string {
  profilValtozat();
  return url;
}

// Végpontok
export const vegpontok = {
  sajatBulik: () => `${API}/buli/sajat`,
  buli: (id: string) => `${API}/buli/${id}`,
  tagok: (buliId: string | number) => profillal(`${API}/tagok/buli/${buliId}`),
  teendok: (buliId: string | number) => `${API}/teendok/buli/${buliId}`,
  kiadasok: (buliId: string | number) => `${API}/penzugyek/buli/${buliId}`,
  osszesites: (buliId: string | number) => `${API}/penzugyek/buli/${buliId}/osszesites`,
  etelital: (buliId: string | number, tagokId = 0) => `${API}/etelital/buli/${buliId}?tagok_id=${tagokId}`,
  naplo: (buliId: string | number) => profillal(`${API}/naplo/buli/${buliId}`),
  ajanlo: (buliId: string | number) => `${API}/ajanlo/buli/${buliId}`,
  kerdoiv: (buliId: string | number) => `${API}/kerdoiv/buli/${buliId}`,
  bevasarlas: (buliId: string | number) => profillal(`${API}/bevasarlas/buli/${buliId}`),
  playlist: (buliId: string | number, tagokId = 0) => `${API}/playlist/buli/${buliId}?tagok_id=${tagokId}`,
};
