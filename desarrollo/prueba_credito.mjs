// ============================================================================
//  Prueba el crédito "Diseño y desarrollo: JX Enterprise" (v1.18)
// ----------------------------------------------------------------------------
//  · Está en la entrada, "Casi listo", Ajustes, la Papelera y la 404; nunca
//    dentro del chat. Enlace, aviso y maletín correctos.
//  · Congela la animación en varios momentos y mide dónde va el brillo y cuánto
//    se inclina el maletín (tienen que coincidir). Deja capturas ampliadas.
//  · Pausa fuera de pantalla, "reducir movimiento", sin JavaScript y anchos.
//
//  Uso (desde desarrollo/): node prueba_credito.mjs  (o: npm run prueba:credito)
// ============================================================================
import { readFileSync } from 'node:fs';
import { abrirNavegador, aqui, carpetaCapturas, configSinSupabase, crearRevisor, levantarWeb, nuevoContexto, vigilarConsola } from './apoyo_navegador.mjs';

const { ok, terminar } = crearRevisor();
const capturas = carpetaCapturas();
const web = await levantarWeb();
const navegador = await abrirNavegador([
  `--host-resolver-rules=MAP eyj.prueba 127.0.0.1`,
  `--unsafely-treat-insecure-origin-as-secure=http://eyj.prueba:${web.puerto}`,
]);
const VISIBLE = '.credito-jx:visible';

