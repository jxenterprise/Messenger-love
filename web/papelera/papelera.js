/* ==========================================================================
   papelera.js — La Papelera del chat (/papelera)
   --------------------------------------------------------------------------
   Muestra los mensajes que cualquiera de los dos eliminó del chat: quién lo
   escribió, qué día lo envió, qué día lo eliminó y qué decía (con la foto o
   la nota de voz, si tenía).

   Importante: esta página es de LOS DOS, no de uno solo. Los dos entran igual
   y ven exactamente lo mismo; por eso el chat avisa, al eliminar, que el
   mensaje queda guardado aquí. Lo eliminado dura 30 días y luego se borra
   solo; cualquiera de los dos puede vaciarla antes (v1.17), y queda a la
   vista quién y cuándo la vació.

   Seguridad: la base de datos solo deja leer mensajes a las 2 cuentas (RLS).
   Además, si este dispositivo tiene PIN, aquí se pide igual que en el chat.
   ========================================================================== */
import { CONFIG, FALTA_CONEXION, MODO_DEMO } from '../js/config.js';
import { BackendDemo } from '../js/backend-demo.js';
import { BackendSupabase } from '../js/backend-supabase.js';
import { icono, pintarIconos } from '../js/iconos.js';
import { esperaRestante, tienePin, verificarPin } from '../js/candado.js';
import { abrirVisor, aviso, confirmar } from '../js/interfaz.js';
// Foto de perfil de los dos (la misma que usa el chat cuando alguien no tiene foto propia)
const PERFIL_PAREJA = new URL('../img/Juntos/Perfil_Estrellita_y_Jampier.webp', import.meta.url).href;
import { $, claveDia, duracionTexto, escaparHtml, esErrorDeRed, etiquetaDia, faltaActualizarSupabase, fechaCompleta, hora, textoConEnlaces } from '../js/utilidades.js';

const estado = {
  backend: null,
  yo: null,
  perfiles: new Map(),
  borrados: [],
  vaciada: { vaciadaEn: null, vaciadaPor: null }, // quién y cuándo la vació por última vez
  filtro: 'todos', // de quién: 'todos' | 'mios' | id de la pareja
  tipo: 'todo', // qué ver: 'todo' | 'textos' | 'fotos' | 'audios'
};

/** Qué tipo de mensaje es, para el filtro "Qué ver" ("Te extraño" cuenta como texto). */
const TIPOS = [
  ['todo', 'Todo', null],
  ['textos', 'Textos', 'mensajeCorazon'],
  ['fotos', 'Fotos', 'imagen'],
  ['videos', 'Videos', 'video'],
  ['audios', 'Audios', 'microfono'],
];
const tipoDe = (m) => (m.tipo === 'imagen' ? 'fotos' : m.tipo === 'video' ? 'videos' : m.tipo === 'audio' ? 'audios' : 'textos');

/** Solo acepta las imágenes pequeñas que la app guarda en media_meta (nada de direcciones externas). */
const posterSeguro = (v) => (typeof v === 'string' && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : '');

const pantallas = ['estado-cargando', 'estado-sin-sesion', 'estado-pin', 'estado-error', 'estado-vacio', 'estado-lista'];

/** Muestra una sola sección y esconde las demás. */
function mostrar(id) {
  for (const p of pantallas) $(`#${p}`).hidden = p !== id;
}

const DIA_MS = 86400000;

/** "Se borra en 12 días" / "Se borra mañana" / "Se borra hoy" (a los 30 días de eliminado). */
function seBorra(iso) {
  const dias = Math.ceil((Date.parse(iso) + CONFIG.DIAS_PAPELERA * DIA_MS - Date.now()) / DIA_MS);
  if (dias <= 1) return { texto: dias <= 0 ? 'Se borra hoy' : 'Se borra mañana', pronto: true };
  return { texto: `Se borra en ${dias} días`, pronto: dias <= 3 };
}

function nombreDe(id) {
  return estado.perfiles.get(id)?.nombre || 'Tu amor';
}

/** "hoy", "ayer", "el lunes", "el 7 de noviembre" (para "Enviado …" y "Eliminado …"). */
function cuandoDia(iso) {
  const etiqueta = etiquetaDia(iso);
  return etiqueta === 'Hoy' || etiqueta === 'Ayer' ? etiqueta.toLowerCase() : `el ${etiqueta.toLowerCase()}`;
}

