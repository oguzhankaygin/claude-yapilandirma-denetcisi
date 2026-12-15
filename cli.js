#!/usr/bin/env node
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {join,relative,basename} from 'node:path'
import {parseArgs} from 'node:util'
import {denetle,siralama} from './docs/lib/kurallar.js'
import {metin,markdown,json,sarif} from './docs/lib/rapor.js'

const bicimler = {metin,md:markdown,json,sarif:b=>json(sarif(b))}
const yollar = new Set()
let envVar=false
function tara(dizin,seviye=0) {
  for (const g of readdirSync(dizin,{withFileTypes:true})) {
    const yol=join(dizin,g.name)
    if (g.isDirectory() && seviye<3 && !['.git','node_modules'].includes(g.name)) tara(yol,seviye+1)
    if (!g.isFile()) continue
    if (/^\.env(?:\.|$)/.test(g.name)) envVar=true
    const bilinen=['.mcp.json','.claude.json','claude_desktop_config.json','package.json','SKILL.md']
    const klasor=basename(dizin)
    if (bilinen.includes(g.name) || (klasor==='.claude' && /^settings.*\.json$/.test(g.name)) ||
      (['.cursor','.vscode'].includes(klasor)&&g.name==='mcp.json')) yollar.add(relative('.',yol))
  }
}
try {
  const {values:{platform,format,seviye},positionals}=parseArgs({allowPositionals:true,options:{
    platform:{type:'string',default:'hepsi'},format:{type:'string',default:'metin'},seviye:{type:'string',default:'uyari'}
  }})
  if (!positionals.length||!Object.hasOwn(bicimler,format)||!siralama.includes(seviye)||!['windows','linux','macos','hepsi'].includes(platform)) throw Error()
  for (const yol of positionals) {
    if (statSync(yol).isDirectory()) tara(yol)
    else yollar.add(relative('.',yol))
  }
  const b=denetle([...yollar].sort().map(ad=>({ad,icerik:readFileSync(ad,'utf8')})),{platform,envVar})
  console.log(bicimler[format](b))
  process.exitCode=b[0]?.kural.onem==='kritik'?2:b.some(x=>siralama.indexOf(x.kural.onem)<=siralama.indexOf(seviye))?1:0
} catch {
  console.error('Dosya okunamadı veya seçenek geçersiz.\nKullanım: claude-denetle [--platform windows|macos|linux|hepsi] [--format metin|md|json|sarif] [--seviye kritik|uyari|bilgi] dosya...')
  process.exitCode=2
}
