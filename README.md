<p align="right">
  <a href="./README.md"><img src="./docs/es.svg" width="27" alt="🇪🇸"> Español</a> ·
  <a href="./README.en.md"><img src="./docs/gb.svg" width="27" alt="🇬🇧"> English</a>
</p>

# Koje lo Kuko

Competición presencial de programación por parejas. Un profesor dirige el ritmo; los jugadores entran con un código, acuerdan su posición física y responden con ENTER o un botón móvil. Izquierda = BLANCO; derecha = NEGRO.

## Arranque con Docker

1. Copia `.env.example` a `.env` y cambia las contraseñas/secretos por valores aleatorios distintos. `JWT_SECRET` necesita al menos 32 caracteres. Configura `ADMIN_EMAIL`, `ADMIN_PASSWORD` (aleatoria, al menos 16 caracteres) y opcionalmente `ADMIN_NAME`.
2. Ejecuta `docker compose up -d --build`.
3. Abre `http://localhost/teacher/login` con las credenciales configuradas: el administrador accede a `/admin`. No hay contraseña predeterminada.

Caddy es el único servicio publicado. MySQL conserva sus datos en `mysql_data`; backend y DB solo están en la red interna. El frontend se compila dentro de la imagen de Caddy y se sirve como SPA. El backend espera el healthcheck MySQL y ejecuta migraciones y seeders Sequelize antes de arrancar. Se despliega **una sola instancia backend**.

Los dos seeders de Sequelize cargan 20 preguntas cada uno en las categorías públicas del sistema `documentación-fáciles` y `documentación-difíciles`. Solo los administradores pueden modificar las preguntas del sistema. Antes de actualizar, haz una copia de MySQL. La migración sustituye los campos de tema y dificultad, asigna las preguntas de nivel bajo o fácil a la primera categoría y el resto a la segunda. Conserva los identificadores y las copias de las partidas existentes. Ejecuta `npm run db:migrate` antes de `npm run db:seed`. Docker ejecuta ambos al arrancar. Sequelize registra los seeders ejecutados para evitar duplicados.

## Desarrollo

Node.js 22 o posterior y MySQL 8.4. `npm ci`, `npm run build`, `npm test`. En PowerShell con ejecución de scripts restringida, utiliza `npm.cmd`.

El backend y Sequelize CLI cargan `.env` desde la raíz automáticamente. Para desarrollo local, usa un MySQL de desarrollo accesible mediante `DB_HOST`/`DB_PORT`. No se publica el MySQL de producción por defecto.

- Migraciones: `npm run db:migrate`.
- Preguntas: `npm run db:seed`.
- Backend: `npm run dev -w backend` (puerto 3000).
- Frontend: `npm run dev -w frontend` (puerto 5173, proxy REST y Socket.IO).

## Verificación

- Tras ejecutar `npm run build`, la prueba `npx playwright test student-layout` comprueba la vista del alumno en Chromium con una clase simulada y Socket.IO por polling. No requiere MySQL.

- `npm run build`: TypeScript estricto backend/frontend y build Vite.
- `npm test`: pruebas unitarias de reglas, seeder y teclado, sin requerir DB.
- `docker compose config --quiet`: validación de infraestructura.
- Con el despliegue arrancado: `npm run test:integration -w backend`. Prueba contra MySQL real a través de Caddy con cuatro jugadores y profesor usando exclusivamente polling; crea datos de prueba identificados por emails `integration-*`/`other-*`. Usa `TEST_URL` para otro servidor de pruebas. No ejecutar sobre una clase en curso.
- `npx playwright install chromium` y `npm run test:e2e`: prueba de interfaz con profesor, dos navegadores independientes, viewport móvil, ENTER, botón de respuesta, recarga y podio. Guarda capturas en `test-results/`.

La prueba de integración cubre registro/login, autorización, cinco preguntas, orientación, solicitudes obsoletas, respuestas simultáneas, ocultación de soluciones/puntos, timeout, reconexión y rankings. Incluye una regresión con ocho jugadores, superior al tamaño del pool MySQL, y confirmación de espectadores. Los emails de prueba también usan los prefijos `pool-*` y `browser-*`. No sustituye una prueba presencial de red institucional.

## Uso en el aula