/* ==========================================================================
   Arranque
   ========================================================================== */
async function iniciar() {
  $('[data-version]').textContent = `v${CONFIG.VERSION}`;
  pintarIconos(document);

  if (FALTA_CONEXION) return mostrar('estado-sin-sesion');

  // En la vista previa las fotos y el audio viven una carpeta más arriba
  estado.backend = MODO_DEMO
    ? new BackendDemo({ foto: '../img/demo/atardecer.webp', audio: '../img/demo/nota-de-voz.m4a' })
    : new BackendSupabase();

  let usuario = null;
  try {
    usuario = await estado.backend.iniciar();
  } catch (error) {
    return fallo(error);
  }
  if (!usuario) return mostrar('estado-sin-sesion');
  estado.yo = usuario.id;

  // El mismo PIN del chat: si este dispositivo lo tiene guardado, se pide
  if (tienePin(estado.yo)) return pedirPin();
  cargar();
}

function fallo(error) {
  console.warn('No se pudo abrir la papelera:', error);
  $('#texto-error').textContent = esErrorDeRed(error)
    ? 'Parece que no hay internet. La papelera se ve desde la nube, así que necesita conexión.'
    : error?.message || 'Vuelve a intentar en un momento.';
  mostrar('estado-error');
}

/* ==========================================================================
   PIN (el mismo del chat)
   ========================================================================== */
function pedirPin() {
  mostrar('estado-pin');
  const campo = $('#campo-pin');
  const error = $('#error-pin');
  setTimeout(() => campo.focus(), 60);

  const espera = esperaRestante(estado.yo);
  if (espera > 0) error.textContent = `Espera ${Math.ceil(espera / 60)} minuto(s) antes de volver a intentar.`;

  // onX (y no addEventListener): si esto corriera dos veces, cada intento
  // contaría doble y bloquearía el PIN antes de tiempo.
  campo.oninput = () => {
    campo.value = campo.value.replace(/\D/g, '').slice(0, 4);
    error.textContent = '';
    if (campo.value.length === 4) $('#forma-pin').requestSubmit();
  };

  $('#forma-pin').onsubmit = async (e) => {
    e.preventDefault();
    const pin = campo.value;
    if (pin.length !== 4) {
      error.textContent = 'El PIN tiene 4 números.';
      return;
    }
    let r;
    try {
      r = await verificarPin(estado.yo, pin);
    } catch {
      error.textContent = 'Este navegador no deja comprobar el PIN aquí. Abre la Papelera desde el menú del chat.';
      return;
    }
    if (r.ok) {
      campo.value = '';
      return cargar();
    }
    campo.value = '';
    if (r.esperar) error.textContent = `Demasiados intentos. Espera ${Math.ceil(r.esperar / 60)} minuto(s).`;
    else if (r.bloquear) error.textContent = 'Demasiados intentos. Vuelve a entrar desde el chat.';
    else error.textContent = 'Ese PIN no es.';
    campo.focus();
  };
}

/* ==========================================================================
   Traer la papelera
   ========================================================================== */
async function cargar() {
  mostrar('estado-cargando');
  try {
    const [perfiles, borrados, vaciada] = await Promise.all([
      estado.backend.cargarPerfiles(),
      estado.backend.cargarBorrados(),
      // Si Supabase todavía no tiene la v1.17, simplemente no se muestra
      estado.backend.estadoPapelera().catch(() => ({ vaciadaEn: null, vaciadaPor: null })),
    ]);
    estado.perfiles = new Map(perfiles.map((p) => [p.id, p]));
    estado.vaciada = vaciada;
    const limite = Date.now() - CONFIG.DIAS_PAPELERA * DIA_MS;
    // Lo eliminado antes de la papelera no tiene nada que mostrar, y lo de más
    // de 30 días ya se está borrando (la app lo limpia una vez al día)
    estado.borrados = borrados.filter((m) => m.borrado_en && Date.parse(m.borrado_en) >= limite);
  } catch (error) {
    return fallo(error);
  }

  const total = estado.borrados.length;
  $('#resumen').textContent = total === 0 ? 'Nada eliminado' : total === 1 ? '1 mensaje eliminado' : `${total} mensajes eliminados`;
  pintarQuienVacio();
  if (!total) return mostrar('estado-vacio');

  pintarFiltrosTipo();
  pintarFiltros();
  pintarLista();
  mostrar('estado-lista');
}

