// ============================================================================
//  Prueba la v1.17: espacio en Ajustes, vaciar la Papelera, Papelera que se
//  limpia sola a los 30 días y el aviso al 80 % del espacio.
// ----------------------------------------------------------------------------
//  Corre con el demo (localhost). Lo que el demo no puede probar (que la base
//  de datos borre de verdad) lo cubre la sección 21 de prueba_sql.mjs.
//
//  Uso (desde desarrollo/): node prueba_espacio.mjs  (o: npm run prueba:espacio)
// ============================================================================
import { abrirNavegador, carpetaCapturas, crearRevisor, levantarWeb, nuevoContexto, vigilarConsola } from './apoyo_navegador.mjs';

const { ok, terminar } = crearRevisor();
const capturas = carpetaCapturas();
const web = await levantarWeb();
const navegador = await abrirNavegador();

const entrar = async (p, persona = 'jampier', pin = '1234') => {
  await p.goto(web.url, { waitUntil: 'networkidle' });
  await p.waitForSelector('#pantalla-entrada:not([hidden])');
  await p.click(`[data-persona="${persona}"]`);
  await p.fill('#pin-entrada', pin);
  await p.waitForSelector('#pantalla-chat:not([hidden])', { timeout: 8000 });
  await p.waitForTimeout(1200);
};

/** Acepta las dos confirmaciones ("¿Vaciar…?" y "¿Segurísimo?"). */
const confirmarDosVeces = async (p) => {
  for (let i = 0; i < 2; i++) {
    await p.waitForSelector('.dialogo [data-respuesta="si"]', { timeout: 5000 });
    await p.click('.dialogo [data-respuesta="si"]');
    await p.waitForTimeout(450);
  }
};

const abrirAjustes = async (p) => {
  await p.click('#boton-persona');
  await p.waitForSelector('#seccion-espacio', { timeout: 5000 });
  await p.waitForFunction(() => !document.querySelector('[data-espacio="archivos"]')?.textContent.includes('Calculando'), null, { timeout: 8000 });
};

