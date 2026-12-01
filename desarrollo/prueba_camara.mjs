// ============================================================================
//  Prueba la cámara de la app, los videos, el visor y la foto de perfil
// ----------------------------------------------------------------------------
//  Con la cámara y el micrófono FALSOS del navegador (Edge con
//  --use-fake-device-for-media-stream):
//   · Tocar el botón del corazón toma una foto → vista previa → se envía.
//   · Mantenerlo presionado graba un video (anillo, reloj) → vista previa →
//     se envía → burbuja con ▶ y duración → se abre en grande.
//   · El visor: la foto cabe ENTERA en la pantalla (en el computador también).
//   · La foto de perfil de los dos sale cuando nadie tiene foto propia.
//   · El ícono de la app instalada: los archivos nuevos, sus medidas y el
//     manifiesto.
//
//  Uso (desde desarrollo/): node prueba_camara.mjs  (o: npm run prueba:camara)
// ============================================================================
import { readFileSync } from 'node:fs';
import { abrirNavegador, aqui, carpetaCapturas, crearRevisor, levantarWeb, nuevoContexto, vigilarConsola } from './apoyo_navegador.mjs';

const { ok, terminar } = crearRevisor();
const capturas = carpetaCapturas();
const web = await levantarWeb();
const navegador = await abrirNavegador();

const entrar = async (p, persona = 'jampier') => {
  await p.goto(web.url, { waitUntil: 'networkidle' });
  await p.waitForSelector('#pantalla-entrada:not([hidden])');
  await p.click(`[data-persona="${persona}"]`);
  await p.fill('#pin-entrada', '1234');
  await p.waitForSelector('#pantalla-chat:not([hidden])', { timeout: 8000 });
  await p.waitForTimeout(1200);
};

/**
 * Abre la cámara de la app y espera imagen de verdad. En este computador, si
 * otro Edge de prueba se acaba de cerrar, la cámara SIMULADA a veces todavía
 * no está libre ("Requested device not found"): se espera y se reintenta.
 * (En un celular la cámara no desaparece así; igual la app reintenta sola y,
 * si no puede, abre la cámara normal del celular.)
 */
async function abrirCamaraPrueba(p) {
  for (let intento = 1; intento <= 3; intento++) {
    await p.click('#boton-camara');
    const lista = await p
      .waitForFunction(() => document.querySelector('.camara-vista')?.videoWidth >= 16, null, { timeout: 12000 })
      .then(() => true)
      .catch(() => false);
    if (lista) return true;
    if (await p.isVisible('.camara [data-cerrar]')) await p.click('.camara [data-cerrar]');
    await p.waitForTimeout(3000);
  }
  return false;
}

/** Mantiene presionado el disparador como un dedo (o el mouse) durante ms. */
const mantener = async (p, selector, ms) => {
  const caja = await p.locator(selector).boundingBox();
  await p.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(ms);
  await p.mouse.up();
};

/** PNG: ancho y alto (cabecera IHDR) */
const medidasPng = (b) => ({ ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20), esPng: b.slice(1, 4).toString() === 'PNG' });

