import { tr } from "../i18n";
import { Link } from "react-router-dom";
const logoUrl = new URL(
  "../assets/images/Logo_Kojelo_Kuko_web.webp",
  import.meta.url,
).href;
export default function Home() {
  return (
    <main className="hero">
      <div className="hero-intro">
        <div className="hero-copy">
          <span className="eyebrow">{tr("DOS MENTES. UNA RESPUESTA.")}</span>
          <h1>
            {tr("Piensa.")}
            <br />
            {tr("Debate.")}
            <br />
            <em>{tr("¡Dale al ENTER!")}</em>
          </h1>
          <p>
            {tr("El juego de preguntas que se juega en pareja")}
            <br />
            {tr(
              "Una persona a la izquierda. Otra a la derecha. ¿se ponen de acuerdo?",
            )}
          </p>
        </div>
        <img
          className="hero-logo"
          src={logoUrl}
          alt={tr("Koje lo Kuko, la mascota del juego")}
          width={1280}
          height={1280}
          decoding="async"
        />
      </div>
      <div className="choices">
        <Link className="card home-card" to="/teacher">
          <h2>{tr("Soy profesor")}</h2>
          <p>{tr("Prepara el reto y dirige la clase")}</p>
        </Link>
        <Link className="card home-card lime" to="/join">
          <h2>{tr("Soy alumno")}</h2>
          <p>{tr("Entra con tu código y busca pareja")}</p>
        </Link>
      </div>
      <p className="muted role-guide">
        <span className="role-side">
          <span aria-hidden="true">⚪</span>{" "}
          <span>{tr("BLANCO")}</span>
          <span className="role-separator"> / </span>
          <span>{tr("IZQUIERDA")}</span>
        </span>
        <span className="role-separator">   +   </span>
        <span className="role-side">
          <span aria-hidden="true">⚫</span>{" "}
          <span>{tr("NEGRO")}</span>
          <span className="role-separator"> / </span>
          <span>{tr("DERECHA")}</span>
        </span>
      </p>
    </main>
  );
}
