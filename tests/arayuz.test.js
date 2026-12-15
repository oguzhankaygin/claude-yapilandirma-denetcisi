import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'

// Tarayıcı bağımlılığı olmadan gerçek olay işleyicilerini ve veri akışını çalıştır.
class Eleman {
  constructor(tag) { this.tag=tag; this.children=[]; this.value=''; this.textContent='' }
  append(x) { this.children.push(x) }
  replaceChildren() { this.children=[] }
  get childElementCount() { return this.children.length }
  setAttribute(k,v) { this[k]=v }
  reset() { this.value='' }
  focus() {}
  *tum() {
    yield this
    for (const e of this.children) if (e instanceof Eleman) yield* e.tum()
  }
}
test('örnek yükleme, filtre, seçmeli düzeltme, ayar gizliliği ve silme',async t=>{
  const html=readFileSync('docs/index.html','utf8')
  const alanlar=new Map([...html.matchAll(/<(\w+)[^>]* id="([^"]+)"/g)].map(([,tag,id])=>[id,new Eleman(tag)]))
  const al=id=>alanlar.get(id)
  const depo=new Map()
  globalThis.document={getElementById:al,createElement:tag=>new Eleman(tag)}
  globalThis.localStorage={getItem:k=>depo.get(k),setItem:(k,v)=>depo.set(k,v),removeItem:k=>depo.delete(k)}
  t.after(()=>{delete globalThis.document;delete globalThis.localStorage})
  t.mock.timers.enable({apis:['setTimeout']})
  al('platform').value='hepsi'
  await import('../docs/app.js')
  al('ornek').onclick()
  assert.equal(al('liste').childElementCount,4)
  assert.equal(depo.size,0)
  assert.doesNotMatch(al('istem').value,/ORNEKSAHTE/)
  al('filtre').value='kritik'
  al('filtre').onchange()
  assert.equal([...al('bulgular').tum()].filter(e=>e.tag==='article').length,3)
  const secenekler=[...al('duzelt').tum()].filter(e=>e.tag==='input')
  assert.equal(secenekler.length,3)
  for(const e of secenekler) { e.checked=true; e.onchange() }
  const kodlar=[...al('duzelt').tum()].filter(e=>e.tag==='pre')
  assert.equal(kodlar[1].textContent,'GITHUB_TOKEN=')
  assert.match(kodlar[0].textContent,/"cmd"/)
  assert.doesNotMatch(kodlar[0].textContent,/ORNEKSAHTE/)
  al('sakla').checked=true
  al('sakla').onchange()
  assert.deepEqual(JSON.parse([...depo.values()][0]),{platform:'hepsi',kapali:[]})
  al('sil').onclick()
  assert.equal(depo.size,0)
  assert.equal(al('istem').value,'')
  assert.equal(al('liste').childElementCount,0)
})
