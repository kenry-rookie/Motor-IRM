/**
 * The options of Administración (Kenry, 10-nov): one screen per subject, in two
 * groups (DEC-073). «Usuarios» and «Permisos por perfil» moved to Ajustes.
 */
export const ADMIN_GROUPS = [
  {
    title: "Personas",
    hint: "Quién trabaja en el negocio.",
    options: [
      // Kenry, 23-nov: el encargado no ve Administración. «Personas» la ven solo quienes administran usuarios.
      { href: "/admin/personas", label: "Personas del negocio", hint: "Dueños, mecánicos y encargado; quién repara y quién cobra comisión", perms: ["admin.usuarios"] },
    ],
  },
  {
    title: "Catálogos",
    hint: "Las listas de donde se elige en las demás pantallas.",
    options: [
      { href: "/admin/trabajos", label: "Trabajos del taller", hint: "Catálogo de trabajos por categoría, precio de referencia y rango", perms: ["catalogos.gestionar"] },
      { href: "/admin/motos", label: "Marcas y modelos de moto", hint: "Lo que se elige al recibir una moto", perms: ["catalogos.gestionar"] },
      { href: "/admin/productos", label: "Productos desactivados", hint: "Los que ya no se venden: no salen en Inventario ni Caja; volver a activarlos", perms: ["inventario.gestionar"] },
      { href: "/admin/catalogos", label: "Otros catálogos", hint: "Categorías y marcas de producto, métodos de pago, motivos", perms: ["catalogos.gestionar"] },
    ],
  },
] as const;

type AdminOption = { readonly href: string; readonly label: string; readonly hint: string; readonly perms: readonly string[] };

export const ADMIN_OPTIONS: readonly AdminOption[] = ADMIN_GROUPS.flatMap((g): readonly AdminOption[] => g.options);

export const ADMIN_PERMISSIONS = [...new Set(ADMIN_OPTIONS.flatMap((o) => o.perms))];
