import { tx } from '../i18n';
import { renderuj } from '../chibi/rysownik';
import { safeOutfit } from '../party/world';
import type { Person } from './types';

export const phrases = () => [
  tx('Cześć!', 'Hi!'), tx('Pomożesz mi?', 'Can you help me?'),
  tx('Idziemy na szczelinę?', 'Shall we try a rift?'), tx('Zaczekaj!', 'Wait for me!'),
  tx('Jasne!', 'Sure!'), tx('Dzięki!', 'Thanks!'),
  tx('Chodź za mną!', 'Follow me!'), tx('Do zobaczenia!', 'See you!'),
  tx('Szukam drużyny.', 'Looking for a party.'), tx('Dołączysz?', 'Join us?'),
  tx('Nie teraz.', 'Not now.'), tx('Tędy!', 'This way!'),
  tx('Uwaga!', 'Watch out!'), tx('Brawo!', 'Well done!'),
  tx('Przepraszam!', 'Sorry!'), tx('Wracam za chwilę.', 'Back in a bit.'),
];
export const gestures = () => [
  ['👋',tx('Pomachaj','Wave')], ['😂',tx('Śmiech','Laugh')],
  ['😮',tx('Zdziwienie','Surprise')], ['👍',tx('Przytaknij','Agree')],
  ['😠',tx('Złość','Anger')], ['🤫',tx('Cicho','Quiet')],
  ['🥱',tx('Ziewaj','Yawn')], ['🙏',tx('Ukłon','Bow')],
  ['🆘',tx('Pomocy','Help')], ['🧭',tx('Droga','Direction')],
  ['⚔️',tx('Walka','Fight')], ['🏃',tx('Bieg','Run')],
  ['👎',tx('Odmów','Decline')], ['💪',tx('Siła','Strength')],
  ['👏',tx('Oklaski','Applause')], ['🍀',tx('Powodzenia','Good luck')],
];

// 14 × 14 CSS-independent pixels. Transparent strokes never rely on emoji fonts.
const pixels = {
  yes: [
    '    ######    ','  ##++++++##  ',' #++++++++++# ',' #++##++##++# ',
    '#+++##++##+++#','#+++##++##+++#','#++++++++++++#','#++#++++++#++#',
    '#+++#++++#+++#','#++++####++++#',' #++++++++++# ',' #++++++++++# ',
    '  ##++++++##  ','    ######    ',
  ],
  no: [
    '  ##########  ',' #+++++++++## ',' #+++++++++++#','##++++++#++#+#',
    '#+++++++#++#+#','##++++++#++#+#',' #++++++#++#+#','  ####++#++#+#',
    '     #+++## ##','    #+++#     ','    #++#      ','    #++#      ',
    '     ##       ','              ',
  ],
  chat: [
    '              ','  ##########  ',' #++++++++++# ','#+          +#',
    '#+          +#','#+ ## ## ## +#','#+ ## ## ## +#','#+          +#',
    ' #++++++++++# ','  #++#+#####  ','  #++##       ','  #+#         ',
    '  ##          ','              ',
  ],
} as const;
export function icon(name:keyof typeof pixels) {
  const c=document.createElement('canvas');
  c.width=c.height=14;
  c.ariaHidden='true';
  const g=c.getContext('2d')!;
  pixels[name].forEach((row,y)=>[...row].forEach((v,x)=>{
    if(v===' ') return;
    g.fillStyle=v==='#' ? (name==='chat'?'#ffcd70':'#271d1a') : '#fff3ce';
    g.fillRect(x,y,1,1);
  }));
  return c;
}

// Cache small canvases. No animation or frame generation in the render loop.
const faces=new Map<string,HTMLCanvasElement>();
export function portrait(person:Person) {
  const style=safeOutfit(person.outfit);
  const key=JSON.stringify(style);
  let frame=faces.get(key);
  if(!frame) {
    const {w,h,ox,oy,px}=renderuj({...style,portret:true,calyStroj:true},-.30,0,60);
    frame=document.createElement('canvas');
    frame.width=frame.height=48;
    frame.getContext('2d')!.putImageData(new ImageData(px,w,h),Math.round(24-ox),Math.round(64-oy));
    if(faces.size>=32) faces.delete(faces.keys().next().value!);
    faces.set(key,frame);
  }
  const c=document.createElement('canvas');
  c.width=c.height=48;
  c.className='n-face';
  c.ariaHidden='true';
  c.getContext('2d')!.drawImage(frame,0,0);
  return c;
}

// Hand-drawn 16 px sprites. Keep the outline and highlights on integer pixels.
export type MicState='off'|'ready'|'live'|'muted';
const micPixels=[
  '      ####      ',
  '     #hhhl#     ',
  '    #hhlmmx#    ',
  '    #hlxxxm#    ',
  '    #hllmmx#    ',
  ' ## #hlxxxm# ## ',
  ' #h##hllmmx##l# ',
  ' #l##hlxxxm##m# ',
  ' #l##llmmmx##m# ',
  '  #l##mmmx##m#  ',
  '  #ml######mx#  ',
  '   ##lmmmxxx#   ',
  '     ##lm##     ',
  '      #lm#      ',
  '    ##hllm##    ',
  '   #llmmmmxx#   ',
];
const ladybird=[
  '    #      #    ',
  '     #    #     ',
  '      ####      ',
  '    ##h##h##    ',
  ' # ##xxxxxx## # ',
  '  #hlmmm#mmm##  ',
  '  #hhll#llmmx#  ',
  ' #hl##l#ll##mx# ',
  '##ll##l#lm##mx##',
  ' #llmlm#lmmmmx# ',
  ' #lmmlm#mmmmxx# ',
  '  #l##m#mm##x#  ',
  ' ##m##m#mm##x## ',
  ' # #mmx#mxxx# # ',
  '    ##xxxx##    ',
  '      ####      ',
];
const metal={
  off:['#f5f8ff','#b8c5d0','#79899f','#45536b'],
  ready:['#fff7b2','#ffda64','#ed992f','#a35720'],
  live:['#f4ffc7','#a1f673','#52cd73','#22845b'],
  muted:['#fff0c2','#ffb76a','#f16c42','#af3730'],
  bug:['#fff1c1','#ff7960','#ed3939','#921e32']
};
export function shortcutIcon(state:MicState|'bug') {
  const c=document.createElement('canvas');
  c.width=c.height=16;
  c.ariaHidden='true';
  const g=c.getContext('2d')!;
  const [h,l,m,x]=metal[state];
  const colors:Record<string,string>={'#':'#170f1c',h,l,m,x};
  (state==='bug'?ladybird:micPixels).forEach((row,y)=>[...row].forEach((v,i)=>{
    if(v===' ')return;
    g.fillStyle=colors[v];g.fillRect(i,y,1,1);
  }));
  if(state==='muted'||state==='off'){
    for(let i=2;i<=13;i++){
      g.fillStyle=colors['#'];g.fillRect(i,13-i,1,4);
    }
    for(let i=2;i<=13;i++){
      g.fillStyle=state==='off'?'#dce4ef':'#ff845b';g.fillRect(i,14-i,1,2);
    }
  }
  return c;
}