En la vista del alumno, el tiempo y el botón de respuesta permanecen visibles mientras se puede contestar. Si el contenido supera la altura disponible, usa **Anterior** y **Siguiente** para recorrerlo. Puedes pulsar la imagen para ampliarla y cerrar la ampliación con el botón o con Escape. Si hay varias personas libres, elige a tu pareja en la lista antes de indicar su posición.


Durante una pregunta activa, el profesor dispone de «Ocultar respuestas en mi pantalla» / «Mostrar respuestas en mi pantalla» para controlar la proyección. Se mantiene su elección para las siguientes preguntas mientras permanezca en la pantalla; al cerrar cada pregunta se muestran las respuestas para comentarlas. Este control solo afecta a la pantalla del profesor.

La creación permite elegir «¿Los jugadores pueden ver la opción de su compañero?». Con «No», cada jugador ve solo su opción mientras la pregunta está activa y debe hablar con su pareja para conocer la otra. Al cerrar la pregunta cada jugador sigue viendo solo su opción. Por defecto se ven las dos, también en partidas existentes. Aplica `npm run db:migrate` antes de arrancar la versión actualizada (Docker lo hace al iniciar). El profesor sigue viendo ambos textos: evita proyectarlos durante el debate si quieres mantenerlos ocultos.

### Imágenes en los enunciados

Al crear o editar una pregunta puedes adjuntar un PNG, JPEG o WebP de hasta 5 MiB y 25 megapíxeles. Revisa la vista previa, sustituye o quita la imagen y añade un texto alternativo que la describa sin revelar la respuesta. El servidor guarda en MySQL una imagen WebP estática de hasta 1920 × 1440 píxeles. El profesor y los jugadores la ven bajo el enunciado. Las partidas ya creadas conservan la imagen y la descripción originales.

### Categorías de preguntas

Las opciones distinguen mayúsculas y minúsculas (`True` y `true` son válidas). Se ignoran los espacios al principio y al final de cada opción.

En «Gestionar preguntas», crea una categoría privada y selecciónala al añadir una pregunta. En «Mis categorías», pulsa «Cambiar nombre», escribe el nuevo nombre y pulsa «Guardar nombre». Se conservan las preguntas y la visibilidad. Las partidas ya creadas mantienen el nombre anterior. «Publicar» permite a otros profesores consultar todas sus preguntas y usar las activas. Solo el propietario puede editar las preguntas de su categoría o cambiar la visibilidad. «Hacer privada» retira el acceso para futuras partidas. Las ya creadas conservan sus copias.

Elige cuántas preguntas quieres de cada categoría disponible. Deja en cero las que no quieras incluir. El servidor comprueba la disponibilidad, sortea el cupo de cada categoría sin repetir preguntas y mezcla el conjunto. El total debe estar entre 1 y 20.

En «Mis categorías», pulsa «Eliminar categoría» y revisa el nombre y el recuento antes de confirmar. Solo el propietario puede eliminarla. Se borran definitivamente del banco todas sus preguntas activas e inactivas. Las partidas ya creadas conservan sus copias e imágenes. Si necesitas una copia de seguridad, exporta la categoría antes de eliminarla.

### Exportar e importar categorías

En «Gestionar preguntas», elige una categoría propia o pública y pulsa «Exportar categoría». El JSON contiene todas las preguntas activas e inactivas, soluciones, explicaciones, imágenes y textos alternativos. Guárdalo en privado. Se excluyen las preguntas eliminadas y los identificadores de cuentas.

Pulsa «Importar categoría», abre el archivo y elige por nombre una categoría propia o escribe el nombre de una nueva categoría privada. Revisa el destino antes de confirmar. Si es público, otros profesores podrán ver las preguntas añadidas. La importación añade copias independientes y conserva las preguntas existentes. Repetirla genera duplicados. Si el archivo es inválido, el banco queda intacto. Cada archivo admite hasta 1000 preguntas y 32 MiB.

### Administración de profesores

Si el backend muestra `startup_failed invalid_admin_configuration`, revisa en el `.env` del servidor que `ADMIN_EMAIL` sea un email válido, `ADMIN_PASSWORD` tenga entre 16 y 72 caracteres (máximo 72 bytes UTF-8) y `ADMIN_NAME` tenga entre 1 y 60 caracteres. Deben configurarse email y contraseña juntos. El mensaje identifica el campo incorrecto sin revelar su valor. Después ejecuta `sudo docker compose up -d --build` para recrear el contenedor con la configuración nueva; un simple reinicio no actualiza sus variables de entorno.

