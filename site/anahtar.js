/* Panelin imza anahtarinin HERKESE ACIK esi (gizli degil). Gizli kismi yalniz panel bilgisayarinda: data/panel-imza.json.
 * Panel yeni anahtar uretirse buradaki x ve y de degisir: node donus-imza.js <data klasoru> */
(function (kok) {
  'use strict';
  var A = { x: 'qzXDKC7k--Y4jNRIzHlOttWX_S5jK7_UR29_85wIJNE', y: 'URn-VLmx7wzqbV-MSX8YGjtqZb7mb6MqoGpibkk7AhM' };
  if (typeof module === 'object' && module.exports) module.exports = A;
  else kok.ZeduvaAnahtar = A;
})(typeof window !== 'undefined' ? window : this);
