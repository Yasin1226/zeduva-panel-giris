/* Zeduva panel · Microsoft girisi donus sayfasi
 *
 * Microsoft girisi bittikten sonra tarayiciyi yalniz https bir adrese geri yollar; panel ise ofis aginda
 * http://192.168.x.x:8090 ile acilir. Bu sayfa aradaki koprudur: Microsoft'un verdigi tek kullanimlik kodu
 * (code) ve state'i alir, tarayiciyi state'in icindeki panel adresine aktarir. Veri saklamaz, bir yere gondermez.
 * Kod tek basina ise yaramaz: yalniz onu isteyen panel sunucusundaki PKCE anahtariyla degistirilebilir.
 *
 * state bicimi (panel sunucusu uretir): <rastgele>.<base64url(panel kok adresi)>
 * Yalniz IZINLI listesindeki adreslere yonlendirir (acik yonlendirme olmasin).
 */
(function (kok) {
  'use strict';

  /* Panelin acilabilecegi adresler. Panel https alan adina tasininca buraya eklenir (or. /^https:\/\/panel\.zeduva\.com$/). */
  var IZINLI = [
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?$/,
    /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d{2,5})?$/,
    /^http:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d{2,5})?$/,
    /^http:\/\/172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}(:\d{2,5})?$/
  ];
  var DONUS_YOLU = '/giris/ms-donus';

  function b64urlCoz(s) {
    if (!/^[A-Za-z0-9_-]{1,400}$/.test(s)) return null;
    var t = s.replace(/-/g, '+').replace(/_/g, '/');
    while (t.length % 4) t += '=';
    try {
      return typeof atob === 'function' ? atob(t) : Buffer.from(t, 'base64').toString('binary');
    } catch (e) { return null; }
  }

  /* state'ten panel kok adresini cikarir; izinli degilse null */
  function panelKoku(state) {
    var m = /^[A-Za-z0-9_-]{16,128}\.([A-Za-z0-9_-]{1,400})$/.exec(String(state || ''));
    if (!m) return null;
    var k = b64urlCoz(m[1]);
    if (!k) return null;
    for (var i = 0; i < IZINLI.length; i++) if (IZINLI[i].test(k)) return k;
    return null;
  }

  /* location.search -> { hedef } ya da { hata }. Yalniz code/state/error/error_description tasinir. */
  function hedefBul(arama) {
    var p = new URLSearchParams(String(arama || '').replace(/^\?/, ''));
    var state = p.get('state');
    var panel = panelKoku(state);
    if (!panel) return { hata: 'Bu sayfa yalnız Zeduva paneline girişte kullanılır. Panele dönüp “Microsoft ile gir”e yeniden bas.' };
    var q = new URLSearchParams();
    q.set('state', state);
    if (p.get('code')) q.set('code', p.get('code'));
    else {
      q.set('error', p.get('error') || 'bilinmeyen');
      if (p.get('error_description')) q.set('error_description', p.get('error_description').slice(0, 300));
    }
    return { hedef: panel + DONUS_YOLU + '?' + q.toString(), panel: panel };
  }

  var api = { hedefBul: hedefBul, panelKoku: panelKoku, IZINLI: IZINLI };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else kok.ZeduvaDonus = api;
})(typeof window !== 'undefined' ? window : this);
