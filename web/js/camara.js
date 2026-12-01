/* ==========================================================================
   camara.js — La cámara propia de la app (fotos y videos), como en WhatsApp
   --------------------------------------------------------------------------
   · Tocar el botón del corazón = FOTO.
   · Mantenerlo presionado = VIDEO (720p, hasta MAX_SEGUNDOS_VIDEO). Un anillo
     de corazones se va llenando mientras graba; al soltar, se detiene.
   · Botón para cambiar entre la cámara de atrás y la de adelante.
   Al terminar no envía nada: entrega la foto o el video a quien la abrió
   (el chat), que muestra la vista previa para escribir un mensaje y enviar.
   ========================================================================== */
import { icono } from './iconos.js';
import { abrirCapa, aviso, crearElemento } from './interfaz.js';
import { BITS_VIDEO, MAX_SEGUNDOS_VIDEO, cuadrosDeVideo, extensionVideo, formatoVideo } from './media.js';
import { vibrar } from './utilidades.js';

const ESPERA_VIDEO_MS = 280; // presionar más que esto = empezar a grabar
const RADIO = 46; // del anillo del botón (en el dibujo SVG de 100 × 100)
const VUELTA = 2 * Math.PI * RADIO;

/** ¿Este navegador puede abrir la cámara dentro de la app? (necesita https) */
export function camaraSoportada() {
  return !!navigator.mediaDevices?.getUserMedia && window.isSecureContext !== false;
}

/** "0:07" */
const tiempoTexto = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Abre la cámara a pantalla completa.
 * @param {{ alFoto: (archivo: File) => void, alVideo: (video: object) => void, alGaleria?: () => void }} acciones
 * @returns {Promise<boolean>} false si no se pudo abrir (sin permiso o sin cámara)
 */
