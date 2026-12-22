<p align="right">
  <a href="./README.md"><img src="./docs/es.svg" width="27" alt="🇪🇸"> Español</a> ·
  <a href="./README.en.md"><img src="./docs/gb.svg" width="27" alt="🇬🇧"> English</a>
</p>

# Koje lo Kuko

An in-person programming competition for pairs. The teacher sets the pace. Players join with a code, agree on their seating positions and answer by pressing ENTER or tapping a button on mobile. The player on the left represents WHITE (BLANCO) and the player on the right represents BLACK (NEGRO).

## Getting started with Docker

1. Copy `.env.example` to `.env`. Replace each password and secret with a different random value. Use at least 32 characters for `JWT_SECRET`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (random, at least 16 characters). You can also set `ADMIN_NAME`.
2. Run `docker compose up -d --build`.
3. Open `http://localhost/teacher/login` and sign in with those credentials to access `/admin`. There is no default password.

Caddy is the only publicly exposed service. MySQL stores its data in `mysql_data`. The backend and database use the internal network. The frontend is built inside the Caddy image and served as a single-page application. The backend waits for MySQL to pass its health check and runs Sequelize migrations and seeders before starting. Deploy **a single backend instance**.

The two Sequelize seeders load 20 questions each into the public system categories `documentación-fáciles` and `documentación-difíciles`. Only administrators can edit system questions. Before upgrading, back up MySQL. The migration replaces the old topic and difficulty fields. It maps low or easy questions to the first category and all others to the second, preserving IDs and existing game snapshots. Run `npm run db:migrate` before `npm run db:seed`. Docker runs both automatically. Sequelize records completed seeders to prevent duplicates.

## Development

Use Node.js 22 or later and MySQL 8.4. Run `npm ci`, `npm run build` and `npm test`. If PowerShell restricts script execution, use `npm.cmd`.

The backend and Sequelize CLI automatically load `.env` from the repository root. For local development, point `DB_HOST` and `DB_PORT` at a development MySQL server. Production MySQL is private by default.

- Run migrations with `npm run db:migrate`.
- Load questions with `npm run db:seed`.
- Start the backend with `npm run dev -w backend` (port 3000).
- Start the frontend with `npm run dev -w frontend` (port 5173, with a proxy for REST and Socket.IO).

## Verification

- `npm run build` checks both projects with strict TypeScript and builds the frontend with Vite.
- `npm test` runs unit tests for game rules, seeders and keyboard input without a database.
- `docker compose config --quiet` validates the deployment configuration.
- Once the deployment is running, `npm run test:integration -w backend` tests four players and a teacher through Caddy against MySQL using polling only. It creates test accounts with email prefixes `integration-*` and `other-*`. Set `TEST_URL` to target another test server. Never run this during a live class.
- Run `npx playwright install chromium` followed by `npm run test:e2e` to test the teacher interface, two independent browsers, a mobile viewport, ENTER, the answer button, page reloads and the podium. Screenshots go to `test-results/`.

Integration tests cover registration, login, authorisation, five questions, seating positions, stale requests, simultaneous answers, hidden solutions and scores, timeouts, reconnection and rankings. They also cover spectator confirmation and a regression involving eight players, exceeding the MySQL connection pool size. Additional test email prefixes include `pool-*` and `browser-*`. Test the institutional network on site as well.

## Classroom use

During a question, use “Ocultar respuestas en mi pantalla” (hide answers on my screen) or “Mostrar respuestas en mi pantalla” (show answers on my screen) to control the projection. The setting applies only to the teacher’s screen and carries over to subsequent questions while that screen stays open. Answers appear for discussion when each question closes.

At game creation, “¿Los jugadores pueden ver la opción de su compañero?” asks whether players can see their partner’s option. Choose “No” to show each player only their own option, even after the question closes. Partners must discuss the other option. Both options are visible by default, including in existing games. Run `npm run db:migrate` before starting the updated version. Docker does this automatically. Teachers can still see both options, so hide them on the projector during discussion if necessary.

### Question images

When creating or editing a question, select an optional PNG, JPEG or WebP file (up to 5 MiB and 25 megapixels). Preview, replace or remove it and add alternative text that describes the image without revealing the answer. The server stores a static WebP in MySQL, up to 1920 × 1440 pixels. Teachers and players see it below the prompt. Existing games retain their original image and description.