El administrador se crea al arrancar el backend, después de las migraciones, con las variables `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_NAME` del `.env` local (excluido de Git y Docker build). El arranque es idempotente: no cambia contraseñas ni eleva una cuenta de profesor existente. Si el email ya pertenece a un profesor, el arranque informa de `admin_email_already_used` y debe elegirse otro email. Después de la primera creación pueden retirarse ambas variables de credenciales; la cuenta permanece en MySQL.

Los profesores existentes conservan acceso tras la migración; los nuevos registros quedan pendientes de aprobación y no reciben JWT. En `/admin` se pueden buscar y paginar cuentas, activar, desactivar y confirmar su borrado. Las cuentas administrativas están protegidas frente a estas acciones. El enlace «Administrar profesores» también aparece en el dashboard del administrador.

Desactivar revoca los JWT y desconecta las sesiones Socket.IO del profesor. Reactivar requiere un nuevo login. Borrar elimina el acceso y anonimiza nombre, email y contraseña; conserva una referencia interna para el historial de partidas. Los alumnos de partidas existentes no se eliminan. Las contraseñas nunca se devuelven por API ni se imprimen en logs.

Las pruebas de integración requieren las credenciales del administrador en el entorno o `.env`: `npm run test:integration`. Incluyen aprobación, permisos, revocación de sesiones y borrado con una partida asociada. Las pruebas de aula activan sus propias cuentas de prueba con ese administrador. Ejecutarlas únicamente en un entorno de pruebas.

### Desarrollo de la partida

El profesor crea una partida (1–20 preguntas y 10–120 segundos), proyecta el código y espera equipos. Cada jugador invita a la persona de al lado indicando su posición; el destinatario confirma su rol. Ambos pueden cambiar el nombre del equipo en el lobby. Al iniciar con jugadores sin pareja se pide confirmación y pasan a espectadores.

Al crear una partida, el profesor puede elegir «Con bonus de tiempo» (por defecto) o «Sin bonus de tiempo». Cada acierto suma 1000 puntos y el bonus añade hasta 500 según el tiempo restante. Los fallos y las preguntas sin responder valen 0. El límite de tiempo y los desempates se mantienen en ambos modos.

El profesor inicia cada pregunta manualmente. La pregunta cierra al agotarse el tiempo, al responder todos los equipos o mediante el control del profesor. Hasta ese momento se confirma recepción, pero no se revela corrección ni puntuación. Después se muestran explicación y estadísticas, se elige clasificación y se inicia la siguiente. Tras la última, el profesor muestra el podio.

La clasificación individual está desactivada. El interruptor «Ranking por equipos tras cada pregunta» comienza apagado y se sincroniza entre profesor y alumnos. Su valor se conserva al recargar. Al activarlo, el ranking aparece junto a los resultados tras cada pregunta. Se puede avanzar con el ranking oculto; el podio final sigue disponible. Desempates: puntos, aciertos, menor tiempo correcto acumulado e ID estable.

## Diagrama entidad-relación (E/R)

Las once tablas de la aplicación siguen las [migraciones de Sequelize](backend/migrations). Sequelize también registra las migraciones en `SequelizeMeta` y los seeders en `SequelizeData`.

Cada relación lleva el nombre de la clave foránea (FK), que referencia la clave primaria (PK) de la tabla de origen con `ON UPDATE CASCADE` y `ON DELETE RESTRICT`. UK indica una clave única de una columna. Solo los campos marcados con `NULL` admiten valores nulos. `uint` equivale a `INT UNSIGNED`. MySQL almacena los booleanos como `TINYINT(1)`.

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
        tinyint(1) speedBonusEnabled "DEFAULT 1"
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

### Restricciones de unicidad compuestas

- **Category** — `UNIQUE(teacherId, name)` evita nombres repetidos para un mismo profesor. Las categorías del sistema tienen `teacherId` nulo.
- **TeamMember** — `UNIQUE(teamId, side)` permite un jugador por lado. Además, `playerId` es único entre todos los equipos.
- **GameQuestion** — `UNIQUE(gameId, position)` y `UNIQUE(gameId, questionId)` evitan repetir posiciones y preguntas en una partida. `questionSnapshot` conserva la pregunta, incluido el nombre de la categoría. Al eliminar la categoría, el servidor pone `questionId` a `NULL` antes de borrar las preguntas originales.
- **TeamAnswer** — `UNIQUE(teamId, gameQuestionId)` permite como máximo una respuesta por equipo y ronda.

