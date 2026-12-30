export const messages: Record<string, string> = {
  account_disabled:
    "Tu cuenta está desactivada o pendiente de aprobación. Contacta con el administrador.",
  teacher_not_found:
    "Este profesor ya no está disponible. Actualiza el listado.",
  protected_account:
    "Las cuentas de administrador no se pueden modificar desde este panel.",
  invalid_credentials: "Email o contraseña incorrectos.",
  unauthorized: "Tu sesión ha caducado. Vuelve a entrar.",
  game_not_found: "No encontramos ese código.",
  game_closed: "La partida ya no admite entradas.",
  already_paired: "Uno de los jugadores ya tiene pareja.",
  pending_request:
    "Hay una solicitud pendiente. Acéptala, recházala o cancélala.",
  stale_request: "Esta solicitud ya no está disponible.",
  already_answered: "Tu equipo ya respondió.",
  timeout: "¡Tiempo agotado!",
  question_closed: "La pregunta está cerrada.",
  forbidden: "No tienes permiso para esta acción.",
  invalid_image:
    "Usa una imagen PNG, JPEG o WebP estática de hasta 5 MB y 25 megapíxeles.",
  invalid_input: "Revisa los campos introducidos.",
  already_exists: "Ese email ya está registrado.",
  no_teams: "Hace falta al menos un equipo completo.",
  busy: "Espera un instante y vuelve a intentarlo.",
  stale_question: "La pregunta ha cambiado. Espera a la sincronización.",
  question_not_found:
    "Esta pregunta ya no está disponible. Actualiza el listado.",
  question_conflict:
    "Se ha modificado esta pregunta. Vuelve a abrirla desde el listado antes de guardar o eliminar.",
  invalid_archive:
    "El archivo contiene preguntas no válidas o tiene un formato incompatible.",
  category_delete_conflict:
    "La categoría o el número de preguntas ha cambiado. Cancela y revisa los datos antes de volver a intentarlo.",
  category_changed:
    "La visibilidad de la categoría ha cambiado. Actualiza la página y comprueba el destino.",
  category_too_large: "Cada archivo admite hasta 1000 preguntas y 32 MiB.",
  duplicate_category: "Ya tienes una categoría con ese nombre.",
  category_not_found: "Categoría no disponible o sin permiso para modificarla.",
  insufficient_questions:
    "Alguna categoría ya no está disponible o no tiene suficientes preguntas activas. Actualiza la página y revisa las cantidades.",
};
export const errorText = (code: string) =>
  messages[code] || "No se pudo completar la acción. Inténtalo de nuevo.";
export async function api<T>(
  path: string,
  body?: unknown,
  method: "GET" | "POST" | "PUT" | "DELETE" = body ? "POST" : "GET",
): Promise<T> {
  let response: Response;
  let result;
  try {
    response = await fetch("/api" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (localStorage.getItem("teacherToken") || ""),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    result = await response.json();
  } catch {
    throw new Error("No se pudo conectar con el servidor.");
  }
  if (!response.ok) throw new Error(errorText(result.error));
  return result as T;
}
export function ignoresEnter(
  event: { key: string; repeat: boolean },
  target: Element | null,
) {
  return (
    event.key !== "Enter" ||
    event.repeat ||
    !!target?.closest(
      'input,textarea,select,button,a,[contenteditable]:not([contenteditable="false"])',
    )
  );
}
