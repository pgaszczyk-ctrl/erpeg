import {rolldown} from 'rolldown';
import fs from 'node:fs';
const app=await rolldown({input:'scripts/tests/gryzel-poses.ts'});
const js=(await app.generate({format:'iife',minify:true})).output[0].code;
const doc=`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Gryzel · EXP-LORE</title><style>
*{box-sizing:border-box}body{margin:0;background:#100e18;color:#f6e5c4;font:17px Georgia,serif;min-height:100svh;display:grid;place-items:center}
main{width:min(100%,800px);position:relative;background:#211a2d;box-shadow:0 12px 55px #080611;outline:1px solid #735343}
header{background:linear-gradient(#100e18ef,transparent);padding:20px;position:absolute;inset:0 0 auto;z-index:2}h1,h2{font-weight:normal;margin:5px 0}h1{font-size:clamp(24px,5vw,39px)}
small,em{font:600 11px system-ui;letter-spacing:1.6px;color:#edb574}@media(max-width:500px){em{font-size:10px;letter-spacing:0}header small{font-size:9px}nav button{font-size:15px}p{font-size:15px}}em{position:absolute;right:87px;top:26px}#lang{position:absolute;right:18px;top:15px;min-height:36px;width:48px;font:600 14px system-ui}#boss button{font-weight:bold}#modes button{min-height:35px;font-size:15px}
@media(max-width:490px){header{padding:10px 12px}#lang{right:10px;top:8px;min-height:32px;width:38px}em{right:57px;top:18px}h1{font-size:22px}nav{margin-bottom:9px}}
[hidden]{display:none}canvas{touch-action:none;cursor:grab;display:block;width:100%;border-bottom:1px solid #885e43}
nav{margin-bottom:14px}section{padding:20px 5% 26px;background:linear-gradient(115deg,#291f31,#161322)}p{margin:8px 0 16px;min-height:2.1em;color:#e3cfc6;line-height:1.35}
nav,footer{display:flex;gap:6px;justify-content:space-between}button{white-space:nowrap;cursor:pointer;min-height:40px;padding:4px 5px;background:#392a3b;color:#f5dcaf;border:1px solid #8e6548;font:inherit;border-radius:4px}nav button{flex:1}
button:hover,button[aria-pressed=true]{background:#e8b477;color:#2a1824}footer{margin-top:14px}footer button{font-size:14px}input{flex:1;min-width:40px;accent-color:#e8b477}
@media(max-height:500px) and (orientation:landscape){main{width:100%;display:flex;align-items:center}canvas{width:55%}section{width:45%;padding:12px;font-size:14px}header{width:55%}nav button{padding:2px}}
#modes{display:grid;grid-template-columns:repeat(6,1fr)}
@media(max-width:650px),(max-height:500px){#modes{grid-template-columns:repeat(3,1fr)}section{padding:10px 4% 14px}nav{margin-bottom:8px}nav button{font-size:15px}p{font-size:15px}h2{font-size:21px}}
</style><body><script>${js.replaceAll('</script','<\\/script')}</script></body></html>`;
fs.writeFileSync(process.argv[2]||'Gryzel.html',doc);
