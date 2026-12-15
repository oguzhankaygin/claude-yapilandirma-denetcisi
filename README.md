# Claude Code Yapılandırma Denetçisi

Claude Code, Claude Desktop, Cursor ve VS Code yapılandırmalarını tarayıcıda veya Node.js ile denetler. Her iki arayüz aynı 33 kuralı kullanır. npm paketi kurulmaz, denetim sırasında ağ isteği yapılmaz. MIT lisanslıdır.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/claude-yapilandirma-denetcisi/)

## Tarayıcıda kullanım

1. GitHub Pages yayın kaynağını ana dalın `docs/` dizini olarak seçin. Sayfayı HTTPS üzerinden açın. İlk yüklemeden sonra uygulama dosyaları çevrimdışı kullanım için önbelleğe alınır.
2. **Örnekleri yükle** ile başlayın veya dosyaları bırakın. Birden çok dosya seçebilir, **Metin yapıştır** altında dosya yolunu ve içeriğini girebilirsiniz.
3. Hedef platformu seçin. Bulgularda satıra, kısa kanıta, gerekçeye ve belgeye bakın. Önem filtresi yalnız görünümü etkiler. Kapatılan kurallar rapor ve düzeltmelerden de çıkar.
4. **Güvenli düzeltmeler** altında dosyayı açın. Her değişikliği ayrı seçip farkı kontrol edin. Dosyayı ve gerekiyorsa `.env.example` şablonunu indirin. Araç diskteki özgün dosyaya yazmaz.
5. Markdown raporunu kopyalayın veya JSON ve SARIF 2.1.0 çıktısı alın.
6. İsteğe bağlı ikinci görüş için maskelenmiş istemi okuyun. **Claude’da aç** istemi URL üzerinden Claude’a iletir. Uzun istemi kendiniz kopyalayıp yapıştırın. Dönen JSON’u yanıt alanına yapıştırın. Araç dosya, satır ve alıntıyı denetler, geçersiz öğelerin sayısını gösterir.

**Bu cihazda sakla** yalnız platformu ve kapatılan kuralların kimliklerini yerel depoya yazar. Dosyalar, istemler ve raporlar bellekte işlenir. **Verilerimi sil** yüklenen dosyaları ve uygulama ayarlarını temizler. Önceden indirilen dosyalar, pano ve tarayıcı geçmişi bu işlemin dışındadır.

## Komut satırı

Node.js 22 ile depo kökünde çalıştırın.

```sh
node cli.js .mcp.json .claude/settings.json
node cli.js --platform windows --format md .
node cli.js --platform linux --seviye bilgi --format json .
node cli.js --format sarif . > denetim.sarif
npm test
```

| Seçenek | Değerler | Varsayılan |
|---|---|---|
| `--platform` | `windows`, `macos`, `linux`, `hepsi` | `hepsi` |
| `--format` | `metin`, `md`, `json`, `sarif` | `metin` |
| `--seviye` | `kritik`, `uyari`, `bilgi` | `uyari` |

Kritik bulguda çıkış kodu 2, seçilen eşiğe ulaşan diğer bulgularda 1, aksi durumda 0 olur. Geçersiz seçenek veya dosya okuma hatası da 2 döndürür. Eşik raporu filtrelemez.

Dizin taraması üç alt dizin düzeyine iner. `.git`, `node_modules` ve sembolik bağlantılar atlanır. `.mcp.json`, `.claude.json`, `claude_desktop_config.json`, `.claude/settings*.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, `SKILL.md` ve `package.json` aranır. `.env` dosyalarının yalnız varlığına bakılır. Daha derindeki dosyaları doğrudan verin.

### Pre-commit örneği

Depo kökünde çalışacak `.git/hooks/pre-commit` dosyasını çalıştırılabilir yapın. Bu örnek çalışma ağacını denetler, henüz sahneye alınmamış değişiklikleri de görür.

```sh
#!/bin/sh
exec node cli.js --seviye uyari .
```

### GitHub Actions ile SARIF

Aşağıdaki iş akışını `.github/workflows/denetim.yml` olarak kaydedin. Kod taraması etkin ve iş akışının yükleme yetkisi olmalıdır. Denetim başarısız olsa bile rapor üretilmişse yükleme adımı çalışır.

```yaml
name: Yapılandırma denetimi
on: [push, pull_request]
permissions:
  contents: read
  security-events: write
jobs:
  denetim:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: node cli.js --format sarif . > denetim.sarif
      - if: always() && hashFiles('denetim.sarif') != ''
        uses: github/codeql-action/upload-sarif@v4
        with:
          sarif_file: denetim.sarif
```

## Kapsam ve sınırlar

- MCP denetimi sürüm, Windows başlatma, yol, gizli değer, HTTP, SSE, kabuk, Docker, çakışan adlar ve hatalı alanları kapsar. Paket sürümlerini internetten doğrulamaz, sunucu kodunu çalıştırmaz veya incelemez.
- Ayarlarda geniş izinler, riskli hook komutları ve ortam dosyası erişimi incelenir. Mutlak yolun proje dışında olduğu yalnız tahmin edilir. SKILL.md için basit YAML alanları, tırnaklar, liste ve bloklar desteklenir. Tam YAML, kabuk veya istemci şeması doğrulanmaz.
- `mcpServers` kullanan istemciler yalnız içerikle ayırt edilemeyebilir. Bu durumda ortak MCP kuralları çalışır. `servers` kökü VS Code olarak tanınır. Tarayıcı dosya seçiminde üst dizin kaybolabilir.
- Bilinen anahtar önekleri ve hassas alan adları sezgisel olarak saptanır. Alışılmadık gizli değerler gözden kaçabilir. Paylaşmadan önce çıktıyı inceleyin. Açığa çıkan anahtarları iptal edip yenileyin. Ayrıştırılamayan JSON içeriği isteme eklenmez.
- Otomatik seçenekler `cmd /c`, `npx -y`, `${AD}` ve izin modunu `default` yapmaktır. Kabuk metakarakterleri varsa Windows sarmalama seçeneği sunulmaz. `-y` onay istemini kaldırır. Önce paketi doğrulayın.
- Seçilmeyen gizli değerlerin yerinde de maske kalır. İndirdiğiniz yapılandırmayı kullanmadan önce istemcinizin değişken desteğini kontrol edin. `.env.example` yalnız adları içerir. Gerçek değerleri güvenli ortamdan sağlayın. `.env` ve `.claude/settings.local.json` dosyalarını Git dışında tutun.
- JSON iki boşlukla yeniden yazılır. Yorumlar ve sondaki virgüller kaldırılır. Fark, maskelenip biçimlendirilmiş iki sürümü karşılaştırır. 2.000 satır aşıldığında yalnız yeni içerik gösterilir. İç içe JSON sınırı 200’dür.

## Gerekli bilgiler

Tarayıcı için ES modüllerini destekleyen güncel bir tarayıcı ve statik HTTPS yayını, CLI ve testler için Node.js 22 gerekir. API anahtarı, npm bağımlılığı veya uygulama sunucusu gerekmez. İsteğe bağlı Claude görüşü internet ve Claude erişimi gerektirir.

Kullanıcıdan beklenenler:
- Kural listesinin bir Claude Code / MCP kullanıcısı tarafından gerçek proje yapılandırmalarıyla denenmesi; yanlış alarm veren kuralları issue olarak bildirin.
- İstemcilerin yapılandırma biçimi sık değişiyor (ör. SSE taşımasının durumu, `${VAR}` desteği). Belge bağlantıları 2026-12-15'te kontrol edildi; dönem başlarında yeniden gözden geçirilmeli.
