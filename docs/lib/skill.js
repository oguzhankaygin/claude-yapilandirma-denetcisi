function tirnaksiz(s) {
  return /^['"]/.test(s) && s.at(-1) === s[0] ? s.slice(1,-1).trim() : s
}
export function beceri(metin, bildir) {
  const satir = metin.split(/\r?\n/)
  const son = satir.indexOf('---',1)
  if (satir[0] !== '---' || son < 1) return bildir('SKL001',1,'---')
  const alan = new Map(), yer = new Map()
  for (let i=1; i<son; i++) {
    const parca = /^([\w-]+):\s*(.*)$/.exec(satir[i])
    if (!parca) continue
    let [,k,v] = parca
    yer.set(k,i+1)
    if (!v || /^[|>][-+]?$/.test(v)) {
      const blok = []
      while (i+1<son && /^\s|^$|^- /.test(satir[i+1])) {
        const t = satir[++i].trim()
        blok.push(tirnaksiz(t.replace(/^-\s+/,'')))
      }
      v = blok.join(v.startsWith('|') ? '\n' : ' ').trim()
    }
    alan.set(k,tirnaksiz(v))
  }
  const ad = alan.get('name') || '', d = alan.get('description') || ''
  if (!/^[a-z0-9-]{1,64}$/.test(ad)) bildir('SKL002',yer.get('name')||1,'name')
  const n = yer.get('description')||1
  if (!d) bildir('SKL003',n,'description')
  else {
    if ([...d].length>1024) bildir('SKL004',n,'description')
    if (!/use when/i.test(d) && !/için kullan|olduğunda|(?<!\p{L})\p{L}{1,30}[dt][ıiuü]ğ[ıiuü](?:nda|mde|nde)(?!\p{L})|when the user/u.test(d.toLocaleLowerCase('tr'))) bildir('SKL005',n,'description')
  }
  if (/(?:^|[\s,["'])Bash(?:\(\*\))?(?=$|[\s,\]"'])/.test(alan.get('allowed-tools')||'')) bildir('SKL008',yer.get('allowed-tools'),'Bash')
  if (satir.length-son-1-Number(metin.endsWith('\n'))>500) bildir('SKL006',son+502,'501. gövde satırı')
  const yollar = new Set()
  let ilk
  for (let i=son+1;i<satir.length;i++) {
    if (!satir[i].includes('](')) continue
    for (const m of satir[i].matchAll(/\]\(([^()\s]+)\)/g)) {
      if (/^(?:[a-z]+:|[/#])/i.test(m[1])) continue
      ilk ??= i+1
      yollar.add(m[1])
    }
  }
  if (ilk) bildir('SKL007',ilk,[...yollar].join(', '))
}