/** "Jampier vació la Papelera el lunes a las 3:00 p. m." (a la vista de los dos). */
function pintarQuienVacio() {
  const { vaciadaEn, vaciadaPor } = estado.vaciada || {};
  const texto = vaciadaEn
    ? `${vaciadaPor === estado.yo ? 'Tú vaciaste' : `${nombreDe(vaciadaPor)} vació`} la Papelera ${cuandoDia(vaciadaEn)} a las ${hora(vaciadaEn)}`.replace(/\.?$/, '.')
    : '';
  for (const id of ['vaciada-por', 'vaciada-por-lista']) {
    $(`#${id}`).textContent = texto;
    $(`#${id}`).hidden = !texto;
  }
}

/** Vaciar la Papelera para los dos (doble confirmación). El chat no se toca. */
async function vaciarPapelera() {
  const total = estado.borrados.length;
  const parejaId = [...estado.perfiles.keys()].find((id) => id !== estado.yo);
  const si = await confirmar({
    titulo: '¿Vaciar la Papelera?',
    texto: `Se borran de verdad ${total === 1 ? 'el mensaje eliminado' : `los ${total} mensajes eliminados`}, con sus fotos, videos y notas de voz, para los dos. El chat no se toca. ${nombreDe(parejaId)} va a ver aquí que la vaciaste.`,
    aceptar: 'Vaciar',
    peligro: true,
  });
  if (!si) return;
  const seguro = await confirmar({
    titulo: '¿Segurísimo? 🥺',
    texto: 'Lo que está en la Papelera no se va a poder recuperar.',
    aceptar: 'Vaciar la Papelera',
    cancelar: 'No, mejor no',
    peligro: true,
  });
  if (!seguro) return;
  const boton = $('#vaciar-papelera');
  boton.disabled = true;
  const quitar = aviso('Vaciando la Papelera…', { duracion: 0 });
  try {
    await estado.backend.vaciarPapelera();
    quitar?.();
    aviso('Listo: la Papelera quedó vacía 🧹');
    await cargar();
  } catch (error) {
    quitar?.();
    aviso(
      faltaActualizarSupabase(error)
        ? 'Falta actualizar Supabase: ejecuta otra vez supabase/01_estructura.sql.'
        : esErrorDeRed(error)
          ? 'Necesitas internet para vaciar la Papelera.'
          : error?.message || 'No se pudo vaciar la Papelera.',
    );
  } finally {
    boton.disabled = false;
  }
}

/* ==========================================================================
   Filtro "Qué ver": todo / textos / fotos / audios (solo los tipos que hay)
   ========================================================================== */
function pintarFiltrosTipo() {
  const hay = new Set(estado.borrados.map(tipoDe));
  const opciones = TIPOS.filter(([valor]) => valor === 'todo' || hay.has(valor));
  const caja = $('#filtros-tipo');
  if (opciones.length < 3) {
    caja.replaceChildren(); // si todo es del mismo tipo, el filtro sobra
    estado.tipo = 'todo';
    return;
  }
  if (!opciones.some(([valor]) => valor === estado.tipo)) estado.tipo = 'todo';
  caja.innerHTML = opciones
    .map(
      ([valor, texto, ic]) =>
        `<button type="button" data-tipo="${valor}" aria-pressed="${valor === estado.tipo}">${ic ? icono(ic) : ''}${escaparHtml(texto)}</button>`,
    )
    .join('');
  caja.onclick = (e) => {
    const boton = e.target.closest('[data-tipo]');
    if (!boton) return;
    estado.tipo = boton.dataset.tipo;
    caja.querySelectorAll('[data-tipo]').forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
    pintarLista();
  };
}

/* ==========================================================================
   Filtro "De quién": todos / los míos / los de la pareja
   ========================================================================== */
function pintarFiltros() {
  const parejaId = [...estado.perfiles.keys()].find((id) => id !== estado.yo);
  const opciones = [['todos', 'Todos']];
  if (estado.borrados.some((m) => m.remitente === estado.yo)) opciones.push(['mios', 'Míos']);
  if (parejaId && estado.borrados.some((m) => m.remitente === parejaId)) opciones.push([parejaId, nombreDe(parejaId)]);

  const caja = $('#filtros');
  if (opciones.length < 3) {
    caja.replaceChildren(); // con uno solo no vale la pena el filtro
    estado.filtro = 'todos'; // sin botones no debe quedar pegado un filtro viejo
    return;
  }
  if (!opciones.some(([valor]) => valor === estado.filtro)) estado.filtro = 'todos';
  caja.innerHTML = opciones
    .map(([valor, texto]) => `<button type="button" data-valor="${escaparHtml(valor)}" aria-pressed="${valor === estado.filtro}">${escaparHtml(texto)}</button>`)
    .join('');
  caja.onclick = (e) => {
    const boton = e.target.closest('[data-valor]');
    if (!boton) return;
    estado.filtro = boton.dataset.valor;
    caja.querySelectorAll('[data-valor]').forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
    pintarLista();
  };
}