El diagrama representa las cardinalidades de MySQL. Ni `Team.leftPlayerId` ni `Team.rightPlayerId` son únicos. MySQL admite de cero a dos filas de `TeamMember` por equipo. El backend crea los dos miembros y asigna sus lados al formar la pareja.

## Sesiones y consistencia

JWT de profesor de 8 horas; contraseñas bcrypt. Token aleatorio de jugador de 256 bits guardado en localStorage por código de partida; DB almacena únicamente SHA-256. Conserva identidad al recargar en el mismo navegador. Para simular varios jugadores usa perfiles/navegadores distintos. El token permite recuperar el resultado de su partida; no concede acceso a otras partidas.

Las mutaciones bloquean la fila Game en una transacción: formación de parejas, inicio/cierre y respuestas se ordenan en MySQL. `TeamMember.playerId UNIQUE` impide pertenecer a dos equipos y `(teamId, side) UNIQUE` impide repetir rol. `TeamAnswer(teamId, gameQuestionId) UNIQUE` garantiza una respuesta incluso entre procesos. Los puntos se derivan en servidor. El cliente envía el ID de la pregunta visible para rechazar ENTER retrasados de otra ronda.

Los timestamps persistidos mandan sobre el contador visual. Un monitor de 250 ms consulta preguntas activas sin escribir ticks y recupera expiraciones tras reiniciar. Cualquier cierre por expiración, también durante una consulta HTTP, notifica a los sockets de la partida después del commit. Las publicaciones se serializan por partida para evitar snapshots fuera de orden. Las comprobaciones de autorización reutilizan la conexión de su transacción. Las reconexiones vuelven a autenticar y reciben un snapshot. La presencia se deriva de las conexiones actuales, sin usar `socket.id` como identidad.

## IsardVDI y diagnóstico

REST y Socket.IO usan el mismo origen. Polling inicia la conexión y WebSocket es opcional. Añade `?polling` a la URL de profesor/jugador para desactivar el upgrade. El profesor muestra el transporte efectivo. Comprueba `/api/health` y completa una partida a través del bastión aunque nunca aparezca WebSocket.

Caddy publica HTTP en el puerto 80 y HTTPS en el 443. Para habilitar HTTPS en Isard, configura en el `.env` del escritorio:

```env
PUBLIC_PORT=80
PUBLIC_HTTPS_PORT=443
SITE_ADDRESS=https://06b9df32-b4e5-4267-8573.74ddeeee70b1.sites.escritorios.ieselrincon.es
```

Ejecuta `docker compose up -d --build`. En la configuración del bastión del escritorio, el puerto HTTP debe apuntar al 80 y el HTTPS al 443. Mantén Proxy Protocol v2 desactivado con esta configuración de Caddy.

Caddy solicita y renueva un certificado público automáticamente. Los volúmenes `caddy_data` y `caddy_config` conservan sus datos entre reinicios. HTTP sigue sirviendo la aplicación: no se fuerza una redirección. El dominio debe resolver al bastión y este debe reenviar las validaciones ACME al escritorio; Caddy necesita salida a Internet. Comprueba la emisión con `docker compose logs --tail=100 caddy` y el acceso con `curl -I https://TU_DOMINIO` (sin omitir la validación del certificado).

En desarrollo, `SITE_ADDRESS=http://localhost` mantiene HTTP sin solicitar un certificado público. Cambia el dominio si recreas el escritorio y cambia su dirección del bastión.

Este comportamiento de reenvío HTTP/HTTPS está documentado en la [guía del bastión de Isard](https://isard.gitlab.io/isardvdi-docs/user/bastion/). Si otra instalación termina TLS en un proxy anterior, puede mantener `SITE_ADDRESS=http://localhost` y reenviar HTTP al puerto 80.

No escalar backend horizontalmente sin adapter compartido y afinidad compatible con polling. Los logs no incluyen tokens, contraseñas ni respuestas.

## Idioma de la interfaz

La aplicación usa el primer idioma compatible de las preferencias del navegador (español o inglés). Si no hay coincidencias, usa español. El selector de la cabecera guarda la elección en este navegador para las siguientes visitas. Cada participante puede cambiar de idioma durante la partida. Los nombres, las categorías y el contenido de las preguntas se muestran en su idioma original.
