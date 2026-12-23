# Zeduva panel · Microsoft girişi dönüş sayfası

Zeduva iş takibi paneli ofis ağında `http://192.168.x.x:8090`, hoca paneli aynı adresin `/hoca` sayfasında açılır. Ekip de hocalar da "Microsoft ile gir"e basınca tarayıcıdaki Zeduva (Teams) hesabıyla girer. İkisi de bu sayfadan döner.

Microsoft girişten sonra tarayıcıyı yalnız **https** bir adrese geri yollar. Bu sayfa o https adres. Microsoft'tan gelen tek kullanımlık kodu alır ve tarayıcıyı hemen panele aktarır.

- **Veri saklamaz, hiçbir yere göndermez.** Kod tek başına işe yaramaz: onu yalnız isteyen panel sunucusu, kendindeki PKCE anahtarıyla değiştirebilir.
- **Yalnız panelin yazdığı adrese yönlendirir:** adres panelin imzasını taşır, bu sayfa imzayı `site/anahtar.js` içindeki açık anahtarla denetler. İmza tutmazsa giriş durur. Böylece ofis ağındaki biri kendi bilgisayarının adresini yazıp başkasının girişini alamaz. İmza 24 saat geçerlidir.
- **Yalnız iç adrese yönlendirir:** imzalı da olsa localhost ve özel ağ adresleri dışına çıkmaz. Liste `site/donus.js` içindeki `IZINLI`'de.

## Akış

1. Tarayıcı panelde `/giris/ms-git` (hocalarda `/hoca/ms-git`) adresine gider. Sunucu `state` ve PKCE anahtarı üretir, tarayıcıyı Microsoft'a yollar. `state` = `<rastgele><dakika><imza>.<base64url(panel adresi)>`
2. Microsoft girişi biter (tarayıcıda hesap zaten açıksa soru sorulmaz) ve kişiyi bu sayfaya `?code=…&state=…` ile döndürür.
3. Bu sayfa tarayıcıyı `<panel adresi>/giris/ms-donus?code=…&state=…` adresine aktarır.
4. Panel sunucusu kodu Microsoft'ta değiştirir, kişiyi tanır ve oturumu açar.

## Dosyalar

| Dosya | Ne |
|---|---|
| `site/index.html` | sayfa (satır içi betik yok, sıkı CSP) |
| `site/donus.js` | yönlendirme mantığı (tarayıcıda ve Node testlerinde aynı dosya) |
| `site/calistir.js` | sayfada çalışan kısım |
| `test/donus.test.js` | `node --test` ile çalışır, harici paket gerekmez |
| `.github/workflows/yayin.yml` | her push'ta test; `main` testten geçerse GitHub Pages'e yayın |
| `Dockerfile`, `nginx.conf` | sitenin olduğu sunucuya taşımak için |

## Başka yere taşımak (örn. zeduva.com altına, Docker ile)

1. Sunucuda `docker build -t zeduva-panel-giris . && docker run -d -p 8080:80 zeduva-panel-giris` çalıştır, önüne https koy (Coolify ya da ters vekil). Örnek adres: `https://giris.zeduva.com/`
2. Entra → Uygulama kayıtları → **iki uygulamada da** (ekibin ve hocaların; kimlik numaraları paneldeki `data\ms-giris.json` ve `data\hoca-ms.json` içindeki `istemci`) → Kimlik doğrulama → mobil ve masaüstü platformundaki yeniden yönlendirme adreslerine yeni adresi **ekle**. Eskisini yeni adres çalıştıktan sonra sil.
3. Paneldeki `data\ms-giris.json` ve `data\hoca-ms.json` içinde `"donus"` değerini yeni adres yap. Panel bu dosyaları her girişte yeniden okur; sunucuyu yeniden başlatmak gerekmez.
4. Panel ileride https bir alan adına taşınırsa o adresi `site/donus.js` içindeki `IZINLI` listesine ekle (testine de).

## Sıra (yayın ve geri alma)

- **Yayın:** önce panel (imza atan sürüm), sonra bu sayfa. Eski sayfa imzalı girişi de kabul eder, arada kimse dışarıda kalmaz.
- **Geri alma:** önce bu sayfa, sonra panel. Bu sayfa imzasız girişi reddeder; panel eski sürümdeyken bu sayfa yayında kalırsa Microsoft ile kimse giremez.
- `site/anahtar.js` boş (yer tutucu) ise test kırmızı olur ve yayın çıkmaz. Betikler değişince `index.html` içindeki `?v=` sayısını artır: tarayıcıda eski ve yeni dosya karışmaz.

## Test

```
node --test
```