### Question categories

Under “Gestionar preguntas”, create a private category and select it when adding a question. Under “Mis categorías”, select “Cambiar nombre”, enter the new name and select “Guardar nombre”. Questions and visibility stay the same. Existing games keep the previous name. “Publicar” lets other teachers read every question in the category and use its active questions. Only the owner can edit the category’s questions or change visibility. “Hacer privada” revokes access for future games. Existing games retain their copies.

Choose how many questions to draw from each available category. Leave unused categories at zero. The server checks availability, draws the requested number from each category without replacement and shuffles the combined set. The total must be between 1 and 20.

In “Mis categorías”, select “Eliminar categoría” and check the name and counts before confirming. Only the owner can delete a category. This permanently deletes its active and inactive questions from the bank. Existing games retain their snapshots and images. Export the category first if you need a backup.

### Exporting and importing categories

In “Gestionar preguntas”, select one of your categories or a public category and click “Exportar categoría”. The JSON contains all active and inactive questions, solutions, explanations, images and alternative text. Keep it private. Deleted questions and account identifiers are excluded.

Click “Importar categoría”, open the file and choose one of your own categories by name or enter a new private category name. Check the destination before confirming. Other teachers can see questions added to a public category. Importing appends independent copies, so importing twice duplicates the questions. Invalid files leave the bank unchanged. Each file supports up to 1,000 questions and 32 MiB.

### Teacher administration

If the backend reports `startup_failed invalid_admin_configuration`, check the server’s `.env` file. Use a valid email address for `ADMIN_EMAIL`, 16–72 characters (at most 72 UTF-8 bytes) for `ADMIN_PASSWORD` and 1–60 characters for `ADMIN_NAME`. Set the email and password together. The error identifies the invalid field without exposing its value. Run `sudo docker compose up -d --build` to recreate the container with the new settings. A restart alone leaves the environment unchanged.

After migrations, the backend creates the administrator using `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_NAME` from the local `.env`, excluded from Git and Docker builds. Repeated starts preserve passwords and existing teacher privileges. If a teacher already uses the email address, startup reports `admin_email_already_used`. Choose another address. After initial creation, you can remove both credential variables. The account remains in MySQL.

Existing teachers retain access after migration. New accounts await approval and receive no JWT until approved. In `/admin`, administrators can search and page through accounts, activate or deactivate them and confirm deletion. These actions exclude administrator accounts. The admin dashboard also links to “Administrar profesores” (manage teachers).

Deactivation revokes the teacher’s JWTs and disconnects their Socket.IO sessions. Reactivated teachers must sign in again. Deletion removes access and anonymises the name, email and password while retaining an internal reference for game history. Players in existing games remain in place. The API and logs never expose passwords.

Run `npm run test:integration` with administrator credentials set in the environment or `.env`. Tests cover approval, permissions, session revocation and deletion of a teacher with an associated game. Classroom tests use the administrator to activate their own test accounts. Run these tests only in a test environment.

### Running a game

The teacher creates a game with 1–20 questions and 10–120 seconds per question, projects the code and waits for teams. Each player can invite their neighbour by indicating where the neighbour sits. The recipient confirms their role. Either partner can rename the team in the lobby. If any players are unpaired at the start, the teacher must confirm that they will join as spectators.

The teacher starts each question manually. It closes when time runs out, all teams answer or the teacher closes it. Until then, players receive confirmation of submission while correctness and scores stay hidden. The teacher then reviews the explanation and statistics, chooses whether to show the standings and starts the next question. After the last question, the teacher shows the podium.

Individual rankings are disabled. “Ranking por equipos tras cada pregunta” (team standings after each question) starts off, stays in sync across teacher and player screens and survives reloads. Turn it on to show standings alongside each round’s results. The teacher can advance with standings hidden and still show the final podium. Teams are ordered by points, then correct answers, then lowest cumulative time for correct answers, then stable ID.

## Entity–relationship diagram (ER)

The eleven application tables follow the [Sequelize migrations](backend/migrations). Sequelize also tracks migrations in `SequelizeMeta` and seeders in `SequelizeData`.

