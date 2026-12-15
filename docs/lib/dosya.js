import {ayristir} from './jsonc.js'

export function dosyaTuru(ad = '', icerik = '') {
  const yol = ad.replaceAll('\\','/')
  if (yol.endsWith('SKILL.md')) return 'skill'
  if (yol.endsWith('package.json')) return 'package'
  if (yol.endsWith('claude_desktop_config.json')) return 'desktop'
  if (yol.endsWith('.claude.json')) return 'claude'
  if (yol.endsWith('.cursor/mcp.json')) return 'cursor'
  if (yol.endsWith('.vscode/mcp.json')) return 'vscode'
  if (/settings(?:\.local)?\.json$/.test(yol)) return 'settings'
  if (yol.endsWith('.mcp.json')) return 'mcp'
  if (typeof icerik === 'string') {
    if (icerik.startsWith('---')) return 'skill'
    try { icerik = ayristir(icerik).veri } catch { return 'mcp' }
  }
  const v = icerik ?? {}
  if (v.servers || v.inputs) return 'vscode'
  if (v.projects) return 'claude'
  if (v.scripts || v.dependencies) return 'package'
  if (Object.keys(v).some(k => /^(permissions|hooks|env|enableAllProjectMcpServers|enabledMcpjsonServers)$/.test(k))) return 'settings'
  return 'mcp'
}

export const nesne = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}
export const liste = v => Array.isArray(v) ? v : []
export const dize = v => typeof v === 'string' ? v : ''
export function sunuculariCikar(tur, veri) {
  const sonuc = []
  function ekle(kok, grup) {
    for (const [ad, ham] of Object.entries(nesne(grup))) {
      const v = nesne(ham)
      sonuc.push({ad, yol:kok+'.'+ad, ham:v, tur:v.type === 'sse' ? 'sse' : v.url || v.type === 'http' ? 'http' : 'stdio',
        command:dize(v.command), args:liste(v.args).map(dize), env:nesne(v.env), headers:nesne(v.headers), url:dize(v.url)})
    }
  }
  if (tur === 'vscode') ekle('servers', veri?.servers)
  else ekle('mcpServers', veri?.mcpServers)
  if (tur === 'claude') for (const [ad,p] of Object.entries(nesne(veri?.projects)))
    ekle('projects.'+ad+'.mcpServers',p?.mcpServers)
  return sonuc
}