function filtrados() {
  return estado.borrados.filter((m) => {
    if (estado.tipo !== 'todo' && tipoDe(m) !== estado.tipo) return false;
    if (estado.filtro === 'todos') return true;
    if (estado.filtro === 'mios') return m.remitente === estado.yo;
    return m.remitente === estado.filtro;
  });
}

/* ==========================================================================
   Pintar la lista, agrupada por el día en que se eliminó
   ========================================================================== */
function pintarLista() {
  const lista = $('#lista');
  const mensajes = filtrados();
  if (!mensajes.length) {
    lista.innerHTML = '<p class="papelera-nota">No hay mensajes eliminados con ese filtro.</p>';
    return;
  }

  let html = '';
  let diaAnterior = null;
  for (const m of mensajes) {
    const dia = claveDia(m.borrado_en);
    if (dia !== diaAnterior) {
      diaAnterior = dia;
      html += `<h2 class="papelera-dia">${escaparHtml(`Eliminado ${cuandoDia(m.borrado_en)}`)}</h2>`;
    }
    html += tarjeta(m);
  }
  lista.innerHTML = html;
  pintarIconos(lista);
  pintarAvatares(lista);
  pintarMedia(lista);
}

function tarjeta(m) {
  const perfil = estado.perfiles.get(m.remitente);
  const quien = m.remitente === estado.yo ? 'Tú' : nombreDe(m.remitente);
  const inicial = (perfil?.nombre || '♥').trim().charAt(0).toUpperCase() || '♥';

  const enviado = m.creado_en ? `Enviado ${cuandoDia(m.creado_en)} a las ${hora(m.creado_en)}` : '';
  const eliminado = `Eliminado a las ${hora(m.borrado_en)}`;
  const borra = seBorra(m.borrado_en);

  return `
    <article class="eliminado" data-cid="${escaparHtml(m.client_id)}">
      <div class="avatar" data-avatar="${escaparHtml(m.remitente)}">${escaparHtml(inicial)}</div>
      <div class="contenido">
        <div class="quien">
          <strong>${escaparHtml(quien)}</strong>
          <span class="cuando" title="${escaparHtml(m.creado_en ? fechaCompleta(m.creado_en) : '')}">${escaparHtml(enviado)}</span>
        </div>
        ${cuerpo(m)}
        <div class="pie">
          <span class="marca-borrado">${icono('basura')}${escaparHtml(eliminado)}</span>
          <span class="se-borra${borra.pronto ? ' pronto' : ''}">${icono('reloj')}${escaparHtml(borra.texto)}</span>
        </div>
      </div>
    </article>`;
}

function cuerpo(m) {
  if (m.tipo === 'te_extrano') return '<p class="texto">💌 Te extraño</p>';
  if (m.tipo === 'imagen') {
    const pie = m.contenido ? `<p class="texto">${textoConEnlaces(m.contenido)}</p>` : '';
    return `${pie}<button type="button" class="foto-boton" aria-label="Ver la foto en grande"><img class="foto" data-media="${escaparHtml(m.media_path || '')}" alt="Foto eliminada" loading="lazy"></button>`;
  }
  if (m.tipo === 'video') {
    const pie = m.contenido ? `<p class="texto">${textoConEnlaces(m.contenido)}</p>` : '';
    const poster = posterSeguro(m.media_meta?.poster) || posterSeguro(m.media_meta?.miniatura);
    return `${pie}<button type="button" class="foto-boton video-boton" data-video="${escaparHtml(m.media_path || '')}" aria-label="Ver el video en grande">
      ${poster ? `<img class="foto" src="${poster}" alt="Video eliminado">` : '<span class="foto sin-poster"></span>'}
      <span class="play-video" aria-hidden="true">${icono('play')}</span>
      <span class="duracion-video">${icono('video')}${escaparHtml(duracionTexto(m.media_meta?.duracion))}</span>
    </button>`;
  }
  if (m.tipo === 'audio') {
    return `<p class="texto sin-texto">🎤 Nota de voz (${escaparHtml(duracionTexto(m.media_meta?.duracion))})</p>
            <audio controls preload="none" data-media="${escaparHtml(m.media_path || '')}"></audio>`;
  }
  if (!m.contenido) return '<p class="texto sin-texto">Sin texto</p>';
  return `<p class="texto">${textoConEnlaces(m.contenido)}</p>`;
}

