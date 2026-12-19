/* Sayfada calisan kisim: donus.js'nin buldugu panel adresine gider. (CSP satir ici betige izin vermez.) */
(function () {
  'use strict';
  var s = window.ZeduvaDonus.hedefBul(location.search);
  // kod adres cubugunda ve gecmiste kalmasin
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  if (s.hata) {
    document.getElementById('baslik').textContent = 'Giriş tamamlanamadı';
    document.getElementById('metin').textContent = s.hata;
    return;
  }
  var a = document.getElementById('link');
  a.href = s.hedef;
  setTimeout(function () { document.getElementById('bag').hidden = false; }, 2500);
  location.replace(s.hedef);
})();
