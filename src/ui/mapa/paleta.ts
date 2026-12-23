/** Colours of the map screen. */
export interface Paleta {
  teren: string; morze: string; woda: string; las: string; park: string; pole: string; piasek: string; skala: string;
  zabudowa: string; plac: string;
  droga: string; drogaDuza: string; krawedz: string; tory: string;
  mgla: string; mglaKreska: string;
  napis: string; obwodka: string; poza: string;
}
/** Old paper: everything pale, so that names, icons and quests stand out. */
export const PAPIER: Paleta = {
  teren: '#efe3c2', morze: '#a9c3c4', woda: '#9dbfc6', las: '#b9c796', park: '#cdd6a4', pole: '#e8dba9', piasek: '#efdcae', skala: '#cfc6b4',
  zabudowa: '#e2d1ac', plac: '#f3ead1',
  droga: '#fffaea', drogaDuza: '#f3c46c', krawedz: '#a28659', tory: '#7d6d60',
  mgla: '#918d86', mglaKreska: 'rgba(44,38,34,.2)',
  napis: '#2a1d12', obwodka: 'rgba(255,248,228,.92)', poza: '#6f5f47',
};
/** Night: ink-dark ground with light streets. */
export const NOC: Paleta = {
  teren: '#2b2a35', morze: '#1b3a4b', woda: '#234f63', las: '#2b4034', park: '#30493a', pole: '#35342f', piasek: '#423c30', skala: '#3d3c44',
  zabudowa: '#34323e', plac: '#3d3a47',
  droga: '#a39b8c', drogaDuza: '#dfa648', krawedz: '#16141c', tory: '#7f7788',
  mgla: '#1c1b20', mglaKreska: 'rgba(235,225,205,.1)',
  napis: '#fbf0d2', obwodka: 'rgba(18,16,23,.92)', poza: '#0f0e13',
};
