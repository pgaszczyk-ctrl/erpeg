/** Colours of the map screen. */
export interface Paleta {
  teren: string; morze: string; woda: string; las: string; park: string; pole: string; piasek: string; skala: string;
  zabudowa: string; budynek: string; budynekKrawedz: string; plac: string;
  droga: string; drogaDuza: string; krawedz: string; sciezka: string; tory: string;
  mgla: string; mglaKreska: string; mglaDroga: string; mglaWoda: string;
  napis: string; obwodka: string; dzielnica: string; poza: string;
}
/** Old paper: everything pale, so that names, icons and quests stand out. */
export const PAPIER: Paleta = {
  teren: '#efe3c2', morze: '#a9c3c4', woda: '#9dbfc6', las: '#b9c796', park: '#cdd6a4', pole: '#e8dba9', piasek: '#efdcae', skala: '#cfc6b4',
  zabudowa: '#e2d1ac', budynek: '#d3b990', budynekKrawedz: '#a98a5f', plac: '#f3ead1',
  droga: '#fffaea', drogaDuza: '#f3c46c', krawedz: '#a28659', sciezka: '#c9ac78', tory: '#7d6d60',
  mgla: '#8d7a5c', mglaKreska: 'rgba(60,44,26,.13)', mglaDroga: '#a5916e', mglaWoda: '#7c8a80',
  napis: '#2a1d12', obwodka: 'rgba(255,248,228,.92)', dzielnica: 'rgba(92,58,30,.8)', poza: '#6f5f47',
};
/** Night: ink-dark ground with light streets. */
export const NOC: Paleta = {
  teren: '#2b2a35', morze: '#1b3a4b', woda: '#234f63', las: '#2b4034', park: '#30493a', pole: '#35342f', piasek: '#423c30', skala: '#3d3c44',
  zabudowa: '#34323e', budynek: '#474351', budynekKrawedz: '#1b1922', plac: '#3d3a47',
  droga: '#a39b8c', drogaDuza: '#dfa648', krawedz: '#16141c', sciezka: '#6d675f', tory: '#7f7788',
  mgla: '#15141a', mglaKreska: 'rgba(255,240,200,.035)', mglaDroga: '#2b2932', mglaWoda: '#172a35',
  napis: '#fbf0d2', obwodka: 'rgba(18,16,23,.92)', dzielnica: 'rgba(240,198,106,.85)', poza: '#0f0e13',
};
