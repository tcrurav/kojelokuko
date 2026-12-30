import { tr } from "../i18n";
import { useEffect, useState } from "react";

interface Props {
  imageId: number;
  alt?: string | null;
  source: { questionId: number } | { gameId: number; playerCode?: string };
}
export function StatementImage({ imageId, alt, source }: Props) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const path =
    "gameId" in source
      ? "games/" + source.gameId
      : "questions/" + source.questionId;
  const code = "playerCode" in source ? source.playerCode : undefined;
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";
    setUrl("");
    setFailed(false);
    async function load() {
      const token = code
        ? JSON.parse(localStorage.getItem("player:" + code) || "{}").token
        : localStorage.getItem("teacherToken");
      const response = await fetch("/api/" + path + "/images/" + imageId, {
        signal: controller.signal,
        headers: {
          Authorization: "Bearer " + token,
          "x-session-kind": code ? "player" : "teacher",
        },
      });
      if (!response.ok) throw new Error("Image unavailable");
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }
    void load().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId, path, code]);
  if (failed)
    return (
      <p role="status">
        {tr("No se pudo cargar la imagen.")} {alt}
      </p>
    );
  return url ? (
    <img
      className="statement-image"
      src={url}
      alt={alt || tr("Imagen del enunciado")}
      onError={() => setFailed(true)}
    />
  ) : (
    <p className="muted">{tr("Cargando imagen…")}</p>
  );
}
