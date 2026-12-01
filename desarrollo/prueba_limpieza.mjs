// ============================================================================
//  prueba_limpieza.mjs — Limpieza a fondo del depósito al "Vaciar para los dos"
//  (web/js/limpieza.js) con un Supabase de mentira en memoria: carpetas por
//  cuenta, archivos con fecha, páginas de 1000 y la regla de Supabase que no
//  deja borrar archivos en uso.
//  Uso: node prueba_limpieza.mjs
// ============================================================================
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const { limpiarDeposito, MARGEN_MS } = await import(pathToFileURL(path.join(aqui, '..', 'web', 'js', 'limpieza.js')).href);

let fallos = 0;
let total = 0;
const ok = (condicion, texto) => {
  total++;
  if (condicion) console.log(`  ✓ ${texto}`);
  else {
    fallos++;
    console.log(`  ✗ ${texto}`);
  }
};

const AHORA = Date.parse('2026-12-01T22:00:00Z');
const hace = (ms) => new Date(AHORA - ms).toISOString();
const J = '11111111-1111-1111-1111-111111111111';
const E = '22222222-2222-2222-2222-222222222222';

/** Supabase de mentira: lo justo que usa limpieza.js. */
function supabaseFalso({ archivos, perfiles, mensajes, fallarRemove = false }) {
  const deposito = new Map(archivos.map((a) => [a.ruta, a]));
  const llamadas = { remove: 0 };
  const enUso = (ruta) => perfiles.some((p) => p.avatar_path === ruta) || mensajes.some((m) => m.media_path === ruta);
  const consulta = (filas) => {
    const q = {
      select: () => q,
      not: () => {
        filas = filas.filter((f) => f.media_path != null);
        return q;
      },
      limit: () => q,
      then: (r) => r({ data: filas, error: null }),
    };
    return q;
  };
  return {
    deposito,
    llamadas,
    from: (tabla) => consulta(tabla === 'perfiles' ? perfiles : mensajes),
    storage: {
      from: () => ({
        async list(carpeta, { limit, offset }) {
          let entradas;
          if (!carpeta) {
            const nombres = [...new Set([...deposito.keys()].map((r) => r.split('/')[0]))].sort();
            entradas = nombres.map((name) => ({ name, id: null }));
          } else {
            entradas = [...deposito.values()]
              .filter((a) => a.ruta.startsWith(`${carpeta}/`))
              .map((a) => ({ name: a.ruta.slice(carpeta.length + 1), id: `id-${a.ruta}`, created_at: a.creado, metadata: { size: 1000 } }));
            entradas.unshift({ name: '.emptyFolderPlaceholder', id: 'marcador', created_at: hace(9e9) });
          }
          return { data: entradas.slice(offset, offset + limit), error: null };
        },
        async remove(rutas) {
          llamadas.remove++;
          if (fallarRemove) return { data: null, error: new Error('sin señal') };
          // Igual que la regla de Supabase: lo que está en uso no se borra (se omite sin error)
          const hechos = rutas.filter((r) => deposito.has(r) && !enUso(r));
          for (const r of hechos) deposito.delete(r);
          return { data: hechos.map((name) => ({ name })), error: null };
        },
      }),
    },
  };
}

console.log('1) Después de vaciar: borra todo lo suelto y respeta lo que se usa');
{
  const sb = supabaseFalso({
    archivos: [
      { ruta: `${J}/foto-vieja.webp`, creado: hace(5 * 86400e3) }, // envío que se cortó
      { ruta: `${E}/video-huerfano.mp4`, creado: hace(2 * 86400e3) }, // de la pareja
      { ruta: `${J}/avatar-1.webp`, creado: hace(30 * 86400e3) }, // foto de perfil vieja
      { ruta: `${J}/avatar-2.webp`, creado: hace(10 * 86400e3) }, // foto de perfil ACTUAL
      { ruta: `${E}/nuevo.webp`, creado: hace(5 * 60e3) }, // la pareja lo acaba de subir
      { ruta: `${J}/despues.webp`, creado: hace(3 * 3600e3) }, // mensaje enviado después de vaciar
      { ruta: `${J}/bandeja.webp`, creado: hace(3 * 3600e3) }, // en la bandeja (sin enviar)
    ],
    perfiles: [{ avatar_path: `${J}/avatar-2.webp` }, { avatar_path: null }],
    mensajes: [{ media_path: `${J}/despues.webp` }, { media_path: null }],
  });
  const borrados = await limpiarDeposito(sb, { conservar: [`${J}/bandeja.webp`], ahora: AHORA });
  const queda = (r) => sb.deposito.has(r);
  ok(borrados === 3, `borró 3 archivos sueltos (borró ${borrados})`);
  ok(!queda(`${J}/foto-vieja.webp`), 'borra el archivo de un envío que se cortó');
  ok(!queda(`${E}/video-huerfano.mp4`), 'borra también los archivos sueltos de la pareja');
  ok(!queda(`${J}/avatar-1.webp`), 'borra la foto de perfil vieja');
  ok(queda(`${J}/avatar-2.webp`), 'NO borra la foto de perfil actual');
  ok(queda(`${E}/nuevo.webp`), `NO borra lo subido hace menos de ${MARGEN_MS / 60000} minutos (puede estar enviándose)`);
  ok(queda(`${J}/despues.webp`), 'NO borra el archivo de un mensaje que existe');
  ok(queda(`${J}/bandeja.webp`), 'NO borra el archivo de la bandeja de este celular');
}

console.log('2) Muchos archivos: lee todas las páginas y borra en tandas de 100');
{
  const archivos = Array.from({ length: 2350 }, (_, i) => ({ ruta: `${i % 2 ? J : E}/f${i}.webp`, creado: hace(86400e3) }));
  const sb = supabaseFalso({ archivos, perfiles: [], mensajes: [] });
  const borrados = await limpiarDeposito(sb, { ahora: AHORA });
  ok(borrados === 2350 && sb.deposito.size === 0, `el depósito queda en 0 (borró ${borrados}, quedan ${sb.deposito.size})`);
  ok(sb.llamadas.remove === 24, `borró en ${sb.llamadas.remove} tandas (2350 / 100 → 24)`);
}

console.log('3) Sin señal a mitad: no se cae, solo no borra');
{
  const sb = supabaseFalso({ archivos: [{ ruta: `${J}/a.webp`, creado: hace(86400e3) }], perfiles: [], mensajes: [], fallarRemove: true });
  let error = null;
  const borrados = await limpiarDeposito(sb, { ahora: AHORA }).catch((e) => (error = e));
  ok(!error && borrados === 0, 'si borrar falla, devuelve 0 sin romper el vaciado');
}

console.log('4) Depósito vacío');
{
  const sb = supabaseFalso({ archivos: [], perfiles: [], mensajes: [] });
  ok((await limpiarDeposito(sb, { ahora: AHORA })) === 0 && sb.llamadas.remove === 0, 'no hace nada si no hay archivos');
}

console.log(`\n${total - fallos}/${total} pruebas OK`);
process.exit(fallos ? 1 : 0);