/** Las fotos de perfil (se piden aparte porque llevan una dirección firmada). */
function pintarAvatares(raiz) {
  for (const nodo of raiz.querySelectorAll('[data-avatar]')) {
    const ruta = estado.perfiles.get(nodo.dataset.avatar)?.avatar_path;
    const poner = (url) => {
      if (!url) return;
      const img = new Image();
      img.alt = '';
      img.onload = () => nodo.replaceChildren(img);
      img.src = url;
    };
    // Sin foto propia: la de los dos (igual que en el chat)
    if (!ruta) poner(PERFIL_PAREJA);
    else estado.backend.urlFirmada(ruta).then(poner);
  }
}

/** Si la foto o la nota de voz ya no se puede cargar, queda un aviso (no un hueco). */
function sinArchivo(nodo) {
  const aviso = document.createElement('p');
  aviso.className = 'texto sin-texto';
  aviso.textContent = nodo.tagName === 'AUDIO' ? '🎤 La nota de voz ya no está guardada.' : '📷 La foto ya no está guardada.';
  (nodo.closest('.foto-boton') || nodo).replaceWith(aviso);
}

/** Abre la foto en pantalla completa (el mismo visor del chat, con botón para descargarla). */
async function verFoto(boton) {
  const m = estado.borrados.find((x) => x.client_id === boton.closest('.eliminado')?.dataset.cid);
  if (!m) return;
  const esVideo = m.tipo === 'video';
  let url = '';
  if (esVideo) {
    url = m.media_path ? await estado.backend.urlFirmada(m.media_path).catch(() => '') : '';
    if (!url) return sinArchivo(boton.querySelector('.foto') || boton);
  } else {
    url = boton.querySelector('img')?.src;
    if (!url) return; // todavía no cargó
  }
  const ext = (m.media_path?.split('.').pop() || (esVideo ? 'mp4' : 'webp')).toLowerCase();
  const sello = (m.creado_en || '').slice(0, 19).replace(/[-:T]/g, '').replace(/^(\d{8})(\d{6})$/, '$1_$2');
  abrirVisor({
    url,
    video: esVideo,
    poster: posterSeguro(m.media_meta?.poster),
    titulo: m.remitente === estado.yo ? 'Tú' : nombreDe(m.remitente),
    subtitulo: `Eliminado ${cuandoDia(m.borrado_en)} a las ${hora(m.borrado_en)}`,
    nombreArchivo: `${esVideo ? 'Video' : 'Foto'}_eliminado_Messenger_Estrellita_y_Jampier_${sello || 'archivo'}.${ext}`.replace('Foto_eliminado', 'Foto_eliminada'),
  });
}

/** Fotos y notas de voz del mensaje eliminado (direcciones firmadas de 6 h). */
function pintarMedia(raiz) {
  for (const nodo of raiz.querySelectorAll('[data-media]')) {
    const ruta = nodo.dataset.media;
    if (!ruta) {
      sinArchivo(nodo);
      continue;
    }
    nodo.onerror = () => sinArchivo(nodo);
    estado.backend
      .urlFirmada(ruta)
      .then((url) => {
        if (url) nodo.src = url;
        else sinArchivo(nodo);
      })
      .catch(() => sinArchivo(nodo));
  }
}

/* ========================================================================== */
$('#reintentar').addEventListener('click', () => (estado.yo ? cargar() : iniciar()));
$('#vaciar-papelera').addEventListener('click', vaciarPapelera);
document.querySelectorAll('[data-dias]').forEach((n) => (n.textContent = String(CONFIG.DIAS_PAPELERA)));
// Tocar una foto (en el celular o con clic en el computador) la abre en grande
$('#lista').addEventListener('click', (e) => {
  const boton = e.target.closest('.foto-boton');
  if (boton) verFoto(boton);
});
iniciar();
