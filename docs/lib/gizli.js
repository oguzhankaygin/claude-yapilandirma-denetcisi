const bilinen = /(?<![\w])(?:sk-ant-|sk-|ghp_|gho_|github_pat_|xox[abprs]-|AKIA|AIza|glpat-|hf_)[\w.+/=-]+|(?<![\w-])eyJ[\w-]+\.[\w-]+\.[\w-]+/g
const hassas = /token|secret|key|password|pass|pwd|auth/i
function yerTutucu(s) {
  // Sayı ve mantıksal değerler (MAX_THINKING_TOKENS=8000 gibi) gizli değer değildir.
  return !s || /^(?:\$\{[^}]+\}|<[^>]+>|your-.*|x{3,}|\*{3,}|\d+(?:\.\d+)?|true|false)$/i.test(s)
}
function etiket(s) {
  const tur = s.startsWith('sk-ant-') ? 'Anthropic anahtarı' : s.startsWith('sk-') ? 'OpenAI anahtarı'
    : /^(gh[po]_|github_pat_)/.test(s) ? 'GitHub anahtarı' : 'kimlik bilgisi'
  return `[gizli: ${tur}, ${s.length} karakter]`
}
export function maskele(s) {
  // Önce bağlamı, ardından bağımsız anahtarları tara. Maske etiketleri değişmez.
  return s.replace(/\bBearer[ \t]+(?!\[gizli:)([^\s"',;]+)/gi,
    (m,v) => yerTutucu(v) ? m : 'Bearer '+etiket(v))
    .replace(/\b([\w-]{0,64}(?:token|secret|key|password|pass|pwd|auth)[\w-]{0,32})["']?[ \t]{0,20}[:=][ \t]{0,20}(["']?)([^\s"',;]+)/gi,
      (m,k,q,v) => /^(?:author|authors)$/i.test(k) || v.startsWith('[gizli:') || yerTutucu(v) ? m : m.slice(0,-v.length)+etiket(v))
    .replace(bilinen,etiket)
}

// Yolları dizi olarak tutmak noktalı proje ve sunucu adlarını korur.
export function gizliler(veri) {
  const sonuc = []
  function tara(v, yol, onceki) {
    if (Array.isArray(v)) {
      for (let i=0;i<v.length;i++) {
        if (typeof v[i]==='number' && yol.at(-1)!=='args') continue
        tara(v[i],[...yol,String(i)],v[i-1])
      }
      return
    }
    if (v && typeof v === 'object') {
      for (const [k,x] of Object.entries(v)) tara(x,[...yol,k],null)
      return
    }
    if (typeof v !== 'string' && typeof v !== 'number') return
    const s = String(v), k = yol.at(-1) ?? ''
    const arg = yol.at(-2) === 'args'
    const atama = arg && /^([\w-]+)=/.exec(s)
    let ad = atama ? atama[1] : arg && typeof onceki === 'string' && /^--?[\w-]+$/.test(onceki) ? onceki : k
    const on = atama ? atama[0] : ''
    const kalan = s.slice(on.length)
    const bearer = /^(?:Authorization:\s*)?Bearer\s+/i.exec(kalan)?.[0] ?? ''
    const deger = kalan.slice(bearer.length).trim()
    if (yerTutucu(deger) && !s.match(bilinen)) return
    const es = s.match(bilinen)
    if (!bearer && !es && !(hassas.test(ad) && !/^(?:authors?|keywords|bypassPermissions|allowedTools|\w*Helper|awsAuthRefresh|awsCredentialExport)$/i.test(ad) && !/^(?:~|\.{0,2}\/|[A-Za-z]:[\\/])[^\s]*$/.test(deger)) && maskele(s) === s) return
    if (/^authorization$/i.test(ad) || /^\d+$/.test(ad)) ad = /^gh[po]_|^github_pat_/.test(deger) ? 'GITHUB_TOKEN' : 'API_TOKEN'
    if (ad.match(bilinen)) ad = 'API_TOKEN'
    ad = ad.replace(/^-+/,'').replace(/\W/g,'_').toUpperCase()
    if (ad.match(/^SK_|^GHP_|^GHO_|^GITHUB_PAT_/) || !/^[A-Z_][A-Z_0-9]*$/.test(ad) || maskele(ad)!==ad) ad = 'API_TOKEN'
    sonuc.push({yol, ad, on:on.match(bilinen) ? "" : on+bearer, maske:etiket(deger)})
  }
  tara(veri,[])
  return sonuc
}
export function yaz(veri,yol,deger) {
  const hedef = yol.slice(0,-1).reduce((v,k)=>v[k],veri)
  hedef[yol.at(-1)] = deger
}
