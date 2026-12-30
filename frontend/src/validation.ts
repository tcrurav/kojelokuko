import { tr } from "./i18n";
type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function validationMessage(field: Field): string {
  const state = field.validity;
  if (state.valueMissing) {
    if (field.type === "file") return tr("Selecciona un archivo.");
    if (field.type === "checkbox")
      return tr("Marca esta casilla para continuar.");
    if (field.type === "radio" || field.type.startsWith("select"))
      return tr("Selecciona una opción.");
    return tr("Completa este campo.");
  }
  if (state.typeMismatch && field.type === "email")
    return tr("Introduce una dirección de correo electrónico válida.");
  if (state.badInput) return tr("Introduce un número válido.");
  if ("minLength" in field) {
    if (state.tooShort)
      return tr("Escribe al menos {0} caracteres.", field.minLength);
    if (state.tooLong)
      return tr("Escribe como máximo {0} caracteres.", field.maxLength);
  }
  if ("min" in field) {
    if (state.rangeUnderflow) return tr("El valor mínimo es {0}.", field.min);
    if (state.rangeOverflow) return tr("El valor máximo es {0}.", field.max);
    if (state.stepMismatch) return tr("Introduce un número entero.");
  }
  return tr("Revisa el formato de este campo.");
}

export function localizeValidation(event: Event) {
  const field = event.target;
  if (
    field instanceof HTMLInputElement ||
    field instanceof HTMLTextAreaElement ||
    field instanceof HTMLSelectElement
  ) {
    field.setCustomValidity("");
    if (event.type === "invalid" && !field.validity.valid)
      field.setCustomValidity(validationMessage(field));
  }
}
