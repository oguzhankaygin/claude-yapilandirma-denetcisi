import {kaynaklar} from './kaynaklar.js'
export const siralama = ['kritik','uyari','bilgi']
const satirlar = [
['JSON001',0,'Dosya okunamadı','Yapılandırma ayrıştırılamadı.','Belirtilen konumdaki söz dizimini düzeltin.'],
['MCP001',1,'Sürüm sabitlenmemiş','Her kurulum farklı kod çalıştırabilir.','Doğruladığınız sürümü sabitleyin (paket@<sürüm>, Python için paket==<sürüm>).'],
['MCP002',2,'npx onay bekleyebilir','İlk çalıştırmada istemci zaman aşımına uğrayabilir.','Pakete güveniyorsanız -y ekleyin.'],
['MCP003',1,'Windows başlatma hatası','Doğrudan çağrı spawn npx ENOENT hatasına yol açabilir.','Windows’ta cmd /c üzerinden çağırın.'],
['MCP004',1,'Ev dizini genişletilmeyebilir','İstemci kabuk başlatmayabilir.','Mutlak yol veya desteklenen bir ortam değişkeni kullanın.'],
['MCP005',2,'Göreli yol','Çalışma dizini istemciye göre değişir.','Mutlak yol kullanın.'],
['MCP006',0,'Açık kimlik bilgisi','Dosyaya erişen herkes bu değeri kullanabilir.','Anahtarı yenileyin ve desteklenen bir değişken kullanın (ör. $'+'{GITHUB_TOKEN}).'],
['MCP007',1,'Geniş dosya erişimi','Sunucu kişisel dosyaları okuyabilir.','Yalnız gereken proje dizinini paylaşın.'],
['MCP008',1,'Şifresiz uzak bağlantı','Ağ trafiği okunabilir.','HTTPS kullanın.'],
['MCP009',2,'Eski SSE taşıması','Yeni kurulumlarda Streamable HTTP önerilir.','Sunucu destekliyorsa HTTP taşımasına geçin.'],
['MCP010',0,'Kabuk komut zinciri','Ek komutlar aynı yetkiyle çalışır.','Programı ve argümanlarını ayrı tanımlayın.'],
['MCP011',1,'Geniş Docker yetkisi','Kapsayıcı ana sisteme erişebilir.','Ayrıcalıkları, kök bağı ve host ağını kaldırın.'],
['MCP012',2,'Kalıcı kapsayıcı','Durdurulan kapsayıcı diskte kalır.','docker run komutuna --rm ekleyin.'],
['MCP013',2,'Çakışan sunucu adı','Farklı dosyalarda aynı ad farklı yapılandırılmış.','Tanımları eşitleyin veya yeniden adlandırın.'],
['MCP014',0,'Başlatma bilgisi eksik','İstemci sunucuya bağlanamaz.','command veya url belirtin.'],
['MCP015',2,'Bilinmeyen sunucu alanı','İstemci bu alanı yok sayabilir.','Alan adının yazımını kontrol edin.'],
['AYR001',0,'İzin kontrolleri kapalı','Komutlar onay almadan çalışabilir.','default moduna dönün.'],
['AYR002',1,'Geniş Bash izni','Riskli komutlar onaysız çalışabilir.','Yalnız gerekli alt komutlara izin verin.'],
['AYR003',2,'Ortam dosyası korunmuyor','Proje gizli ortam değerleri kullanıyor olabilir.','deny listesine Read(./.env) ve Read(./.env.*) ekleyin.'],
['AYR004',1,'Tüm proje sunucuları açık','Yeni eklenen sunucular otomatik etkinleşebilir.','enabledMcpjsonServers ile tek tek seçin.'],
['AYR005',0,'Riskli hook komutu','Uzaktan veya gizlenmiş kod çalışabilir.','İncelenmiş yerel bir betik kullanın.'],
['AYR006',2,'Mutlak hook yolu','Betik proje dışında olabilir.','Proje içindeki doğrulanmış bir yola başvurun.'],
['AYR007',0,'Yerel ayarda gizli değer','Yerel ayar yanlışlıkla paylaşılabilir.','Anahtarı yenileyin. Bu dosya .gitignore’da olmalı.'],
['AYR008',1,'Dengesiz izin parantezi','Kural yorumlanamayabilir.','Açılan her parantezi kapatın.'],
['SKL001',0,'Ön bilgi eksik','YAML sınırları bulunamadı.','Dosyayı iki --- satırı arasında ön bilgiyle başlatın.'],
['SKL002',1,'Geçersiz beceri adı','Ad eksik veya biçimi geçersiz.','En fazla 64 küçük ASCII harfi, rakam veya tire kullanın.'],
['SKL003',0,'Açıklama eksik','Beceri seçimi için açıklama gerekiyor.','description alanını doldurun.'],
['SKL004',1,'Uzun açıklama','Açıklama 1024 karakteri aşıyor.','Açıklamayı kısaltın.'],
['SKL005',2,'Kullanım koşulu belirsiz','Becerinin ne zaman seçileceği anlaşılmıyor.','Ne yaptığını ve ne zaman kullanılacağını “Use when” veya “için kullan” ile açıklayın.'],
['SKL006',2,'Uzun gövde','Gövde 500 satırı geçiyor.','Ayrıntıları ayrı dosyalara bölün.'],
['SKL007',2,'Göreli bağlantılar','Bağlantılar yerel dosyalara gidiyor.','Bu dosyaların pakette olduğundan emin olun.'],
['SKL008',1,'Sınırsız Bash aracı','Beceri her kabuk komutunu çağırabilir.','Bash kapsamını alt komutlarla sınırlandırın.'],
['PKG001',1,'Riskli kurulum betiği','Kurulum sırasında kod çalışması tedarik zinciri riski taşır.','Betiğin kaynağını ve gerekliliğini inceleyin.']
]
export const kurallar = satirlar.map(([kimlik,i,baslik,gerekce,duzeltme]) =>
  ({kimlik,baslik,onem:siralama[i],gerekce,duzeltme,belge:kaynaklar[kimlik.replace(/\d+$/,'')]}))
