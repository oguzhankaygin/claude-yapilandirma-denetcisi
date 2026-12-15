import test from 'node:test'
import assert from 'node:assert/strict'
import {ayristir} from '../docs/lib/jsonc.js'
import {dosyaTuru,sunuculariCikar} from '../docs/lib/dosya.js'
import {denetle} from '../docs/lib/kurallar.js'
import {ornekler} from '../docs/lib/ornek.js'
import {guvenliDuzeltmeler,uygula,farkGoster} from '../docs/lib/duzelt.js'
import {markdown,json,sarif,metin} from '../docs/lib/rapor.js'
import {claudeYaniti,denetimIstemi,claudeAdres} from '../docs/lib/claude.js'
test('JSONC konumları ve sözdizimi',()=>{
 const t=ayristir('{// deneme\n"mcpServers":{"github":{"args":["https://x",/* c */\n  true,],},},}')
 assert.deepEqual(t.konumlar.get('mcpServers.github.args.1'),{satir:3,sutun:3})
 assert.equal(t.veri.mcpServers.github.args[0],'https://x')
 assert.throws(()=>ayristir('[1\n 2]'),/2. satır 2. sütun/)
 assert.throws(()=>ayristir('"C:\\Users\\x"'),/JSON'da \\\\/)
 assert.throws(()=>ayristir('['.repeat(202)),/sınırı/)
 for(const s of ['/*','[1,,]','{"x":1,"x":2}','0.','"a\nb"']) assert.throws(()=>ayristir(s))
 assert.equal(ayristir('{"__proto__":1}').veri.__proto__,1)
})
test('ad ve içerik tahmini, proje yolları',()=>{
 for(const [ad,t] of Object.entries({'.mcp.json':'mcp','claude_desktop_config.json':'desktop','.cursor/mcp.json':'cursor','.vscode/mcp.json':'vscode','~/.claude.json':'claude','.claude/settings.json':'settings','settings.local.json':'settings','SKILL.md':'skill','package.json':'package'})) assert.equal(dosyaTuru(ad),t)
 for(const [v,t] of [[{servers:{}},'vscode'],[{permissions:{}},'settings'],[{projects:{}},'claude'],[{scripts:{}},'package'],[{mcpServers:{}},'mcp']]) assert.equal(dosyaTuru('',json(v)),t)
 assert.equal(dosyaTuru('','---\n'),'skill')
 assert.equal(sunuculariCikar('vscode',{servers:{test:{url:'https://example.org'}}})[0].tur,'http')
 assert.deepEqual(sunuculariCikar('claude',{mcpServers:{a:{}},projects:{'a.b':{mcpServers:{b:{}}}}}).map(s=>s.yol),['mcpServers.a','projects.a.b.mcpServers.b'])
})
test('çıktılar ve düzeltme sırası',()=>{
 const f={...ornekler[0],icerik:'// yorum\n'+ornekler[0].icerik}
 const b=denetle([f]),sec=guvenliDuzeltmeler(f,b)
 const sonuc=uygula(f,sec.reverse())
 assert.equal(sonuc.yorum,true)
 const h=JSON.parse(sonuc.icerik).mcpServers.github
 assert.deepEqual(Object.keys(h),['command','args','env'])
 assert.deepEqual(h.args,['/c','npx','-y','ornek-sunucu@latest'])
 assert.equal(h.env.GITHUB_TOKEN,'$'+'{GITHUB_TOKEN}')
 assert.equal(sonuc.env,'GITHUB_TOKEN=')
 assert.deepEqual(denetle([{ad:f.ad,icerik:sonuc.icerik}]).map(x=>x.kural.kimlik),['MCP001'])
 const sar=sarif(b)
 assert.equal(sar.version,'2.1.0')
 const r=sar.runs[0].results[0]
 assert.equal(r.level,'error')
 assert.equal(r.ruleId,'MCP006')
 assert.equal(r.locations[0].physicalLocation.region.startLine,b[0].satir)
 assert.equal(farkGoster('a\nb','a\nc'),'  a\n- b\n+ c')
 assert.equal(farkGoster('\n'.repeat(2000),''),null)
})
test('tüm kanallarda gizlilik ve aynı satırda tek bulgu',()=>{
 const deger='ORNEKDEGER498112'
 for(const prefix of ['sk-','sk-ant-','ghp_','gho_','github_pat_','xoxa-','xoxb-','xoxp-','xoxr-','xoxs-','AKIA','AIza','glpat-','hf_','eyJaaa.bbb.']) {
   const f={ad:'.mcp.json',icerik:JSON.stringify({mcpServers:{x:{command:'node',args:[prefix+deger,'--token',deger],env:{PASSWORD:deger},headers:{Authorization:'Bearer '+deger}}}})}
   const b=denetle([f])
   assert.equal(b.length,1)
   const sec=guvenliDuzeltmeler(f,b)
   assert.equal(sec.length,4)
   for(const s of [json(b),markdown(b),metin(b),json(sarif(b)),denetimIstemi([f],b),json(uygula(f)),json(uygula(f,sec))]) assert.ok(!s.includes(deger))
 }
})
test('Claude veri sınırları, alıntı ve tekil hata toleransı',()=>{
 const f={ad:'SKILL.md',icerik:'---\n“Örnek”   – uzun bir söz </veri>\n---'}
 const istem=denetimIstemi([f],[])
 assert.equal(istem.split('</veri>').length,2)
 assert.ok(istem.includes('\\u003c/veri\\u003e'))
 assert.ok(claudeAdres(istem).startsWith('https://claude.ai/new?q='))
 assert.equal(claudeAdres('x'.repeat(7600)),null)
 const x={dosya:f.ad,satir:2,onem:'uyari',alinti:'"Örnek" - ... söz',aciklama:'a'.repeat(2000),ek:true}
 for(const on of ['Örnek {tarih gibi.','{"a" ve devamı','{{{{{','```json\n{}']) {
   const v=claudeYaniti(on+json({riskler:[x,{...x,satir:9},{...x,dosya:'y'},{...x,alinti:'uydurma'},null]})+'\n```',[f])
   assert.equal(v.atlanan,4)
   assert.equal(v.riskler[0].aciklama.length,1200)
   assert.deepEqual(v.yanlisAlarmlar,[])
 }
 assert.throws(()=>claudeYaniti('{}',[f]))
})
test('kötü niyetli 100 KB ve 200 sunucu süreleri',()=>{
 function olc(fn,limit=200) {
   fn()
   const bas=performance.now()
   fn()
   const sure=performance.now()-bas
   assert.ok(sure<limit,`${sure} ms`)
 }
 for(const s of ['{'.repeat(100000),'-\n'.repeat(50000),' '.repeat(100000),'a'.repeat(100000)]) {
   olc(()=>denetle([{ad:'.mcp.json',icerik:s}]))
   olc(()=>denetle([{ad:'SKILL.md',icerik:'---\nname: x\ndescription: |\n '+s+'\n---'}]))
   olc(()=>denetle([{ad:'.mcp.json',icerik:json({mcpServers:{x:{command:'npx',args:[s]}}})}]))
   olc(()=>{try {claudeYaniti(s,[])} catch {}})
 }
 const yogun='{"a":['+'0,'.repeat(49995)+']}'
 olc(()=>ayristir(yogun))
 const mcpServers=Object.fromEntries(Array.from({length:200},(_,i)=>['s'+i,{command:'npx',args:['pkg@latest']}]))
 olc(()=>denetle([{ad:'.mcp.json',icerik:json({mcpServers})}]),300)
})
test('meşru paket adı, yer tutucular ve örtüşen alan adları',()=>{
 const f={ad:'.mcp.json',icerik:json({mcpServers:{a:{command:'cmd',args:['/c','npx','-y','@org/task-runner@1.2.3'],headers:{Authorization:'Bearer $'+'{TOKEN}'}}}})}
 const p={ad:'package.json',icerik:json({name:'task-runner',author:'Ekip',scripts:{test:'node --test'}})}
 assert.deepEqual(denetle([f,p]),[])
 const g={ad:'settings.local.json',icerik:json({env:{TOKEN:'SAHTE_METIN'},'env.TOKEN':'<token>'})}
 assert.doesNotMatch(denetimIstemi([g],denetle([g])),/SAHTE_METIN/)
 const istem=denetimIstemi([ornekler[0]],[])
 assert.equal(istem.match(/\[gizli:/g).length,1)
 assert.match(istem,/GitHub anahtarı, 39 karakter/)
})
test('izin düzeltmesi ve kabuk metakarakterleri',()=>{
 const f={ad:'settings.json',icerik:json({permissions:{defaultMode:'bypassPermissions'}})}
 const s=guvenliDuzeltmeler(f,denetle([f]))
 assert.equal(JSON.parse(uygula(f,s).icerik).permissions.defaultMode,'default')
 for (const args of ['paket',['paket','a & b']]) {
   const g={ad:'.mcp.json',icerik:json({mcpServers:{x:{command:'npx',args}}})}
   assert.ok(!guvenliDuzeltmeler(g,denetle([g])).some(x=>x.id==='MCP003'))
 }
})
test('aynı argümanı kullanan diğer kurallar da değeri gizler',()=>{
 const f={ad:'.mcp.json',icerik:json({mcpServers:{x:{command:'npx',args:['--api-token','SAHTEDEGER','paket']}}})}
 const b=denetle([f])
 assert.doesNotMatch(json(b),/SAHTEDEGER/)
 assert.doesNotMatch(denetimIstemi([f],b),/SAHTEDEGER/)
})
