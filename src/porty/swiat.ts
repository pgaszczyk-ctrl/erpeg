import type data from './porty.json'
export type Port=typeof data[number] & {virtual?:boolean}
const continents: Record<string,string>={NA:'Ameryka Północna',SA:'Ameryka Południowa',AF:'Afryka',OC:'Oceania',EU:'Europa',AS:'Azja'}
export function katalog(rows:(string|number)[][]):Port[]{
 const names=new Intl.DisplayNames('pl',{type:'region'})
 return rows.map(row=>{
  const [ident,name,cc,region,,,timezone]=row.map(String)
  const lat=+row[4],lon=+row[5]
  const x=230/(111412.84*Math.cos(lat*Math.PI/180)),y=230/(111132.954-559.822*Math.cos(2*lat*Math.PI/180))
  return {id:'air-'+ident,name,ident,virtual:true,country:names.of(cc)||cc,flag:cc.toLowerCase(),continent:continents[region],
   timezone,geometry:1,operator:[...ident].reduce((s,c)=>s+c.charCodeAt(0),0)%4,
   map:'hala-'+ident,path:'lotniska/wezly/'+ident+'.json',doors:[{lat,lon}],
   bounds:{minLat:lat-y,maxLat:lat+y,minLon:lon-x,maxLon:lon+x}}
 })
}
