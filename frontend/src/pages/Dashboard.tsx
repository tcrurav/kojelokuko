import { tr } from "../i18n";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api } from "../api";
import type { Game } from "../types";
import { ErrorBox } from "../components/ErrorBox";
import { categoryLabel, type Category } from "../question-types";
export default function Dashboard() {
  const [games, setGames] = useState<Game[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [counts, setCounts] = useState<Record<number, string>>({});
  const available = categories?.reduce((n, c) => n + c.count, 0) ?? null;
  const selection = (categories ?? [])
    .map((c) => ({ categoryId: c.id, count: Number(counts[c.id] || 0) }))
    .filter((c) => c.count > 0);
  const total = selection.reduce((n, c) => n + c.count, 0);
  const valid =
    total >= 1 &&
    total <= 20 &&
    categories?.every((c) => Number(counts[c.id] || 0) <= c.count);
  const navigate = useNavigate();
  useEffect(() => {
    void api<{ role: string }>("/auth/me")
      .then((me) => setAdmin(me.role === "admin"))
      .catch(() => undefined);
    void api<Category[]>("/categories")
      .then(setCategories)
      .catch((e) => setError(e.message));
    void api<Game[]>("/games")
      .then(setGames)
      .catch((e) => setError(e.message));
  }, []);
  if (!localStorage.getItem("teacherToken"))
    return <Navigate to="/teacher/login" />;
  return (
    <main>
      <div className="heading">
        <div>
          <span className="eyebrow">{tr("TU AULA, TU RITMO")}</span>
          <h1>{tr("Prepara el próximo reto.")}</h1>
        </div>
        <button
          className="secondary"
          onClick={() => {
            localStorage.removeItem("teacherToken");
            navigate("/");
          }}
        >
          {tr("Cerrar sesión")}
        </button>
      </div>
      <div className="card bank-access">
        {admin && <Link to="/admin">{tr("Administrar profesores")}</Link>}
        <div>
          <h2>{tr("Preguntas y respuestas")}</h2>
          <p>
            {available === null
              ? tr("Consulta y prepara tu banco de preguntas.")
              : tr(
                  "{0} preguntas activas disponibles. Crea, revisa y edita los próximos retos.",
                  available,
                )}
          </p>
        </div>
        <Link className="button-link" to="/teacher/questions">
          {tr("Gestionar preguntas")}
        </Link>
      </div>
      <form
        className="card config"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || !valid) return;
          setError("");
          setBusy(true);
          const f = new FormData(e.currentTarget);
          try {
            const game = await api<Game>("/games", {
              categories: selection,
              questionDurationSeconds: Number(f.get("duration")),
              speedBonusEnabled: f.get("speedBonusEnabled") === "true",
              showPartnerOption: f.get("showPartnerOption") === "true",
            });
            navigate("/teacher/games/" + game.id);
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset className="config-help category-picker" disabled={busy}>
          <legend>{tr("Preguntas por categoría")}</legend>
          <p className="muted">
            {tr(
              "Elige de 1 a 20 preguntas en total. Deja en cero las categorías que no quieras incluir.",
            )}
          </p>
          {categories === null
            ? tr("Cargando categorías…")
            : categories.map((c) => (
                <label key={c.id} className="category-row">
                  <span>
                    {categoryLabel(c)}
                    <small>
                      {c.count} {tr("activas")}
                    </small>
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    max={Math.min(c.count, 20)}
                    disabled={!c.count}
                    placeholder="0"
                    value={counts[c.id] ?? ""}
                    onChange={(e) =>
                      setCounts({ ...counts, [c.id]: e.target.value })
                    }
                  />
                </label>
              ))}
          <strong aria-live="polite">
            {total} {tr("de 20 preguntas")}{" "}
            {total > 20 ? tr("· Reduce el total para continuar.") : ""}
          </strong>
          {available === 0 && (
            <p>
              {tr("No hay preguntas activas.")}{" "}
              <Link to="/teacher/questions">{tr("Gestionar preguntas")}</Link>
            </p>
          )}
        </fieldset>
        <label>
          {tr("Segundos por pregunta")}
          <select name="duration" defaultValue="20">
            {[10, 15, 20, 30, 60, 120].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          {tr("¿Los jugadores pueden ver la opción de su compañero?")}
          <select name="showPartnerOption" defaultValue="true" disabled={busy}>
            <option value="true">{tr("Sí, ven las dos opciones")}</option>
            <option value="false">
              {tr("No, cada jugador ve solo su opción")}
            </option>
          </select>
          <small>
            {tr("Si eliges «No», tendrán que compartir sus opciones hablando.")}
          </small>
        </label>
        <label className="scoring-setting">
          {tr("Puntuación por acierto")}
          <select name="speedBonusEnabled" defaultValue="true" disabled={busy}>
            <option value="true">{tr("Con bonus de tiempo")}</option>
            <option value="false">{tr("Sin bonus de tiempo")}</option>
          </select>
          <small>
            {tr(
              "Cada acierto suma 1000 puntos. El bonus añade hasta 500 puntos por rapidez.",
            )}
          </small>
        </label>
        <button disabled={busy || !valid}>{tr("Crear partida")}</button>
      </form>
      <ErrorBox message={error} />
      <h2>{tr("Tus partidas")}</h2>
      <div className="grid">
        {games.map((g) => (
          <Link className="card" key={g.id} to={"/teacher/games/" + g.id}>
            <h2 className="code-small">{g.code}</h2>
            <p>
              {g.questionCount} {tr("preguntas ·")} {g.questionDurationSeconds}{" "}
              {tr("segundos")}
            </p>
            <span className="badge">
              {g.status === "FINISHED" ? tr("Finalizada") : tr("Abrir partida")}
            </span>
          </Link>
        ))}
      </div>
      {!games.length && (
        <p className="muted">{tr("Tu primera partida empieza aquí.")}</p>
      )}
    </main>
  );
}
