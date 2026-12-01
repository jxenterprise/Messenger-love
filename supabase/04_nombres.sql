-- ============================================================================
--  Messenger Estrellita y Jampier ❤️ — Los nombres de los dos en el chat
-- ----------------------------------------------------------------------------
--  CÓMO USARLO: Supabase → SQL Editor → New query → pega este archivo → Run.
--
--  OJO: arriba en el chat sale el nombre de la OTRA persona. Por eso:
--   · Jampier ve a Estrellita como "Mi Esposita🥰💞"  → va en la cuenta de ella
--   · Estrellita ve a Jampier como "Mi Esposito🥰💞"  → va en la cuenta de él
--  (Pedido de JX el 1 dic 2026.) Si algún día los quieren al revés, se
--  intercambian las dos líneas de abajo.
--
--  También salen en la Papelera y en los avisos con texto. Cada uno puede
--  cambiar el SUYO en la app: Ajustes → Tu perfil (máximo 40 letras).
--  Los botones para entrar ("Soy Jampier" / "Soy Estrellita") NO cambian:
--  salen de PERSONAS en web/js/config.js y sirven para saber quién entra.
--  Se puede ejecutar las veces que quieras.
-- ============================================================================

-- ✏️ El nombre de Estrellita (es el que ve Jampier)
update public.perfiles set nombre = 'Mi Esposita🥰💞' where usuario = 'estrellita';

-- ✏️ El nombre de Jampier (es el que ve Estrellita)
update public.perfiles set nombre = 'Mi Esposito🥰💞' where usuario = 'jampier';

select usuario, nombre from public.perfiles order by creado_en;
