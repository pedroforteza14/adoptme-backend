# AdoptMe API

API REST de adopción de mascotas construida con Node.js, Express y MongoDB.
Proyecto final de Backend: **tests funcionales** sobre `adoption.router.js` y **dockerización** de la aplicación.

## Enlaces del proyecto

| Recurso | URL |
| --- | --- |
| Repositorio | https://github.com/pedroforteza14/adoptme-backend |
| Imagen en DockerHub | https://hub.docker.com/r/pedroforteza14/adoptme |
| Documentación interactiva | http://localhost:8080/api/docs (con el proyecto corriendo) |

---

## Stack

- **Node.js 22** + **Express 4**
- **MongoDB 7** vía Mongoose
- **Mocha + Chai + Supertest** para los tests funcionales
- **mongodb-memory-server** como base de datos aislada en los tests
- **@faker-js/faker** para generar datos falsos
- **Swagger UI** (OpenAPI 3.0) para documentar la API
- **Docker** multi-stage + **docker compose**

---

## Estructura del proyecto

```
adoptme/
├── Dockerfile                      # imagen multi-stage optimizada
├── docker-compose.yml              # API + MongoDB para desarrollo local
├── .dockerignore                   # excluye node_modules, tests y secretos del contexto
├── .env.example                    # variables de entorno de referencia
├── package.json
├── scripts/
│   └── smoke-test.sh               # prueba end-to-end contra el contenedor
├── src/
│   ├── app.js                      # construye la app de Express (sin levantar el server)
│   ├── server.js                   # conecta a Mongo, escucha y maneja el cierre ordenado
│   ├── config/
│   │   └── swagger.js              # configuración del spec OpenAPI
│   ├── docs/                       # definiciones YAML de los endpoints
│   │   ├── adoptions.yaml
│   │   └── others.yaml
│   ├── controllers/                # lógica de cada endpoint
│   │   ├── adoptions.controller.js
│   │   ├── pets.controller.js
│   │   ├── sessions.controller.js
│   │   └── users.controller.js
│   ├── dao/                        # acceso directo a MongoDB
│   │   ├── Adoption.dao.js
│   │   ├── Pets.dao.js
│   │   ├── Users.dao.js
│   │   └── models/                 # esquemas de Mongoose
│   ├── repository/                 # capa intermedia sobre los DAO
│   ├── services/
│   │   └── index.js                # instancia y exporta los repositories
│   ├── dto/                        # objetos de transferencia
│   ├── routes/                     # definición de rutas
│   │   ├── adoption.router.js      # router evaluado en este entregable
│   │   ├── mocks.router.js
│   │   ├── pets.router.js
│   │   ├── sessions.router.js
│   │   └── users.router.js
│   └── utils/                      # hash, validación de ObjectId, generadores faker
└── test/
    ├── adoption.test.js            # 23 tests funcionales
    └── helpers/
        ├── db.js                   # levanta y limpia la base en memoria
        └── fixtures.js             # fakes de usuarios, mascotas y adopciones
```

**Arquitectura en capas:** `Router → Controller → Service (Repository) → DAO → Modelo de Mongoose`.
Cada capa solo conoce a la siguiente, así los tests pueden reemplazar un service por un mock sin tocar el resto.

---

## Endpoints de `adoption.router.js`

| Método | Ruta | Descripción | Códigos |
| --- | --- | --- | --- |
| `GET` | `/api/adoptions` | Lista todas las adopciones | `200`, `500` |
| `GET` | `/api/adoptions/:aid` | Devuelve una adopción por id | `200`, `400`, `404` |
| `POST` | `/api/adoptions/:uid/:pid` | Registra una adopción | `200`, `400`, `404` |

El `POST` valida el formato de ambos ids, verifica que usuario y mascota existan y que la mascota
no esté adoptada. Como efecto, agrega la mascota al array `pets` del usuario, marca la mascota
como `adopted: true` con su nuevo `owner`, y persiste el registro de adopción.

---

## Requisitos previos

- **Docker** y **docker compose** (única dependencia para ejecutar la imagen)
- **Node.js 20+** y **npm** (solo si querés correr los tests fuera de Docker)

---

## Cómo ejecutar el proyecto

### Opción 1 — docker compose (recomendada)

Levanta la API y MongoDB juntos, ya conectados entre sí:

