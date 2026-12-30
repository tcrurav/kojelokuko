import { tr } from "../i18n";
import { useState } from "react";
import { StatementImage } from "./StatementImage";
import { api, messages } from "../api";
import type { BankQuestion, QuestionInput, Category } from "../question-types";
import { ErrorBox } from "./ErrorBox";
const empty: QuestionInput = {
  statement: "",
  leftOption: "",
  rightOption: "",
  correctOption: "LEFT",
  explanation: "",
  categoryId: 0,
};
export default function QuestionEditor({
  question,
  categories,
  onSaved,
  onCancel,
}: {
  question: BankQuestion | null;
  categories: Category[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<QuestionInput>(question ?? empty);
  const [reading, setReading] = useState(false);
  const hasImage =
    draft.image === undefined ? !!question?.imageId : !!draft.image;
  async function selectImage(file: File) {
    setError("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      !file.size ||
      file.size > 5 * 1024 * 1024
    ) {
      setError(messages.invalid_image);
      return;
    }
    setReading(true);
    try {
      const preview = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const check = new Image();
      check.src = preview;
      await check.decode();
      if (check.naturalHeight * check.naturalWidth > 25000000)
        throw new Error("Image too large");
      setDraft((current) => ({ ...current, image: preview, imageAlt: "" }));
    } catch {
      setError(messages.invalid_image);
    } finally {
      setReading(false);
    }
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function field<K extends keyof QuestionInput>(
    key: K,
    value: QuestionInput[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  return (
    <section className="card question-editor" aria-labelledby="editor-title">
      <h2 id="editor-title">
        {question ? tr("Editar pregunta") : tr("Nueva pregunta")}
      </h2>
      <p className="muted">
        {tr(
          "Dos opciones para debatir y una única respuesta correcta. Los cambios se aplican a las nuevas partidas.",
        )}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || reading) return;
          setError("");
          if (
            draft.leftOption.trim().toLocaleLowerCase() ===
            draft.rightOption.trim().toLocaleLowerCase()
          ) {
            setError("Las dos opciones deben ser diferentes.");
            return;
          }
          setBusy(true);
          const data: QuestionInput = {
            statement: draft.statement,
            image: draft.image,
            imageAlt: draft.imageAlt,
            leftOption: draft.leftOption,
            rightOption: draft.rightOption,
            correctOption: draft.correctOption,
            explanation: draft.explanation,
            categoryId: draft.categoryId,
          };
          try {
            if (question)
              await api(
                "/questions/" + question.id,
                { version: question.version, question: data },
                "PUT",
              );
            else await api("/questions", data);
            onSaved();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={busy || reading} className="question-fields">
          <label>
            {tr("Enunciado")}
            <textarea
              autoFocus
              required
              minLength={5}
              maxLength={2000}
              rows={4}
              value={draft.statement}
              onChange={(e) => field("statement", e.target.value)}
            />
          </label>
          <div className="statement-upload">
            <label>
              {hasImage
                ? tr("Sustituir imagen")
                : tr("Imagen del enunciado (opcional)")}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void selectImage(file);
                }}
              />
            </label>
            <small className="muted">
              {tr("PNG, JPEG o WebP · Hasta 5 MB y 25 megapíxeles.")}
            </small>
            {reading && <p role="status">{tr("Leyendo imagen…")}</p>}
            {hasImage && (
              <>
                {draft.image ? (
                  <img
                    className="statement-image"
                    src={draft.image}
                    alt={draft.imageAlt || tr("Vista previa del enunciado")}
                  />
                ) : question?.imageId ? (
                  <StatementImage
                    source={{ questionId: question.id }}
                    imageId={question.imageId}
                    alt={draft.imageAlt}
                  />
                ) : null}
                <label>
                  {tr("Texto alternativo")}
                  <input
                    maxLength={240}
                    value={draft.imageAlt ?? ""}
                    onChange={(e) => field("imageAlt", e.target.value)}
                    placeholder={tr(
                      "Describe la imagen sin revelar la respuesta",
                    )}
                  />
                </label>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setDraft((current) => ({
                      ...current,
                      image: null,
                      imageAlt: null,
                    }));
                    setError("");
                  }}
                >
                  {tr("Quitar imagen")}
                </button>
              </>
            )}
          </div>
          <div className="question-options">
            <label>
              {tr("⚪ Respuesta BLANCO / IZQUIERDA")}
              <textarea
                required
                maxLength={120}
                rows={3}
                value={draft.leftOption}
                onChange={(e) => field("leftOption", e.target.value)}
              />
            </label>
            <label>
              {tr("⚫ Respuesta NEGRO / DERECHA")}
              <textarea
                required
                maxLength={120}
                rows={3}
                value={draft.rightOption}
                onChange={(e) => field("rightOption", e.target.value)}
              />
            </label>
          </div>
          <label>
            {tr("Respuesta correcta")}
            <select
              value={draft.correctOption}
              onChange={(e) =>
                field("correctOption", e.target.value as "LEFT" | "RIGHT")
              }
            >
              <option value="LEFT">{tr("⚪ BLANCO / IZQUIERDA")}</option>
              <option value="RIGHT">{tr("⚫ NEGRO / DERECHA")}</option>
            </select>
          </label>
          <label>
            {tr("Explicación pedagógica")}
            <textarea
              required
              minLength={5}
              maxLength={4000}
              rows={4}
              value={draft.explanation}
              onChange={(e) => field("explanation", e.target.value)}
            />
          </label>
          <label>
            {tr("Categoría")}
            <select
              required
              value={draft.categoryId || ""}
              onChange={(e) => field("categoryId", Number(e.target.value))}
            >
              <option value="">{tr("Elige una categoría")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.isPublic ? tr("Pública") : tr("Privada")}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
        <ErrorBox message={error} />
        <div className="question-actions">
          <button disabled={busy || reading}>
            {busy
              ? tr("Guardando…")
              : question
                ? tr("Guardar cambios")
                : tr("Crear pregunta")}
          </button>
          <button
            className="secondary"
            type="button"
            disabled={busy || reading}
            onClick={onCancel}
          >
            {tr("Cancelar")}
          </button>
        </div>
      </form>
    </section>
  );
}
