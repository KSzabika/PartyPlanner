export const API = '/api';

// Végpontok
export const vegpontok = {
  bulik: () => `${API}/buli`,
  sajatBulik: (felhasznaloId: number) => `${API}/buli/felhasznalo/${felhasznaloId}`,
  buli: (id: string) => `${API}/buli/${id}`,
  felhasznalok: () => `${API}/felhasznalok`,
  felhasznalo: (id: string) => `${API}/felhasznalok/${id}`,
  tagok: (buliId: string | number) => `${API}/tagok/buli/${buliId}`,
  teendok: (buliId: string | number) => `${API}/teendok/buli/${buliId}`,
  kiadasok: (buliId: string | number) => `${API}/penzugyek/buli/${buliId}`,
  osszesites: (buliId: string | number) => `${API}/penzugyek/buli/${buliId}/osszesites`,
  etelital: (buliId: string | number, tagokId = 0) => `${API}/etelital/buli/${buliId}?tagok_id=${tagokId}`,
  naplo: (buliId: string | number) => `${API}/naplo/buli/${buliId}`,
  ajanlo: (buliId: string | number) => `${API}/ajanlo/buli/${buliId}`,
  bevasarlas: (buliId: string | number) => `${API}/bevasarlas/buli/${buliId}`,
  playlist: (buliId: string | number, tagokId = 0) => `${API}/playlist/buli/${buliId}?tagok_id=${tagokId}`,
};
