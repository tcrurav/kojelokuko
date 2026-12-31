import { createServer } from "node:http";
import { Server } from "socket.io";
import { app } from "./app";
import { db } from "./db";
import { Game } from "./features/games/games.models";
import { ensureAdministrator } from "./features/administration/administration.service";
import { registerGameSockets } from "./features/games/games.socket";
import { expire } from "./features/games/games.service";

const http = createServer(app);
const io = new Server(http, {
  transports: ["polling", "websocket"],
  maxHttpBufferSize: 16384,
});
registerGameSockets(io);
let checking = false;
const timer = setInterval(() => {
  if (checking) return;
  checking = true;
  void (async () => {
    const games = await Game.findAll({ where: { status: "QUESTION_ACTIVE" } });
    for (const game of games) await expire(game.id);
  })()
    .catch(() => console.error("expiry_check_failed"))
    .finally(() => {
      checking = false;
    });
}, 250);
async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
    throw new Error("Set JWT_SECRET (32+ characters)");
  await db.authenticate();
  await ensureAdministrator();
  http.listen(Number(process.env.PORT || 3000), () =>
    console.info("server_ready"),
  );
}
void start().catch((error) => {
  console.error("startup_failed", error.message);
  clearInterval(timer);
  process.exitCode = 1;
});
process.on("SIGTERM", () => {
  clearInterval(timer);
  io.close();
  http.close(() => {
    void db.close();
  });
});
