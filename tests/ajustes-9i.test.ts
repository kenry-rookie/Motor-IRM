import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getSetting, lowStock, SETTINGS } from "~/server/domain/settings";
import { callerAs, db } from "./helpers";

/**
 * Migración 9i — Ajustes del negocio (05-dic-2026):
 *   DEC-070 pantalla de Ajustes, permiso «ajustes.gestionar», valores por defecto
 *   DEC-071 logo del negocio guardado en la base
 *   DEC-072 impresión configurable
 */
const PASSWORD = "admin-pruebas";
/** PNG de 1 × 1 píxel. */
const PNG_1PX = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

let admin: Awaited<ReturnType<typeof callerAs>>;
let clerk: Awaited<ReturnType<typeof callerAs>>;

beforeAll(async () => {
  admin = await callerAs("admin");
  clerk = await callerAs("encargado");
});

afterAll(async () => {
  // Que las demás pruebas vean los valores de fábrica.
  await db.appSetting.deleteMany({ where: { key: { in: ["poco_stock", "tipo_cambio_sugerido", "negocio_nombre"] } } });
  await db.appLogo.deleteMany();
});

describe("solo un dueño cambia los ajustes (DEC-070)", () => {
  it("el perfil Dueño tiene «ajustes.gestionar» y el Encargado no", async () => {
    const has = (role: string) =>
      db.rolePermission.count({ where: { role: { name: role }, permission: { code: "ajustes.gestionar" } } });
    expect(await has("Dueño")).toBe(1);
    expect(await has("Encargado")).toBe(0);
  });

  it("el encargado no ve ni guarda ajustes, pero sí lee lo que necesita para trabajar", async () => {
    await expect(clerk.settings.get()).rejects.toThrow("ajustes.gestionar");
    await expect(
      clerk.settings.save({ section: "inventario", values: { pocoStock: 5 }, confirmPassword: "encargado123" }),
    ).rejects.toThrow("ajustes.gestionar");
    await expect(clerk.settings.removeLogo({ confirmPassword: "encargado123" })).rejects.toThrow("ajustes.gestionar");
    const general = await clerk.settings.general();
    expect(general.lowStock).toBeGreaterThan(0);
    const printing = await clerk.settings.printing();
    expect(printing.business.nombre).toBeTruthy();
  });

  it("guardar pide la contraseña de quien guarda", async () => {
    await expect(
      admin.settings.save({ section: "inventario", values: { pocoStock: 5 }, confirmPassword: "no-es-esta" }),
    ).rejects.toThrow("contraseña");
    expect(await db.appSetting.findUnique({ where: { key: "poco_stock" } })).toBeNull();
  });
});

describe("sin la fila de ajuste se usa el valor por defecto (DEC-070)", () => {
  it("todo sale de settings.ts y la sección dice que nadie la cambió", async () => {
    await db.appSetting.deleteMany({ where: { key: { in: ["poco_stock", "tipo_cambio_sugerido", "negocio_nombre"] } } });
    expect(await getSetting(db, "poco_stock")).toBe(SETTINGS.poco_stock);
    expect(await lowStock(db)).toBe(2);
    const all = await admin.settings.get();
    expect(all.inventario.values.pocoStock).toBe(2);
    expect(all.inventario.changed).toBeNull();
    expect(all.cobros.values.tipoCambio).toBe("");
    expect(all.negocio.values.nombre).toBe(SETTINGS.negocio_nombre);
    // Por defecto se imprime en hoja carta con 12 mm de margen, como antes de la 9i.
    expect(all.impresion.values).toMatchObject({ anchoMm: 216, largoMm: 279, margenMm: 12, letra: "normal" });
    expect(Object.values(all.impresion.values.ver).every(Boolean)).toBe(true);
    expect((await admin.settings.general()).suggestedRate).toBe("");
  });

  it("un valor guardado que no sirve no rompe nada: se usa el de por defecto", async () => {
    await db.appSetting.create({ data: { key: "poco_stock", value: "muchos" } });
    expect(await lowStock(db)).toBe(2);
    await db.appSetting.delete({ where: { key: "poco_stock" } });
  });
});