```bash
docker compose up -d
```

Verificar que esté arriba:

```bash
docker compose ps
```

Salida esperada:

```
NAME            IMAGE           STATUS                    PORTS
adoptme-api     adoptme:1.0.0   Up 18 seconds (healthy)   0.0.0.0:8080->8080/tcp
adoptme-mongo   mongo:7         Up 18 seconds             0.0.0.0:27017->27017/tcp
```

Frenar y borrar los volúmenes:

```bash
docker compose down -v
```

### Opción 2 — imagen de DockerHub

La imagen está publicada como **`pedroforteza14/adoptme`** y se distribuye para
`linux/amd64` y `linux/arm64`, así que corre igual en Intel/AMD y en Apple Silicon.

Descargar la imagen publicada:

```bash
docker pull pedroforteza14/adoptme:1.0.0
```

Necesita un MongoDB accesible. La forma más rápida es levantar uno en una red propia:

```bash
docker network create adoptme-net
```

```bash
docker run -d --name adoptme-mongo --network adoptme-net mongo:7
```

```bash
docker run -d --name adoptme-api --network adoptme-net -p 8080:8080 \
  -e MONGO_URL="mongodb://adoptme-mongo:27017/adoptme" \
  -e JWT_SECRET="tu_secreto" \
  pedroforteza14/adoptme:1.0.0
```

Comprobar que responde:

```bash
curl http://localhost:8080/health
```

Ver los logs del contenedor:

```bash
docker logs -f adoptme-api
```

Limpiar todo al terminar:

```bash
docker rm -f adoptme-api adoptme-mongo && docker network rm adoptme-net
```

### Opción 3 — build local de la imagen

```bash
docker build -t adoptme:1.0.0 .
```

---

## Variables de entorno

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `PORT` | Puerto donde escucha la API | `8080` |
| `MONGO_URL` | Cadena de conexión a MongoDB | `mongodb://localhost:27017/adoptme` |
| `JWT_SECRET` | Secreto para firmar los JWT de sesión | `tokenSecretJWT` |
| `NODE_ENV` | Entorno de ejecución | `development` |

Copiar `.env.example` a `.env` para desarrollo local:

```bash
cp .env.example .env
```

---

## Cómo correr los tests

Los tests **no necesitan una base de datos externa**: `mongodb-memory-server` levanta un MongoDB
real en RAM y lo destruye al terminar.

```bash
npm install
```

```bash
npm test
```

### Evidencia de ejecución

```
> adoptme@1.0.0 test
> mocha test/**/*.test.js --timeout 60000 --exit

  Tests funcionales - adoption.router.js
    GET /api/adoptions
      ✔ devuelve 200 y un payload vacío cuando no hay adopciones cargadas
      ✔ devuelve 200 y todas las adopciones existentes (65ms)
      ✔ cada adopción expone owner, pet y su propio _id
      ✔ responde JSON con la forma { status, payload }
    GET /api/adoptions/:aid
      ✔ devuelve 200 y la adopción solicitada cuando el id existe
      ✔ devuelve 404 si el id tiene formato válido pero no existe en la base
      ✔ devuelve 400 si el id está mal formado
      ✔ no devuelve una adopción distinta a la solicitada
    POST /api/adoptions/:uid/:pid
      ✔ devuelve 200 y crea la adopción cuando usuario y mascota existen
      ✔ persiste la adopción en la base
      ✔ marca la mascota como adoptada y le asigna el nuevo dueño
      ✔ agrega la mascota al array pets del usuario
      ✔ devuelve 404 si el usuario no existe
      ✔ devuelve 404 si la mascota no existe
      ✔ devuelve 400 si el id de usuario está mal formado
      ✔ devuelve 400 si el id de mascota está mal formado
      ✔ devuelve 400 si la mascota ya fue adoptada
      ✔ no crea registros de adopción cuando la validación falla
      ✔ impide adoptar dos veces la misma mascota
    Manejo de errores con dependencias mockeadas
      ✔ devuelve 500 si el service falla al listar adopciones
      ✔ devuelve 500 si el service falla al crear la adopción
      ✔ consulta el usuario y la mascota exactamente una vez por alta
    Rutas no soportadas
      ✔ devuelve 404 ante una ruta inexistente bajo /api/adoptions

  23 passing (2s)
```

