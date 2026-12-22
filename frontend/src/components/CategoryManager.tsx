import { useState } from "react";
import { api } from "../api";
import { categoryLabel, type Category } from "../question-types";
import { ErrorBox } from "./ErrorBox";

export default function CategoryManager({
  categories,
  onChange,
}: {
  categories: Category[];
  onChange: () => void;
}) {
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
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
            </div>
          ),
        )}
      <ErrorBox message={error} />
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