export async function abrirCamara({ alFoto, alVideo, alGaleria }) {
  let modo = 'environment'; // atrás; 'user' = adelante
  let flujo = null;
  let conAudio = true;

  const pedirUnaVez = async () => {
    const video = { facingMode: { ideal: modo }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
    try {
      return await navigator.mediaDevices.getUserMedia({ video, audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (error) {
      // Sin micrófono (o sin permiso para él): fotos y videos sin sonido
      if (error?.name === 'NotFoundError' || error?.name === 'NotAllowedError' || error?.name === 'OverconstrainedError') {
        const soloVideo = await navigator.mediaDevices.getUserMedia({ video });
        conAudio = false;
        return soloVideo;
      }
      throw error;
    }
  };

  // Si la cámara está ocupada (se acaba de cerrar, o otra app la soltó hace
  // un instante), el navegador dice "Could not start video source"
  // (NotReadableError). Se reintenta unas veces antes de rendirse.
  const pedirFlujo = async () => {
    for (let intento = 1; ; intento++) {
      try {
        return await pedirUnaVez();
      } catch (error) {
        const ocupada = error?.name === 'NotReadableError' || error?.name === 'AbortError' || error?.name === 'TrackStartError';
        if (!ocupada || intento >= 4) throw error;
        await new Promise((r) => setTimeout(r, 450 * intento));
      }
    }
  };

  try {
    flujo = await pedirFlujo();
  } catch (error) {
    console.warn('No se pudo abrir la cámara:', error);
    return false;
  }

  const capa = crearElemento(`
    <div class="camara" role="dialog" aria-modal="true" aria-label="Cámara">
      <video class="camara-vista" autoplay playsinline muted></video>
      <div class="camara-destello" aria-hidden="true"></div>
      <div class="camara-arriba">
        <button type="button" class="boton-icono" data-cerrar aria-label="Cerrar la cámara">${icono('cerrar')}</button>
        <div class="camara-tiempo" aria-live="polite" hidden><span class="punto" aria-hidden="true"></span><span class="reloj">0:00</span></div>
        <span class="boton-icono" aria-hidden="true"></span>
      </div>
      <div class="camara-abajo">
        <p class="camara-ayuda">Toca para foto · Mantén para video 💕</p>
        <div class="camara-controles">
          ${alGaleria ? `<button type="button" class="boton-icono camara-voltear" data-galeria aria-label="Elegir de la galería">${icono('foto')}</button>` : '<span class="camara-hueco" aria-hidden="true"></span>'}
          <button type="button" class="camara-disparador" aria-label="Tomar foto. Mantén presionado para grabar un video">
            <svg class="anillo" viewBox="0 0 100 100" aria-hidden="true">
              <defs>
                <linearGradient id="anillo-corazones" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#FF6B8A"/><stop offset="1" stop-color="#B79BE0"/>
                </linearGradient>
              </defs>
              <circle class="anillo-fondo" cx="50" cy="50" r="${RADIO}"/>
              <circle class="anillo-avance" cx="50" cy="50" r="${RADIO}" stroke-dasharray="${VUELTA.toFixed(2)}" stroke-dashoffset="${VUELTA.toFixed(2)}"/>
            </svg>
            <span class="centro" aria-hidden="true">
              <svg viewBox="0 0 100 100"><path d="M50 86 C47 83 12 61 12 36 C12 23 22 14 34 14 C41 14 47 18 50 24 C53 18 59 14 66 14 C78 14 88 23 88 36 C88 61 53 83 50 86 Z"/></svg>
            </span>
          </button>
          <button type="button" class="boton-icono camara-voltear" data-voltear aria-label="Cambiar de cámara">${icono('voltearCamara')}</button>
        </div>
      </div>
    </div>`);

  const vista = capa.querySelector('.camara-vista');
  const disparador = capa.querySelector('.camara-disparador');
  const avance = capa.querySelector('.anillo-avance');
  const tiempo = capa.querySelector('.camara-tiempo');
  const reloj = capa.querySelector('.reloj');
  const ayuda = capa.querySelector('.camara-ayuda');

  let grabadora = null;
  let pedazos = [];
  let inicio = 0;
  let temporizadorVideo = null;
  let intervalo = null;
  let cuadros = { miniatura: null, poster: null };
  let presionado = false;
  let cerrada = false;
  let terminando = false; // ya se tomó la foto o terminó el video: no tomar otra encima
  let cambiando = false; // se está cambiando de cámara: no pedir otra a la vez

  const apagar = () => {
    clearTimeout(temporizadorVideo);
    clearInterval(intervalo);
    if (grabadora && grabadora.state !== 'inactive') {
      grabadora.onstop = null;
      grabadora.stop();
    }
    flujo?.getTracks().forEach((t) => t.stop());
    flujo = null;
  };
  const cerrar = abrirCapa(capa, () => {
    cerrada = true;
    apagar();
  });

  let reintentos = 0;
  const mostrarFlujo = () => {
    vista.srcObject = flujo;
    capa.classList.toggle('espejo', modo === 'user'); // la de adelante se ve como un espejo
    vista.play().catch(() => {});
    // Si la imagen se corta sola (entró una llamada, otra app tomó la cámara
    // o la cámara arrancó mal), se vuelve a pedir en silencio, hasta 2 veces.
    const pista = flujo?.getVideoTracks()[0];
    if (pista) pista.onended = () => recuperar();
  };
  async function recuperar() {
    if (cerrada) return;
    if (grabadora) return detenerVideo(); // lo grabado hasta ahí se conserva
    if (reintentos >= 2) {
      aviso('La cámara se detuvo. Ciérrala y vuelve a abrirla.');
      return;
    }
    reintentos += 1;
    flujo?.getTracks().forEach((t) => t.stop());
    try {
      flujo = await pedirFlujo();
      if (cerrada) return flujo.getTracks().forEach((t) => t.stop());
      mostrarFlujo();
    } catch {
      aviso('No se pudo volver a abrir la cámara.');
    }
  }
  mostrarFlujo();

  /** ¿Ya llega imagen de verdad? */
  const lista = () => vista.videoWidth >= 16 && vista.videoHeight >= 16;

  /* ---------- Foto ---------- */
  const tomarFoto = () => {
    const ancho = vista.videoWidth;
    const alto = vista.videoHeight;
    // Al arrancar, algunas cámaras dan unos cuadros vacíos o diminutos: así no se envía una foto en blanco
    if (terminando) return;
    if (!lista()) return aviso('La cámara todavía está abriendo. Intenta otra vez.');
    terminando = true;
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    lienzo.getContext('2d').drawImage(vista, 0, 0, ancho, alto);
    capa.classList.add('destello');
    vibrar(15);
    lienzo.toBlob(
      (blob) => {
        if (!blob) {
          terminando = false;
          return aviso('No se pudo tomar la foto.');
        }
        const archivo = new File([blob], `Foto_${Date.now()}.jpg`, { type: 'image/jpeg' });
        setTimeout(() => {
          cerrar();
          alFoto(archivo);
        }, 140);
      },
      'image/jpeg',
      0.95,
    );
  };

  /* ---------- Video ---------- */
  const formato = formatoVideo();
  const empezarVideo = () => {
    if (terminando || cambiando) return;
    if (!lista()) return aviso('La cámara todavía está abriendo. Intenta otra vez.');
    if (!formato || !window.MediaRecorder) {
      aviso('Este navegador no puede grabar videos aquí. Se tomó una foto.');
      return tomarFoto();
    }
    try {
      grabadora = new MediaRecorder(flujo, { mimeType: formato, videoBitsPerSecond: BITS_VIDEO, audioBitsPerSecond: conAudio ? 64000 : undefined });
    } catch {
      grabadora = new MediaRecorder(flujo);
    }
    pedazos = [];
    cuadros = cuadrosDeVideo(vista, vista.videoWidth, vista.videoHeight);
    grabadora.ondataavailable = (e) => {
      if (e.data?.size) pedazos.push(e.data);
    };
    grabadora.onstop = terminarVideo;
    grabadora.start(250);
    inicio = performance.now();
    capa.classList.add('grabando');
    tiempo.hidden = false;
    ayuda.textContent = 'Suelta para terminar 💗';
    vibrar(25);
    intervalo = setInterval(() => {
      const s = (performance.now() - inicio) / 1000;
      reloj.textContent = tiempoTexto(s);
      avance.setAttribute('stroke-dashoffset', String(VUELTA * (1 - Math.min(1, s / MAX_SEGUNDOS_VIDEO))));
      if (s >= MAX_SEGUNDOS_VIDEO) detenerVideo();
    }, 100);
  };

  const detenerVideo = () => {
    clearInterval(intervalo);
    if (grabadora && grabadora.state !== 'inactive') grabadora.stop();
  };

  function terminarVideo() {
    const duracion = (performance.now() - inicio) / 1000;
    const tipo = (grabadora?.mimeType || formato || 'video/webm').split(';')[0];
    const blob = new Blob(pedazos, { type: tipo });
    const ancho = vista.videoWidth;
    const alto = vista.videoHeight;
    grabadora = null;
    capa.classList.remove('grabando');
    tiempo.hidden = true;
    avance.setAttribute('stroke-dashoffset', VUELTA.toFixed(2));
    ayuda.textContent = 'Toca para foto · Mantén para video 💕';
    if (cerrada) return;
    if (duracion < 0.8 || !blob.size) {
      aviso('Mantén presionado un poquito más para grabar un video.');
      return;
    }
    terminando = true;
    cerrar();
    alVideo({
      blob,
      tipo,
      ext: extensionVideo(tipo),
      duracion: Math.round(Math.min(duracion, MAX_SEGUNDOS_VIDEO) * 10) / 10,
      ancho,
      alto,
      sinSonido: !conAudio,
      ...cuadros,
    });
  }

  /* ---------- El botón: tocar = foto · mantener = video ---------- */
  disparador.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || grabadora || terminando || cambiando) return;
    e.preventDefault();
    disparador.setPointerCapture?.(e.pointerId);
    presionado = true;
    temporizadorVideo = setTimeout(() => {
      temporizadorVideo = null;
      if (presionado) empezarVideo();
    }, ESPERA_VIDEO_MS);
  });
  const soltar = () => {
    if (!presionado) return;
    presionado = false;
    if (temporizadorVideo) {
      clearTimeout(temporizadorVideo);
      temporizadorVideo = null;
      tomarFoto();
    } else detenerVideo();
  };
  disparador.addEventListener('pointerup', soltar);
  disparador.addEventListener('pointercancel', soltar);
  disparador.addEventListener('contextmenu', (e) => e.preventDefault()); // sin menú al mantener presionado
  // Con el teclado (Enter / Espacio): foto
  disparador.addEventListener('click', (e) => {
    if (e.detail === 0) tomarFoto();
  });

  capa.addEventListener('click', async (e) => {
    if (e.target.closest('[data-cerrar]')) return cerrar();
    if (e.target.closest('[data-galeria]') && !grabadora) {
      cerrar();
      return alGaleria?.();
    }
    if (e.target.closest('[data-voltear]') && !grabadora && !cambiando) {
      cambiando = true;
      modo = modo === 'environment' ? 'user' : 'environment';
      flujo?.getTracks().forEach((t) => t.stop());
      try {
        flujo = await pedirFlujo();
        if (cerrada) return flujo.getTracks().forEach((t) => t.stop());
        mostrarFlujo();
      } catch {
        aviso('No se pudo cambiar de cámara.');
      } finally {
        cambiando = false;
      }
    }
  });
  return true;
}
