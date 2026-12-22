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
  const [notice, setNotice] = useState("");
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
      setNotice("Se ha eliminado «" + name + "» con todas sus preguntas.");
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
    setNotice("");
    try {
      if (category && newName !== undefined) {
        await api("/categories/" + category.id, { name: newName }, "PUT");
        setEditing(null);
        setNotice("Nombre de categoría actualizado.");
      } else if (category) {
        await api(
          "/categories/" + category.id,
          { isPublic: !category.isPublic },
          "PUT",
        );
        setNotice(
          category.isPublic
            ? "La categoría vuelve a ser privada."
            : "Categoría publicada.",
        );
      } else {
        await api("/categories", { name });
        setName("");
        setNotice("Categoría privada creada.");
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
      <h2>Mis categorías</h2>
      <form
        className="category-form"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label>
          Nueva categoría privada
          <input
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej.: Bases de datos"
          />
        </label>
        <button disabled={busy || !name.trim()}>Crear categoría</button>
      </form>
      <p className="muted">
        Al publicar una categoría, otros profesores podrán ver todas sus
        preguntas y usar las activas. Solo tú puedes editarlas. Volver a hacerla
        privada no cambia las partidas ya creadas.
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
                Nuevo nombre de la categoría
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
                Guardar nombre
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
                Cancelar
              </button>
            </form>
          ) : (
            <div key={c.id} className="category-row">
              <span>
                {categoryLabel(c)}
                <small>{c.count} activas</small>
              </span>
              <button
                type="button"
                className="secondary"
                disabled={busy || !!editing}
                onClick={() => {
                  setNotice("");
                  setError("");
                  setEditing({ id: c.id, name: c.name });
                }}
              >
                Cambiar nombre
              </button>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => void save(c)}
              >
                {c.isPublic ? "Hacer privada" : "Publicar"}
              </button>
              <button
                type="button"
                className="danger"
                disabled={busy || !!editing}
                aria-label={"Eliminar categoría " + c.name}
                onClick={() => {
                  setDeleteError("");
                  setNotice("");
                  setError("");
                  setDeleting(c);
                }}
              >
                Eliminar categoría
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
          ¿Eliminar la categoría «{deleting?.name}»?
        </h2>
        {deleting && (
          <>
            <p>
              Se eliminarán todas sus preguntas del banco. Total:{" "}
              <strong>{deleting.total}</strong> ({deleting.count} activas y{" "}
              {deleting.total - deleting.count} inactivas).
            </p>
            {deleting.isPublic && (
              <p>
                Otros profesores dejarán de tener acceso a esta categoría
                pública.
              </p>
            )}
            <p>
              Las partidas ya creadas conservarán sus preguntas e imágenes. Esta
              acción no se puede deshacer.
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
                Cancelar
              </button>
              <button
                type="button"
                className="danger"
                disabled={busy || !!deleteError}
                onClick={() => void confirmDelete()}
              >
                {busy ? "Eliminando…" : "Confirmar eliminación"}
              </button>
            </div>
          </>
        )}
      </dialog>
      <ErrorBox message={error} />
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
