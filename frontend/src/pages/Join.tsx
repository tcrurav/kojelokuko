import { StudentPages } from "../components/StudentPages";

import { tr } from "../i18n";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { ErrorBox } from "../components/ErrorBox";
const avatars = [
  "🤖",
  "🥷",
  "🚀",
  "🦖",
  "👽",
  "🐙",
  "🐱",
  "💻",
  "🧙",
  "🧪",
  "🛡️",
  "👻",
];
export default function Join() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [valid, setValid] = useState(false);
  const [avatar, setAvatar] = useState(avatars[0]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="narrow student join">
      <StudentPages resetKey={String(valid)}>
        <span className="eyebrow">{tr("EL RETO TE ESPERA")}</span>
        <h1>{valid ? tr("¿Quién juega?") : tr("Entra en la partida")}</h1>
        <form
          className="card"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            setBusy(true);
            const form = new FormData(e.currentTarget);
            try {
              if (!valid) {
                await api("/join/" + code);
                setValid(true);
              } else {
                const session = await api<{
                  token: string;
                  gameId: number;
                  code: string;
                }>("/join", { code, name: form.get("name"), avatar });
                localStorage.setItem("player:" + code, JSON.stringify(session));
                navigate("/play/" + code);
              }
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {!valid ? (
            <label>
              {tr("Código de 6 caracteres")}
              <input
                className="code-input"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().trim())}
                minLength={6}
                maxLength={6}
                required
                autoComplete="off"
              />
            </label>
          ) : (
            <>
              <p>
                {tr("Partida")} <strong>{code}</strong>
              </p>
              <label>
                {tr("Tu nombre")}
                <input
                  name="name"
                  required
                  maxLength={40}
                  autoComplete="nickname"
                />
              </label>
              <fieldset>
                <legend>{tr("Elige tu avatar")}</legend>
                <div className="avatars">
                  {avatars.map((a) => (
                    <button
                      type="button"
                      key={a}
                      aria-label={"Avatar " + a}
                      aria-pressed={avatar === a}
                      className={avatar === a ? "selected" : "secondary"}
                      onClick={() => setAvatar(a)}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          <ErrorBox message={error} />
          <button disabled={busy}>
            {busy
              ? tr("Conectando…")
              : valid
                ? tr("¡Dentro!")
                : tr("Comprobar código")}
          </button>
        </form>
      </StudentPages>
    </main>
  );
}
