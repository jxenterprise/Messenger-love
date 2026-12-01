// ============================================================================
//  Generador del ícono de la app y de la foto de perfil — Messenger E ❤ J
// ----------------------------------------------------------------------------
//  Toma la selfie de los dos (web/img/Juntos/Estrellita_y_Jampier_selfie.webp)
//  y arma:
//   · los íconos de la app instalada (Android, iPhone y computador), con la
//     foto recortada a sus caras y un corazón ❤️ en la esquina:
//       img/icono-pareja-192.png, img/icono-pareja-512.png        (con esquinas redondas)
//       img/icono-pareja-maskable-192.png, -512.png               (Android recorta la forma)
//       img/apple-touch-icon-pareja.png (180)                     (iPhone)
//       img/favicon-pareja-48.png                                 (pestaña del navegador)
//   · el logo de las pantallas de la app: img/Juntos/Logo_Estrellita_y_Jampier.webp
//   · la foto de perfil por defecto de los dos: img/Juntos/Perfil_Estrellita_y_Jampier.webp
//
//  Los nombres son NUEVOS a propósito: Chrome solo actualiza el ícono de una
//  app instalada si cambia la dirección del archivo.
//
//  Uso (desde desarrollo/):
//    npm run iconos
//    npm run iconos -- --original "C:\ruta\foto.jpg"   ← cambiar la foto
//  Con --original, quita las franjas negras de los lados (si tiene), guarda la
//  foto en WebP como web/img/Juntos/Estrellita_y_Jampier_selfie.webp y arma todo.
// ============================================================================
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { abrirNavegador, aqui } from './apoyo_navegador.mjs';

const IMG = aqui('../web/img/');
const SELFIE = `${IMG}Juntos/Estrellita_y_Jampier_selfie.webp`;
const PERFIL = `${IMG}Juntos/Perfil_Estrellita_y_Jampier.webp`;

// ✏️ El recorte de las caras, en fracciones de la selfie (centro x, centro y, lado)
const CARAS = { cx: 0.5, cy: 0.42, lado: 1 };
// ✏️ Dónde va el corazón (centro x, centro y, tamaño), en fracciones del ícono: sobre la camisa, sin tapar caras
const CORAZON_POS = { x: 0.4, y: 0.81, t: 0.22 };

const i = process.argv.indexOf('--original');
const original = i > -1 ? process.argv[i + 1] : null;
const tipoDe = (r) => (/\.png$/i.test(r) ? 'image/png' : /\.jpe?g$/i.test(r) ? 'image/jpeg' : 'image/webp');
const dataUrl = (r) => `data:${tipoDe(r)};base64,${readFileSync(r).toString('base64')}`;
const kb = (n) => `${Math.round(n / 1024)} KB`;

// Corazón tipo emoji (dibujado, para que se vea igual en todos lados)
const CORAZON = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FF6B8A"/><stop offset="1" stop-color="#E11D48"/>
    </linearGradient>
    <filter id="s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#5b0a24" flood-opacity=".35"/></filter>
  </defs>
  <path filter="url(#s)" fill="url(#g)" stroke="#fff" stroke-width="6" stroke-linejoin="round"
    d="M50 88 C47 85 10 62 10 35 C10 21 21 11 34 11 C41 11 47 15 50 21 C53 15 59 11 66 11 C79 11 90 21 90 35 C90 62 53 85 50 88 Z"/>
  <ellipse cx="33" cy="30" rx="10" ry="6" fill="#fff" opacity=".45" transform="rotate(-30 33 30)"/>
