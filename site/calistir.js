/* Sayfada calisan kisim: donus.js'nin buldugu panel adresine gider. (CSP satir ici betige izin vermez.) */
(function () {
  'use strict';
  var arama = location.search;
  // kod adres cubugunda ve gecmiste kalmasin
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  function olmadi(m) {
    document.getElementById('baslik').textContent = 'Giriş tamamlanamadı';
    document.getElementById('metin').textContent = m;
  }
  window.ZeduvaDonus.hedefBul(arama).then(function (s) {
    if (s.hata) return olmadi(s.hata);
    document.getElementById('link').href = s.hedef;
    setTimeout(function () { document.getElementById('bag').hidden = false; }, 2500);
    location.replace(s.hedef);
  }, function () { olmadi('Tarayıcınız bu girişi desteklemiyor, lütfen tarayıcınızı güncelleyip yeniden deneyin.'); });
})();
