/* Zeduva panel · Microsoft girisi donus sayfasi
 *
 * Microsoft girisi bittikten sonra tarayiciyi yalniz https bir adrese geri yollar; panel ise ofis aginda
 * http://192.168.x.x:8090 ile acilir. Bu sayfa aradaki koprudur: Microsoft'un verdigi tek kullanimlik kodu
 * (code) ve state'i alir, tarayiciyi state'in icindeki panel adresine aktarir. Veri saklamaz, bir yere gondermez.
 * Kod tek basina ise yaramaz: yalniz onu isteyen panel sunucusundaki PKCE anahtariyla degistirilebilir.
 *
 * state bicimi (panel sunucusu uretir): <rastgele><dakika: 5 harf, 36'lik><imza: 86 harf>.<base64url(panel kok adresi)>
 * Uc kapi (acik yonlendirme olmasin):
 *   1. Imza: adresi yalniz panelin kendisi yazabilir. Imza anahtar.js'teki acik anahtarla denetlenir (22.12.2026).
 *      Yalniz adres listesine bakmak yetmiyordu: ofis agindaki biri kendi bilgisayarinin adresini yazabilirdi.
 *   2. IZINLI: imzali da olsa yalniz localhost ve ozel ag adresleri.
 *   3. Sure: imza 24 saat gecerli. Panelin ofis agindaki adresi degisirse eski baglanti, o adresi alan baska bilgisayara yollamasin.
 */
(function (kok) {
  'use strict';
  var ANAHTAR = typeof module === 'object' && module.exports ? require('./anahtar.js') : kok.ZeduvaAnahtar;

  /* Panelin acilabilecegi adresler. Panel https alan adina tasininca buraya eklenir (or. /^https:\/\/panel\.zeduva\.com$/). */
  var IZINLI = [
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?$/,
    /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d{2,5})?$/,
    /^http:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d{2,5})?$/,
    /^http:\/\/172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}(:\d{2,5})?$/
  ];
  var DONUS_YOLU = '/giris/ms-donus';
  var GECERLI = 24 * 60;                                    // dakika; saati biraz kaymis bilgisayar da girebilsin diye genis

  function b64urlCoz(s) {
    if (!/^[A-Za-z0-9_-]{1,400}$/.test(s)) return null;
    var t = s.replace(/-/g, '+').replace(/_/g, '/');
    while (t.length % 4) t += '=';
    try {
      return typeof atob === 'function' ? atob(t) : Buffer.from(t, 'base64').toString('binary');
    } catch (e) { return null; }
  }

  function bayt(s) { return Uint8Array.from(b64urlCoz(s), function (c) { return c.charCodeAt(0); }); }

  /* rastgele kismin son 5 harfi imzalandigi dakika; okunamazsa NaN, sonuc false */
  function tazeMi(rastgele) { return Math.abs(Date.now() / 60000 - parseInt(rastgele.slice(-5), 36)) <= GECERLI; }

  /* state'ten panel kok adresini cikarir (Promise); imza tutmazsa, eskiyse ya da adres izinli degilse null */
  function panelKoku(state) {
    var m = /^([A-Za-z0-9_-]{16,42})([A-Za-z0-9_-]{86})\.([A-Za-z0-9_-]{1,400})$/.exec(String(state || ''));
    var k = m && b64urlCoz(m[3]), alt = kok.crypto.subtle;
    if (!k || !tazeMi(m[1]) || !IZINLI.some(function (r) { return r.test(k); })) return Promise.resolve(null);
    return alt.importKey('jwk', { kty: 'EC', crv: 'P-256', x: ANAHTAR.x, y: ANAHTAR.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']).then(function (a) {
      return alt.verify({ name: 'ECDSA', hash: 'SHA-256' }, a, bayt(m[2]), new TextEncoder().encode(m[1] + '.' + m[3]));
    }).then(function (tamam) { return tamam ? k : null; }, function () { return null; });
  }

  /* location.search -> Promise { hedef } ya da { hata }. Yalniz code/state/error/error_description tasinir. */
  function hedefBul(arama) {
    var p = new URLSearchParams(String(arama || '').replace(/^\?/, ''));
    var state = p.get('state');
    return panelKoku(state).then(function (panel) {
      if (!panel) return { hata: 'Bu sayfa yalnız Zeduva paneline girişte kullanılır. Panele dönüp Microsoft ile girişe yeniden basın.' };
      var q = new URLSearchParams();
      q.set('state', state);
      if (p.get('code')) q.set('code', p.get('code'));
      else {
        q.set('error', p.get('error') || 'bilinmeyen');
        if (p.get('error_description')) q.set('error_description', p.get('error_description').slice(0, 300));
      }
      return { hedef: panel + DONUS_YOLU + '?' + q.toString(), panel: panel };
    });
  }

  var api = { hedefBul: hedefBul, panelKoku: panelKoku, IZINLI: IZINLI };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else kok.ZeduvaDonus = api;
})(typeof window !== 'undefined' ? window : globalThis);
