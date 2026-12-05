import { redirect } from "next/navigation";

/** «usuarios» se mudó a Ajustes (DEC-073); esta dirección vieja sigue sirviendo. */
export default function OldUsuariosPage() {
  redirect("/ajustes/usuarios");
}
