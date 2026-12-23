import {rolldown} from 'rolldown'
import {mkdirSync} from 'node:fs'
mkdirSync('work/healing',{recursive:true})
for (const name of ['gear','balance']) {
 const bundle=await rolldown({input:'scripts/tests/healing-'+name+'.ts',platform:'node',transform:{define:{'import.meta.env':'{}'}}})
 const file='work/healing/'+name+'.mjs'
 await bundle.write({file,format:'esm'})
 await bundle.close()
 await import('../../'+file)
}
