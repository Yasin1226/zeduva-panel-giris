# Zeduva panel · Microsoft girişi dönüş sayfası

Zeduva iş takibi paneli ofis ağında `http://192.168.x.x:8090` adresinden açılır. Ekip "Microsoft ile gir"e basınca tarayıcıdaki Zeduva (Teams) hesabıyla girer.

Microsoft girişten sonra tarayıcıyı yalnız **https** bir adrese geri yollar. Bu sayfa o https adres. Microsoft'tan gelen tek kullanımlık kodu alır ve tarayıcıyı hemen panele aktarır.

- **Veri saklamaz, hiçbir yere göndermez.** Kod tek başına işe yaramaz: onu yalnız isteyen panel sunucusu, kendindeki PKCE anahtarıyla değiştirebilir.
- **Yalnız izinli adreslere yönlendirir:** localhost ve özel ağ adresleri. Liste `site/donus.js` içindeki `IZINLI`'de.

## Akış

1. Panel `/giris/ms-git` adresine gider. Sunucu `state` ve PKCE anahtarı üretir, tarayıcıyı Microsoft'a yollar. `state` = `<rastgele>.<base64url(panel adresi)>`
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
2. Entra → Uygulama kayıtları → **Zeduva Panel** → Kimlik doğrulama → mobil ve masaüstü platformundaki yeniden yönlendirme adreslerine yeni adresi **ekle**. Eskisini yeni adres çalıştıktan sonra sil.
3. Paneldeki `data\ms-giris.json` içinde `"donus"` değerini yeni adres yap. Panel bu dosyayı her girişte yeniden okur; sunucuyu yeniden başlatmak gerekmez.
4. Panel ileride https bir alan adına taşınırsa o adresi `site/donus.js` içindeki `IZINLI` listesine ekle (testine de).

## Test

```
node --test
```
