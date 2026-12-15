import {ayristir} from './jsonc.js'
import {dosyaTuru,sunuculariCikar,liste,nesne,dize} from './dosya.js'
import {gizliler,maskele} from './gizli.js'
import {beceri} from './skill.js'
import {kurallar,siralama} from './tablo.js'
export {kurallar,siralama}
const tablo = new Map(kurallar.map(k=>[k.kimlik,k]))
const alanlar = 'command args env type url headers cwd timeout disabled autoApprove alwaysAllow transport oauth envFile sandbox dev version gallery id inputs description tools enabled serverInfo'.split(' ')
function uzaklik(a,b) {
  if (Math.abs(a.length-b.length)>2) return Infinity
  let satir = Array.from({length:b.length+1},(_,i)=>i)
  for (const c of a) {
    const yeni = [satir[0]+1]
    for (let j=0;j<b.length;j++) yeni.push(Math.min(yeni[j]+1,satir[j+1]+1,satir[j]+Number(c!==b[j])))
    satir = yeni
  }
  return satir[b.length]
}
function dengeli(s) {
  let n=0
  for (const c of s) {
    if (c==='(') n++
    if (c===')' && --n<0) return false
  }
  return !n
}
function ayarlar(v, ekle, ortam, satirBul = () => 0) {
  const p = v.permissions ?? {}
  if (p.defaultMode==='bypassPermissions') ekle('AYR001','permissions.defaultMode','bypassPermissions')
  // Tek satıra yazılmış izin listesinde tüm geniş izinler tek bulguda görünsün (bulgu satır başına bir kez).
  const genis = []
  for (const grup of ['allow','deny','ask']) liste(p[grup]).map(dize).forEach((s,i)=>{
    const yol = `permissions.${grup}.${i}`
    if (!dengeli(s)) ekle('AYR008',yol,'Parantez')
    if (grup==='allow' && /^Bash(?:\((?:\*|\*:\*|(?:curl|wget|sudo|rm|git|git push|python3?|node|bash|sh|zsh|pwsh|powershell|npx|eval):\*)\))?$/.test(s)) genis.push([yol,s])
  })
  for (const [yol] of genis) ekle('AYR002',yol,genis.filter(([y])=>satirBul(y)===satirBul(yol)).map(([,s])=>s).join(', '))
  if (ortam && !liste(p.deny).some(s=>/^Read\((?:\.\/)?\.env(?:\*|\.?\.\*)?\)$/.test(dize(s)))) ekle('AYR003','permissions','.env')
  if (v.enableAllProjectMcpServers===true) ekle('AYR004','enableAllProjectMcpServers','enableAllProjectMcpServers')
  function hook(x,yol) {
    for (const [k,t] of Object.entries(nesneVeyaListe(x))) {
      const konum = yol+'.'+k
      if (typeof t === 'object') hook(t,konum)
      if (k!=='command' || typeof t!=='string') continue
      const indir = /\b(?:curl|wget|Invoke-WebRequest|iwr)\b/i.exec(t)
      const risk = /\bbase64\s+-d\b|\beval\b/i.exec(t)
      if (risk || (indir && /\||\s-o\b/i.test(t.slice(indir.index)))) ekle('AYR005',konum,(risk||indir)[0])
      if (/^\s*["']?(?:\/|[A-Za-z]:[\\/])/.test(t) || /\s["']?(?:\/|[A-Za-z]:[\\/])/.test(t)) ekle('AYR006',konum,'Mutlak yol')
    }
  }
  hook(v.hooks,'hooks')
}
function nesneVeyaListe(x) { return Array.isArray(x) ? x : nesne(x) }

export function calistirici({command,args}) {
  const cmd = /^cmd(?:\.exe)?$/i.test(command) && /^\/c$/i.test(args[0])
  return {program:cmd ? args[1] : command, bas:cmd ? 2 : 0}
}
function sunucu(s,platform,ekle) {
  const {command,args,url,ham,yol} = s
  const bul = (id,k,kanit) => ekle(id,k ? yol+'.'+k : yol,kanit)
  const {program,bas} = calistirici(s)
  const a = args.slice(bas)
  if (!command.trim() && !url.trim()) bul('MCP014','','command / url')
  for (const k of Object.keys(ham)) if (!alanlar.includes(k)) {
    const oner = alanlar.find(x=>uzaklik(k,x)<=2)
    bul('MCP015',k,oner ? k+' → '+oner : k)
  }
  if (['windows','hepsi'].includes(platform) && /^(npx|npm|pnpm|yarn|bunx)$/i.test(command)) bul('MCP003','command',command)
  if (program==='npx' && !a.some(x=>x==='-y'||x==='--yes')) bul('MCP002','command','npx')
  if (['npx','bunx','uvx','pipx'].includes(program) || (program==='pnpm' && a[0]==='dlx')) {
    const py = program==='uvx'||program==='pipx'
    let i = program==='pnpm'||(program==='pipx' && a[0]==='run') ? 1 : 0
    while (a[i]?.startsWith('-') && !['--from','--spec','--package','-p'].includes(a[i])) {
      i += ['--registry','--cache','--token','--password','--key','--index-url','--python'].includes(a[i]) ? 2 : 1
    }
    if (a[i]?.startsWith('-')) i++
    const pkg = a[i]
    if (pkg && !/^(?:[./]|https?:|file:|[a-z]:[\\/])/i.test(pkg) && !(py ? /==\d[\w.-]*$/ : /@\d+\.\d+\.\d+(?:[-+][\w.+-]+)?$/).test(pkg))
      bul('MCP001','args.'+(bas+i),/^[\w@./-]+$/.test(pkg) ? pkg : 'Paket sürümü')
  }
  if (/^\.\.?[\\/]/.test(command)) bul('MCP005','command','./ / ../')
  const fs = [s.ad,command,...a].some(x=>/filesystem/i.test(x))
  args.forEach((x,i)=>{
    const k='args.'+i
    if (/(?:^|=)~(?:[\\/]|$)|\$HOME\b/.test(x)) bul('MCP004',k,'~ / $HOME')
    if (/^\.\.?[\\/]/.test(x) || (i===bas && /^(?:node|python3?|deno|ruby)$/.test(program) && /^[^:/\\]+\.(?:m?js|ts|py|rb)$/.test(x))) bul('MCP005',k,'./ / ../')
    if (fs && /^(?:~|\$HOME|\$\{HOME\}|[a-z]:|[\\/]home[\\/][^\\/]+|(?:[a-z]:)?[\\/]users[\\/][^\\/]+|[\\/]root|[\\/])[\\/]?$/i.test(x)) bul('MCP007',k,'Kök veya ev dizini')
  })
  if (/^https?:/i.test(url)) {
    try {
      const u = new URL(url)
      if (u.protocol==='http:' && !['localhost','127.0.0.1','[::1]'].includes(u.hostname)) bul('MCP008','url','http://')
    } catch { if (/^http:/i.test(url)) bul('MCP008','url','http://') }
  }
  if (ham.type==='sse') bul('MCP009','type','sse')
  const kabuk = /(?:^|[\\/])(?:ba)?sh$|powershell(?:\.exe)?$/i.test(command) && /^-(c|command)$/i.test(args[0])
  const zincir = /\||&&|;/.exec(kabuk ? args.slice(1).join(' ') : command)
  if (zincir) bul('MCP010',kabuk?'args.1':'command',zincir[0])
  if (program==='docker' && a[0]==='run') {
    a.forEach((x,i)=>{
      if (x==='--privileged'||/^--net(?:work)?=host$/.test(x)||(/^--net(?:work)?$/.test(x)&&a[i+1]==='host')||/^(?:-v|--volume=)?\/:\//.test(x)) bul('MCP011','args.'+(bas+i),x.split(':')[0])
    })
    if (!a.includes('--rm')) bul('MCP012','command','docker run')
  }
}
function sirali(v) {
  if (Array.isArray(v)) return v.map(sirali)
  if (!v || typeof v!=='object') return v
  return Object.fromEntries(Object.keys(v).sort().map(k=>[k,sirali(v[k])]))
}
export function denetle(dosyalar,{platform='hepsi',envVar=false}={}) {
  const bulgular = [], tanimlar = new Map()
  const ortam = envVar || dosyalar.some(f=>/(?:^|\/)\.env\b/.test(f.ad)||/\.env\b|\$\{[^}]{1,80}(?:TOKEN|KEY|SECRET)/i.test(f.icerik))
  for (const {ad,icerik} of dosyalar) {
    const tek = new Set(), tur = dosyaTuru(ad,icerik)
    const dosya = maskele(ad)
    function bildir(id,satir,kanit) {
      if (tek.has(id+':'+satir)) return
      tek.add(id+':'+satir)
      const kural = tablo.get(id)
      bulgular.push({dosya,satir,kural,kanit:maskele(kanit).slice(0,id==='SKL007'?undefined:180)})
    }
    if (tur==='skill') { beceri(icerik,bildir); continue }
    let belge
    try { belge = ayristir(icerik) }
    catch (e) { bildir('JSON001',e.satir||1,e.message); continue }
    const {veri:v,konumlar} = belge
    if (nesne(v)!==v) { bildir('JSON001',1,'Kökte nesne bekleniyor.'); continue }
    function ekle(id,yol,kanit) { bildir(id,konumlar.get(yol)?.satir||1,gizliAlanlar.get(yol)??kanit) }
    const gizliAlanlar = new Map()
    for (const g of gizliler(v)) {
      const yol = g.yol.join('.')
      gizliAlanlar.set(yol,g.maske)
      ekle(ad.endsWith('settings.local.json')?'AYR007':'MCP006',yol,g.maske)
    }
    if (tur==='settings') ayarlar(v,ekle,ortam,yol=>konumlar.get(yol)?.satir)
    if (tur==='package') for (const k of ['preinstall','install','postinstall','prepare']) {
      const m = /\b(?:curl|wget|node\s+-e|bash\s+-c|powershell|base64)\b/i.exec(dize(v.scripts?.[k]))
      if (m) ekle('PKG001','scripts.'+k,k+' → '+m[0])
    }
    for (const s of sunuculariCikar(tur,v)) {
      sunucu(s,platform,ekle)
      // Yalnız aynı istemcinin okuduğu dosyalar karşılaştırılır (VS Code ile Claude Code aynı adı ayrı kullanabilir).
      const anahtar = ({mcp:'claude',claude:'claude'}[tur] ?? tur)+'\0'+s.ad
      const once = tanimlar.get(anahtar), imza = JSON.stringify(sirali(s.ham))
      if (once && once.ad!==ad && once.imza!==imza) ekle('MCP013',s.yol,'Farklı tanım')
      else if (!once) tanimlar.set(anahtar,{ad,imza})
    }
  }
  return bulgular.sort((a,b)=>siralama.indexOf(a.kural.onem)-siralama.indexOf(b.kural.onem))
}
