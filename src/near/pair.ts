import QRCode from 'qrcode'
import {askAccount} from '../ui/account'
import {activate,base64,exchange,type Identity} from './link'
import {startPilot} from './start'
import type Phaser from 'phaser'
import {letGo} from '../guard'

function screen(){
  const root=document.createElement('div')
  root.id='pair37'
  root.innerHTML=`<style>
  #pair37{position:fixed;inset:0;z-index:240;display:grid;place-items:center;overflow:auto;background:radial-gradient(ellipse at 30% 10%,#23554b,#102622 78%);font:17px/1.45 var(--font-karty);color:#f8eaca;touch-action:pan-y}
  #pair37 article{padding:clamp(16px,4vw,36px);max-width:640px;margin:auto}
  #pair37 h1{font:700 clamp(29px,5vw,47px)/1.04 Georgia;color:#ffdc89;margin:12px 0}
  #pair37 small{letter-spacing:.13em;color:#9be2c8;font-size:12px;font-weight:bold}
  #pair37 p{max-width:45ch;margin:12px 0 20px}
  #pair37 button,#pair37 a{font:inherit;font-weight:bold;color:#182a1f;background:#ffca6c;border:2px solid #ffdc92;padding:10px 15px;cursor:pointer;border-radius:8px;margin:3px 8px 3px 0;display:inline-block}
  #pair37 a{background:transparent;text-decoration:none;color:#f6e2b9;border-color:#78998a}
  #pair37 canvas{width:min(252px,70vw);height:auto;border-radius:9px}
  #pair37 canvas[hidden]{display:none}
  #pair37 button:disabled{opacity:.6}
  @media(min-width:650px){#pair37 canvas{float:right;margin:0 0 12px 24px;width:min(35vw,62vh,260px)}}
  </style><article><canvas hidden aria-label="Zaproszenie dla telefonu"></canvas>
  <small>EXP-LORE · 2 URZĄDZENIA</small><h1></h1><p role="status"></p><button></button><a href="/">Wróć do gry</a></article>`
  root.querySelector('a')!.onclick=()=>letGo()
  document.body.append(root)
  return {root,btn:root.querySelector('button')!,title:root.querySelector('h1')!,note:root.querySelector('p')!,qr:root.querySelector('canvas')!}
}
export function ended(reason:string){
  if(document.getElementById('pair37'))return
  const {title,note,btn}=screen()
  title.textContent='Koniec spotkania';note.textContent=reason
  btn.textContent='Nowe spotkanie';btn.onclick=()=>{letGo();location.assign('/?multi=1')}
}
export async function lobby(game:Phaser.Game){
  const {root,btn,title,note,qr}=screen()
  const link=location.hash.slice(1)
  history.replaceState(null,'',location.pathname+location.search)
  const guest=link.startsWith('para=')
  const id:Identity=guest?'Mira':'Gniewko'
  title.textContent=guest?'Dołącz jako Mira':'Spotkanie w Lublinie'
  note.textContent=guest?'Zobaczysz Gniewka w pobliżu Targów. To oddzielna postać próbna. Głos jest wyłączony.':'Zaloguj się na konto gry i zeskanuj kod telefonem. Gniewko i Mira to postacie próbne na godzinę. Postępy znikną po wyjściu. Mikrofon wymaga zgody.'
  btn.textContent=guest?'Dołącz do gry':'Pokaż kod QR'
  btn.onclick=async()=>{
    btn.disabled=true
    try{
      if(!guest){
        root.hidden=true;root.style.display='none'
        const user=await askAccount('Zaloguj się na potwierdzone konto testera EXP-LORE.')
        root.hidden=false;root.style.display=''
        if(!user)return
        const auth=await exchange('create',crypto.randomUUID(),0,0,'',user.access_token)
        if(!auth?.ticket||!auth.invite)throw Error('Konto poza listą pilota lub limit spotkań. Przy ponowieniu odczekaj 5 sekund.')
        const key=base64(crypto.getRandomValues(new Uint8Array(32)))
        const url=new URL(location.pathname+'?multi=1&lang=pl&ostrosc=1',location.origin)
        url.hash='para='+auth.invite+'.'+key
        await QRCode.toCanvas(qr,url.href,{width:440,margin:4,errorCorrectionLevel:'M'})
        qr.hidden=false;btn.hidden=true;btn.style.display='none'
        title.textContent='Zeskanuj telefonem'
        note.textContent='Jednorazowy kod na 5 minut. Otwórz link na własnym telefonie i wybierz „Dołącz do gry”. Zostaw to okno otwarte.'
        let misses=0
        while(root.isConnected){
          await new Promise(resolve=>setTimeout(resolve,1300))
          let state
          try{state=await exchange('sync',auth.ticket);misses=0}
          catch{if(++misses<5)continue;throw Error('Brak połączenia z grą.')}
          if(!state)throw Error('Kod wygasł. Wygeneruj kolejny.')
          if(!state.waiting&&!state.slow)break
        }
        await activate(id,auth.ticket,key)
      }else{
        const [invite,key]=link.slice(5).split('.')
        if(!/^[a-f0-9-]{36}$/.test(invite)||!/^[a-zA-Z0-9_-]{43}$/.test(key))throw Error('Niepełny kod QR.')
        const access=await exchange('join',invite)
        if(!access?.ticket)throw Error('Kod wygasł lub został już użyty. Utwórz nowy na komputerze.')
        await activate(id,access.ticket,key)
      }
      root.remove()
      await startPilot(game,id)
    }catch(e){
      if(!root.isConnected){ended('Nie udało się przygotować mapy.');console.error(e);return}
      root.style.display='';root.hidden=false;qr.hidden=true;btn.hidden=false;btn.style.display=''
      note.textContent=e instanceof Error?e.message:'Nie udało się sparować urządzeń.'
    }finally{btn.disabled=false}
  }
}
