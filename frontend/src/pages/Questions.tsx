import { tr } from "../i18n";
import CategoryTransfer from "../components/CategoryTransfer";
import { StatementImage } from "../components/StatementImage";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { api } from "../api";
import type { BankQuestion, QuestionList } from "../question-types";
import CategoryManager from "../components/CategoryManager";
import { categoryLabel } from "../question-types";
import QuestionEditor from "../components/QuestionEditor";
import { ErrorBox } from "../components/ErrorBox";
export default function Questions() {
  const [data, setData] = useState<QuestionList | null>(null);
  const [transferKey, setTransferKey] = useState(0);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ render: () => string } | null>(null);
  const [editor, setEditor] = useState<{
    question: BankQuestion | null;
  } | null>(null);
  const [deleting, setDeleting] = useState<BankQuestion | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const token = localStorage.getItem("teacherToken");
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    if (!token) return;
    let current = true;
    setLoading(true);
    setError("");
    void api<QuestionList>(
      "/questions?" +
        new URLSearchParams({
          search: query,
          page: String(page),
          ...(categoryId ? { categoryId } : {}),
        }),
    )
      .then((result) => {
        if (!current) return;
        const last = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page > last) {
          setPage(last);
          return;
        }
        setData(result);
      })
      .catch((e) => {
        if (current) setError(e.message);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [query, page, reload, token, categoryId]);
  useEffect(() => {
    if (deleting) dialog.current?.showModal();
    else dialog.current?.close();
  }, [deleting]);
  if (!token) return <Navigate to="/teacher/login" replace />;
  const editable = data?.categories.filter((c) => c.canEdit) ?? [];
  const open = (question: BankQuestion | null) => {
    setEditor({ question });
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <main>
      <Link to="/teacher">{tr("← Volver a mis partidas")}</Link>
      <div className="heading question-heading">
        <div>
          <span className="eyebrow">{tr("ESPACIO DEL PROFESOR")}</span>
          <h1>{tr("Banco de preguntas")}</h1>
          <p className="muted">
            {tr(
              "Crea categorías privadas o usa las que otros profesores han compartido. Solo las preguntas activas se incluyen en nuevas partidas. Las partidas ya creadas conservan su selección.",
            )}
          </p>
        </div>
        {!editor && editable.length > 0 && (
          <button onClick={() => open(null)}>{tr("+ Nueva pregunta")}</button>
        )}
      </div>
      {notice && (
        <p className="success" role="status">
          {notice?.render()}
        </p>
      )}
      {editor ? (
        <QuestionEditor
          key={editor.question?.id ?? "new"}
          categories={editable}
          question={editor.question}
          onCancel={() => {
            setEditor(null);
            setReload((n) => n + 1);
          }}
          onSaved={() => {
            setNotice({
              render: () =>
                editor.question
                  ? tr("Pregunta actualizada.")
                  : tr("Pregunta creada."),
            });
            setEditor(null);
            setReload((n) => n + 1);
          }}
        />
      ) : (
        <>
          <CategoryTransfer
            key={transferKey}
            categories={data?.categories ?? []}
            onImported={(id) => {
              setSearch("");
              setQuery("");
              setNotice(null);
              setPage(1);
              setCategoryId(String(id));
              setReload((n) => n + 1);
            }}
          />
          <CategoryManager
            categories={data?.categories ?? []}
            onChange={(deletedId) => {
              if (deletedId !== undefined) {
                setNotice(null);
                setTransferKey((n) => n + 1);
                if (categoryId === String(deletedId)) {
                  setCategoryId("");
                  setPage(1);
                }
              }
              setReload((n) => n + 1);
            }}
          />
          <div className="card question-toolbar">
            <label>
              {tr("Filtrar por categoría")}
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{tr("Todas las disponibles")}</option>
                {data?.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryLabel(c)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tr("Buscar por enunciado o categoría")}
              <input
                type="search"
                value={search}
                maxLength={120}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr("Buscar preguntas…")}
              />
            </label>
            <p>
              {data
                ? tr(
                    "{0} preguntas{1} · {2} activas en total",
                    data.total,
                    query ? tr(" encontradas") : tr(" en el banco"),
                    data.activeTotal,
                  )
                : tr("Cargando banco…")}
            </p>
          </div>
          <ErrorBox message={error} />
          {error && (
            <button
              className="secondary"
              onClick={() => setReload((n) => n + 1)}
            >
              {tr("Reintentar")}
            </button>
          )}
          {loading ? (
            <p role="status">{tr("Cargando preguntas…")}</p>
          ) : (
            !error && (
              <>
                {!data?.items.length ? (
                  <div className="card">
                    <h2>
                      {query
                        ? tr("No hay coincidencias")
                        : tr("Todavía no hay preguntas")}
                    </h2>
                    <p>
                      {query
                        ? tr("Prueba otro enunciado o categoría.")
                        : tr(
                            "Crea una pregunta para empezar a preparar partidas.",
                          )}
                    </p>
                  </div>
                ) : (
                  <div className="question-list">
                    {data.items.map((q) => (
                      <article className="card bank-question" key={q.id}>
                        <div className="question-meta">
                          <span className="badge">
                            {q.isActive ? tr("Activa") : tr("Desactivada")}
                          </span>
                          <span className="badge">{q.category}</span>
                          {!editable.some((c) => c.id === q.categoryId) && (
                            <span className="muted">{tr("Solo lectura")}</span>
                          )}
                        </div>
                        <h2>{q.statement}</h2>
                        {q.imageId && (
                          <StatementImage
                            key={q.imageId}
                            source={{ questionId: q.id }}
                            imageId={q.imageId}
                            alt={q.imageAlt}
                          />
                        )}
                        <div className="question-options">
                          <div
                            className={
                              "question-answer white" +
                              (q.correctOption === "LEFT"
                                ? " correct-answer"
                                : "")
                            }
                          >
                            <strong>{tr("⚪ BLANCO / IZQUIERDA")}</strong>
                            <p>{q.leftOption}</p>
                            {q.correctOption === "LEFT" && (
                              <span>{tr("✓ Respuesta correcta")}</span>
                            )}
                          </div>
                          <div
                            className={
                              "question-answer black" +
                              (q.correctOption === "RIGHT"
                                ? " correct-answer"
                                : "")
                            }
                          >
                            <strong>{tr("⚫ NEGRO / DERECHA")}</strong>
                            <p>{q.rightOption}</p>
                            {q.correctOption === "RIGHT" && (
                              <span>{tr("✓ Respuesta correcta")}</span>
                            )}
                          </div>
                        </div>
                        <details>
                          <summary>{tr("Ver explicación")}</summary>
                          <p className="question-explanation">
                            {q.explanation}
                          </p>
                        </details>
                        {editable.some((c) => c.id === q.categoryId) && (
                          <div className="question-actions">
                            <button
                              className="secondary"
                              role="switch"
                              aria-checked={q.isActive}
                              aria-label={tr(
                                "Pregunta activa: {0}",
                                q.statement,
                              )}
                              disabled={busy}
                              onClick={async () => {
                                if (busy) return;
                                setBusy(true);
                                setNotice(null);
                                setError("");
                                try {
                                  const updated = await api<BankQuestion>(
                                    `/questions/${q.id}/activation`,
                                    {
                                      version: q.version,
                                      isActive: !q.isActive,
                                    },
                                    "PUT",
                                  );
                                  setReload((n) => n + 1);
                                  setNotice({
                                    render: () =>
                                      updated.isActive
                                        ? tr(
                                            "Pregunta activada para nuevas partidas.",
                                          )
                                        : tr(
                                            "Pregunta desactivada. No aparecerá en nuevas partidas.",
                                          ),
                                  });
                                } catch (e) {
                                  setError((e as Error).message);
                                } finally {
                                  setBusy(false);
                                }
                              }}
                            >
                              {q.isActive ? tr("Desactivar") : tr("Activar")}
                            </button>
                            <button
                              className="secondary"
                              disabled={busy}
                              onClick={() => open(q)}
                            >
                              {tr("Editar")}
                            </button>
                            <button
                              className="danger"
                              disabled={busy}
                              onClick={() => {
                                setDeleting(q);
                                setDeleteError("");
                              }}
                            >
                              {tr("Eliminar")}
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
                {!!data?.total && (
                  <nav
                    className="pagination"
                    aria-label={tr("Páginas de preguntas")}
                  >
                    <button
                      className="secondary"
                      disabled={page === 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      {tr("Anterior")}
                    </button>
                    <span>
                      {tr("Página")} {page} {tr("de")}{" "}
                      {Math.ceil(data.total / data.pageSize)}
                    </span>
                    <button
                      className="secondary"
                      disabled={page * data.pageSize >= data.total}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      {tr("Siguiente")}
                    </button>
                  </nav>
                )}
              </>
            )
          )}
        </>
      )}
      <dialog
        ref={dialog}
        className="question-dialog"
        aria-labelledby="delete-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else setDeleting(null);
        }}
      >
        <h2 id="delete-title">{tr("¿Eliminar esta pregunta?")}</h2>
        <p>{deleting?.statement}</p>
        <p className="muted">
          {tr(
            "Dejará de aparecer en nuevas partidas. Las partidas ya creadas conservarán su copia.",
          )}
        </p>
        <ErrorBox message={deleteError} />
        <div className="question-actions">
          <button
            className="secondary"
            autoFocus
            disabled={busy}
            onClick={() => setDeleting(null)}
          >
            {tr("Cancelar")}
          </button>
          <button
            className="danger"
            disabled={busy}
            onClick={async () => {
              if (!deleting || busy) return;
              setBusy(true);
              setDeleteError("");
              try {
                await api(
                  "/questions/" + deleting.id,
                  { version: deleting.version },
                  "DELETE",
                );
                setDeleting(null);
                setNotice({
                  render: () => tr("Pregunta eliminada del banco."),
                });
                setReload((n) => n + 1);
              } catch (e) {
                setDeleteError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? tr("Eliminando…") : tr("Eliminar pregunta")}
          </button>
        </div>
      </dialog>
    </main>
  );
}