describe("poco stock lee el ajuste (DEC-070)", () => {
  it("búsqueda de Inventario, avisos y Resumen cambian con el ajuste", async () => {
    const poco = async () => (await admin.search.products({ stock: "poco", limit: 100 })).items;
    const before = await poco();
    expect(before.every((p) => p.stock >= 1 && p.stock <= 2)).toBe(true);

    await admin.settings.save({ section: "inventario", values: { pocoStock: 999 }, confirmPassword: PASSWORD });
    expect(await lowStock(db)).toBe(999);
    expect((await admin.settings.general()).lowStock).toBe(999);
    const after = await poco();
    expect(after.length).toBeGreaterThan(before.length);
    expect(after.some((p) => p.stock > 2)).toBe(true);
    const aviso = (await admin.reports.attention()).find((a) => a.key === "poco-stock");
    expect(aviso).toBeDefined();
    const today = new Date().toISOString().slice(0, 10);
    const period = await admin.reports.period({ from: today, to: today });
    expect(period.lowStock.some((p) => p.stock > 2)).toBe(true);

    const all = await admin.settings.get();
    expect(all.inventario.changed?.by).toBe("admin");

    await admin.settings.save({ section: "inventario", values: { pocoStock: 2 }, confirmPassword: PASSWORD });
    expect(await lowStock(db)).toBe(2);
  });

  it("no acepta 0 ni números con decimales", async () => {
    await expect(admin.settings.save({ section: "inventario", values: { pocoStock: 0 }, confirmPassword: PASSWORD })).rejects.toThrow();
    await expect(admin.settings.save({ section: "inventario", values: { pocoStock: 2.5 }, confirmPassword: PASSWORD })).rejects.toThrow();
  });
});

describe("tipo de cambio sugerido (DEC-070)", () => {
  it("lo que guarda el dueño es lo que sugiere Caja; vacío = sin sugerencia", async () => {
    await admin.settings.save({ section: "cobros", values: { tipoCambio: "36.62" }, confirmPassword: PASSWORD });
    expect((await clerk.settings.general()).suggestedRate).toBe("36.62");
    expect((await admin.settings.get()).cobros.values.tipoCambio).toBe("36.62");
    await admin.settings.save({ section: "cobros", values: { tipoCambio: "" }, confirmPassword: PASSWORD });
    expect((await clerk.settings.general()).suggestedRate).toBe("");
  });

  it("no acepta letras, cero ni un tipo de cambio absurdo", async () => {
    for (const tipoCambio of ["abc", "0", "5000", "36,62"]) {
      await expect(admin.settings.save({ section: "cobros", values: { tipoCambio }, confirmPassword: PASSWORD })).rejects.toThrow();
    }
  });
});

describe("datos del negocio y comisión mínima (DEC-070)", () => {
  it("el nombre guardado sale en lo impreso", async () => {
    const values = { ...(await admin.settings.get()).negocio.values, nombre: "Repuestos Prueba" };
    await admin.settings.save({ section: "negocio", values, confirmPassword: PASSWORD });
    expect((await clerk.settings.printing()).business.nombre).toBe("Repuestos Prueba");
    await expect(admin.settings.save({ section: "negocio", values: { ...values, nombre: "  " }, confirmPassword: PASSWORD })).rejects.toThrow();
  });

  it("la comisión mínima se cambia desde Ajustes → Taller y la usa Personas", async () => {
    await admin.settings.save({ section: "taller", values: { comisionMinima: "0.2500" }, confirmPassword: PASSWORD });
    expect(await admin.staff.commissionMin()).toBe("0.2500");
    await expect(admin.settings.save({ section: "taller", values: { comisionMinima: "1" }, confirmPassword: PASSWORD })).rejects.toThrow();
    await admin.settings.save({ section: "taller", values: { comisionMinima: "0.2000" }, confirmPassword: PASSWORD });
    expect(await admin.staff.commissionMin()).toBe("0.2000");
  });
});

