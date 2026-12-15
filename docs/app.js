import {denetle,kurallar} from './lib/kurallar.js'
import {ornekler} from './lib/ornek.js'
import {maskele} from './lib/gizli.js'
import {guvenliDuzeltmeler,uygula,farkGoster} from './lib/duzelt.js'
import {markdown,json,sarif,ozet,etiket} from './lib/rapor.js'
import {claudeAdres,denetimIstemi,claudeYaniti} from './lib/claude.js'

const al = id=>document.getElementById(id)
const dosyalar = new Map(), kapali = new Set()
const anahtar = 'claude-denetle-ayar'
let zaman, bulgular=[], nesil=0
function durum(s) {
  al('durum').textContent=s
  clearTimeout(zaman)
  zaman=setTimeout(()=>{al('durum').textContent=''},4500)
}
function eleman(hedef,tur,metin='',sinif='') {
  const e=document.createElement(tur)
  e.textContent=metin
  e.className=sinif
  hedef.append(e)
  return e
}
function dugme(h,t,f) { eleman(h,'button',t).onclick=f }
function kod(h,ad,t) {
  const e=eleman(h,'pre',t)
  e.tabIndex=0
  e.setAttribute('aria-label',ad)
}
async function kopyala(t) {
  try { await navigator.clipboard.writeText(t); durum('Kopyalandı.') }
  catch {
    al('metin').value=t
    al('elle').showModal()
    al('metin').select()
  }
}
al('kapat').onclick=()=>al('elle').close()
al('elle').onclose=()=>{al('metin').value=''}
function cikti(h,ad,isim,t,kopya=true) {
  if (kopya) dugme(h,ad+' kopyala',()=>kopyala(t))
  dugme(h,ad+' indir',()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'}))
    a.download=isim
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  })
}
try {
  const ayar=JSON.parse(localStorage.getItem(anahtar))
  if (ayar) {
    al('sakla').checked=true
    al('platform').value=ayar.platform
    for (const id of ayar.kapali) if (kurallar.some(k=>k.kimlik===id)) kapali.add(id)
  }
} catch { durum('Ayarlar okunamadı.') }
function kaydet() {
  try {
    if (al('sakla').checked) localStorage.setItem(anahtar,JSON.stringify({platform:al('platform').value,kapali:[...kapali]}))
    else localStorage.removeItem(anahtar)
  } catch { durum('Tarayıcı ayar deposuna erişilemiyor.') }
}
function goster() {
  const h=al('bulgular'), filtre=al('filtre').value
  h.replaceChildren()
  al('ozet').textContent=dosyalar.size ? ozet(bulgular) : 'Başlamak için bir dosya ekleyin veya örnekleri yükleyin.'
  const gruplar=new Map()
  for (const b of bulgular) {
    if (filtre && b.kural.onem!==filtre) continue
    if (!gruplar.has(b.dosya)) gruplar.set(b.dosya,[])
    gruplar.get(b.dosya).push(b)
  }
  if (!gruplar.size && dosyalar.size) eleman(h,'p',bulgular.length?'Bu düzeyde bulgu yok.':'Etkin kurallarda bulgu yok.')
  for (const [ad,grup] of gruplar) {
    eleman(h,'h3',ad)
    for (const {satir,kural:k,kanit} of grup) {
      const a=eleman(h,'article')
      eleman(a,'strong',`${etiket[k.onem]} · ${k.kimlik} · Satır ${satir}`,k.onem)
      eleman(a,'h4',k.baslik)
      eleman(a,'code',kanit)
      eleman(a,'p',k.gerekce)
      eleman(a,'p',k.duzeltme)
      const r=eleman(a,'div','','satir')
      const link=eleman(r,'a',k.belge.ad+' ↗')
      link.href=k.belge.url
      link.target='_blank'
      link.rel='noopener noreferrer'
      dugme(r,k.kimlik+' kapat',()=>{kapali.add(k.kimlik);yenile();al('kapaliBaslik').focus()})
    }
  }
}
function duzeltmeler(f) {
  const olasi=guvenliDuzeltmeler(f,bulgular)
  if (!olasi.length) return
  const d=eleman(al('duzelt'),'details')
  eleman(d,'summary',maskele(f.ad)+' · '+olasi.length+' seçenek')
  if (olasi[0].yorum) eleman(d,'p','Yeniden biçimlendirme JSONC yorumlarını kaldıracak.')
  const secim=new Set()
  const once=uygula(f).icerik
  function onizle() {
    onizleme.replaceChildren()
    if (!secim.size) return
    const {icerik,env}=uygula(f,secim)
    const fark=farkGoster(once,icerik)
    if (fark===null) eleman(onizleme,'p','2.000 satır sınırı aşıldı. Düzeltilmiş içerik gösteriliyor.')
    kod(onizleme,'Değişiklik önizlemesi',fark??icerik)
    cikti(eleman(onizleme,'div','','satir'),'Dosyayı',maskele(f.ad).split('/').pop(),icerik)
    if (env) {
      kod(onizleme,'.env.example',env)
      cikti(eleman(onizleme,'div','','satir'),'.env.example','.env.example',env)
    }
  }
  for (const s of olasi) {
    const l=eleman(d,'label')
    const kutu=eleman(l,'input')
    kutu.type='checkbox'
    l.append(` Satır ${s.satir} · ${s.baslik}`)
    kutu.onchange=()=>{if (kutu.checked) secim.add(s); else secim.delete(s); onizle()}
  }
  const onizleme=eleman(d,'div')
}
function yenile() {
  kaydet()
  const liste=[...dosyalar.values()]
  bulgular=denetle(liste,{platform:al('platform').value}).filter(b=>!kapali.has(b.kural.kimlik))
  for (const id of ['liste','kapali','duzelt','rapor','sonuc']) al(id).replaceChildren()
  al('yanit').value=''
  al('kapaliBaslik').textContent=`Kapalı kurallar (${kapali.size})`
  for (const id of kapali) dugme(al('kapali'),id+' aç',()=>{kapali.delete(id);yenile()})
  for (const f of liste) {
    const r=eleman(al('liste'),'div','','satir')
    eleman(r,'code',maskele(f.ad))
    dugme(r,'Kaldır',()=>{dosyalar.delete(f.ad);yenile()})
    duzeltmeler(f)
  }
  if (!al('duzelt').childElementCount) eleman(al('duzelt'),'p','Otomatik düzeltme yok.')
  goster()
  al('sonraki').hidden=!liste.length
  cikti(al('rapor'),'Markdown','denetim.md',markdown(bulgular))
  cikti(al('rapor'),'SARIF','denetim.sarif',json(sarif(bulgular)),false)
  cikti(al('rapor'),'JSON','denetim.json',json(bulgular),false)
  const istem=liste.length?denetimIstemi(liste,bulgular):''
  al('istem').value=istem
  const url=claudeAdres(istem)
  al('ac').href=url||'https://claude.ai/new'
  al('ac').textContent=url?'Claude’da aç ↗':'Uzun istemi kopyalayıp Claude’a yapıştırın ↗'
  if (liste.length) durum(ozet(bulgular))
}
function ekle(liste) {
  for (const f of liste) {
    let ad=f.ad, i=2
    while (dosyalar.has(ad)) ad=(i++)+'/'+f.ad
    dosyalar.set(ad,{...f,ad})
  }
  yenile()
}
al('ornek').onclick=()=>ekle(ornekler)
al('form').onsubmit=e=>{
  e.preventDefault()
  ekle([{ad:al('ad').value.trim()||'Yapıştırılan',icerik:al('icerik').value}])
  e.target.reset()
}
async function oku(files) {
  const bas=nesil
  try {
    const liste=await Promise.all([...files].map(async f=>({ad:f.name,icerik:await f.text()})))
    if (nesil===bas) ekle(liste)
  } catch { durum('Dosya okunamadı.') }
}
al('sec').onclick=()=>al('dosyalar').click()
al('dosyalar').onchange=e=>{oku(e.target.files);e.target.value=''}
al('birak').ondragover=e=>e.preventDefault()
al('birak').ondrop=e=>{e.preventDefault();oku(e.dataTransfer.files)}
al('platform').onchange=yenile
al('filtre').onchange=goster
al('sakla').onchange=kaydet
al('sil').onclick=()=>{
  nesil++
  kapali.clear();dosyalar.clear()
  al('form').reset()
  al('sakla').checked=false
  al('platform').value='hepsi'
  al('filtre').value=''
  al('metin').value=''
  yenile()
  durum('Dosyalar ve ayarlar silindi.')
}
al('kopya').onclick=()=>kopyala(al('istem').value)
al('coz').onclick=()=>{
  const h=al('sonuc')
  h.replaceChildren()
  try {
    const v=claudeYaniti(al('yanit').value,[...dosyalar.values()])
    eleman(h,'p',`Atlanan öğe sayısı ${v.atlanan}`)
    for (const [k,ad] of [['riskler','Riskler'],['yanlisAlarmlar','Yanlış alarmlar']]) {
      eleman(h,'h3',ad+' · '+v[k].length)
      for (const x of v[k]) eleman(h,'p',`${x.dosya}:${x.satir} · ${etiket[x.onem]} · “${x.alinti}” ${x.aciklama}`)
    }
  } catch { durum('Yanıtın JSON biçimini kontrol edin.') }
}
yenile()
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>durum('Çevrimdışı kullanım etkinleştirilemedi.'))
