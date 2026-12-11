# Plataforma de Eventos e Inscripciones — Pre-entrega 3

API REST con autenticación de usuarios mediante **JWT en cookie HttpOnly**. Arquitectura por capas con Node.js, Express, MongoDB y Mongoose.

## Temática

Gestión de eventos e inscripciones. En esta entrega se implementan registro, login, sesión actual y logout con JWT/cookies. La persistencia completa de eventos e inscripciones queda para etapas posteriores (`GET /api/events` responde lista vacía).

## Tecnologías

- Node.js + Express (ESM)
- MongoDB / Mongoose
- bcrypt
- jsonwebtoken
- cookie-parser
- dotenv
- Helmet

## Instalación

```bash
git clone https://github.com/Arierutemplar/entregaJS.git
cd entregaJS
git checkout pre-entrega-3-jwt-cookies
npm install
```

## Variables de entorno

```bash
cp .env.example .env
```

`.env.example` incluye exactamente:

```env
PORT=8080
MONGO_URL=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/<base_de_datos>?retryWrites=true&w=majority
JWT_SECRET=<clave-larga-y-aleatoria>
JWT_EXPIRES_IN=1h
NODE_ENV=development
```

| Variable | Descripción |
| --- | --- |
| `PORT` | Puerto HTTP |
| `MONGO_URL` | Cadena de conexión a MongoDB |
| `JWT_SECRET` | Secreto para firmar/verificar JWT (obligatorio, sin hardcode) |
| `JWT_EXPIRES_IN` | Expiración del JWT (por defecto `1h` si no se define) |
| `NODE_ENV` | `development` \| `production` \| `test` |

No subir `.env`, cookies, credenciales ni `node_modules`.

## Cómo ejecutar

```bash
npm run dev
npm start
npm test
```

Por defecto: `http://localhost:8080`

## Arquitectura

```text
src/
├── app.js                 # configura Express (sin lógica de auth)
├── server.js              # conecta MongoDB y levanta el server
├── config/
│   ├── database.js
│   └── env.config.js
├── routes/
│   ├── sessions.router.js
│   ├── health.router.js
│   └── events.router.js
├── controllers/
├── services/
├── repositories/
├── models/
│   ├── User.js
│   └── Event.js
├── middlewares/
│   ├── auth.middleware.js   # authenticate (cookie JWT) + authorize
│   └── error.middleware.js
└── utils/
    ├── hash.js              # bcrypt
    ├── jwt.js               # firmar / verificar JWT
    └── httpError.js
```

Flujo: `routes → middlewares/controllers → services → repositories → models`

- JWT: `src/utils/jwt.js`
- bcrypt: `src/utils/hash.js`
- Cookie `currentUser`: se setea/limpia en el **controller** de sessions
- `authenticate` en `src/middlewares/auth.middleware.js` lee la cookie, verifica el JWT y asigna `req.user`

## Rutas

| Método | Path | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Servidor activo |
| GET | `/api/events` | Lista inicial vacía |
| POST | `/api/sessions/register` | Registro público (rol `user`) |
| POST | `/api/sessions/login` | Login + cookie `currentUser` |
| GET | `/api/sessions/current` | Usuario del JWT (requiere cookie) |
| GET | `/api/sessions/admin` | Ejemplo; requiere rol `admin` |
| POST | `/api/sessions/logout` | Limpia la cookie |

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

### Registro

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

Respuesta `201` (sin `password`):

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

Validaciones: campos obligatorios (string no vacío), email normalizado a minúsculas, password ≥ 8 caracteres y ≤ 72 bytes, duplicados → `409`.

### Login

```http
POST /api/sessions/login
Content-Type: application/json
```

```json
{ "email": "Ana@Mail.com", "password": "Secreta123" }
```

Respuesta `200`:

```json
{ "status": "success", "message": "Login correcto" }
```

Cookie `currentUser`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=3600` (ms `3600000`), `Secure` solo si `NODE_ENV=production`.

JWT payload: `{ id, email, role }` (+ `iat`/`exp`). Nunca incluye `password`.

Fallo de credenciales (email inexistente o password incorrecta) → el mismo `401`:

```json
{ "status": "error", "message": "Credenciales inválidas" }
```

### Sesión actual

```http
GET /api/sessions/current
Cookie: currentUser=<JWT>
```

`200`:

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

Sin cookie / token inválido o expirado → `401`:

```json
{ "status": "error", "message": "No autenticado" }
```

### Logout

```http
POST /api/sessions/logout
```

```json
{ "status": "success", "message": "Sesión cerrada" }
```

### Admin (ejemplo)

`GET /api/sessions/admin` usa `authenticate` + `authorize('admin')`: `401` sin cookie, `403` sin rol admin, `200` con admin.

## Casos de prueba obligatorios

Con el servidor en marcha (`npm run dev`) y Bash/Git Bash:

```bash
COOKIE_JAR=$(mktemp)
trap 'rm -f "$COOKIE_JAR"' EXIT

# 1) registro → login → /current → logout → /current (401)
curl -i -X POST http://localhost:8080/api/sessions/register \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Ana","last_name":"Perez","email":"ana@mail.com","password":"Secreta123"}'
curl -i -c "$COOKIE_JAR" -X POST http://localhost:8080/api/sessions/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@mail.com","password":"Secreta123"}'
curl -i -b "$COOKIE_JAR" http://localhost:8080/api/sessions/current
curl -i -b "$COOKIE_JAR" -c "$COOKIE_JAR" -X POST http://localhost:8080/api/sessions/logout
curl -i -b "$COOKIE_JAR" http://localhost:8080/api/sessions/current

# 2) login con email inexistente → 401 Credenciales inválidas
curl -i -X POST http://localhost:8080/api/sessions/login \
  -H "Content-Type: application/json" \
  -d '{"email":"inexistente@example.com","password":"Secreta123"}'

# 3) login con contraseña incorrecta → 401 Credenciales inválidas
curl -i -X POST http://localhost:8080/api/sessions/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@mail.com","password":"Incorrecta123"}'

# 4) /current sin cookie → 401 No autenticado
curl -i http://localhost:8080/api/sessions/current

# 5) /current con token manipulado → 401 No autenticado
curl -i -H "Cookie: currentUser=token-manipulado" http://localhost:8080/api/sessions/current

rm "$COOKIE_JAR"
trap - EXIT
```

Suite automatizada:

```bash
npm test
```

## Evidencias

Capturas en `docs/evidencias/` (puerto de ejemplo `8085`; el real depende de `PORT`). Usan credenciales de demostración, no secretos de `.env`.

- `login-cookie-200.png` — login `200` + cookie
- `current-200-authenticated.png` — `/current` autenticado
- `current-401-unauthenticated.png` — `/current` sin sesión
- `curl-sessions-flow.png` — flujo con curl

## Seguridad

- `.gitignore` excluye `.env`, `.env.*` (excepto `.env.example`), `node_modules`, logs y credenciales.
- No hardcodear `JWT_SECRET`.
- No devolver `password` en JSON ni incluirlo en el JWT.
