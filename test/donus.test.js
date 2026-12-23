'use strict';
/* node --test   (Node 18+; harici paket yok) */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { hedefBul, panelKoku } = require('../site/donus.js');
// deneme anahtarı: gerçek anahtarın gizli kısmı yalnız panel bilgisayarındadır
const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
Object.assign(require('../site/anahtar.js'), (({ x, y }) => ({ x, y }))(publicKey.export({ format: 'jwk' })));

const b64 = (s) => Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const dakika = (once = 0) => Math.floor(Date.now() / 60000 - once).toString(36).padStart(5, '0');
const rast = 'a1B2c3D4e5F6g7H8i9J0kLmN' + dakika();
const imza = (r, kok, k) => crypto.sign('sha256', Buffer.from(r + '.' + b64(kok)), { key: k || privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
const st = (kok, k) => rast + imza(rast, kok, k) + '.' + b64(kok);

test('ofis ağındaki panele kod ve state ile döner', async () => {
  const durum = st('http://192.168.0.31:8090'), s = await hedefBul('?code=KOD123&state=' + durum + '&session_state=x');   // imza her üretimde değişir
  assert.equal(s.hedef, 'http://192.168.0.31:8090/giris/ms-donus?state=' + encodeURIComponent(durum) + '&code=KOD123');
});

test('yalnız code ve state taşınır (session_state gibi diğerleri atılır)', async () => {
  const s = await hedefBul('?code=K&state=' + st('http://192.168.0.31:8091') + '&session_state=gizli&client_info=abc');
  assert.ok(!/session_state|client_info/.test(s.hedef));
});

test('localhost ve 127.0.0.1 kabul edilir', async () => {
  assert.equal(await panelKoku(st('http://localhost:8091')), 'http://localhost:8091');
  assert.equal(await panelKoku(st('http://127.0.0.1:8090')), 'http://127.0.0.1:8090');
});

test('özel ağ blokları kabul edilir (10.x, 172.16-31.x)', async () => {
  assert.ok(await panelKoku(st('http://10.0.0.5:8090')));
  assert.ok(await panelKoku(st('http://172.20.1.2')));
  assert.equal(await panelKoku(st('http://172.32.1.2')), null);
});

test('dış adrese yönlendirmez (açık yönlendirme yok)', async () => {
  for (const k of ['https://kotu.example.com', 'http://192.168.0.31.kotu.com', 'http://192.168.0.31:8090/yol', 'javascript:alert(1)', 'http://192.168.0.31@kotu.com']) {
    assert.equal(await panelKoku(st(k)), null, k);
    assert.ok((await hedefBul('?code=K&state=' + st(k))).hata, k);
  }
});

test('bozuk ya da eksik state reddedilir', async () => {
  for (const s of ['', 'kisa.' + b64('http://localhost'), rast, rast + '.', rast + '.!!!', rast + '.' + b64('http://localhost') + '.fazla']) {
    assert.ok((await hedefBul('?code=K&state=' + encodeURIComponent(s))).hata, s);
  }
  assert.ok((await hedefBul('')).hata);
});

test('Microsoft hata döndürürse hata panele taşınır (kod yok)', async () => {
  const s = await hedefBul('?error=access_denied&error_description=Kullan%C4%B1c%C4%B1+iptal+etti&state=' + st('http://192.168.0.31:8090'));
  const u = new URL(s.hedef);
  assert.equal(u.searchParams.get('error'), 'access_denied');
  assert.equal(u.searchParams.get('error_description'), 'Kullanıcı iptal etti');
  assert.equal(u.searchParams.get('code'), null);
});

test('sayfa: CSP satır içi betiğe izin vermez, iki betik dosyası yüklenir, referrer gönderilmez', async () => {
  const h = fs.readFileSync(path.join(__dirname, '..', 'site', 'index.html'), 'utf8');
  assert.match(h, /script-src 'self'/);
  assert.doesNotMatch(h, /<script>(?!\s*<\/script>)/);
  assert.match(h, /<script src="anahtar\.js\?v=3"><\/script>\s*<script src="donus\.js\?v=3"><\/script>/);
  assert.match(h, /<script src="calistir\.js\?v=3"><\/script>/);
  assert.match(h, /name="referrer" content="no-referrer"/);
});

test('başkasının yazdığı adrese yönlendirmez (imza: iç ağdaki başka bilgisayar da reddedilir)', async () => {
  const baska = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey, asil = st('http://192.168.0.31:8090');
  assert.ok(await panelKoku(asil));
  assert.equal(await panelKoku(asil.split('.')[0] + '.' + b64('http://192.168.0.66:9000')), null, 'imzası başka adrese ait');
  assert.equal(await panelKoku(st('http://192.168.0.66:9000', baska)), null, 'başka anahtarla imzalanmış');
  assert.equal(await panelKoku(rast + '.' + b64('http://192.168.0.31:8090')), null, 'imzasız');
  assert.equal(await panelKoku('hoca-' + asil), null, 'rastgele kısmı değiştirilmiş');
});

test('hoca girişinin state’i de sığar (önek + imza)', async () => {
  const r = 'hoca-' + crypto.randomBytes(24).toString('base64url') + dakika(), k = 'http://192.168.0.31:8090';
  assert.equal(await panelKoku(r + imza(r, k) + '.' + b64(k)), k);
});

test('imza 24 saat geçerli: eski, ileri tarihli ve zamanı okunmayan reddedilir', async () => {
  const k = 'http://192.168.0.31:8090', bas = 'a1B2c3D4e5F6g7H8i9J0kLmN', dene = (z) => panelKoku(bas + z + imza(bas + z, k) + '.' + b64(k));
  assert.equal(await dene(dakika(23 * 60)), k);
  assert.equal(await dene(dakika(-23 * 60)), k, 'saati geri kalmış bilgisayar');
  for (const z of [dakika(25 * 60), dakika(-25 * 60), '_____', '']) assert.equal(await dene(z), null, z);
});

test('yayınlanacak açık anahtar gerçek bir P-256 anahtarı (yer tutucu yayına çıkmaz)', () => {
  const m = /x: '([^']*)', y: '([^']*)'/.exec(fs.readFileSync(path.join(__dirname, '..', 'site', 'anahtar.js'), 'utf8'));
  assert.doesNotThrow(() => crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: m[1], y: m[2] }, format: 'jwk' }));
});
