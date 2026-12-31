import { test, expect } from "@playwright/test";
import express from "express";
import { createServer } from "node:http";
import { once } from "node:events";
import { Server } from "socket.io";
import type { State } from "../frontend/src/types";

// Serve the production bundle with a local classroom, without writing to MySQL.
test("Students can play and read every page without scrolling", async ({
  page,
}) => {
  const app = express();
  app.get("/api/join/:code", (_, res) => res.json({ code: "ABC123" }));
  app.get("/api/games/1/images/1", (_, res) =>
    res.sendFile("frontend/src/assets/images/Logo_Kojelo_Kuko_web.webp", {
      root: process.cwd(),
    }),
  );
  app.use(express.static("frontend/dist"));
  app.get("*", (_, res) =>
    res.sendFile("frontend/dist/index.html", { root: process.cwd() }),
  );
  const server = createServer(app);
  const io = new Server(server);
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("Missing address");
    const base = "http://127.0.0.1:" + address.port;
    const players = Array.from({ length: 36 }, (_, index) => ({
      id: index + 1,
      avatar: "🤖",
      name: "Alumno " + (index + 1),
      connected: true,
    }));
    const teams = Array.from({ length: 18 }, (_, index) => ({
      id: index + 1,
      name: "Equipo " + (index + 1),
      leftPlayerId: index * 2 + 1,
      rightPlayerId: index * 2 + 2,
    }));
    const state: State = {
      game: {
        id: 1,
        code: "ABC123",
        status: "LOBBY",
        questionCount: 3,
        questionDurationSeconds: 60,
        currentQuestionIndex: 1,
        questionExpiresAt: new Date(Date.now() + 60000).toISOString(),
        rankingView: "hidden",
        showPartnerOption: true,
        speedBonusEnabled: true,
      },
      serverNow: Date.now(),
      me: { kind: "player", id: 1 },
      players,
      teams: [],
      requests: [],
      question: null,
      answer: null,
      answeredCount: 0,
      teamRanking: [],
    };
    let submissions = 0;
    io.on("connection", (socket) => {
      socket.emit("game:state", state);
      socket.on("answer:submit", (_, ack) => {
        submissions++;
        ack({});
      });
    });
    const check = async () => {
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollHeight - innerHeight,
          ),
        )
        .toBeLessThanOrEqual(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
      ).toBeLessThanOrEqual(0);
    };
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(base);
    await expect(page.locator('a[href="/join"]')).toBeInViewport({ ratio: 1 });
    await page.locator('a[href="/join"]').click();
    await page.locator(".code-input").fill("ABC123");
    await page.locator("form button").click();
    await expect(page.locator(".avatars button")).toHaveCount(12);
    await check();
    await expect(page.locator("form button").last()).toBeInViewport({
      ratio: 1,
    });
    await page.evaluate(() =>
      localStorage.setItem(
        "player:ABC123",
        JSON.stringify({ token: "demo", gameId: 1 }),
      ),
    );
    await page.goto(base + "/play/ABC123?polling");
    await expect(page.locator(".request select")).toBeVisible();
    await check();
    await expect(page.locator(".request button").last()).toBeInViewport({
      ratio: 1,
    });
    state.teams = teams;
    io.emit("game:state", state);
    await expect(page.locator("form input")).toBeInViewport();
    await check();
    state.game.status = "QUESTION_ACTIVE";
    state.question = {
      id: 1,
      statement: "¿Qué mejora la legibilidad del código?",
      category: "Programación",
      leftOption: "Elegir nombres descriptivos.",
      rightOption: "Acortar todos los nombres.",
      imageId: 1,
      imageAlt: "Logo",
    };
    io.emit("game:state", state);
    await expect(page.locator(".statement-image")).toBeVisible();
    for (const [width, height] of [
      [1366, 768],
      [390, 844],
      [360, 640],
      [640, 360],
    ]) {
      await page.setViewportSize({ width, height });
      await check();
      await expect(page.locator(".answer-button")).toBeInViewport({ ratio: 1 });
      await expect(page.locator(".timer")).toBeInViewport({ ratio: 1 });
      await expect(page.locator(".question")).toBeInViewport();
      if (height >= 640)
        await expect(page.locator(".black.option")).toBeInViewport({
          ratio: 1,
        });
    }
    await page.setViewportSize({ width: 360, height: 640 });
    await page.locator(".image-preview").click();
    await expect(page.locator(".image-dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".image-dialog")).toBeHidden();
    state.question.statement = "¿Qué alternativa elegirías? ".repeat(30);
    state.question.rightOption = "Última opción";
    io.emit("game:state", state);
    await expect(page.locator(".student-nav")).toBeVisible();
    const next = page.locator(".student-nav button").last();
    for (let i = 0; i < 15 && (await next.isEnabled()); i++) await next.click();
    await expect(page.locator(".black.option")).toBeInViewport();
    await check();
    await page.keyboard.press("Enter");
    await expect.poll(() => submissions).toBe(1);
    state.answer = { selectedOption: "LEFT", answeredByPlayerId: 1 };
    io.emit("game:state", state);
    await expect(page.locator(".answer-button")).toHaveCount(0);
    state.answer = null;
    state.game.currentQuestionIndex = 2;
    state.question.id = 2;
    state.question.rightOption = null;
    io.emit("game:state", state);
    await expect(page.locator(".option")).toHaveCount(1);
    await page.locator(".answer-button").click();
    await expect.poll(() => submissions).toBe(2);
    state.game.status = "QUESTION_FINISHED";
    state.question.correctOption = "LEFT";
    state.question.explanation = "Una explicación larga. ".repeat(40);
    io.emit("game:state", state);
    await expect(page.locator(".feedback h2")).toBeInViewport();
    await check();
    state.game.status = "FINISHED";
    state.teamRanking = teams.map((t) => ({
      ...t,
      points: 10,
      correct: 1,
      attempts: 2,
      comment: "Buen trabajo",
    }));
    io.emit("game:state", state);
    await expect(page.locator(".podium")).toBeInViewport();
    await check();
    for (let i = 0; i < 20 && (await next.isEnabled()); i++) await next.click();
    await expect(page.getByText("Volver al inicio")).toBeInViewport();
  } finally {
    io.close();
  }
});
