-- ============================================================================
--  Messenger Estrellita y Jampier ❤️ — Nombre de los dos en el chat
-- ----------------------------------------------------------------------------
--  CÓMO USARLO: Supabase → SQL Editor → New query → pega este archivo → Run.
--  Pone el mismo nombre a las DOS cuentas (es el que sale arriba en el chat,
--  en la Papelera y en los avisos con texto). Cada uno lo puede cambiar
--  después en la app: Ajustes → Tu perfil.
--
--  Los botones para entrar ("Soy Jampier" / "Soy Estrellita") NO cambian:
--  salen de PERSONAS en web/js/config.js y sirven para saber quién entra.
--  Se puede ejecutar las veces que quieras.
-- ============================================================================

-- ✏️ El nombre (máximo 40 letras)
update public.perfiles set nombre = 'Mi Amorcito 💞' where id is not null;

select usuario, nombre from public.perfiles order by creado_en;