/** Congela la animación en el segundo t y mide el brillo y el maletín. */
const congelar = (p, t) =>
  p.locator(VISIBLE).last().evaluate((c, seg) => {
    const letras = c.querySelector('.credito-jx-letras');
    const maletin = c.querySelector('.credito-jx-maletin');
    for (const n of [letras, maletin])
      for (const a of n.getAnimations()) {
        a.pause();
        a.currentTime = seg * 1000;
      }
    const ancho = letras.offsetWidth;
    const pos = parseFloat(getComputedStyle(letras).backgroundPositionX);
    const m = new DOMMatrix(getComputedStyle(maletin).transform);
    return {
      // Centro de la franja: 0 = borde izquierdo de "JX", 1 = fin de "Enterprise"
      brillo: 1.5 - (2 * pos) / 100,
      maletin: (maletin.offsetLeft + maletin.offsetWidth / 2 - letras.offsetLeft) / ancho,
      angulo: (Math.atan2(m.b, m.a) * 180) / Math.PI, // + = el maletín cuelga hacia la izquierda
      luz: parseFloat(getComputedStyle(maletin).filter.match(/brightness\(([\d.]+)/)?.[1] ?? 1),
      letrasQuietas: getComputedStyle(letras).transform === 'none',
    };
  }, t);

const revisarCredito = async (p, donde) => {
  const c = p.locator(VISIBLE);
  ok((await c.count()) === 1, `${donde}: se ve un solo crédito`);
  const d = await c.last().evaluate((n) => {
    const a = n.querySelector('a');
    return {
      texto: n.textContent.replace(/\s+/g, ' ').trim(), enlace: a.textContent, href: a.href, target: a.target, rel: a.rel, title: a.title,
      maletin: a.querySelector('.credito-jx-maletin')?.getAttribute('aria-hidden'),
    };
  });
  ok(d.texto === 'Diseño y desarrollo: JX Enterprise' && d.enlace === 'JX Enterprise', `${donde}: texto exacto y solo "JX Enterprise" es enlace`);
  ok(d.href === 'https://jx-enterprise.pages.dev/' && d.target === '_blank' && /noopener/.test(d.rel) && d.title === 'Visita la web de JX Enterprise', `${donde}: enlace seguro en pestaña nueva, con su aviso`);
  ok(d.maletin === 'true', `${donde}: maletín dentro del enlace y oculto para lectores`);
};

const entrar = async (p) => {
  await p.goto(web.url, { waitUntil: 'networkidle' });
  await p.waitForSelector('#pantalla-entrada:not([hidden])');
  await p.click('[data-persona="jampier"]');
  await p.fill('#pin-entrada', '1234');
  await p.waitForSelector('#pantalla-chat:not([hidden])', { timeout: 8000 });
  await p.waitForTimeout(1000);
};

try {
  console.log('1) En todas las páginas (menos el chat)');
  let ctx = await nuevoContexto(navegador);
  let p = await ctx.newPage();
  let errores = vigilarConsola(p);
  await p.goto(web.url, { waitUntil: 'networkidle' });
  await revisarCredito(p, 'entrada');
  await entrar(p);
  ok((await p.locator(VISIBLE).count()) === 0, 'chat: limpio, sin crédito');
  await p.click('#boton-persona');
  await p.waitForSelector('.panel .credito-jx');
  await revisarCredito(p, 'Ajustes');
  await p.waitForTimeout(500);
  const pausado = () => p.locator('.panel .credito-jx').evaluate((c) => [...c.querySelectorAll('.credito-jx-letras, .credito-jx-maletin')].map((n) => getComputedStyle(n).animationPlayState).join());
  ok((await pausado()) === 'paused,paused', 'Ajustes: fuera de pantalla, brillo y maletín en pausa los dos');
  await p.locator('.panel .credito-jx').scrollIntoViewIfNeeded();
  await p.waitForTimeout(400);
  ok((await pausado()) === 'running,running', 'Ajustes: al verse, siguen los dos');
  await p.screenshot({ path: `${capturas}credito-ajustes.png` });
  await p.goto(`${web.url}papelera`, { waitUntil: 'networkidle' });
  await revisarCredito(p, 'Papelera');
  ok(!errores.length, `sin errores en la consola ${errores.join(' | ')}`);
  errores = vigilarConsola(p, [/404/]);
  await p.goto(`${web.url}no-existe`, { waitUntil: 'networkidle' });
  await revisarCredito(p, '404');
  ok(!errores.length, `404: sin errores en la consola ${errores.join(' | ')}`);
  await p.goto(`http://eyj.prueba:${web.puerto}/`, { waitUntil: 'networkidle' });
  await p.waitForSelector('#pantalla-conexion:not([hidden])');
  await revisarCredito(p, 'Casi listo');
  await ctx.close();

  console.log('2) La animación, congelada');
  for (const oscuro of [false, true]) {
    const tema = oscuro ? 'oscuro' : 'claro';
    ctx = await navegador.newContext({ viewport: { width: 428, height: 926 }, deviceScaleFactor: 5, colorScheme: tema === 'oscuro' ? 'dark' : 'light' });
    await ctx.route('**/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: configSinSupabase() }));
    p = await ctx.newPage();
    await p.goto(web.url, { waitUntil: 'networkidle' });
    await p.waitForTimeout(300);
    const en = {};
    for (const t of [0, 0.5, 0.8, 1.2, 1.5, 3.5, 5.8, 6.2, 6.4, 6.5, 8.5]) {
      en[t] = await congelar(p, t);
      await p.locator(VISIBLE).screenshot({ path: `${capturas}credito-${tema}-${String(t).replace('.', '_')}s.png` });
    }
    if (oscuro) {
      await ctx.close();
      continue;
    }
    console.log('   medidas:', JSON.stringify(en, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)));
    const cerca = (e) => Math.abs(e.brillo - e.maletin) < 0.2;
    ok(en[0.5].angulo > 10 && en[0.5].luz > 1.1 && cerca(en[0.5]), '0,5 s: maletín iluminado e inclinado a la izquierda, con el brillo encima');
    ok(en[0.8].brillo > en[1.2].brillo && en[1.2].brillo > en[1.5].brillo && en[0.8].brillo < 1 && en[1.5].brillo > -0.05, '0,8 a 1,5 s: el brillo cruza las letras hacia la izquierda');
    ok(en[6.2].brillo > 0.35 && en[6.2].brillo < 1 && en[6.2].brillo > en[5.8].brillo, '6,2 s: el brillo va por "Enterprise", hacia la derecha');
    ok(en[6.4].angulo < -5 && en[6.4].luz > 1.1 && cerca(en[6.4]), '6,4 s: maletín iluminado e inclinándose a la derecha, justo con el brillo');
    ok(en[6.5].angulo < -15, '6,5 s: inclinación máxima a la derecha (18°)');
    ok([0, 3.5, 8.5].every((t) => (en[t].brillo < -0.3 || en[t].brillo > 1.3) && Math.abs(en[t].angulo) < 0.1 && en[t].luz === 1), 'en las pausas: brillo fuera del texto y maletín derecho y apagado');
    ok(Object.values(en).every((e) => e.letrasQuietas), 'las letras nunca se mueven');

    await p.reload({ waitUntil: 'networkidle' });
    await p.hover('.credito-jx-enlace:visible');
    const ciclos = await p.locator(VISIBLE).evaluate((c) => [...c.querySelectorAll('.credito-jx-letras, .credito-jx-maletin')].map((n) => `${getComputedStyle(n).animationDuration}@${Math.round(n.getAnimations()[0].currentTime / 20)}`));
    ok(ciclos[0].startsWith('4s') && ciclos[0] === ciclos[1], `con el mouse: 4 s los dos y en el mismo instante (${ciclos})`);
    await p.mouse.move(2, 2);
    await p.locator('.credito-jx-enlace:visible').focus();
    await p.keyboard.press('Shift+Tab');
    await p.keyboard.press('Tab');
    const foco = await p.locator('.credito-jx-enlace:visible').evaluate((a) => getComputedStyle(a).outlineColor);
    ok(foco === 'rgb(201, 168, 76)', 'con el teclado: contorno dorado');
    await p.locator(VISIBLE).screenshot({ path: `${capturas}credito-foco.png` });
    await ctx.close();
  }

  console.log('3) Reducir movimiento y sin JavaScript');
  ctx = await navegador.newContext({ reducedMotion: 'reduce' });
  p = await ctx.newPage();
  await p.goto(`${web.url}no-existe`, { waitUntil: 'networkidle' });
  ok((await p.evaluate(() => document.getAnimations().filter((a) => /credito/.test(a.animationName)).length)) === 0, 'con "reducir movimiento" no se anima nada');
  await ctx.close();
  ctx = await navegador.newContext();
  await ctx.route('**/js/credito-jx.js', (r) => r.abort());
  p = await ctx.newPage();
  await p.goto(`${web.url}no-existe`, { waitUntil: 'networkidle' });
  ok((await p.evaluate(() => document.getAnimations().filter((a) => /credito/.test(a.animationName) && a.playState === 'running').length)) === 2, 'si el JavaScript no carga, la animación sigue');
  await ctx.close();

  console.log('4) Anchos de 320 a 1440 px');
  ctx = await nuevoContexto(navegador, { escritorio: true });
  p = await ctx.newPage();
  for (const ancho of [320, 360, 407, 428, 768, 1024, 1440]) {
    await p.setViewportSize({ width: ancho, height: 800 });
    for (const ruta of ['', 'papelera', 'no-existe']) {
      await p.goto(web.url + ruta, { waitUntil: 'networkidle' });
      const r = await p.locator(VISIBLE).evaluate((c) => {
        const caja = c.getBoundingClientRect();
        const dentro = [...c.children].every((n) => n.getBoundingClientRect().left >= caja.left - 0.5 && n.getBoundingClientRect().right <= caja.right + 0.5);
        const maletin = c.querySelector('.credito-jx-maletin').getBoundingClientRect();
        const letras = c.querySelector('.credito-jx-letras').getBoundingClientRect();
        return { dentro, junto: maletin.top < letras.bottom && maletin.left >= letras.right, scroll: document.documentElement.scrollWidth > innerWidth, lineas: Math.round(caja.height / 25) };
      });
      ok(r.dentro && r.junto && !r.scroll, `${ancho} px /${ruta}: cabe, sin scroll horizontal (${r.lineas} línea/s)`);
    }
    if (ancho === 320) await p.screenshot({ path: `${capturas}credito-320.png` });
  }
  await ctx.close();

  console.log('5) El nombre viejo no queda en la web');
  const paginas = ['index.html', '404.html', 'papelera/index.html'].map((r) => readFileSync(aqui(`../web/${r}`), 'utf8'));
  ok(paginas.every((h) => h.includes('JX Enterprise') && !/JX Comp[a]ny/i.test(h)), 'las páginas dicen "JX Enterprise"');
} finally {
  await navegador.close();
  web.cerrar();
}
terminar('CRÉDITO JX');
