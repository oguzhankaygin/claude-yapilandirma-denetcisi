export function ayristir(metin, {aralikKaydet=false}={}) {
  let i = 0, satir = 1, sutun = 1, yorum = false
  const konumlar = new Map(), araliklar = []
  const hata = mesaj => {
    throw Object.assign(new SyntaxError(`${satir}. satır ${sutun}. sütun: ${mesaj}`), {satir, sutun})
  }
  function ilerle() {
    if (metin[i++] === '\n') { satir++; sutun = 1 }
    else sutun++
  }
  function bosluk() {
    while (i < metin.length) {
      if (/\s/.test(metin[i])) ilerle()
      else if (metin.startsWith('//', i)) {
        yorum = true
        while (i < metin.length && metin[i] !== '\n') ilerle()
      } else if (metin.startsWith('/*', i)) {
        yorum = true
        ilerle(); ilerle()
        while (i < metin.length && !metin.startsWith('*/', i)) ilerle()
        if (i === metin.length) hata('Yorum kapanmadı.')
        ilerle(); ilerle()
      } else break
    }
  }
  function dize() {
    const bas = i
    ilerle()
    while (i < metin.length) {
      if (metin[i] === '"') {
        ilerle()
        try { return JSON.parse(metin.slice(bas, i)) }
        catch { hata('Geçersiz Unicode kaçışı.') }
      }
      if (metin[i] < ' ') hata('Dizgede kontrol karakteri.')
      if (metin[i] === '\\') {
        ilerle()
        if (!'"\\/bfnrtu'.includes(metin[i])) hata("Windows yolunda JSON'da \\\\ yazılmalı.")
      }
      ilerle()
    }
    hata('Tırnak kapanmadı.')
  }
  const atom = /true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[Ee][+-]?\d+)?/y
  function oku(yol, derinlik) {
    if (derinlik > 200) hata('İç içe değer sınırı aşıldı.')
    konumlar.set(yol, {satir, sutun})
    const c = metin[i]
    if (c === '"') return dize()
    if (c !== '[' && c !== '{') {
      atom.lastIndex = i
      const m = atom.exec(metin)
      if (!m) hata('JSON değeri bekleniyor.')
      i += m[0].length; sutun += m[0].length
      return JSON.parse(m[0])
    }
    const liste = c === '[', son = liste ? ']' : '}', veri = liste ? [] : {}
    ilerle(); bosluk()
    while (metin[i] !== son) {
      let ad = veri.length
      if (!liste) {
        if (metin[i] !== '"') hata('Çift tırnaklı anahtar bekleniyor.')
        ad = dize(); bosluk()
        if (Object.hasOwn(veri, ad)) hata('Yinelenen anahtar.')
        if (metin[i] !== ':') hata('İki nokta eksik.')
        ilerle()
      }
      if (!liste) bosluk()
      const bas = i, alt = yol ? yol + '.' + ad : String(ad)
      const value = oku(alt, derinlik + 1)
      if (aralikKaydet && typeof value !== 'object') araliklar.push({veri,ad,bas,son:i})
      if (liste) veri.push(value)
      else Object.defineProperty(veri, ad, {value, enumerable:true, writable:true, configurable:true})
      bosluk()
      if (metin[i] === son) break
      if (metin[i] !== ',') hata('Virgül veya kapanış işareti eksik olabilir.')
      ilerle(); bosluk()
    }
    ilerle()
    return veri
  }
  bosluk()
  const veri = oku('', 0)
  bosluk()
  if (i !== metin.length) hata('Değerden sonra fazladan karakter.')
  return {veri, konumlar, yorum, araliklar}
}