### Qué valida cada grupo

| Grupo | Qué cubre |
| --- | --- |
| `GET /api/adoptions` | Listado vacío, listado con datos, forma del payload y headers de respuesta |
| `GET /api/adoptions/:aid` | Búsqueda exitosa, id inexistente (`404`), id mal formado (`400`) y que no devuelva un registro equivocado |
| `POST /api/adoptions/:uid/:pid` | Alta exitosa, persistencia real en la base, efectos sobre mascota y usuario, y los 5 caminos de error |
| Dependencias mockeadas | Respuesta `500` ante fallas del service y cantidad exacta de llamadas a las dependencias |
| Rutas no soportadas | Método HTTP no declarado en el router |

### Mocks y fakes usados

- **Fake de base de datos** — `mongodb-memory-server` reemplaza MongoDB por una instancia en RAM: sin Atlas, sin Mongo local y sin datos previos entre corridas.
- **Fakes de datos** — `@faker-js/faker` genera usuarios y mascotas distintos en cada ejecución, para no depender de valores hardcodeados.
- **Mocks de servicio** — se reemplazan temporalmente `adoptionsService.getAll` y `adoptionsService.create` por funciones que lanzan error, forzando el `500` que con datos reales sería imposible de reproducir. También se instrumentan `usersService.getUserById` y `petsService.getPetById` para contar invocaciones.

---

## Prueba end-to-end contra el contenedor

Con los contenedores levantados:

```bash
bash scripts/smoke-test.sh
```

Salida real:

```
=== 1. Health check ===
{"status":"success","uptime":20.027271761}
<- HTTP 200

=== 2. Generar datos de prueba (2 usuarios, 2 mascotas) ===
{"status":"success","message":"Inserted 2 users and 2 pets"}
<- HTTP 200

=== 3. POST /api/adoptions/:uid/:pid  -> 200 alta de adopción ===
{"status":"success","message":"Pet adopted","payload":{"owner":"6a70ab42afe08feac9cee0e2","pet":"6a70ab42afe08feac9cee0e5","_id":"6a70ab42afe08feac9cee0ef","createdAt":"2026-08-03T14:52:50.760Z","updatedAt":"2026-08-03T14:52:50.760Z","__v":0}}
<- HTTP 200

=== 4. GET /api/adoptions/:aid  -> 200 detalle ===
{"status":"success","payload":{"_id":"6a70ab42afe08feac9cee0ef","owner":"6a70ab42afe08feac9cee0e2","pet":"6a70ab42afe08feac9cee0e5",...}}
<- HTTP 200

=== 5. GET /api/adoptions  -> 200 listado ===
{"status":"success","payload":[{"_id":"6a70ab42afe08feac9cee0ef",...}]}
<- HTTP 200

=== 6. POST repetido  -> 400 mascota ya adoptada ===
{"status":"error","error":"Pet is already adopted"}
<- HTTP 400

=== 7. GET id inexistente  -> 404 ===
{"status":"error","error":"Adoption not found"}
<- HTTP 404

=== 8. GET id mal formado  -> 400 ===
{"status":"error","error":"Invalid adoption id format"}
<- HTTP 400

=== 9. POST con usuario inexistente  -> 404 ===
{"status":"error","error":"User not found"}
<- HTTP 404
```

---

## Dockerfile: decisiones de optimización

```dockerfile
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM node:22-alpine AS runtime
ENV NODE_ENV=production PORT=8080
WORKDIR /app
RUN apk add --no-cache tini \
    && rm -rf /usr/local/lib/node_modules/npm \
              /usr/local/bin/npm \
              /usr/local/bin/npx
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "src/server.js"]
```

