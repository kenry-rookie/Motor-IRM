import { redirect } from "next/navigation";

/** «permisos» se mudó a Ajustes (DEC-073); esta dirección vieja sigue sirviendo. */
export default function OldPermisosPage() {
  redirect("/ajustes/permisos");
}
