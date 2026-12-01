/* ==========================================================================
   limpieza.js — Limpieza a fondo del depósito de archivos ("media")
   --------------------------------------------------------------------------
   Se usa al "Vaciar para los dos". Además de borrar las fotos, videos y notas
   de voz de los mensajes, revisa TODO el depósito y borra cualquier archivo
   que ya no use ningún mensaje ni foto de perfil. Así no quedan "huérfanos":
     · un envío que se cortó (el archivo subió pero el mensaje no se guardó),
     · un borrado que falló a mitad por la señal,
     · fotos de perfil viejas que no se alcanzaron a borrar.
   El objetivo: después de vaciar, el almacenamiento vuelve a quedar en 0
   (salvo las fotos de perfil que están en uso).

   Por seguridad NO toca:
     · las fotos de perfil actuales de los dos,
     · los archivos de mensajes que todavía existen (los enviados después),
     · los archivos subidos hace menos de MARGEN_MS (por si la pareja está
       enviando una foto justo en ese momento),
     · los archivos de la bandeja de este celular (escritos sin señal, aún
       sin enviar).
   Supabase igual lo protege: la regla "borrar archivos que ya nadie usa"
   no deja borrar un archivo que algún mensaje o perfil sigue usando.
   ========================================================================== */

/** Archivos más nuevos que esto no se tocan (alguien puede estar enviándolos). */
export const MARGEN_MS = 60 * 60 * 1000; // 1 hora

const POR_PAGINA = 1000;
const POR_TANDA = 100;

function revisar({ data, error }) {
  if (error) throw error;
  return data;
}

/** Lista todo lo que hay dentro de una carpeta del depósito (página por página). */
async function listarCarpeta(deposito, carpeta) {
  const todo = [];
  for (let desde = 0; ; desde += POR_PAGINA) {
    const pagina = revisar(await deposito.list(carpeta, { limit: POR_PAGINA, offset: desde })) || [];
    todo.push(...pagina);
    if (pagina.length < POR_PAGINA) return todo;
  }
}

/**
 * Borra del depósito "media" todo archivo que ya nadie usa.
 * @param {object} sb cliente de supabase-js con sesión
 * @param {{ conservar?: Iterable<string>, ahora?: number }} [opciones]
 *   conservar: rutas que no se deben borrar (la bandeja de este celular)
 * @returns {Promise<number>} cuántos archivos se borraron
 */
export async function limpiarDeposito(sb, { conservar = [], ahora = Date.now() } = {}) {
  const deposito = sb.storage.from('media');

  // 1) Lo que sigue en uso: fotos de perfil y archivos de mensajes que existen
  const enUso = new Set(conservar);
  const perfiles = revisar(await sb.from('perfiles').select('avatar_path')) || [];
  for (const p of perfiles) if (p.avatar_path) enUso.add(p.avatar_path);
  const mensajes = revisar(await sb.from('mensajes').select('media_path').not('media_path', 'is', null).limit(10000)) || [];
  for (const m of mensajes) if (m.media_path) enUso.add(m.media_path);

  // 2) Todo lo que hay en el depósito: una carpeta por cuenta (media/<id>/…)
  const carpetas = (await listarCarpeta(deposito, '')).filter((e) => !e.id && e.name);
  const sobran = [];
  for (const carpeta of carpetas) {
    for (const archivo of await listarCarpeta(deposito, carpeta.name)) {
      if (!archivo.id || !archivo.name || archivo.name.startsWith('.')) continue; // subcarpetas y marcadores
      const ruta = `${carpeta.name}/${archivo.name}`;
      const creado = Date.parse(archivo.created_at || archivo.updated_at || '') || ahora;
      if (enUso.has(ruta) || ahora - creado < MARGEN_MS) continue;
      sobran.push(ruta);
    }
  }

  // 3) Se borran en tandas
  let borrados = 0;
  for (let i = 0; i < sobran.length; i += POR_TANDA) {
    try {
      const hechos = revisar(await deposito.remove(sobran.slice(i, i + POR_TANDA))) || [];
      borrados += hechos.length;
    } catch {
      /* si una tanda falla, se intenta de nuevo la próxima vez que se vacíe */
    }
  }
  return borrados;
}
