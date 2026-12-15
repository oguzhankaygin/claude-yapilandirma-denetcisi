import {ayristir} from './jsonc.js'
import {dosyaTuru,sunuculariCikar} from './dosya.js'
import {calistirici} from './kurallar.js'
import {gizliler,yaz,maskele} from './gizli.js'

export function guvenliDuzeltmeler({ad,icerik},bulgular) {
  const tur = dosyaTuru(ad,icerik)
  if (tur==='skill') return []
  let belge
  try { belge = ayristir(icerik) } catch { return [] }
  const {veri,konumlar,yorum} = belge
  const secenekler = []
  const etkin = new Set(bulgular.filter(b=>b.dosya===maskele(ad)).map(b=>b.kural.kimlik+':'+b.satir))
  function ekle(id,yol,baslik,uygula,env) {
    const satir = konumlar.get(yol)?.satir
    if (etkin.has(id+':'+satir)) secenekler.push({id,satir,baslik,uygula,env,yorum})
  }
  const kullanilan = new Set(), sayac = new Map()
  for (const g of gizliler(veri)) {
    let adAlan = g.ad, i=sayac.get(g.ad) ?? 2
    while (kullanilan.has(adAlan)) adAlan = g.ad+'_'+i++
    sayac.set(g.ad,i)
    kullanilan.add(adAlan)
    const id = ad.endsWith('settings.local.json')?'AYR007':'MCP006'
    ekle(id,g.yol.join('.'),adAlan+' değişkenine taşı',v=>yaz(v,g.yol,g.on+'$'+'{'+adAlan+'}'),adAlan)
  }
  if (veri?.permissions?.defaultMode==='bypassPermissions')
    ekle('AYR001','permissions.defaultMode','İzin modunu default yap',v=>{v.permissions.defaultMode='default'})
  sunuculariCikar(tur,veri).forEach((s,i)=>{
    if (s.ham.args !== undefined && (!Array.isArray(s.ham.args) || s.ham.args.some(a=>typeof a!=='string'))) return
    const {program,bas} = calistirici(s)
    const hedef = v=>sunuculariCikar(tur,v)[i].ham
    const ad = maskele(s.ad)
    if (program==='npx' && !s.args.slice(bas).some(x=>['-y','--yes'].includes(x)))
      ekle('MCP002',s.yol+'.command',ad+' için -y ekle',v=>{
        const h = hedef(v)
        h.args ??= []
        h.args.splice(bas,0,'-y')
      })
    // cmd metakarakterleri taşıyan argümanları kabuğa aktarmayın.
    if (/^(npx|npm|pnpm|yarn|bunx)$/i.test(s.command) && !s.args.some(x=>/[&|<>^%!\r\n"]/.test(x)))
      ekle('MCP003',s.yol+'.command',ad+' için cmd /c kullan',v=>{
        const h = hedef(v)
        h.args = ['/c',h.command,...(h.args??[])]
        h.command = 'cmd'
      })
  })
  return secenekler
}
export function uygula(dosya,secimler=[]) {
  const {veri,yorum} = ayristir(dosya.icerik)
  const env = []
  for (const g of gizliler(veri)) yaz(veri,g.yol,g.on+g.maske)
  for (const s of [...secimler].sort((a,b)=>Number(a.id==='MCP003')-Number(b.id==='MCP003'))) {
    s.uygula(veri)
    if (s.env) env.push(s.env+'=')
  }
  return {icerik:JSON.stringify(veri,null,2),env:env.join('\n'),yorum}
}
export function farkGoster(eski,yeni) {
  const a = eski.split('\n'), b = yeni.split('\n')
  if (Math.max(a.length,b.length)>2000) return null
  const m = Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
  for (let i=a.length-1;i>=0;i--) for (let j=b.length-1;j>=0;j--)
    m[i][j]=a[i]===b[j]?1+m[i+1][j+1]:Math.max(m[i+1][j],m[i][j+1])
  let i=0,j=0
  const fark=[]
  while (i<a.length||j<b.length) {
    if (a[i]===b[j]) { fark.push('  '+a[i++]); j++ }
    else if (j===b.length || (i<a.length && m[i+1][j]>=m[i][j+1])) fark.push('- '+a[i++])
    else fark.push('+ '+b[j++])
  }
  return fark.join('\n')
}
