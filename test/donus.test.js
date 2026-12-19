'use strict';
/* node --test   (Node 18+; harici paket yok) */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { hedefBul, panelKoku } = require('../site/donus.js');

const b64 = (s) => Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const rast = 'a1B2c3D4e5F6g7H8i9J0kLmN';
const st = (kok) => rast + '.' + b64(kok);

test('ofis ağındaki panele kod ve state ile döner', () => {
  const s = hedefBul('?code=KOD123&state=' + st('http://192.168.0.31:8090') + '&session_state=x');
  assert.equal(s.hedef, 'http://192.168.0.31:8090/giris/ms-donus?state=' + encodeURIComponent(st('http://192.168.0.31:8090')) + '&code=KOD123');
});

test('yalnız code ve state taşınır (session_state gibi diğerleri atılır)', () => {
  const s = hedefBul('?code=K&state=' + st('http://192.168.0.31:8091') + '&session_state=gizli&client_info=abc');
  assert.ok(!/session_state|client_info/.test(s.hedef));
});

test('localhost ve 127.0.0.1 kabul edilir', () => {
  assert.equal(panelKoku(st('http://localhost:8091')), 'http://localhost:8091');
  assert.equal(panelKoku(st('http://127.0.0.1:8090')), 'http://127.0.0.1:8090');
});

test('özel ağ blokları kabul edilir (10.x, 172.16-31.x)', () => {
  assert.ok(panelKoku(st('http://10.0.0.5:8090')));
  assert.ok(panelKoku(st('http://172.20.1.2')));
  assert.equal(panelKoku(st('http://172.32.1.2')), null);
});

test('dış adrese yönlendirmez (açık yönlendirme yok)', () => {
  for (const k of ['https://kotu.example.com', 'http://192.168.0.31.kotu.com', 'http://192.168.0.31:8090/yol', 'javascript:alert(1)', 'http://192.168.0.31@kotu.com']) {
    assert.equal(panelKoku(st(k)), null, k);
    assert.ok(hedefBul('?code=K&state=' + st(k)).hata, k);
  }
});

test('bozuk ya da eksik state reddedilir', () => {
  for (const s of ['', 'kisa.' + b64('http://localhost'), rast, rast + '.', rast + '.!!!', rast + '.' + b64('http://localhost') + '.fazla']) {
    assert.ok(hedefBul('?code=K&state=' + encodeURIComponent(s)).hata, s);
  }
  assert.ok(hedefBul('').hata);
});

test('Microsoft hata döndürürse hata panele taşınır (kod yok)', () => {
  const s = hedefBul('?error=access_denied&error_description=Kullan%C4%B1c%C4%B1+iptal+etti&state=' + st('http://192.168.0.31:8090'));
  const u = new URL(s.hedef);
  assert.equal(u.searchParams.get('error'), 'access_denied');
  assert.equal(u.searchParams.get('error_description'), 'Kullanıcı iptal etti');
  assert.equal(u.searchParams.get('code'), null);
});

test('sayfa: CSP satır içi betiğe izin vermez, iki betik dosyası yüklenir, referrer gönderilmez', () => {
  const h = fs.readFileSync(path.join(__dirname, '..', 'site', 'index.html'), 'utf8');
  assert.match(h, /script-src 'self'/);
  assert.doesNotMatch(h, /<script>(?!\s*<\/script>)/);
  assert.match(h, /<script src="donus\.js"><\/script>/);
  assert.match(h, /<script src="calistir\.js"><\/script>/);
  assert.match(h, /name="referrer" content="no-referrer"/);
});