| Decisión | Motivo |
| --- | --- |
| **Build multi-stage** | Las devDependencies (mocha, chai, supertest, mongodb-memory-server) se instalan en la etapa `deps` y nunca llegan a la imagen final. `mongodb-memory-server` por sí solo descarga un binario de MongoDB de más de 100 MB. |
| **Imagen base Alpine** | `node:22-alpine` pesa alrededor de 50 MB contra los ~380 MB de `node:22`. Menos superficie instalada, menos CVEs. |
| **`COPY package*.json` antes del `npm ci`** | Docker cachea esa capa: si solo cambia el código fuente, no se reinstalan las dependencias. Los rebuilds bajan de minutos a segundos. |
| **`npm ci --omit=dev`** | `npm ci` respeta el lockfile de forma exacta y reproducible, a diferencia de `npm install`. `--omit=dev` deja `node_modules` en 29,8 MB. |
| **`npm cache clean --force`** | Elimina el caché de npm de la capa, que de otro modo quedaría dentro de la imagen sin ningún uso. |
| **`.dockerignore`** | Excluye `node_modules`, `test`, `.git` y `.env` del contexto de build: subidas más rápidas y cero riesgo de filtrar secretos dentro de la imagen. |
| **`USER node`** | El proceso corre sin privilegios de root, limitando el impacto de una vulnerabilidad en la aplicación. |
| **`tini` como init** | Reenvía `SIGTERM` al proceso de Node y reapea procesos zombie, para que `docker stop` cierre la conexión a Mongo de forma ordenada en vez de matar el proceso a los 10 segundos. |
| **`HEALTHCHECK` con `fetch` nativo** | Node 18+ trae `fetch` incorporado, así que no hace falta instalar `curl` ni `wget` solo para chequear salud. |
| **Eliminación del CLI de npm** | La app arranca con `node` y no necesita npm en runtime. Sus paquetes embebidos aportaban 1 CVE crítica y 7 altas al escaneo; sacarlo lo deja en cero. |
| **Publicación multi-arquitectura** | La imagen se construye con `buildx` para `linux/amd64` y `linux/arm64`, así corre igual en Intel/AMD y en Apple Silicon. |

---

## Escaneo de seguridad

La imagen se escaneó con [Trivy](https://github.com/aquasecurity/trivy):

```bash
trivy image --scanners vuln pedroforteza14/adoptme:1.0.0
```

### Resultado

| Severidad | Cantidad |
| --- | --- |
| CRITICAL | 0 |
| HIGH | 0 |
| MEDIUM | 0 |
| LOW | 0 |

### Cómo se llegó a cero

El primer escaneo devolvió **1 vulnerabilidad crítica, 7 altas y 8 medias**. Ninguna estaba en
el código de la aplicación ni en sus dependencias: `npm audit --omit=dev` reportaba
`found 0 vulnerabilities`. Todas venían de los paquetes que el CLI de **npm** trae embebidos
dentro de la imagen base (`tar`, `sigstore`, `picomatch`, `brace-expansion`, `ip-address`),
en `/usr/local/lib/node_modules/npm/`.

Como la aplicación se ejecuta con `node src/server.js` y nunca necesita npm en runtime,
el Dockerfile lo elimina de la etapa final:

```dockerfile
RUN apk add --no-cache tini \
    && rm -rf /usr/local/lib/node_modules/npm \
              /usr/local/bin/npm \
              /usr/local/bin/npx
```

Esto no reduce el tamaño de la imagen —los archivos provienen de una capa base y el `rm`
solo escribe un whiteout encima— pero elimina esa superficie de ataque y deja el escaneo limpio.

---

## Documentación de la API

Con el proyecto corriendo:

- **Swagger UI** → http://localhost:8080/api/docs
- **Spec OpenAPI 3.0** → http://localhost:8080/api/docs.json

La interfaz permite ejecutar cada endpoint desde el navegador y muestra el `curl` equivalente,
el código HTTP y el cuerpo de la respuesta.

---

## Otros endpoints disponibles

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/health` | Estado del servicio (usado por el `HEALTHCHECK`) |
| `GET` | `/api/users` | Lista usuarios |
| `GET` | `/api/users/:uid` | Usuario por id |
| `GET` | `/api/pets` | Lista mascotas |
| `POST` | `/api/pets` | Crea una mascota |
| `POST` | `/api/sessions/register` | Registro de usuario |
| `POST` | `/api/sessions/login` | Login con cookie JWT |
| `GET` | `/api/mocks/mockingusers` | Genera usuarios falsos sin persistir |
| `GET` | `/api/mocks/mockingpets` | Genera mascotas falsas sin persistir |
| `POST` | `/api/mocks/generateData` | Inserta usuarios y mascotas en la base |

---

## Autor

Pedro Santiago Forteza — [@pedroforteza14](https://github.com/pedroforteza14)