try {
  /* =============== 1) Ícono de la app ================ */
  console.log('1) El ícono de la app (la foto de los dos con el corazón)');
  const manifiesto = JSON.parse(readFileSync(aqui('../web/manifest.webmanifest'), 'utf8'));
  for (const ic of manifiesto.icons) {
    const b = readFileSync(aqui(`../web/${ic.src}`));
    const m = medidasPng(b);
    ok(m.esPng && `${m.ancho}x${m.alto}` === ic.sizes && ic.src.includes('icono-pareja'), `${ic.src} (${ic.purpose}) mide ${ic.sizes}`);
  }
  ok(manifiesto.icons.some((i) => i.purpose === 'maskable') && manifiesto.icons.some((i) => i.purpose === 'any'), 'hay ícono normal y "maskable" (Android recorta la forma)');
  const html = readFileSync(aqui('../web/index.html'), 'utf8');
  const apple = html.match(/rel="apple-touch-icon" href="([^"]+)"/)?.[1];
  const ap = apple ? medidasPng(readFileSync(aqui(`../web/${apple}`))) : null;
  ok(apple?.includes('pareja') && ap?.ancho === 180, `iPhone: ${apple} de 180 px`);
  // El logo "EJ" viejo ya no sale en ninguna parte: en todas está la foto de los dos
  const paginas = ['index.html', '404.html', 'papelera/index.html'].map((r) => readFileSync(aqui(`../web/${r}`), 'utf8'));
  ok(paginas.every((t) => !t.includes('favicon.svg')), 'el logo "EJ" viejo ya no aparece en ninguna página');
  ok((html.match(/Logo_Estrellita_y_Jampier\.webp/g) || []).length === 3, 'la pantalla de carga, la de entrada y "Casi listo" usan la foto de los dos');
  ok(paginas.every((t) => t.includes('favicon-pareja-48.png')), 'la pestaña del navegador también muestra la foto');

  /* =============== 2) Cámara: foto ================ */
  console.log('2) La cámara de la app: tocar = foto');
  let contexto = await nuevoContexto(navegador);
  await contexto.grantPermissions(['camera', 'microphone'], { origin: web.url.replace(/\/$/, '') });
  let p = await contexto.newPage();
  let errores = vigilarConsola(p);
  await p.goto(web.url, { waitUntil: 'networkidle' });
  await p.waitForSelector('#pantalla-entrada:not([hidden])');
  const logo = await p.evaluate(() => {
    const img = document.querySelector('#pantalla-entrada .logo');
    return { src: img.currentSrc || img.src, ancho: img.naturalWidth };
  });
  ok(logo.src.includes('Logo_Estrellita_y_Jampier') && logo.ancho > 0, 'la pantalla de entrada muestra la foto de los dos (y carga)');
  await p.screenshot({ path: `${capturas}camara-00-entrada-con-foto.png` });
  await entrar(p);

  const avatar = await p.evaluate(() => document.querySelector('#avatar-pareja img, .cabecera .avatar img')?.src || '');
  ok(avatar.includes('Perfil_Estrellita_y_Jampier'), 'sin foto propia, el perfil muestra la foto de los dos');

  ok(await p.isVisible('#boton-camara'), 'está el botón de la cámara');
  ok(await abrirCamaraPrueba(p), 'se abre la cámara de la app (con la cámara simulada)');
  ok(true, 'se abre la cámara de la app y se ve la imagen');
  ok(await p.isVisible('.camara-disparador') && await p.isVisible('[data-voltear]'), 'tiene el botón del corazón y el de cambiar de cámara');
  await p.screenshot({ path: `${capturas}camara-01-abierta.png` });
  await mantener(p, '.camara-disparador', 80); // un toque
  await p.waitForSelector('.previa-fotos:not(.previa-video)', { timeout: 8000 });
  ok(true, 'un toque toma la foto y muestra la vista previa');
  await p.fill('#pie-foto', 'foto desde la cámara 📸');
  await p.click('.previa-fotos [data-enviar]');
  await p.waitForFunction(() => document.querySelector('#mensajes').textContent.includes('foto desde la cámara'), null, { timeout: 10000 });
  ok(true, 'la foto se envía al chat');
  const lado = await p.evaluate(async () => {
    const fila = [...document.querySelectorAll('#mensajes .fila.mia')].pop();
    const img = fila.querySelector('.marco-foto img');
    await new Promise((r) => (img.complete && img.naturalWidth ? r() : (img.onload = r)));
    return Math.max(img.naturalWidth, img.naturalHeight);
  });
  ok(lado > 0 && lado <= 1920, `la foto se guarda en HD (lado más largo ${lado} px, máximo 1920)`);

  /* =============== 3) Cámara: video ================ */
  console.log('3) La cámara de la app: mantener = video');
  ok(await abrirCamaraPrueba(p), 'la cámara se vuelve a abrir enseguida (reintenta si estaba ocupada)');
  const caja = await p.locator('.camara-disparador').boundingBox();
  await p.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await p.mouse.down();
  await p.waitForSelector('.camara.grabando', { timeout: 3000 });
  ok(true, 'al mantener presionado empieza a grabar');
  await p.waitForTimeout(2300);
  const grabando = await p.evaluate(() => ({
    reloj: document.querySelector('.camara-tiempo .reloj')?.textContent,
    visible: !document.querySelector('.camara-tiempo').hidden,
    avance: Number(document.querySelector('.anillo-avance').getAttribute('stroke-dashoffset')),
    total: Number(document.querySelector('.anillo-avance').getAttribute('stroke-dasharray')),
  }));
  ok(grabando.visible && /^0:0[12]$/.test(grabando.reloj), `se ve el reloj mientras graba (${grabando.reloj})`);
  ok(grabando.avance < grabando.total, 'el anillo de corazones se va llenando');
  await p.screenshot({ path: `${capturas}camara-02-grabando.png` });
  await p.mouse.up();
  await p.waitForSelector('.previa-video video', { timeout: 10000 });
  ok(true, 'al soltar se ve la vista previa del video');
  const previa = await p.evaluate(async () => {
    const v = document.querySelector('.previa-video video');
    await new Promise((r) => (v.readyState >= 1 ? r() : (v.onloadedmetadata = r)));
    return { ancho: v.videoWidth, titulo: document.querySelector('.previa-video .titulo').textContent };
  });
  ok(previa.ancho > 0 && /0:0[1-4]/.test(previa.titulo), `el video se reproduce y dice cuánto dura (${previa.titulo})`);
  await p.screenshot({ path: `${capturas}camara-03-previa-video.png` });
  await p.click('.previa-video [data-enviar]');
  await p.waitForSelector('#mensajes .fila.mia .marco-video', { timeout: 10000 });
  ok(true, 'el video se envía al chat');
  const burbuja = await p.evaluate(() => {
    const b = [...document.querySelectorAll('#mensajes .marco-video')].pop();
    return { play: !!b.querySelector('.play-video'), duracion: b.querySelector('.duracion-video')?.textContent.trim(), poster: getComputedStyle(b).backgroundImage.startsWith('url("data:image') };
  });
  ok(burbuja.play && /0:0[1-4]/.test(burbuja.duracion), `la burbuja muestra ▶ y la duración (${burbuja.duracion})`);
  ok(burbuja.poster, 'y una imagen del video mientras carga');
  await p.waitForFunction(() => !document.querySelector('#mensajes .marco-video .progreso-subida'), null, { timeout: 10000 });
  await p.waitForTimeout(400);
  await p.locator('#mensajes .marco-video').last().click();
  await p.waitForSelector('.visor video', { timeout: 6000 });
  const enVisor = await p.evaluate(async () => {
    const v = document.querySelector('.visor video');
    await new Promise((r) => (v.readyState >= 1 ? r() : (v.onloadedmetadata = r)));
    const r = v.getBoundingClientRect();
    return { ancho: v.videoWidth, cabe: r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1, guardar: !!document.querySelector('.visor [data-guardar]') };
  });
  ok(enVisor.ancho > 0 && enVisor.cabe, 'el video se abre en grande y cabe en la pantalla');
  ok(enVisor.guardar, 'con botón para guardarlo');
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${capturas}camara-04-video-en-grande.png` });
  await p.keyboard.press('Escape');
  await p.waitForSelector('.visor', { state: 'detached' });
  ok(await p.evaluate(() => document.querySelector('#mensajes').textContent.length > 0), 'al cerrar, vuelve al chat');
  ok(errores.length === 0, `celular: sin errores en la consola ${errores.length ? JSON.stringify(errores) : ''}`);
  await contexto.close();

  /* =============== 4) El visor en el computador ================ */
  console.log('4) La foto en grande, en el computador');
  contexto = await nuevoContexto(navegador, { escritorio: true });
  p = await contexto.newPage();
  errores = vigilarConsola(p);
  await entrar(p);
  await p.locator('#mensajes .marco-foto').first().click();
  await p.waitForSelector('.visor img');
  await p.waitForTimeout(600);
  const foto = await p.evaluate(() => {
    const img = document.querySelector('.visor img');
    const r = img.getBoundingClientRect();
    const l = document.querySelector('.visor .lienzo').getBoundingClientRect();
    return { arriba: r.top >= l.top - 1, abajo: r.bottom <= l.bottom + 1, izq: r.left >= l.left - 1, der: r.right <= l.right + 1, barra: document.querySelector('.visor .lienzo').scrollHeight > document.querySelector('.visor .lienzo').clientHeight + 1 };
  });
  ok(foto.arriba && foto.abajo && foto.izq && foto.der, 'la foto cabe ENTERA en la ventana (sin cortarse)');
  ok(!foto.barra, 'sin barra para bajar');
  await p.screenshot({ path: `${capturas}camara-05-visor-computador.png` });
  await p.click('.visor .lienzo img'); // zoom
  await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelector('.visor .lienzo').classList.contains('zoom')), 'tocar la foto la acerca (zoom)');
  await p.keyboard.press('Escape');
  ok(await p.isVisible('#boton-camara'), 'computador: también está el botón de la cámara (cámara web)');
  ok(errores.length === 0, `computador: sin errores en la consola ${errores.length ? JSON.stringify(errores) : ''}`);
  await contexto.close();
} finally {
  await navegador.close();
  web.cerrar?.();
}

terminar('CÁMARA, VIDEOS Y VISOR');
