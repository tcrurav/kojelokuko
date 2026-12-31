import { StudentPages } from "../components/StudentPages";

import { tr, translateMessage } from "../i18n";
import { PodiumConfetti } from "../components/PodiumConfetti";
import { StatementImage } from "../components/StatementImage";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { io, Socket } from "socket.io-client";
import { errorText, ignoresEnter } from "../api";
import type { State } from "../types";
import { ErrorBox } from "../components/ErrorBox";
import { QuestionOptions } from "../components/QuestionOptions";
export default function Play({ teacher = false }: { teacher?: boolean }) {
  const params = useParams();
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const [transport, setTransport] = useState("");
  const [pending, setPending] = useState(false);
  const [now, setNow] = useState(Date.now());
  const offset = useRef(0);
  const socket = useRef<Socket | null>(null);
  const sending = useRef(false);
  const [partnerId, setPartnerId] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [hideTeacherOptions, setHideTeacherOptions] = useState(false);
  useEffect(() => {
    setHideTeacherOptions(false);
  }, [params.id]);
  useEffect(() => {
    let token = localStorage.getItem("teacherToken") || "";
    let gameId = Number(params.id);
    if (!teacher) {
      try {
        const saved = JSON.parse(
          localStorage.getItem("player:" + params.code) || "{}",
        ) as { token: string; gameId: number };
        token = saved.token;
        gameId = saved.gameId;
      } catch {
        setError("No se pudo recuperar la sesión. Vuelve a entrar.");
        return;
      }
    }
    if (!token || !gameId) {
      setError("No hay sesión guardada. Vuelve a entrar.");
      return;
    }
    const s = io({
      auth: { token, gameId, kind: teacher ? "teacher" : "player" },
      transports: ["polling", "websocket"],
      upgrade: !new URLSearchParams(location.search).has("polling"),
    });
    socket.current = s;
    s.on("connect", () => {
      setConnected(true);
      setError("");
      setTransport(s.io.engine.transport.name);
      s.io.engine.on("upgrade", () => setTransport(s.io.engine.transport.name));
    });
    s.on("disconnect", () => setConnected(false));
    s.on("connect_error", (e) => {
      setConnected(false);
      setError(
        e.message === "unauthorized"
          ? "Sesión no válida. Vuelve a entrar."
          : "No hay conexión. Intentando reconectar…",
      );
    });
    s.on("game:state", (next: State) => {
      offset.current = next.serverNow - Date.now();
      setState(next);
    });
    s.on("game:error", () =>
      setError("No se pudo sincronizar. Intentando de nuevo…"),
    );
    const interval = setInterval(() => setNow(Date.now()), 100);
    return () => {
      clearInterval(interval);
      s.disconnect();
    };
  }, [teacher, params.id, params.code]);
  const send = (event: string, data: Record<string, unknown> = {}) => {
    if (sending.current || !socket.current?.connected) return;
    sending.current = true;
    setPending(true);
    setError("");
    socket.current
      .timeout(7000)
      .emit(event, data, (err: Error | null, result: { error?: string }) => {
        sending.current = false;
        setPending(false);
        if (err) setError("Sin confirmación. Reconectando el estado…");
        else if (result.error) setError(errorText(result.error));
        if (err || result.error) socket.current?.emit("game:resume");
      });
  };
  const team = !teacher
    ? state?.teams.find(
        (t) =>
          t.leftPlayerId === state.me.id || t.rightPlayerId === state.me.id,
      )
    : undefined;
  const side = team?.leftPlayerId === state?.me.id ? "LEFT" : "RIGHT";
  const canAnswer =
    !!state &&
    state.game.status === "QUESTION_ACTIVE" &&
    !!team &&
    !state.answer &&
    !pending &&
    connected;
  const latest = useRef(() => {});
  latest.current = () => {
    if (canAnswer && state?.question)
      send("answer:submit", { gameQuestionId: state.question.id });
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        document.querySelector("dialog[open]") ||
        ignoresEnter(e, e.target instanceof Element ? e.target : null)
      )
        return;
      e.preventDefault();
      latest.current();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  if (!state)
    return (
      <main className={teacher ? "narrow" : "narrow student"}>
        <h1>{tr("Conectando al aula…")}</h1>
        <ErrorBox message={error} />
        <Link to={teacher ? "/teacher/login" : "/join"}>
          {tr("Volver a entrar")}
        </Link>
      </main>
    );
  const { game, question } = state;
  const person = (id: number) => state.players.find((p) => p.id === id);
  const playerLabel = (id: number) => {
    const p = person(id);
    return p
      ? `${p.avatar} ${p.name}${p.connected ? "" : tr(" · desconectado")}`
      : tr("Jugador");
  };
  const free = state.players.filter(
    (p) =>
      !state.teams.some(
        (t) => t.leftPlayerId === p.id || t.rightPlayerId === p.id,
      ),
  );
  const active = game.status === "QUESTION_ACTIVE";
  const lobby = game.status === "LOBBY";
  const ranking =
    game.status === "FINISHED" ||
    (game.rankingView === "teams" &&
      ["QUESTION_FINISHED", "SHOWING_RANKING"].includes(game.status));
  const seconds = Math.max(
    0,
    Math.ceil(
      (new Date(game.questionExpiresAt || 0).getTime() - now - offset.current) /
        1000,
    ),
  );

  const candidates = free.filter((p) => p.id !== state.me.id);
  const partner = candidates.find((p) => p.id === partnerId) ?? candidates[0];
  const feedback = question?.correctOption ? (
    <div className="card feedback">
      <h2>
        {!teacher && team
          ? state.answer
            ? state.answer.isCorrect
              ? tr("✅ ¡Correcto!")
              : tr("❌ No era esa.")
            : tr("⌛ ¡Tiempo agotado!")
          : tr("La solución")}
      </h2>
      <h3>
        {question.correctOption === "LEFT"
          ? tr("⚪ BLANCO / IZQUIERDA")
          : tr("⚫ NEGRO / DERECHA")}
      </h3>
      <p>{question.explanation}</p>
      {state.answer && (
        <p>
          {tr("Respondió")} {playerLabel(state.answer.answeredByPlayerId)} · +
          {state.answer.scoreAwarded} {tr("puntos")}
        </p>
      )}
      {teacher && state.results && (
        <p>
          {state.results.correct} {tr("aciertos ·")}{" "}
          {state.results.attempts - state.results.correct} {tr("errores ·")}{" "}
          {state.teams.length - state.results.attempts} {tr("sin respuesta")}
        </p>
      )}
    </div>
  ) : null;
  const standings = ranking ? (
    <section>
      <span className="eyebrow">
        {game.status === "FINISHED"
          ? tr("¡RETO COMPLETADO!")
          : tr("ASÍ VA LA COMPETICIÓN")}
      </span>
      <h1>
        {game.status === "FINISHED"
          ? tr("¡Un aplauso para el aula!")
          : tr("Cada idea cuenta.")}
      </h1>
      {game.status === "FINISHED" && (
        <div className="podium">
          {state.teamRanking.slice(0, 3).map((r, i) => (
            <div className="card" key={r.id}>
              <span>{["🥇", "🥈", "🥉"][i]}</span>
              <h2>{r.name}</h2>
              <strong>
                {r.points} {tr("puntos")}
              </strong>
            </div>
          ))}
        </div>
      )}
      {game.status === "FINISHED" && <PodiumConfetti key={game.id} />}
      <h2>{tr("Clasificación por equipos")}</h2>
      <div className="rankings">
        {state.teamRanking.map((r, i) => (
          <article className="rank" key={r.id}>
            <strong className="place">{i + 1}</strong>
            <div>
              <h3>
                {r.avatar ||
                  state.teams
                    .filter((t) => t.id === r.id)
                    .map(
                      (t) =>
                        `${person(t.leftPlayerId)?.avatar} ${person(t.rightPlayerId)?.avatar}`,
                    )
                    .join("")}{" "}
                {r.name}
              </h3>
              <p>
                {r.team} {r.correct} {tr("aciertos ·")} {r.attempts}{" "}
                {tr("respuestas")}
              </p>
              <small>{translateMessage(r.comment)}</small>
            </div>
            <strong>
              {r.points}
              <small> {tr("puntos")}</small>
            </strong>
          </article>
        ))}
      </div>
    </section>
  ) : null;
  const resetKey = [
    game.status,
    question?.id,
    ranking,
    team?.id,
    state.requests[0]?.id,
    !!state.answer,
  ].join("-");
  return (
    <main className={teacher ? "projection" : "student"}>
      <div className="heading">
        <Link to={teacher ? "/teacher" : "/"}>
          ← {teacher ? tr("Mis partidas") : tr("Inicio")}
        </Link>

        {!teacher && active && (
          <span className="timer" role="timer">
            {seconds}s
          </span>
        )}
        <span className="badge" role="status">
          {connected ? tr("● En línea") : tr("○ Reconectando…")}
          {teacher && ` · ${transport}`}
        </span>
      </div>
      <StudentPages teacher={teacher} resetKey={resetKey}>
        <ErrorBox message={error} />
        {lobby ? (
          <>
            <div className="lobby-title">
              <span className="eyebrow">
                {tr("ENTRA EN /JOIN CON EL CÓDIGO")}
              </span>
              <h1 className="game-code">{game.code}</h1>
              <p>
                {state.players.filter((p) => p.connected).length}{" "}
                {tr("conectados ·")} {state.teams.length}{" "}
                {tr("equipos preparados ·")} {free.length} {tr("sin pareja")}
              </p>
            </div>
            {teacher ? (
              <>
                <button
                  disabled={pending || !connected}
                  onClick={() =>
                    free.length ? setConfirm(true) : send("game:start")
                  }
                >
                  {tr("Iniciar competición")}
                </button>
                {confirm && (
                  <div className="card" role="alert">
                    <p>
                      {free.length}{" "}
                      {tr("jugadores sin pareja quedarán como espectadores.")}
                    </p>
                    <button
                      onClick={() => {
                        send("game:start", { confirmSpectators: true });
                        setConfirm(false);
                      }}
                    >
                      {tr("Confirmar inicio")}
                    </button>
                    <button
                      className="secondary"
                      onClick={() => setConfirm(false)}
                    >
                      {tr("Seguir esperando")}
                    </button>
                  </div>
                )}
              </>
            ) : team ? (
              <form
                className="card"
                onSubmit={(e) => {
                  e.preventDefault();
                  send("team:set-name", {
                    name: new FormData(e.currentTarget).get("name"),
                  });
                }}
              >
                <h2>
                  {tr("¡Equipo preparado!")} {team.name}
                </h2>
                <p>
                  {tr("Eres")}{" "}
                  {side === "LEFT"
                    ? tr("⚪ BLANCO / IZQUIERDA")
                    : tr("⚫ NEGRO / DERECHA")}
                </p>
                <label>
                  {tr("Nombre del equipo")}
                  <input
                    key={team.name}
                    name="name"
                    defaultValue={team.name}
                    maxLength={60}
                    required
                  />
                </label>
                <button disabled={pending}>{tr("Guardar nombre")}</button>
              </form>
            ) : (
              <div className="card">
                <h2>{tr("Busca a la persona sentada a tu lado")}</h2>
                <p>
                  {tr(
                    "Elegid vuestra posición física. Los roles se mantendrán toda la partida.",
                  )}
                </p>
                {state.requests.map((r) => (
                  <div className="request" key={r.id}>
                    {r.targetPlayerId === state.me.id ? (
                      <>
                        <p>
                          {playerLabel(r.requesterPlayerId)}{" "}
                          {tr("quiere formar equipo. Tú serás")}{" "}
                          <strong>
                            {r.targetRelativePosition === "LEFT"
                              ? tr("⚪ BLANCO / IZQUIERDA")
                              : tr("⚫ NEGRO / DERECHA")}
                          </strong>
                          .
                        </p>
                        <button
                          disabled={pending}
                          onClick={() =>
                            send("team:respond", {
                              requestId: r.id,
                              accept: true,
                            })
                          }
                        >
                          {tr("Aceptar pareja")}
                        </button>
                        <button
                          className="secondary"
                          disabled={pending}
                          onClick={() =>
                            send("team:respond", {
                              requestId: r.id,
                              accept: false,
                            })
                          }
                        >
                          {tr("Rechazar")}
                        </button>
                      </>
                    ) : (
                      <>
                        <p>
                          {tr("Esperando a")} {playerLabel(r.targetPlayerId)}…
                        </p>
                        <button
                          className="secondary"
                          onClick={() => send("team:cancel")}
                        >
                          {tr("Cancelar solicitud")}
                        </button>
                      </>
                    )}
                  </div>
                ))}

                {!state.requests.length && partner && (
                  <div className="request">
                    {candidates.length > 1 ? (
                      <select
                        aria-label={tr("Buscando pareja")}
                        value={partner.id}
                        onChange={(event) =>
                          setPartnerId(Number(event.target.value))
                        }
                      >
                        {candidates.map((p) => (
                          <option key={p.id} value={p.id}>
                            {playerLabel(p.id)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <strong>{playerLabel(partner.id)}</strong>
                    )}
                    <div>
                      <button
                        disabled={pending}
                        className="secondary"
                        onClick={() =>
                          send("team:request", {
                            targetPlayerId: partner.id,
                            position: "LEFT",
                          })
                        }
                      >
                        {tr("← Está a mi izquierda")}
                      </button>
                      <button
                        disabled={pending}
                        className="secondary"
                        onClick={() =>
                          send("team:request", {
                            targetPlayerId: partner.id,
                            position: "RIGHT",
                          })
                        }
                      >
                        {tr("Está a mi derecha")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            <h2>{tr("Equipos en el aula")}</h2>
            <div className="grid">
              {state.teams.map((t) => (
                <article className="card" key={t.id}>
                  <h3>{t.name}</h3>
                  <p>
                    {tr("⚪ Izquierda:")} {playerLabel(t.leftPlayerId)}
                  </p>
                  <p>
                    {tr("⚫ Derecha:")} {playerLabel(t.rightPlayerId)}
                  </p>
                  <span className="badge">{tr("Equipo preparado")}</span>
                </article>
              ))}
            </div>
            {free.length > 0 && (
              <>
                <h2>{tr("Buscando pareja")}</h2>
                <div className="grid">
                  {free.map((p) => (
                    <div className="card" key={p.id}>
                      {playerLabel(p.id)}
                      <p className="muted">
                        {state.requests.some(
                          (r) =>
                            r.requesterPlayerId === p.id ||
                            r.targetPlayerId === p.id,
                        )
                          ? tr("Formando equipo")
                          : tr("Buscando pareja")}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <>
            {game.status === "READY" && (
              <div className="lobby-title">
                <h1>
                  {tr("Dos mentes.")}
                  <br />
                  {tr("¡Un gran equipo!")}
                </h1>
                <p>{tr("El profesor iniciará la primera pregunta.")}</p>
              </div>
            )}
            {!teacher && (
              <div className={"role " + (side === "LEFT" ? "white" : "black")}>
                {team ? (
                  <>
                    <strong>
                      {team.name} ·{" "}
                      {side === "LEFT"
                        ? tr("← ⚪ BLANCO / IZQUIERDA")
                        : tr("⚫ NEGRO / DERECHA")}
                    </strong>
                    <p>
                      {tr("Tu pareja:")}{" "}
                      {playerLabel(
                        side === "LEFT"
                          ? team.rightPlayerId
                          : team.leftPlayerId,
                      )}
                    </p>
                  </>
                ) : (
                  <strong>
                    {tr("Estás de espectador. ¡Sigue el debate!")}
                  </strong>
                )}
              </div>
            )}

            {!teacher && standings}
            {!teacher && game.status !== "FINISHED" && feedback}
            {!teacher && active && state.answer && team && (
              <div className="card" role="status">
                {tr("Respuesta registrada · Respondió")}{" "}
                {playerLabel(state.answer.answeredByPlayerId)} ·{" "}
                {state.answer.selectedOption === "LEFT"
                  ? tr("BLANCO")
                  : tr("NEGRO")}
                . La solución se mostrará al cerrar la pregunta.
              </div>
            )}
            {question && game.status !== "FINISHED" && (
              <section>
                <div className="heading">
                  <span className="eyebrow">
                    {tr("PREGUNTA")} {game.currentQuestionIndex} /{" "}
                    {game.questionCount} · {question.category}
                  </span>
                  {teacher && active && (
                    <span className="timer" role="timer">
                      {seconds}s
                    </span>
                  )}
                </div>
                <h1 className="question">{question.statement}</h1>
                {question.imageId && (
                  <StatementImage
                    key={question.id}
                    source={{
                      gameId: game.id,
                      playerCode: teacher ? undefined : params.code,
                    }}
                    imageId={question.imageId}
                    alt={question.imageAlt}
                  />
                )}
                {teacher && active && !game.showPartnerOption && (
                  <p className="muted">
                    {tr("Cada jugador ve solo su opción.")}
                  </p>
                )}
                {teacher && active && (
                  <button
                    type="button"
                    className="secondary"
                    aria-pressed={hideTeacherOptions}
                    onClick={() => setHideTeacherOptions((hidden) => !hidden)}
                  >
                    {hideTeacherOptions
                      ? tr("Mostrar respuestas en mi pantalla")
                      : tr("Ocultar respuestas en mi pantalla")}
                  </button>
                )}
                {teacher && active && hideTeacherOptions ? (
                  <p role="status">
                    {tr(
                      "Respuestas ocultas en esta pantalla. Hablad con vuestra pareja para decidir.",
                    )}
                  </p>
                ) : (
                  <QuestionOptions
                    leftOption={question.leftOption}
                    rightOption={question.rightOption}
                  />
                )}
                <p className="muted">
                  {state.answeredCount} / {state.teams.length}{" "}
                  {tr("equipos han respondido")}
                </p>

                {!teacher && active && team && !state.answer && (
                  <p>
                    {tr(
                      "Habla con tu pareja. Pulsa ENTER cuando estéis de acuerdo.",
                    )}
                  </p>
                )}
                {teacher && feedback}
              </section>
            )}
            {teacher && standings}
            {teacher && (
              <div className="controls">
                {["READY", "QUESTION_FINISHED", "SHOWING_RANKING"].includes(
                  game.status,
                ) &&
                  game.currentQuestionIndex < game.questionCount && (
                    <button
                      disabled={pending || !connected}
                      onClick={() => send("question:start")}
                    >
                      {game.currentQuestionIndex
                        ? tr("Siguiente pregunta")
                        : tr("Empezar primera pregunta")}
                    </button>
                  )}
                {active && (
                  <button
                    className="secondary"
                    disabled={pending || !connected}
                    onClick={() => send("question:finish")}
                  >
                    {tr("Cerrar pregunta")}
                  </button>
                )}
                {game.status !== "FINISHED" && (
                  <button
                    className="secondary"
                    role="switch"
                    aria-checked={game.rankingView === "teams"}
                    disabled={pending || !connected}
                    onClick={() =>
                      send("ranking:set-view", {
                        view: game.rankingView === "teams" ? "hidden" : "teams",
                      })
                    }
                  >
                    {tr("Ranking por equipos tras cada pregunta:")}{" "}
                    {game.rankingView === "teams"
                      ? tr("activado")
                      : tr("desactivado")}
                  </button>
                )}
                {["QUESTION_FINISHED", "SHOWING_RANKING"].includes(
                  game.status,
                ) &&
                  game.currentQuestionIndex === game.questionCount && (
                    <button
                      disabled={pending || !connected}
                      onClick={() => send("game:finish")}
                    >
                      {tr("Mostrar podio final ★")}
                    </button>
                  )}
              </div>
            )}
            {game.status === "FINISHED" && (
              <Link to={teacher ? "/teacher" : "/"}>
                {tr("Volver al inicio")}
              </Link>
            )}
          </>
        )}
      </StudentPages>
      {!teacher && active && question && team && !state.answer && (
        <button
          className="answer-button"
          disabled={!canAnswer}
          onClick={() => latest.current()}
        >
          {pending
            ? tr("Enviando…")
            : tr(
                "↵ RESPONDER COMO {0}",
                side === "LEFT" ? tr("BLANCO") : tr("NEGRO"),
              )}
        </button>
      )}
    </main>
  );
}
