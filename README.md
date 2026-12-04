# Plataforma de Eventos e Inscripciones

API REST para una **Plataforma de Eventos e Inscripciones**, con registro seguro, autenticación JWT mediante cookie HttpOnly y estrategias centralizadas de Passport.js. El contrato externo de las rutas de sesión es el mismo que en la pre-entrega 3; lo que cambia es la organización interna.

## Temática

Gestión de eventos e inscripciones. En esta etapa el foco es centralizar registro, login y usuario actual con Passport; la persistencia de eventos y las inscripciones siguen en preparación.

## Tecnologías

- Node.js
- Express
- MongoDB / Mongoose
- Passport.js + passport-local
- bcrypt
- jsonwebtoken
- cookie-parser
- dotenv
- Helmet
- ECMAScript Modules (ESM)

## Instalación

```bash
git clone https://github.com/Arierutemplar/entregaJS.git
cd entregaJS
npm install
```

## Configuración de variables de entorno

```bash
cp .env.example .env
```

Completar `.env` con:

```env
PORT=8080
MONGO_URL=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/<base_de_datos>?retryWrites=true&w=majority
JWT_SECRET=<clave-larga-y-aleatoria>
JWT_EXPIRES_IN=1h
NODE_ENV=development
```

La plantilla `.env.example` contiene exactamente esas cinco variables. Las opciones adicionales compatibles se documentan en la tabla: `MONGO_URI` es un alias de conexión, `DNS_SERVERS` permite seleccionar resolutores y `TEST_MONGO_URL` selecciona la conexión de integración. Las pruebas cargan automáticamente `.env.test` y `.env`, sin modificar estos archivos ni requerir exportar variables en la consola.

| Variable         | Descripción                                                                 |
| ---------------- | --------------------------------------------------------------------------- |
| `PORT`           | Puerto HTTP del servidor                                                    |
| `NODE_ENV`       | Entorno de ejecución                                                        |
| `MONGO_URL`      | Cadena de conexión a MongoDB Atlas                                          |
| `JWT_SECRET`     | Clave secreta larga y aleatoria para firmar y verificar JWT                 |
| `JWT_EXPIRES_IN` | Duración de los JWT (opcional, por defecto `1h`)                            |
| `MONGO_URI`      | Alias aceptado de `MONGO_URL`                                               |
| `DNS_SERVERS`    | Opcional: servidores DNS para conectar con Atlas                            |
| `TEST_MONGO_URL` | Opcional: conexión de pruebas; por defecto se usa `MONGO_URL` o `MONGO_URI`, siempre con una base temporal independiente |

No subir el archivo `.env`, cookies de sesión, credenciales ni `node_modules` al repositorio. `.env.example` contiene únicamente placeholders para secretos y valores de ejemplo no sensibles.

## Cómo ejecutar

```bash
npm run dev
npm start
```

Por defecto: `http://localhost:8080`

## Estructura de carpetas