Each relationship is labelled with its foreign key (FK), which references the parent’s primary key (PK) with `ON UPDATE CASCADE` and `ON DELETE RESTRICT`. UK marks a single-column unique key. Only fields marked `NULL` allow null values. `uint` means `INT UNSIGNED`. MySQL stores booleans as `TINYINT(1)`.

```mermaid
erDiagram
    Teacher |o..o{ Category : teacherId
    Category ||..o{ Question : categoryId
    QuestionImage |o..o{ Question : imageId
    QuestionImage |o..o{ GameQuestion : imageId
    Teacher ||..o{ Game : teacherId
    Game ||..o{ GameQuestion : gameId
    Question |o..o{ GameQuestion : questionId
    Game ||..o{ PairRequest : gameId
    Player ||..o{ PairRequest : requesterPlayerId
    Player ||..o{ PairRequest : targetPlayerId
    Game ||..o{ Player : gameId
    Game ||..o{ Team : gameId
    Player ||..o{ Team : leftPlayerId
    Player ||..o{ Team : rightPlayerId
    Game ||..o{ TeamAnswer : gameId
    GameQuestion ||..o{ TeamAnswer : gameQuestionId
    Team ||..o{ TeamAnswer : teamId
    Player ||..o{ TeamAnswer : answeredByPlayerId
    Team ||..o{ TeamMember : teamId
    Player ||..o| TeamMember : playerId

    Teacher {
        uint id PK "AUTO_INCREMENT"
        varchar(120) name
        varchar(120) email UK
        varchar(120) passwordHash
        enum role "teacher, admin | DEFAULT teacher"
        tinyint(1) isActive "DEFAULT 0"
        uint sessionVersion "DEFAULT 0"
        datetime(3) deletedAt "NULL"
    }
    Game {
        uint id PK "AUTO_INCREMENT"
        uint teacherId FK
        varchar(120) code UK
        enum status "LOBBY, READY, QUESTION_ACTIVE, QUESTION_FINISHED, SHOWING_RANKING, FINISHED | DEFAULT LOBBY"
        uint questionCount
        uint questionDurationSeconds
        int currentQuestionIndex "DEFAULT 0"
        datetime(3) questionStartedAt "NULL"
        datetime(3) questionExpiresAt "NULL"
        datetime(3) startedAt "NULL"
        datetime(3) finishedAt "NULL"
        varchar(255) rankingView "NULL | DEFAULT hidden"
        tinyint(1) showPartnerOption "DEFAULT 1"
    }
    Player {
        uint id PK "AUTO_INCREMENT"
        uint gameId FK
        varchar(120) name
        varchar(120) avatar
        varchar(120) sessionTokenHash UK
    }
    PairRequest {
        uint id PK "AUTO_INCREMENT"
        uint gameId FK
        uint requesterPlayerId FK
        uint targetPlayerId FK
        enum targetRelativePosition "LEFT, RIGHT"
        varchar(255) requestStatus "DEFAULT PENDING"
    }
    Team {
        uint id PK "AUTO_INCREMENT"
        uint gameId FK
        varchar(120) name
        uint leftPlayerId FK
        uint rightPlayerId FK
    }
    TeamMember {
        uint id PK "AUTO_INCREMENT"
        uint teamId FK
        uint playerId FK, UK
        enum side "LEFT, RIGHT"
    }
    Category {
        uint id PK "AUTO_INCREMENT"
        uint teacherId FK "NULL"
        varchar(120) name
        tinyint(1) isPublic "DEFAULT 0"
    }
    QuestionImage {
        uint id PK "AUTO_INCREMENT"
        mediumblob content
    }
    Question {
        uint id PK "AUTO_INCREMENT"
        text statement
        varchar(120) leftOption
        varchar(120) rightOption
        enum correctOption "LEFT, RIGHT"
        text explanation
        datetime(3) deletedAt "NULL"
        uint version "DEFAULT 0"
        tinyint(1) isActive "DEFAULT 1"
        uint categoryId FK
        uint imageId FK "NULL"
        varchar(240) imageAlt "NULL"
    }
    GameQuestion {
        uint id PK "AUTO_INCREMENT"
        uint gameId FK
        uint questionId FK "NULL"
        uint position
        json questionSnapshot
        uint imageId FK "NULL"
    }
    TeamAnswer {
        uint id PK "AUTO_INCREMENT"
        uint gameId FK
        uint gameQuestionId FK
        uint teamId FK
        uint answeredByPlayerId FK
        enum selectedOption "LEFT, RIGHT"
        tinyint(1) isCorrect
        uint responseTimeMs
        uint scoreAwarded
        datetime(3) answeredAt
    }
    SequelizeMeta {
        varchar(255) name PK, UK
    }
    SequelizeData {
        varchar(255) name PK, UK
    }
```

