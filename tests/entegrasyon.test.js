import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {openSync,closeSync,mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,unlinkSync,rmdirSync} from 'node:fs'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'
import {ornekler} from '../docs/lib/ornek.js'

test('CLI dizin taraması, eşik ve raporlar',t=>{
  const d=mkdtempSync('./deneme-')
  const alt=['.git','node_modules','.vscode','.claude','.cursor','a','a/b','a/b/c','a/b/c/d']
  const yaz=(ad,s)=>writeFileSync(join(d,ad),s)
  const cli=(...args)=>{
    const cikti=join(d,'rapor.txt')
    const fd=openSync(cikti,'w')
    try {
      const r=spawnSync(process.execPath,['cli.js',...args,d],{stdio:['ignore',fd,'inherit']})
      assert.ifError(r.error)
      return {status:r.status,stdout:readFileSync(cikti,'utf8')}
    } finally { closeSync(fd) }
  }
  t.after(()=>{
    for(const x of [...alt.reverse(),'']) {
      const klasor=join(d,x)
      for(const f of readdirSync(klasor)) unlinkSync(join(klasor,f))
      rmdirSync(klasor)
    }
  })
  for(const x of alt) mkdirSync(join(d,x))
  for(const x of ['.git','node_modules','a/b/c/d']) yaz(x+'/SKILL.md','yok')
  yaz('.vscode/mcp.json',ornekler[3].icerik)
  assert.equal(cli().status,0)
  yaz('.cursor/mcp.json','{"mcpServers":{"x":{"command":"npx","args":["p@1.4.0"]}}}')
  assert.equal(cli('--platform','linux').status,0)
  assert.equal(cli('--platform','linux','--seviye','bilgi').status,1)
  assert.equal(cli('--platform','windows').status,1)
  yaz('.mcp.json',ornekler[0].icerik)
  yaz('.claude/settings.json',ornekler[1].icerik)
  yaz('a/b/c/SKILL.md',ornekler[2].icerik)
  for(const format of ['metin','json','sarif','md']) {
    const {status,stdout}=cli('--format',format)
    assert.equal(status,2)
    assert.doesNotMatch(stdout,/ORNEKSAHTE/)
    for(const id of ['SKL003','AYR005','MCP006']) assert.ok(stdout.includes(id),format+" "+id+" "+stdout.slice(0,200))
    if (format==='json') assert.equal(JSON.parse(stdout)[0].kural.onem,'kritik')
    if (format==='sarif') assert.equal(JSON.parse(stdout).version,'2.1.0')
  }
})
test('PWA kurulumu PNG olmadan da tamamlanır',async()=>{
  const oku=x=>readFileSync('docs/'+x)
  const manifest=JSON.parse(oku('manifest.webmanifest'))
  for(const {src,sizes} of manifest.icons) {
    const veri=oku(src)
    if (src.endsWith('png')) assert.equal(veri.readUInt32BE(16)+'x'+veri.readUInt32BE(20),sizes)
  }
  const olay={},liste=[]
  const caches={open:async surum=>{
    assert.equal(surum,'claude-yapilandirma-denetcisi-v2')
    return {addAll:async a=>liste.push(...a),add:async x=>{liste.push(x);throw Error()}}
  }}
  runInNewContext(oku('sw.js').toString(),{self:{addEventListener:(k,f)=>{olay[k]=f}},caches})
  let sonuc
  olay.install({waitUntil:p=>{sonuc=p}})
  await sonuc
  for(const x of liste) if(x!=='./') oku(x)
  for(const x of readdirSync('docs',{recursive:true,withFileTypes:false})) if(!['sw.js','lib'].includes(x)) assert.ok(liste.includes(x),x)
})
