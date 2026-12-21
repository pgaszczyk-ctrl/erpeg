// Display names are separate from save keys and the shared combat ledger.
export const demons={
  Gryzel:{height:4.25,pl:'Gryzel',en:'Grisel'},
  Flor:{height:3.85,pl:'Flor Nienaruszalny',en:'Flor the Unbroken'},
  Oby:{height:3.5,pl:'Oby',en:'Oby'}
} as const;
export type DemonId=keyof typeof demons;
export const demonName=(id:DemonId,language:string)=>demons[id][language==='pl'?'pl':'en'];
