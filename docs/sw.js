const surum='claude-yapilandirma-denetcisi-v2'
const dosyalar=['./','index.html','app.js','stil.css','ikon.svg','manifest.webmanifest',
  'lib/claude.js','lib/dosya.js','lib/duzelt.js','lib/gizli.js','lib/jsonc.js','lib/kaynaklar.js',
  'lib/kurallar.js','lib/ornek.js','lib/rapor.js','lib/skill.js','lib/tablo.js']
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(surum)
  await c.addAll(dosyalar)
  await Promise.allSettled(['192.png','512.png'].map(x=>c.add(x)))
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for (const k of await caches.keys()) if (k.startsWith('claude-yapilandirma-denetcisi-v')&&k!==surum) await caches.delete(k)
})()))
self.addEventListener('fetch',e=>{
  if (e.request.method==='GET') e.respondWith(caches.open(surum).then(async c=>(await c.match(e.request))||fetch(e.request)))
})