describe("impresión configurable (DEC-072)", () => {
  it("rollo térmico de 80 mm con largo automático, y se vuelve a carta", async () => {
    const ver = { logo: true, nombre: true, direccion: false, telefonos: true, cliente: false, atendio: true, pie: true };
    await admin.settings.save({
      section: "impresion",
      values: { anchoMm: 80, largoMm: null, margenMm: 3, letra: "grande", ver },
      confirmPassword: PASSWORD,
    });
    const p = (await clerk.settings.printing()).print;
    expect(p).toMatchObject({ anchoMm: 80, largoMm: null, margenMm: 3, letra: "grande" });
    expect(p.ver).toEqual(ver);
    expect(await getSetting(db, "impresion_largo_mm")).toBe("auto");

    // Márgenes que no dejan dónde escribir: no se guardan.
    await expect(
      admin.settings.save({ section: "impresion", values: { anchoMm: 58, largoMm: null, margenMm: 20, letra: "normal", ver }, confirmPassword: PASSWORD }),
    ).rejects.toThrow();

    await db.appSetting.deleteMany({ where: { key: { startsWith: "impresion_" } } });
    expect((await clerk.settings.printing()).print).toMatchObject({ anchoMm: 216, largoMm: 279, margenMm: 12 });
  });
});

describe("logo del negocio en la base (DEC-071)", () => {
  it("se guarda, sale en lo impreso y se quita", async () => {
    await admin.settings.saveLogo({ mimeType: "image/png", base64: PNG_1PX, confirmPassword: PASSWORD });
    const row = await db.appLogo.findUniqueOrThrow({ where: { id: 1 } });
    expect(row.mimeType).toBe("image/png");
    expect(row.data?.length).toBeGreaterThan(0);
    expect((await clerk.settings.printing()).logo).toBe(`data:image/png;base64,${PNG_1PX}`);
    const all = await admin.settings.get();
    expect(all.logo.dataUrl).toContain("data:image/png;base64,");
    expect(all.logo.changed?.by).toBe("admin");

    await expect(admin.settings.removeLogo({ confirmPassword: "no-es-esta" })).rejects.toThrow("contraseña");
    await admin.settings.removeLogo({ confirmPassword: PASSWORD });
    expect((await clerk.settings.printing()).logo).toBeNull();
    // La fila queda, sin imagen, para saber quién lo quitó.
    const removed = await db.appLogo.findUniqueOrThrow({ where: { id: 1 } });
    expect(removed.data).toBeNull();
    expect(removed.updatedByUserId).not.toBeNull();
  });

  it("solo PNG o JPG de verdad, y de hasta 200 KB", async () => {
    // Dice ser PNG pero no lo es.
    await expect(
      admin.settings.saveLogo({ mimeType: "image/png", base64: Buffer.from("hola, no soy una imagen").toString("base64"), confirmPassword: PASSWORD }),
    ).rejects.toThrow("PNG");
    // 250 KB: muy grande.
    const big = Buffer.alloc(250 * 1024, 0);
    Buffer.from(PNG_1PX, "base64").copy(big);
    await expect(admin.settings.saveLogo({ mimeType: "image/png", base64: big.toString("base64"), confirmPassword: PASSWORD })).rejects.toThrow();
    // La base tampoco lo acepta (aunque alguien se salte la API).
    await expect(db.appLogo.upsert({ where: { id: 1 }, create: { id: 1, mimeType: "image/png", data: new Uint8Array(big) }, update: { mimeType: "image/png", data: new Uint8Array(big) } })).rejects.toThrow();
    await expect(db.appLogo.create({ data: { id: 2 } })).rejects.toThrow();
  });
});
