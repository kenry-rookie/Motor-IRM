/**
 * DEC-070/073 — Subpáginas de Ajustes (solo dueños: «ajustes.gestionar»).
 * Lo demás de Ajustes (datos del negocio, cobros, taller, inventario) está en
 * la misma página /ajustes, una sección debajo de otra.
 */
export const AJUSTES_PERMISSION = "ajustes.gestionar";

export const AJUSTES_OPTIONS = [
  { href: "/ajustes/usuarios", label: "Usuarios", hint: "Quién entra al sistema, con qué perfil; activar o desactivar; cambiar contraseña", perms: [AJUSTES_PERMISSION] },
  { href: "/ajustes/permisos", label: "Permisos por perfil", hint: "Qué puede hacer cada perfil (pide su contraseña para guardar)", perms: [AJUSTES_PERMISSION] },
  { href: "/ajustes/impresion", label: "Impresión de comprobantes", hint: "Tamaño del papel, letra, logo y qué sale en lo impreso; con vista previa", perms: [AJUSTES_PERMISSION] },
] as const;