try {
  /* =============== 1) Ajustes → Espacio =============== */
  console.log('1) Ajustes: cuánto espacio usan');
  let contexto = await nuevoContexto(navegador);
  let p = await contexto.newPage();
  let errores = vigilarConsola(p);
  await entrar(p);

  const chat = await p.textContent('#mensajes');
  ok(!chat.includes('Esto ya se borró solo'), 'lo eliminado hace más de 30 días no sale ni como "Se eliminó este mensaje"');
  const avisosEliminados = (await p.$$('#mensajes .burbuja.borrado')).length;
  ok(avisosEliminados === 3, `el chat muestra los 3 avisos "Se eliminó este mensaje" de lo que está en la Papelera (${avisosEliminados})`);

  await abrirAjustes(p);
  const archivos = await p.textContent('[data-espacio="archivos"]');
  ok(/^Usan .+ de 1 GB 💾 \(\d+ %\)$/.test(archivos), `dice "Usan … de 1 GB 💾" (${archivos})`);
  ok(/^Usan .+ de 500 MB 💾/.test(await p.textContent('[data-espacio="base"]')), 'y cuánto usan los mensajes (de 500 MB)');
  const medidor = await p.$eval('[data-medidor="archivos"]', (m) => ({
    ancho: parseFloat(m.querySelector('span').style.width),
    lleno: m.classList.contains('lleno'),
    valor: m.getAttribute('aria-valuenow'),
  }));
  ok(medidor.ancho > 0 && !medidor.lleno && medidor.valor !== null, 'el medidor se llena según lo usado (lila, sin alarma)');
  ok((await p.textContent('[data-espacio="papelera"]')).includes('3 mensajes eliminados'), 'el botón "Vaciar la Papelera" dice cuánto hay');
  await p.screenshot({ path: `${capturas}espacio-01-ajustes.png`, fullPage: true });

  /* =============== 2) Vaciar la Papelera desde Ajustes =============== */
  console.log('2) Vaciar la Papelera desde Ajustes');
  await p.click('[data-accion="vaciar-papelera"]');
  await p.waitForSelector('.dialogo', { timeout: 5000 });
  const pregunta = await p.textContent('.dialogo');
  ok(pregunta.includes('¿Vaciar la Papelera?') && pregunta.includes('El chat no se toca'), 'pregunta antes y explica que el chat no se toca');
  ok(pregunta.includes('Estrellita va a ver'), 'y avisa que la otra persona lo va a ver (nada a escondidas)');
  await p.click('.dialogo [data-respuesta="no"]');
  await p.waitForTimeout(400);
  ok((await p.textContent('[data-espacio="papelera"]')).includes('3 mensajes'), 'si se cancela, no se borra nada');

  await p.click('[data-accion="vaciar-papelera"]');
  await confirmarDosVeces(p);
  await p.waitForFunction(() => document.querySelector('[data-espacio="papelera"]')?.textContent.includes('vacía'), null, { timeout: 8000 });
  ok(true, 'con doble confirmación, la Papelera queda vacía');
  ok((await p.textContent('#avisos-flotantes')).includes('quedó vacía'), 'y lo confirma con un aviso');
  await p.click('.panel [data-cerrar]');
  await p.waitForTimeout(500);
  ok((await p.$$('#mensajes .burbuja.borrado')).length === 0, 'en el chat también desaparecen los "Se eliminó este mensaje"');
  ok((await p.textContent('#mensajes')).includes('Buenos días mi amor'), 'y el resto del chat sigue intacto');
  await p.click('#boton-persona');
  await p.waitForSelector('[data-accion="vaciar-papelera"]');
  await p.click('[data-accion="vaciar-papelera"]');
  await p.waitForTimeout(600);
  ok((await p.textContent('#avisos-flotantes')).includes('ya está vacía') && !(await p.$('.dialogo')), 'si ya está vacía, lo dice (sin preguntar)');
  ok(errores.length === 0, `sin errores en la consola ${errores.length ? JSON.stringify(errores) : ''}`);
  await contexto.close();

  /* =============== 3) La página de la Papelera =============== */
  console.log('3) La página de la Papelera: "se borra en N días" y vaciarla');
  contexto = await nuevoContexto(navegador);
  p = await contexto.newPage();
  errores = vigilarConsola(p);
  await entrar(p);
  await p.goto(`${web.url}papelera/`, { waitUntil: 'networkidle' });
  if (await p.isVisible('#estado-pin')) await p.fill('#campo-pin', '1234');
  await p.waitForSelector('#estado-lista:not([hidden])', { timeout: 10000 });
  ok(!(await p.textContent('#lista')).includes('Esto ya se borró solo'), 'lo de más de 30 días no está en la Papelera');
  const plazos = await p.$$eval('.eliminado .se-borra', (ns) => ns.map((n) => n.textContent.trim()));
  ok(plazos.length === 3 && plazos.every((t) => /^Se borra en (29|30) días$/.test(t)), `cada tarjeta dice cuándo se borra sola (${plazos.join(' | ')})`);
  ok((await p.textContent('.papelera-nota')).includes('30 días'), 'la nota explica que lo eliminado dura 30 días');
  ok(await p.isVisible('#vaciar-papelera'), 'hay botón "Vaciar la Papelera"');
  await p.screenshot({ path: `${capturas}espacio-02-papelera.png`, fullPage: true });
  await p.click('#vaciar-papelera');
  await confirmarDosVeces(p);
  await p.waitForSelector('#estado-vacio:not([hidden])', { timeout: 8000 });
  const quien = await p.textContent('#vaciada-por');
  ok(/^Tú vaciaste la Papelera hoy a las /.test(quien), `queda a la vista quién y cuándo la vació (${quien})`);
  await p.screenshot({ path: `${capturas}espacio-03-papelera-vaciada.png`, fullPage: true });
  ok(errores.length === 0, `sin errores en la consola ${errores.length ? JSON.stringify(errores) : ''}`);
  await contexto.close();

  /* =============== 4) Aviso al 80 % =============== */
  console.log('4) Aviso "Ya casi se llena el espacio" (una vez al día)');
  contexto = await nuevoContexto(navegador);
  await contexto.addInitScript(() => localStorage.setItem('eyj:demo:espacio-mb', '900'));
  p = await contexto.newPage();
  errores = vigilarConsola(p);
  await entrar(p);
  const aviso = await p.waitForSelector('.dialogo', { timeout: 15000 }).catch(() => null);
  const textoAviso = aviso ? await aviso.textContent() : '';
  ok(textoAviso.includes('Ya casi se llena el espacio'), 'con 900 MB de 1 GB sale el aviso');
  ok(textoAviso.includes('900 MB de 1 GB') && textoAviso.includes('88 %') && textoAviso.includes('Papelera'), `dice cuánto usan y cómo liberar espacio (${textoAviso.replace(/\s+/g, ' ').slice(0, 160)})`);
  await p.screenshot({ path: `${capturas}espacio-04-aviso-80.png` });
  await p.click('.dialogo [data-respuesta="si"]');
  await p.waitForSelector('#seccion-espacio', { timeout: 5000 });
  await p.waitForFunction(() => document.querySelector('[data-medidor="archivos"]')?.classList.contains('lleno'), null, { timeout: 8000 });
  ok(true, '"Ver el espacio" abre Ajustes con el medidor en rojo');
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${capturas}espacio-05-medidor-lleno.png` });
  // Al volver a abrir el mismo día, no se repite
  await p.reload({ waitUntil: 'networkidle' });
  if (await p.isVisible('#pantalla-pin:not([hidden])').catch(() => false)) {
    for (const d of '1234') await p.click(`[data-tecla="${d}"]`).catch(() => {});
  }
  await p.waitForTimeout(7000);
  ok(!(await p.$('.dialogo')), 'al volver a abrir el mismo día, el aviso no se repite');
  ok(errores.length === 0, `sin errores en la consola ${errores.length ? JSON.stringify(errores) : ''}`);
  await contexto.close();

  /* =============== 5) Sin aviso si hay espacio =============== */
  console.log('5) Con poco espacio usado no sale ningún aviso');
  contexto = await nuevoContexto(navegador);
  p = await contexto.newPage();
  await entrar(p);
  await p.waitForTimeout(6500);
  ok(!(await p.$('.dialogo')), 'con 10 MB usados no molesta con avisos');
  await contexto.close();
} finally {
  await navegador.close();
  web.cerrar?.();
}

terminar('ESPACIO Y PAPELERA');
