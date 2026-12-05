import { type DbClient, type Prisma } from "~/server/db";
import { D, type Dec } from "~/server/domain/money";

/**
 * Ajustes del negocio (tabla app_setting, migración 9h): valores que el dueño
 * cambia sin tocar el código. Cada clave tiene su valor por defecto aquí, por si
 * la fila no existe.
 */
type Db = DbClient | Prisma.TransactionClient;

export const SETTINGS = {
  /** Porcentaje mínimo de comisión de un mecánico (Kenry, 02-dic: 20 %, por si es aprendiz). */
  comision_minima: "0.20",
} as const;
export type SettingKey = keyof typeof SETTINGS;

export async function getSetting(db: Db, key: SettingKey): Promise<string> {
  const row = await db.appSetting.findUnique({ where: { key } });
  return row?.value ?? SETTINGS[key];
}

export async function minCommission(db: Db): Promise<Dec> {
  return D(await getSetting(db, "comision_minima"));
}
