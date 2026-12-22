import type { Pose } from '../party/world';
export type Person = {id:string, name:string, level:number, outfit:Record<string,unknown>,child:boolean}
export type Nearby = Person & {distance:number,pose:Pose,voice:boolean,canVoice?:boolean,party:boolean}
export type Invite = {id:string, from:Person, kind:'voice'|'party'|'approve', expires:number, candidate?:Person, size?:number}
export type Snapshot = {quiet?:boolean,friendVoice?:boolean,self:Person, peers:Nearby[], circle:Person[], party:Person[], invite?:Invite, now:number, voiceEnabled:boolean, muted:boolean, blocked:string[]}
export type Speech = {id:string, mode:'say'|'shout'|'whisper'|'quick'|'emote'|'call', text:string}
export type Action =
 | {type:'invite',kind:'voice'|'party',to:string}
 | {type:'answer',id:string,yes:boolean}
 | {type:'leave',kind:'party'|'voice'}
 | {type:'block'|'unblock'|'report',to:string,reason?:'spam'|'abuse'|'other'}
 | {type:'speech',mode:Speech['mode'],text:string,to?:string}
 | {type:'voice'|'mute',value:boolean}
 | {type:'mutePeer',to:string,value:boolean}
export type Point = {x:number,y:number}
