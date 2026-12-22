import { useRef, useState } from "react";
import { api, messages } from "../api";
import { categoryLabel, type Category } from "../question-types";
import { ErrorBox } from "./ErrorBox";

interface Archive {
  format: "koje-lo-kuko/category";
  version: 1;
  name: string;
  questions: unknown[];
}
function isArchive(value: unknown): value is Archive {
  return (
    !!value &&
    typeof value === "object" &&
    "format" in value &&
    value.format === "koje-lo-kuko/category" &&
    "version" in value &&
    value.version === 1 &&
    "name" in value &&
    typeof value.name === "string" &&
    "questions" in value &&
    Array.isArray(value.questions)
  );
}

export default function CategoryTransfer({
  categories,
  onImported,
}: {
  categories: Category[];
  onImported: (id: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [source, setSource] = useState("");
  const [archive, setArchive] = useState<Archive | null>(null);
  const [target, setTarget] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const owned = categories.filter((c) => c.owned);
  const existing = owned.find((c) => String(c.id) === target);
  const ready = !!existing || (target === "new" && !!name.trim());

  async function download() {
    if (!source || busy) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const data = await api<Archive>("/categories/" + source + "/export");
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data)], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download =
        (data.name.replace(/[^\p{L}\p{N} _-]/gu, "_").slice(0, 80) ||
          "categoria") + ".json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function open(file: File) {
    setNotice("");
    setError("");
    setBusy(true);
    try {
      if (file.size > 32 * 1024 * 1024) {
        setError(messages.category_too_large);
        return;
      }
      const data: unknown = JSON.parse(await file.text());
      if (!isArchive(data)) {
        setError(messages.invalid_archive);
        return;
      }
      if (data.questions.length > 1000) {
        setError(messages.category_too_large);
        return;
      }
      setArchive(data);
      setName("");
      setTarget(owned.length ? "" : "new");
      dialog.current?.showModal();
    } catch {
      setError(messages.invalid_archive);
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    if (!archive || !ready || busy) return;
    setBusy(true);
    setError("");
    try {
      const destination = existing
        ? { id: existing.id, isPublic: existing.isPublic }
        : { name: name.trim() };
      const result = await api<{ id: number; name: string; added: number }>(
        "/categories/import",
        { archive, destination },
      );
      dialog.current?.close();
      setArchive(null);
      setNotice(
        "Preguntas añadidas a «" + result.name + "»: " + result.added + ".",
      );
      onImported(result.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card category-manager">
      <h2>Exportar e importar categorías</h2>
      <p className="muted">
        El archivo JSON incluye las preguntas activas e inactivas, las imágenes
        y las soluciones. Guárdalo en un lugar privado.
      </p>
      <div className="category-form">
        <label>
          Categoría para exportar
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            disabled={busy}
          >
            <option value="">Elige una categoría</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {categoryLabel(c)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="secondary"
          disabled={!source || busy}
          onClick={() => void download()}
        >
          Exportar categoría
        </button>
        <input
          hidden
          type="file"
          ref={input}
          aria-label="Archivo de categoría"
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void open(file);
          }}
        />
        <button disabled={busy} onClick={() => input.current?.click()}>
          Importar categoría
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {!archive && <ErrorBox message={error} />}
      <dialog
        className="question-dialog"
        ref={dialog}
        aria-labelledby="import-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else {
            setArchive(null);
            setError("");
          }
        }}
      >
        {archive && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <h2 id="import-title">
              ¿A qué categoría quieres añadir las preguntas?
            </h2>
            <p>
              Origen: {archive.name} · {archive.questions.length} preguntas
            </p>
            <label>
              Categoría de destino
              <select
                required
                disabled={busy}
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value);
                  setError("");
                }}
              >
                <option value="">Elige una de tus categorías</option>
                {owned.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.isPublic ? "Pública" : "Privada"}
                  </option>
                ))}
                <option value="new">Crear una categoría privada</option>
              </select>
            </label>
            {target === "new" && (
              <label>
                Nombre de la nueva categoría
                <input
                  required
                  disabled={busy}
                  value={name}
                  maxLength={120}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            <p>
              Se conservarán las preguntas existentes. Si vuelves a importar el
              mismo archivo, se añadirán copias.
            </p>
            {existing?.isPublic && (
              <p role="alert">
                Esta categoría es pública. Otros profesores podrán ver las
                preguntas importadas.
              </p>
            )}
            <ErrorBox message={error} />
            <div className="question-actions">
              <button disabled={!ready || busy}>
                {busy ? "Importando…" : "Confirmar importación"}
              </button>
              <button
                className="secondary"
                type="button"
                disabled={busy}
                onClick={() => {
                  dialog.current?.close();
                  setArchive(null);
                  setError("");
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}