</svg>`;

const navegador = await abrirNavegador();
try {
  const p = await navegador.newPage();
  await p.setContent('<!doctype html><html><body style="margin:0"></body></html>');

  // 1) Foto nueva: quitar franjas negras y guardar en WebP
  if (original) {
    if (!existsSync(original)) throw new Error(`No encontré la foto: ${original}`);
    const r = await p.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      const datos = x.getImageData(0, 0, c.width, c.height).data;
      const oscura = (col) => {
        let suma = 0;
        for (let y = 0; y < c.height; y += 8) {
          const k = (y * c.width + col) * 4;
          suma += datos[k] + datos[k + 1] + datos[k + 2];
        }
        return suma / (c.height / 8) / 3 < 12;
      };
      const filaOscura = (fil) => {
        let suma = 0;
        for (let col = 0; col < c.width; col += 8) {
          const k = (fil * c.width + col) * 4;
          suma += datos[k] + datos[k + 1] + datos[k + 2];
        }
        return suma / (c.width / 8) / 3 < 12;
      };
      let izq = 0, der = c.width - 1, arr = 0, aba = c.height - 1;
      while (izq < der && oscura(izq)) izq++;
      while (der > izq && oscura(der)) der--;
      while (arr < aba && filaOscura(arr)) arr++;
      while (aba > arr && filaOscura(aba)) aba--;
      const w = der - izq + 1, h = aba - arr + 1;
      const s = document.createElement('canvas');
      s.width = w;
      s.height = h;
      s.getContext('2d').drawImage(c, izq, arr, w, h, 0, 0, w, h);
      const blob = await new Promise((ok) => s.toBlob(ok, 'image/webp', 0.9));
      const b = new Uint8Array(await blob.arrayBuffer());
      let bin = '';
      for (let j = 0; j < b.length; j += 0x8000) bin += String.fromCharCode(...b.subarray(j, j + 0x8000));
      return { base64: btoa(bin), w, h, izq, arr };
    }, dataUrl(original));
    writeFileSync(SELFIE, Buffer.from(r.base64, 'base64'));
    console.log(`Selfie guardada: ${r.w} × ${r.h} (sin franjas desde x=${r.izq}, y=${r.arr}), ${kb(Buffer.from(r.base64, 'base64').length)}`);
  }
  if (!existsSync(SELFIE)) throw new Error('Falta web/img/Juntos/Estrellita_y_Jampier_selfie.webp (usa --original "ruta").');

  // 2) Dibujar cada pieza en el navegador
  const piezas = [
    { archivo: `${IMG}icono-pareja-512.png`, lado: 512, forma: 'redondo' },
    { archivo: `${IMG}icono-pareja-192.png`, lado: 192, forma: 'redondo' },
    { archivo: `${IMG}icono-pareja-maskable-512.png`, lado: 512, forma: 'completo' },
    { archivo: `${IMG}icono-pareja-maskable-192.png`, lado: 192, forma: 'completo' },
    { archivo: `${IMG}apple-touch-icon-pareja.png`, lado: 180, forma: 'completo' },
    { archivo: PERFIL, lado: 512, forma: 'perfil' },
    // El logo de las pantallas (carga, entrada, 404) y el de la pestaña del navegador
    { archivo: `${IMG}Juntos/Logo_Estrellita_y_Jampier.webp`, lado: 288, forma: 'redondo', tipo: 'image/webp' },
    { archivo: `${IMG}favicon-pareja-48.png`, lado: 48, forma: 'redondo', sinCorazon: true },
  ];
  for (const pieza of piezas) {
    const base64 = await p.evaluate(
      async ({ selfie, corazon, caras, pos, lado, forma, tipoSalida, sinCorazon }) => {
        const foto = new Image();
        foto.src = selfie;
        await foto.decode();
        const heart = new Image();
        heart.src = `data:image/svg+xml;utf8,${encodeURIComponent(corazon)}`;
        await heart.decode();

        const c = document.createElement('canvas');
        c.width = c.height = lado;
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';

        // Recorte cuadrado de las caras
        const L = Math.min(foto.naturalWidth, foto.naturalHeight) * caras.lado;
        let sx = foto.naturalWidth * caras.cx - L / 2;
        let sy = foto.naturalHeight * caras.cy - L / 2;
        sx = Math.max(0, Math.min(foto.naturalWidth - L, sx));
        sy = Math.max(0, Math.min(foto.naturalHeight - L, sy));

        if (forma === 'redondo') {
          // Esquinas redondeadas (para el computador y Android viejo) con borde blanco fino
          const r = lado * 0.22;
          x.beginPath();
          x.roundRect(0, 0, lado, lado, r);
          x.clip();
        }
        x.drawImage(foto, sx, sy, L, L, 0, 0, lado, lado);

        if (forma !== 'perfil' && !sinCorazon) {
          // Un velo lila muy suave abajo, para que el corazón resalte
          const g = x.createLinearGradient(0, lado * 0.55, 0, lado);
          g.addColorStop(0, 'rgba(121,82,184,0)');
          g.addColorStop(1, 'rgba(121,82,184,0.35)');
          x.fillStyle = g;
          x.fillRect(0, 0, lado, lado);
          // Corazón: dentro de la "zona segura" de Android (círculo del 80 %)
          const t = lado * pos.t;
          x.drawImage(heart, lado * pos.x - t / 2, lado * pos.y - t / 2, t, t);
          if (forma === 'redondo') {
            x.lineWidth = lado * 0.012;
            x.strokeStyle = 'rgba(255,255,255,0.7)';
            x.beginPath();
            x.roundRect(x.lineWidth / 2, x.lineWidth / 2, lado - x.lineWidth, lado - x.lineWidth, lado * 0.22);
            x.stroke();
          }
        }
        const tipo = tipoSalida || (forma === 'perfil' ? 'image/webp' : 'image/png');
        const blob = await new Promise((ok) => c.toBlob(ok, tipo, 0.88));
        const b = new Uint8Array(await blob.arrayBuffer());
        let bin = '';
        for (let j = 0; j < b.length; j += 0x8000) bin += String.fromCharCode(...b.subarray(j, j + 0x8000));
        return btoa(bin);
      },
      { selfie: dataUrl(SELFIE), corazon: CORAZON, caras: CARAS, pos: CORAZON_POS, lado: pieza.lado, forma: pieza.forma, tipoSalida: pieza.tipo, sinCorazon: !!pieza.sinCorazon },
    );
    const bytes = Buffer.from(base64, 'base64');
    writeFileSync(pieza.archivo, bytes);
    console.log(`${pieza.archivo.split('/web/')[1] || pieza.archivo}: ${pieza.lado} px, ${kb(bytes.length)}`);
  }
} finally {
  await navegador.close();
}