```text
backend1/
├── docs/evidencias/           # capturas de la entrega (anonimizar antes de publicar)
├── test/                      # pruebas (node --test)
├── scripts/
│   └── env-setup.js           # carga del entorno de pruebas
├── src/
│   ├── app.js                 # configura Express (no levanta el server)
│   ├── server.js              # levanta el servidor
│   ├── config/
│   │   ├── database.js        # conexión MongoDB y configuración DNS compartidas
│   │   ├── env.config.js      # carga y validación del entorno del servidor
│   │   └── passport.config.js # estrategias register, login y current
│   ├── routes/
│   │   ├── events.router.js
│   │   ├── health.router.js
│   │   └── sessions.router.js
│   ├── controllers/
│   ├── services/
│   ├── repositories/
│   ├── models/
│   │   ├── User.js
│   │   └── Event.js
│   ├── middlewares/
│   │   ├── auth.middleware.js # authorize por roles
│   │   └── error.middleware.js
│   └── utils/
│       ├── hash.js
│       ├── httpError.js
│       └── jwt.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Flujo de capas:

`routes → passport.authenticate(...) → controllers → services → repositories → models`

## Estrategias de Passport

`src/config/passport.config.js` concentra las estrategias. `app.js` solo llama a `passport.initialize()`; no define lógica de autenticación.

| Estrategia | Uso | Responsabilidad |
| ---------- | --- | --------------- |
| `register` | `POST /api/sessions/register` | Valida campos, normaliza email, hashea con bcrypt, controla unicidad y deja rol `user` |
| `login` | `POST /api/sessions/login` | Valida credenciales con bcrypt y deja `{ id, email, role }` en `req.user` (sin JWT) |
| `current` | `GET /api/sessions/current` y rutas protegidas | Lee la cookie `currentUser`, verifica el JWT y asigna `req.user` |

El **controller** de login es quien firma el JWT y setea la cookie HttpOnly `currentUser`. Las estrategias no emiten tokens. `POST /api/sessions/logout` limpia la cookie y **no** pasa por Passport.

El archivo está preparado para sumar providers externos (Google, GitHub, etc.) registrando nuevas estrategias en `passport.config.js` **sin tocar `app.js`**.

Las rutas delegan en `passport.authenticate` mediante el helper `authenticate('register' | 'login' | 'current')`. Los servicios mantienen la validación/persistencia; el repository concentra el acceso a Mongoose. bcrypt vive en `src/utils/hash.js`, JWT en `src/utils/jwt.js` y la autorización por roles en `src/middlewares/auth.middleware.js`.

## Rutas disponibles

| Método | Path                     | Descripción                                                |
| ------ | ------------------------ | ---------------------------------------------------------- |
| GET    | `/api/health`            | Estado del servidor                                        |
| GET    | `/api/events`            | Lista inicial de eventos (vacía, sin persistencia todavía) |
| POST   | `/api/sessions/register` | Registro público, siempre con rol `user`                   |
| POST   | `/api/sessions/login`    | Valida credenciales y emite la cookie `currentUser`        |
| GET    | `/api/sessions/current`  | Devuelve el usuario del JWT; requiere cookie válida        |
| GET    | `/api/sessions/admin`    | Ruta de ejemplo; requiere cookie válida y rol `admin`      |
| POST   | `/api/sessions/logout`   | Elimina la cookie de sesión                                |

Los ejemplos de request y response de cada ruta se detallan a continuación.

### Health

```http
GET /api/health
```

```json
{ "status": "ok", "message": "Servidor activo" }
```

### Events

```http
GET /api/events
```

```json
{ "status": "success", "payload": [] }
```

### Registro de usuarios

```http
POST /api/sessions/register
Content-Type: application/json
```

```json
{
  "first_name": "Ana",
  "last_name": "Pérez",
  "email": "Ana@Mail.com ",
  "password": "Secreta123"
}
```

La estrategia `register` de Passport aplica estas reglas: los cuatro campos son obligatorios y deben ser cadenas no vacías; el email debe tener formato válido y se guarda sin espacios exteriores y en minúsculas; la contraseña debe tener al menos 8 caracteres y no superar 72 bytes UTF-8 (límite de bcrypt). El rol enviado en el body se ignora: los registros públicos siempre reciben `user`.

Ejemplo de prueba con curl:

```bash
curl -X POST http://localhost:8080/api/sessions/register -H "Content-Type: application/json" -d "{\"first_name\":\"Ana\",\"last_name\":\"Perez\",\"email\":\"Ana@Mail.com \",\"password\":\"Secreta123\"}"
```

Respuesta `201`:

```json
{
  "status": "success",
  "payload": {
    "id": "665f2a000000000000000000",
    "first_name": "Ana",
    "last_name": "Pérez",
    "email": "ana@mail.com",
    "role": "user"
  }
}
```

La respuesta nunca incluye la contraseña; MongoDB almacena únicamente su hash bcrypt. Los datos inválidos producen `400`; un email ya registrado produce `409` con el mensaje `El email ya está registrado`. El índice único de email se inicializa antes de aceptar solicitudes; si la colección existente tiene emails duplicados, deben resolverse antes de arrancar. Los usuarios antiguos con el campo `name` requieren una migración a `first_name` y `last_name`.

### Login

```http
POST /api/sessions/login
Content-Type: application/json
```

```json
{ "email": " Ana@Mail.com ", "password": "Secreta123" }
```

Respuesta `200`:

```json
{ "status": "success", "message": "Login correcto" }
```

La estrategia `login` de Passport valida email/password (cadenas no vacías, email con formato válido, contraseña ≤ 72 bytes UTF-8). Datos ausentes o inválidos → `400`. Credenciales incorrectas (usuario inexistente o password errónea) → el mismo `401`:

```json
{ "status": "error", "message": "Credenciales inválidas" }
```

Tras el éxito de la estrategia, el **controller** firma el JWT (HS256, `JWT_SECRET`, expiración `JWT_EXPIRES_IN` por defecto `1h`) con payload `{ id, email, role }` — nunca `password` — y lo guarda en la cookie `currentUser`: `HttpOnly`, `SameSite=Lax`, ruta `/`, `maxAge: 3600000` y `Secure` solo si `NODE_ENV=production`.

### Sesión actual

```http
GET /api/sessions/current
Cookie: currentUser=<JWT-obtenido-en-login>
```

Respuesta `200`:

```json
{
  "status": "success",
  "payload": {
    "id": "665f2a000000000000000000",
    "email": "ana@mail.com",
    "role": "user"
  }
}
```

La estrategia `current` lee la cookie, verifica firma/algoritmo/expiración/payload y deja `{ id, email, role }` en `req.user`. Sin cookie o con token inválido, manipulado o expirado responde `401`:

```json
{ "status": "error", "message": "No autenticado" }
```

### Logout

```http
POST /api/sessions/logout
Cookie: currentUser=<JWT-obtenido-en-login>
```

No requiere body, sesión válida ni Passport. Elimina `currentUser` con los mismos flags del login. Respuesta `200`:

```json
{ "status": "success", "message": "Sesión cerrada" }
```

El logout elimina la cookie del cliente; no revoca copias del JWT, que siguen siendo válidas hasta su expiración.

### Autorización por roles

`GET /api/sessions/admin` es una ruta de ejemplo. Usa la estrategia `current` y luego `authorize('admin')`: sin cookie válida → `401`; con rol `user` u `organizer` → `403` `{ "status": "error", "message": "Acceso prohibido" }`; con `admin` → `200` `{ "status": "success", "message": "Acceso administrativo autorizado" }`.

`authorize(...allowedRoles)` admite varios roles y deniega el acceso si no se especifica ninguno. `/current` sigue disponible para cualquier usuario autenticado. El registro público no permite crear administradores: ese rol debe asignarse por un mecanismo confiable fuera del registro. Los permisos provienen del JWT y un cambio de rol en la base no actualiza tokens ya emitidos; requiere un nuevo login o esperar su expiración.

### Verificación con curl

Con el servidor iniciado y el usuario del ejemplo registrado, ejecutar en Bash/Git Bash. El archivo temporal contiene la cookie de sesión: no compartirlo ni subirlo al repositorio.

```bash
COOKIE_JAR=$(mktemp)
trap 'rm -f "$COOKIE_JAR"' EXIT
curl -i http://localhost:8080/api/health
curl -i http://localhost:8080/api/events
curl -i -c "$COOKIE_JAR" -X POST http://localhost:8080/api/sessions/login -H "Content-Type: application/json" -d '{"email":"Ana@Mail.com","password":"Secreta123"}'
curl -i -b "$COOKIE_JAR" http://localhost:8080/api/sessions/current
curl -i -b "$COOKIE_JAR" -c "$COOKIE_JAR" -X POST http://localhost:8080/api/sessions/logout
curl -i -b "$COOKIE_JAR" http://localhost:8080/api/sessions/current
curl -i http://localhost:8080/api/sessions/current
curl -i -H "Cookie: currentUser=token-manipulado" http://localhost:8080/api/sessions/current
curl -i -X POST http://localhost:8080/api/sessions/login -H "Content-Type: application/json" -d '{"email":"inexistente@example.com","password":"Secreta123"}'
curl -i -X POST http://localhost:8080/api/sessions/login -H "Content-Type: application/json" -d '{"email":"Ana@Mail.com","password":"Incorrecta123"}'
rm "$COOKIE_JAR"
trap - EXIT
```

Health, events, login, current autenticado y logout devuelven `200`; current después de logout, sin cookie o con token manipulado y los dos logins con credenciales incorrectas devuelven `401`.

### Pruebas

```bash
npm test
```

Las pruebas HTTP verifican health, la lista inicial de eventos, rutas inexistentes (`404`), JSON inválido, el límite del parser (`413`) y errores internos, además de validaciones, normalización, rol, hash y duplicados con persistencia simulada. También cubren registro → login → current → logout → current, credenciales incorrectas, cookies ausentes, JWT manipulados o expirados y flags de cookie en producción. Las pruebas de sesiones generan una clave JWT temporal y verifican la expiración por defecto y configurable, sin modificar `.env`.

`npm test` precarga `scripts/env-setup.js`. Las variables existentes en el proceso tienen prioridad, seguidas por `.env.test` y luego `.env`; los archivos ausentes se ignoran. `test/sessions.test.js` también importa este helper, por lo que `node --test test/sessions.test.js` carga el mismo entorno.

La integración usa `TEST_MONGO_URL` si está definida; en su defecto usa `MONGO_URL` o `MONGO_URI`. Para elegir otro servidor, configurar localmente `TEST_MONGO_URL` en `.env.test` (archivo ignorado por Git). No es necesario exportar variables manualmente.

Cada ejecución crea una base independiente `test_<UUID>` mediante la opción `dbName`, conservando la URI y sus opciones de autenticación. La cuenta MongoDB necesita permisos para crear colecciones e índices, leer, escribir y eliminar esa base temporal. Nunca se utiliza ni elimina la base de datos de la aplicación. El hook `after` elimina los usuarios de prueba, verifica su eliminación, elimina exclusivamente la base temporal y desconecta incluso ante fallos.

Contra MongoDB real se prueba registro y normalización, hash bcrypt sin exposición de contraseña, duplicados (`409`), login correcto e incorrecto, cookie HttpOnly, current (`200`/`401`), logout y rechazo posterior, y acceso administrativo (`401`/`403`/`200`). Reutiliza los helpers de `src/config/database.js` y los DNS del servidor: `DNS_SERVERS` cargada del entorno o, por defecto, `1.1.1.1,8.8.8.8`. Si no existe ninguna URI se omite la integración con un motivo explícito; si existe pero la conexión, las operaciones o la limpieza fallan, la prueba falla sin ocultar el error.

### Middlewares globales

En `src/app.js`, después de registrar las rutas, se montan `notFoundHandler` y `errorHandler` desde `src/middlewares/error.middleware.js`. Las rutas inexistentes devuelven `404` en JSON. El manejador de errores de cuatro argumentos conserva estados HTTP de error válidos (`statusCode` o `status`) y usa `500` por defecto; también controla errores del parser y de validación. Los errores `5xx` se registran en el servidor y sus detalles internos no se exponen en producción; los mensajes de validación se reemplazan por un mensaje genérico en ese entorno.

Con el servidor iniciado, verificar una ruta inexistente:

```bash
curl -i http://localhost:8080/api/no-existe
```

En Windows PowerShell, usar `curl.exe -i http://localhost:8080/api/no-existe` para evitar el alias de PowerShell. La respuesta debe tener estado `404` y este cuerpo:

