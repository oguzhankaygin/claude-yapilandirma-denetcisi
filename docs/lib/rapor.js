import {siralama} from './tablo.js'
export const etiket = {kritik:'Kritik',uyari:'Uyarı',bilgi:'Bilgi'}
export function ozet(b) {
  return siralama.map(s=>etiket[s]+' '+b.filter(x=>x.kural.onem===s).length).join(' · ')
}
const kacir = s=>s.replace(/[&<>|\\`*_[\]\r\n]/g,c=>'&#'+c.charCodeAt(0)+';')
export function markdown(b) {
  return ['# Yapılandırma denetimi','',ozet(b),'','| Dosya | Satır | Önem | Kural | Kanıt | Gerekçe | Düzeltme |','|---|---:|---|---|---|---|---|',
    ...b.map(({dosya,satir,kural:k,kanit})=>`| ${kacir(dosya)} | ${satir} | ${etiket[k.onem]} | [${k.kimlik} · ${k.baslik}](${k.belge.url}) | ${kacir(kanit)} | ${k.gerekce} | ${kacir(k.duzeltme)} |`)].join('\n')
}
export const json = b=>JSON.stringify(b,null,2)
export function sarif(b) {
  return {version:'2.1.0',runs:[{tool:{driver:{name:'claude-denetle',rules:[...new Set(b.map(x=>x.kural))].map(k=>({
    id:k.kimlik,shortDescription:{text:k.baslik},helpUri:k.belge.url
  }))}},results:b.map(({dosya,satir,kural:k,kanit})=>({
    ruleId:k.kimlik,level:['error','warning','note'][siralama.indexOf(k.onem)],
    message:{text:[k.baslik,kanit,k.gerekce,k.duzeltme].join(' · ')},
    locations:[{physicalLocation:{artifactLocation:{uri:dosya.replaceAll('\\','/').split('/').map(encodeURIComponent).join('/')},region:{startLine:satir}}}]
  }))}]}
}
export function metin(b) {
  return [ozet(b),...b.map(({dosya,satir,kural:k,kanit})=>
    `${dosya}:${satir} ${etiket[k.onem]} ${k.kimlik} ${k.baslik} (${kanit})\n  ${k.gerekce} ${k.duzeltme} ${k.belge.url}`)].join('\n')
}
