import { tr } from "../i18n";
import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { categoryLabel, type Category } from "../question-types";
import { ErrorBox } from "./ErrorBox";

export default function CategoryManager({
  categories,
  onChange,
}: {
  categories: Category[];
  onChange: (deletedId?: number) => void;
}) {
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ render: () => string } | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (deleting) dialog.current?.showModal();
    else dialog.current?.close();
  }, [deleting]);
  async function confirmDelete() {
    if (!deleting || busy) return;
    const { id, name, total, isPublic } = deleting;
    setBusy(true);
    setDeleteError("");
    try {
      await api("/categories/" + id, { name, total, isPublic }, "DELETE");
      setDeleting(null);
      setNotice({
        render: () =>
          tr("Se ha eliminado «") + name + tr("» con todas sus preguntas."),
      });
      onChange(id);
    } catch (e) {
      setDeleteError((e as Error).message);
      onChange();
    } finally {
      setBusy(false);
    }
  }
  async function save(category?: Category, newName?: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice(null);
    try {
      if (category && newName !== undefined) {
        await api("/categories/" + category.id, { name: newName }, "PUT");
        setEditing(null);
        setNotice({ render: () => tr("Nombre de categoría actualizado.") });
      } else if (category) {
        await api(
          "/categories/" + category.id,
          { isPublic: !category.isPublic },
          "PUT",
        );
        setNotice({
          render: () =>
            category.isPublic
              ? tr("La categoría vuelve a ser privada.")
              : tr("Categoría publicada."),
        });
      } else {
        await api("/categories", { name });
        setName("");
        setNotice({ render: () => tr("Categoría privada creada.") });
      }
      onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card category-manager">
      <h2>{tr("Mis categorías")}</h2>
      <form
        className="category-form"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label>
          {tr("Nueva categoría privada")}
          <input
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={tr("Ej.: Bases de datos")}
          />
        </label>
        <button disabled={busy || !name.trim()}>{tr("Crear categoría")}</button>
      </form>
      <p className="muted">
        {tr(
          "Al publicar una categoría, otros profesores podrán ver todas sus preguntas y usar las activas. Solo tú puedes editarlas. Volver a hacerla privada no cambia las partidas ya creadas.",
        )}
      </p>
      {categories
        .filter((c) => c.owned)
        .map((c) =>
          editing?.id === c.id ? (
            <form
              key={c.id}
              className="category-row category-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (editing.name.trim() && editing.name.trim() !== c.name)
                  void save(c, editing.name.trim());
              }}
            >
              <label>
                {tr("Nuevo nombre de la categoría")}
                <input
                  autoFocus
                  required
                  maxLength={120}
                  disabled={busy}
                  value={editing.name}
                  onChange={(event) =>
                    setEditing({ id: c.id, name: event.target.value })
                  }
                />
              </label>
              <button
                disabled={
                  busy || !editing.name.trim() || editing.name.trim() === c.name
                }
              >
                {tr("Guardar nombre")}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => {
                  setEditing(null);
                  setError("");
                }}
              >
                {tr("Cancelar")}
              </button>
            </form>
          ) : (
            <div key={c.id} className="category-row">
              <span>
                {categoryLabel(c)}
                <small>
                  {c.count} {tr("activas")}
                </small>
              </span>
              <button
                type="button"
                className="secondary"
                disabled={busy || !!editing}
                onClick={() => {
                  setNotice(null);
                  setError("");
                  setEditing({ id: c.id, name: c.name });
                }}
              >
                {tr("Cambiar nombre")}
              </button>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => void save(c)}
              >
                {c.isPublic ? tr("Hacer privada") : tr("Publicar")}
              </button>
              <button
                type="button"
                className="danger"
                disabled={busy || !!editing}
                aria-label={tr("Eliminar categoría ") + c.name}
                onClick={() => {
                  setDeleteError("");
                  setNotice(null);
                  setError("");
                  setDeleting(c);
                }}
              >
                {tr("Eliminar categoría")}
              </button>
            </div>
          ),
        )}
      <dialog
        className="question-dialog"
        ref={dialog}
        aria-labelledby="delete-category-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else setDeleting(null);
        }}
      >
        <h2 id="delete-category-title">
          {tr("¿Eliminar la categoría «")}
          {deleting?.name}»?
        </h2>
        {deleting && (
          <>
            <p>
              {tr("Se eliminarán todas sus preguntas del banco. Total:")}{" "}
              <strong>{deleting.total}</strong> ({deleting.count}{" "}
              {tr("activas y")} {deleting.total - deleting.count}{" "}
              {tr("inactivas).")}
            </p>
            {deleting.isPublic && (
              <p>
                {tr(
                  "Otros profesores dejarán de tener acceso a esta categoría pública.",
                )}
              </p>
            )}
            <p>
              {tr(
                "Las partidas ya creadas conservarán sus preguntas e imágenes. Esta acción no se puede deshacer.",
              )}
            </p>
            <ErrorBox message={deleteError} />
            <div className="question-actions">
              <button
                type="button"
                className="secondary"
                autoFocus
                disabled={busy}
                onClick={() => setDeleting(null)}
              >
                {tr("Cancelar")}
              </button>
              <button
                type="button"
                className="danger"
                disabled={busy || !!deleteError}
                onClick={() => void confirmDelete()}
              >
                {busy ? tr("Eliminando…") : tr("Confirmar eliminación")}
              </button>
            </div>
          </>
        )}
      </dialog>
      <ErrorBox message={error} />
      {notice && <p role="status">{notice?.render()}</p>}
    </section>
  );
}
