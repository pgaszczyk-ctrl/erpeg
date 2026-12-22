import {tx} from '../i18n'
import {rpc} from '../api'

type Link = {id:string,name:string,state:'sent'|'received'|'friend',online?:boolean,
  sharing?:boolean,town?:string,meters?:number,bearing?:number}
type Reply = {items?:Link[],notice?:string}
type Command = {op:'list'}|{op:'request',handle?:string,name?:string}|
  {op:'accept'|'remove',id:string}|{op:'share',id:string,value:boolean}
const message=(code:string)=>({
  sent:tx('Zaproszenie wysłane.','Invitation sent.'),
  exists:tx('Ta osoba jest już na liście.','Already on the list.'),
  full:tx('Brak miejsca na kolejne zaproszenia.','No room for more invitations.'),
  wait:tx('Odczekaj 3 sekundy.','Wait 3 seconds.'),
  gone:tx('Zaproszenie wygasło.','Invitation expired.'),
  ambiguous:tx('Kilka postaci ma ten nick. Wybierz gracza w zakładce Obok.','Several characters share this name. Select the player in Nearby.'),
  unavailable:tx('Nie można zaprosić tej postaci. Sprawdź nick.','Cannot invite this character. Check the name.')
} as Record<string,string>)[code]??tx('Nie udało się odświeżyć listy.','Could not update the list.')

function status(p:Link){
  if(p.state==='sent')return tx('Wysłane zaproszenie','Invitation sent')
  if(p.state==='received')return tx('Zaprasza Cię do znajomych','Friend request')
  if(!p.online)return tx('Poza mapą','Off the map')
  if(p.meters===undefined)return tx('Online na mapie','Online on the map')
  if(!p.meters)return tx('Online · obok Ciebie','Online · next to you')
  const distance=p.meters<1000?p.meters+' m':(p.meters/1000).toLocaleString(tx('pl','en'),{maximumFractionDigits:2})+' km'
  const dir=['N','NE','E','SE','S','SW','W','NW'][p.bearing??0]
  return 'Online · '+dir+' · ≈ '+distance+(p.town?' · '+tx('okolice miasta ','near ')+p.town:'')
}

export function mountFriends(root:HTMLElement,token:string,handle?:string){
  let closed=false,timer=0,busy=false,previous='',refreshing=false
  let queued:Command|undefined
  const form=document.createElement('form'),input=document.createElement('input')
  form.className='n-write'
  input.placeholder=tx('Pełny nick postaci','Exact character name')
  input.ariaLabel=input.placeholder
  input.maxLength=64
  input.autocomplete='off'
  const add=document.createElement('button')
  add.textContent=tx('Zaproś','Invite')
  form.append(input,add)
  form.onsubmit=e=>{
    e.preventDefault()
    if(input.value.trim())void run({op:'request',name:input.value.trim()})
  }
  const info=document.createElement('small'),list=document.createElement('div'),tip=document.createElement('small')
  tip.textContent=tx('Udostępniasz okolicę, kierunek i dystans w grze.',
    'Share your area, bearing and distance in the game.')
  info.role='status'
  list.className='n-friends'
  root.append(form,info,list,tip)
  function action(label:string,cmd:Command){
    const b=document.createElement('button')
    b.type='button'; b.textContent=label
    b.onclick=()=>void run(cmd)
    return b
  }
  function draw(rows:Link[]){
    const key=JSON.stringify(rows)
    if(key===previous)return
    previous=key
    const scroll=root.scrollTop
    list.replaceChildren()
    const heading=document.createElement('strong')
    const friends=rows.filter(p=>p.state==='friend')
    heading.textContent=tx('Znajomi','Friends')+' · '+friends.filter(p=>p.online).length+'/'+friends.length+' online'
    list.append(heading)
    if(!rows.length)list.append(tx('Wpisz nick lub wybierz gracza w zakładce Obok.','Enter a name or select a nearby player.'))
    for(const p of rows){
      const row=document.createElement('section'),title=document.createElement('b'),detail=document.createElement('span')
      row.className='n-friend'
      title.textContent=p.name
      detail.textContent=status(p)
      if(p.online)detail.className='n-online'
      row.append(title,detail)
      const controls=document.createElement('div')
      if(p.state==='received')controls.append(action(tx('Przyjmij','Accept'),{op:'accept',id:p.id}))
      if(p.state==='friend'){
        const share=action(p.sharing?tx('Ukryj pozycję','Hide position'):tx('Udostępnij pozycję','Share position'),
          {op:'share',id:p.id,value:!p.sharing})
        share.ariaPressed=String(!!p.sharing)
        controls.append(share)
      }
      const remove=action(p.state==='sent'?tx('Cofnij','Cancel'):p.state==='received'?tx('Odrzuć','Decline'):tx('Usuń','Remove'),{op:'remove',id:p.id})
      if(p.state==='friend'){
        const runRemove=remove.onclick
        remove.onclick=()=>{remove.textContent=tx('Potwierdź usunięcie','Confirm removal');remove.onclick=runRemove}
      }
      controls.append(remove)
      row.append(controls);list.append(row)
    }
    root.scrollTop=scroll
  }
  async function run(cmd:Command){
    if(closed)return
    if(busy){if(refreshing&&!queued)queued=cmd;return}
    refreshing=cmd.op==='list'
    busy=true;clearTimeout(timer)
    try{
      if(document.hidden&&cmd.op==='list')return
      const result=await rpc<Reply>('street_friends',{p_token:token,p_cmd:cmd},false,undefined,AbortSignal.timeout(5000))
      if(closed)return
      if(result.notice)info.textContent=message(result.notice)
      else if(cmd.op!=='list'||info.dataset.failed)info.textContent=''
      delete info.dataset.failed
      if(result.items){
        if(cmd.op==='request')input.value=''
        draw(result.items)
      }
    }catch(e){
      if(!closed){
        const code=e instanceof Error?e.message:'offline'
        info.textContent=message(code)
        if(cmd.op==='list'){info.dataset.failed='1';list.replaceChildren();previous=''}
      }
    }finally{
      busy=false
      if(queued&&!closed){const next=queued;queued=undefined;void run(next)}
      else if(!closed)timer=window.setTimeout(()=>void run({op:'list'}),5000)
    }
  }
  void run(handle?{op:'request',handle}:{op:'list'})
  return ()=>{closed=true;clearTimeout(timer)}
}
