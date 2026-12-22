export type Etap='mira'|'bilet'|'tablica'|'archiwum'|'alma'|'powrot'|'zloz'|'gotowe'
export interface F07 {
 version:1; portRev?:string; etap:Etap; A:string; B:string; B1:string; C?:string
 odpowiedzi:string[]; numer:string; pieczec?:string; oprawa:boolean; odpis?:string
 kursy:string[]; wspomnienie?:{tekst:string;wybor:number[]}
 dojazd?:{m:string;lat:number;lon:number;used:boolean;back:boolean}
 archiwum?:{lat:number;lon:number;metry:number}
 kamien?:{z:string;depozyt?:string}; odebrano:boolean
}
export function rozpocznij(A:string,B:string,numer:string):F07 {
 if(!A||!B||A===B)throw Error('Brak drugiego portu')
 return {version:1,A,B,B1:B+'/archiwum',etap:'mira',numer,odpowiedzi:[],oprawa:false,kursy:[],odebrano:false}
}
export function przejscie(f:F07,skad:string,dokad:string,zgoda:boolean):F07 {
 const tam=f.etap==='bilet'&&f.A===skad&&f.B===dokad
 const powrot=(f.etap==='powrot'||f.etap==='alma')&&f.B===skad&&f.A===dokad&&f.odpis===f.numer&&f.kursy.includes(f.numer+'/bilet')
 if(!f.oprawa||f.pieczec!==f.A||(!tam&&!powrot)||!zgoda||f.odebrano)throw Error('Brak zgody lub biletu')
 const id=f.numer+(tam?'/bilet':'/pieczec')
 if(f.kursy.includes(id))throw Error('Bilet wykorzystany')
 const n=structuredClone(f)
 if(n.kamien&&!n.kamien.depozyt)n.kamien.depozyt=skad
 n.kursy.push(id)
 n.etap=tam?'tablica':'zloz'
 return n
}
export function odbierz(f:F07):F07{
 if(f.etap!=='zloz'||f.odebrano||f.odpis!==f.numer||!f.kursy.includes(f.numer+'/pieczec'))throw Error('Nie można wydać planu')
 return {...f,odebrano:true,etap:'gotowe'}
}
