# User Manager API

API REST de gestión de usuarios con **NestJS**, **TypeScript**, **MongoDB** y **JWT**.

## Levantar el proyecto

### Con Docker 

```bash
git clone <repository-url>
cd user-manager-api
docker-compose up --build
```

### Sin Docker

```bash
npm install
cp .env.example .env
# Asegurarse que MongoDB esté corriendo en el puerto 27017
npm run start:dev
```

La API corre en `http://localhost:3000` y la documentación Swagger en `http://localhost:3000/api/docs`.

## Endpoints

| Método | Endpoint | Descripción | Auth |
|---|---|---|---|
| POST | `/api/users` | Crear usuario con perfil | No |
| POST | `/api/auth/login` | Login → devuelve JWT | No |
| GET | `/api/users` | Listar usuarios (paginado) | JWT |
| GET | `/api/users/:id` | Obtener usuario por ID | JWT |
| PATCH | `/api/users/:id` | Actualizar usuario/perfil | JWT |
| DELETE | `/api/users/:id` | Soft delete | JWT |

**Query params en GET /api/users:** `page`, `limit`, `sortBy`, `sortOrder`, `search`

## Ejemplo de uso rápido

```bash
# 1. Crear usuario
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"securePass123","profile":{"firstName":"John","lastName":"Doe","age":30}}'

# 2. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"securePass123"}'

# 3. Usar el token en endpoints protegidos
curl -H "Authorization: Bearer <token>" "http://localhost:3000/api/users?search=john&page=1&limit=10"
```

También se puede probar todo desde **Swagger UI** en `/api/docs` o con **Postman**.

## Tests

```bash
npm run test
```

```
PASS  src/users/users.service.spec.ts (16 tests)
PASS  src/auth/auth.service.spec.ts (5 tests)
Tests: 21 passed, 21 total
```
## Arquitectura

La API sigue una arquitectura modular:
- **auth** — autenticación JWT
- **users** — gestión de usuarios
- **profiles** — datos personales
- **common** — utilidades compartidas (paginación, filtros, excepciones)


## Decisiones de diseño

- **User y Profile separados** — User maneja auth (email, password, roles), Profile maneja datos personales. Sigue SRP y permite population selectiva.
- **Soft delete** — `isActive: false` en vez de borrar. Preserva integridad de datos y permite recuperación.
- **Seguridad de password** — Bcrypt (10 rounds) + `select: false` en el schema + eliminado del `toJSON`. Triple capa contra leaks.
- **Manejo de errores global** — `AllExceptionsFilter` transforma todo error en JSON consistente con statusCode, message, timestamp y path.
- **Búsqueda cross-collection** — Regex sobre email (User) + firstName, lastName, bio, address (Profile) en dos pasos, ya que MongoDB no permite text indexes entre colecciones.

## Variables de entorno

| Variable | Default |
|---|---|
| `PORT` | `3000` |
| `MONGODB_URI` | `mongodb://localhost:27017/user-manager-api` |
| `JWT_SECRET` | `your-super-secret-key` |
| `JWT_EXPIRATION` | `1d` |