```json
{ "status": "error", "message": "Ruta no encontrada: GET /api/no-existe" }
```

## Evidencias

Capturas del flujo de sesiones (Passport + JWT/cookie). El puerto en las imágenes puede ser `8085`; el del servidor depende de `PORT`. Usan credenciales de demostración (`Secreta123`), no secretos de producción ni valores de `.env`.

### Login correcto (`200` + cookie HttpOnly)

![Login correcto en Postman](./docs/evidencias/login-cookie-200.png)

### Sesión autenticada (`GET /current` → `200`)

![Sesión actual con autenticación válida](./docs/evidencias/current-200-authenticated.png)

### Sesión sin autenticación (`GET /current` → `401`)

![Sesión actual sin cookie válida](./docs/evidencias/current-401-unauthenticated.png)

### Flujo con curl (login → current → logout → current `401`)

![Login y consulta de sesión con curl](./docs/evidencias/curl-sessions-flow.png)

## Revisión antes de commits y push

```bash
npm test
git status --short
git diff --check
git diff --stat
git check-ignore -v .env node_modules cookies.txt
```

Después de seleccionar los archivos para el commit, revisar también el contenido preparado:

```bash
git diff --cached --check
git diff --cached --stat
git diff --cached
git status
```

La integración real solo se omite si no hay `TEST_MONGO_URL`, `MONGO_URL` ni `MONGO_URI` en el entorno o los archivos locales; una suite en verde con esa prueba omitida no verifica MongoDB. Antes del push, comprobar que la integración no se haya omitido, completar la anonimización pendiente de evidencias y comprobar que no se incluyan secretos ni archivos temporales, incluso en capturas.