### Composite unique constraints

- **Category** — `UNIQUE(teacherId, name)` prevents duplicate names per teacher. System categories have a null `teacherId`.
- **TeamMember** — `UNIQUE(teamId, side)` allows one player per side. `playerId` is also unique across teams.
- **GameQuestion** — `UNIQUE(gameId, position)` and `UNIQUE(gameId, questionId)` prevent repeated positions and questions within a game. `questionSnapshot` preserves the question, including the category name. When the source category is deleted, the server sets `questionId` to `NULL` before deleting the original questions.
- **TeamAnswer** — `UNIQUE(teamId, gameQuestionId)` allows at most one answer per team per round.

The diagram shows MySQL cardinalities. Neither `Team.leftPlayerId` nor `Team.rightPlayerId` is unique. MySQL allows zero to two `TeamMember` rows per team. The backend creates both members and assigns their sides when a pair forms.

## Sessions and consistency

Teacher JWTs last eight hours. Passwords are hashed with bcrypt. Each player receives a random 256-bit token stored in localStorage under the game code. The database stores only its SHA-256 hash. Reloading in the same browser preserves the player’s identity. Use separate browser profiles or browsers to simulate multiple players. The token grants access to the player’s own game results only.

Each change locks the Game row in a transaction so MySQL orders pairing, start, close and answer operations. `TeamMember.playerId UNIQUE` prevents membership in multiple teams. `(teamId, side) UNIQUE` prevents duplicate roles. `TeamAnswer(teamId, gameQuestionId) UNIQUE` enforces one answer even across processes. The server calculates scores. The client sends the displayed question ID so the server can reject delayed ENTER presses from a previous round.

Stored timestamps take precedence over the visual countdown. A monitor checks active questions every 250 ms without writing timer ticks and handles expired questions after a restart. Whenever a question expires, including during an HTTP request, the server notifies the game’s sockets after the transaction commits. The server sends updates in sequence for each game to keep snapshots in order. Authorisation checks reuse the transaction’s connection. Reconnecting clients authenticate again and receive a snapshot. Presence reflects current connections. Player identity is independent of `socket.id`.

## IsardVDI and diagnostics

REST and Socket.IO share the same origin. Connections start with polling and may upgrade to WebSocket. Append `?polling` to the teacher or player URL to disable upgrades. The teacher’s screen shows the active transport. Check `/api/health` and play a full game through the bastion with polling alone.

Caddy serves HTTP on port 80 and HTTPS on port 443. To enable HTTPS on Isard, add these settings to the desktop’s `.env` file, replacing the example domain with your own.

```env
PUBLIC_PORT=80
PUBLIC_HTTPS_PORT=443
SITE_ADDRESS=https://06b9df32-b4e5-4267-8573.74ddeeee70b1.sites.escritorios.ieselrincon.es
```

Run `docker compose up -d --build`. In the desktop’s bastion settings, forward HTTP to port 80 and HTTPS to port 443. Keep Proxy Protocol v2 disabled for this Caddy configuration.

Caddy automatically requests and renews a public certificate. The `caddy_data` and `caddy_config` volumes persist across restarts. HTTP continues to serve the application without a forced redirect. The domain must resolve to the bastion, which must forward ACME challenges to the desktop. Caddy needs outbound internet access. Check certificate issuance with `docker compose logs --tail=100 caddy` and access with `curl -I https://YOUR_DOMAIN`. Keep certificate verification enabled.

For development, `SITE_ADDRESS=http://localhost` uses HTTP without requesting a public certificate. Update the domain if recreating the desktop changes its bastion address.

The [Isard bastion guide](https://isard.gitlab.io/isardvdi-docs/user/bastion/) describes HTTP and HTTPS forwarding. Installations that terminate TLS at an upstream proxy can keep `SITE_ADDRESS=http://localhost` and forward HTTP to port 80.

Horizontal scaling requires a shared adapter and session affinity compatible with polling. Logs exclude tokens, passwords and answers.
