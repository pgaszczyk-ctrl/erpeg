// Jednostki rysownika przed rzutem. Oś +z prowadzi od tylnej burty do chrap.
export const WOZ = {
  przod: -4, tyl: -16, duze: 4.5, male: 3.25, rozstaw: 5.85,
  koziol: -3.1, glowa: 18.58, zad: 5.5, lopatka: 15.8, skrot: Math.sin(32 * Math.PI / 180),
};

export function skrec(x: number, z: number, a: number) {
  const c = Math.cos(a), s = Math.sin(a), r = z - WOZ.przod;
  return { x: c*x + s*r, z: WOZ.przod - s*x + c*r };
}

export function pyskKonia(leb: number) {
  return [0, 17.9 - 14.8*leb, 25.3 + .8*leb];
}

export function naZiemi(x: number, z: number, yaw: number, u: number, skret = 0) {
  const p = skrec(x,z,skret), c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: (c*p.x+s*p.z)*u, y: (c*p.z-s*p.x)*u*WOZ.skrot };
}

// Odstępy próbek mniejsze niż średnica pola sprawdzanego przez isFree.
// Także przednie koła wychylają się poza skrzynię.
export function obrysWozu(yaw: number, skret: number, u: number) {
  const pts = [];
  for (let z=-22; z<=-2; z+=4)
    for (const x of [-6,-3,0,3,6]) pts.push(naZiemi(x,z,yaw,u));
  for (const x of [-6,6])
    for (const z of [-7,-4,-1]) pts.push(naZiemi(x,z,yaw,u,skret));
  for (let z=-1; z<=27; z+=4)
    for (const x of [-1,0,1]) pts.push(naZiemi(x*(z>19?3:4.7),z,yaw,u,skret));
  return pts;
}

export type PunktWozu = {x:number; y:number};
export const postoje = new WeakMap<object, PunktWozu[][]>();

// Wspólna maska dla wszystkich stanowisk z tą samą teksturą. Nie odczytuj
// ponownie płótna przy każdym powrocie do pozy spoczynkowej.
const maski = new WeakMap<HTMLCanvasElement,Uint8ClampedArray>();
export function maskaWozu(c: HTMLCanvasElement) {
  let mask = maski.get(c);
  if (!mask) {
    mask = c.getContext('2d')!.getImageData(0,0,c.width,c.height).data;
    maski.set(c,mask);
  }
  return mask;
}
