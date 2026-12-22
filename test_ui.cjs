const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const nodes={}
const get=k=>nodes[k]??={value:k==='#sort'?'popular':'',addEventListener(){},setAttribute(){},showModal(){}}
const fixture=JSON.parse(fs.readFileSync(0,'utf8'))
const ctx={document:{documentElement:{},querySelector:get,querySelectorAll:()=>[]},URL,localStorage:{},setInterval(){},fetch:async()=>({ok:true,json:async()=>fixture})}
vm.runInNewContext(fs.readFileSync('app.js','utf8'),ctx)
setImmediate(()=>{
 assert.equal(get('#list').innerHTML.match(/grid row/g).length,6)
 assert.ok(!get('#list').innerHTML.includes('steam://'))
 get('#query').value='harbor'
 vm.runInNewContext('render()',ctx)
 assert.equal(get('#list').innerHTML.match(/grid row/g).length,1)
 assert.equal(vm.runInNewContext('historyChart(data[0])',ctx).match(/<rect/g).length,12)
 vm.runInNewContext('page=2; favs=new Set(data.map(id)); render()',ctx)
 assert.equal(get('#compare').hidden,true)
 get('#query').value=''
 vm.runInNewContext('render()',ctx)
 assert.equal(get('#compare').hidden,false)
 assert.equal(get('#compare div').innerHTML.match(/scope="col"/g).length,6)
 get('#language').onclick()
 assert.equal(ctx.document.documentElement.lang,'en')
 assert.match(get('#compare div').innerHTML,/Free slots/)
 get('#today').onclick()
 assert.equal(get('#list').innerHTML.match(/grid row/g).length,1)
 get('#language').onclick()
 assert.equal(ctx.document.documentElement.lang,'ru')
 assert.equal(get('#list').innerHTML.match(/grid row/g).length,1)
 console.log('Demo rendering, search and history OK')
})
