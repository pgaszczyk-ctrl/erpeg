type Stats = {hp:number;scale:number;chaseSpeed:number;damage:number};
export function createArena(kinds:Record<string,Stats>,clock?:()=>number):{
  handle(id:string,pose:unknown,msg:unknown):object;
  disconnect(id:string):void;
  close():void;
};
