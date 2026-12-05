-- =====================================================================
--  Migración 9i — Ajustes del negocio (05-dic-2026) · DEC-070 a DEC-073
--
--   1. Pantalla «Ajustes del negocio» (DEC-070). Solo para dueños: permiso
--      nuevo «ajustes.gestionar». Los valores viven en app_setting (9h), una
--      fila por ajuste; si la fila no existe se usa el valor por defecto de
--      src/server/domain/settings.ts y todo funciona como antes. Guardar pide
--      la contraseña de quien guarda (como «Permisos por perfil», DEC-050) y
--      cada fila recuerda quién la cambió y cuándo.
--
--   2. Logo del negocio en la base (DEC-071). Tabla app_logo de UNA sola
--      fila: PNG o JPG de hasta 200 KB. Está en la base, no en una carpeta,
--      para que entre en los respaldos. «Quitar logo» deja la fila sin imagen
--      (así se sigue sabiendo quién lo quitó y cuándo).
--
--   3. Impresión configurable (DEC-072). Ancho y largo del papel, márgenes,
--      tamaño de letra y qué se muestra: son ajustes (app_setting), no columnas.
--      La base no los valida: los revisa la API (zod) al guardar.
--
--   4. Menú (DEC-073). «Usuarios» y «Permisos por perfil» pasan de
--      Administración a Ajustes. Sin cambios en la base.
--
--   NO es ajuste: los días para anular una factura (3) siguen fijos en la base.
--   Nada se borra y nada de lo anterior cambia de significado.
-- =====================================================================


-- ---------------------------------------------------------------------
--  1. Permiso «ajustes.gestionar», solo para el perfil Dueño
-- ---------------------------------------------------------------------
INSERT INTO "permission" ("code", "description")
SELECT 'ajustes.gestionar', 'Cambiar los ajustes del negocio (solo dueños)'
 WHERE NOT EXISTS (SELECT 1 FROM "permission" WHERE "code" = 'ajustes.gestionar');

-- El encargado no lo recibe: solo el perfil Dueño que ya existe.
INSERT INTO "role_permission" ("role_id", "permission_id")
SELECT r."id", p."id"
  FROM "role" r
 CROSS JOIN "permission" p
 WHERE p."code" = 'ajustes.gestionar'
   AND lower(r."name") = 'dueño'
   AND NOT EXISTS (SELECT 1 FROM "role_permission" x WHERE x."role_id" = r."id" AND x."permission_id" = p."id");


-- ---------------------------------------------------------------------
--  1b. Claves de app_setting: minúsculas y guion bajo, como los permisos
-- ---------------------------------------------------------------------
ALTER TABLE "app_setting"
  ADD CONSTRAINT "ck_app_setting_key" CHECK ("key" ~ '^[a-z][a-z0-9_]*$');


-- ---------------------------------------------------------------------
--  2. Logo del negocio
-- ---------------------------------------------------------------------
CREATE TABLE "app_logo" (
    "id"                 SMALLINT       NOT NULL DEFAULT 1,
    "mime_type"          VARCHAR(20),
    "data"               BYTEA,
    "updated_at"         TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    "updated_by_user_id" INTEGER,

    CONSTRAINT "pk_app_logo" PRIMARY KEY ("id"),
    -- Una sola fila: el logo del negocio.
    CONSTRAINT "ck_app_logo_single" CHECK ("id" = 1),
    -- O no hay logo (las dos vacías), o es PNG/JPG de 1 byte a 200 KB.
    -- (Los IS NOT NULL van explícitos: un CHECK que da NULL deja pasar la fila.)
    CONSTRAINT "ck_app_logo_image" CHECK (
      ("mime_type" IS NULL AND "data" IS NULL)
      OR ("mime_type" IS NOT NULL AND "mime_type" IN ('image/png', 'image/jpeg')
          AND "data" IS NOT NULL
          AND octet_length("data") BETWEEN 1 AND 204800)),
    CONSTRAINT "fk_app_logo_updated_by_user_id" FOREIGN KEY ("updated_by_user_id")
        REFERENCES "app_user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
