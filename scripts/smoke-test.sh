#!/usr/bin/env bash
# Prueba end-to-end de los endpoints de adopción contra el contenedor en ejecución.
# Cada paso hace una única llamada e imprime cuerpo + código HTTP.
set -euo pipefail

BASE="${BASE_URL:-http://localhost:8080}"

# Imprime el cuerpo de la respuesta y, debajo, el código HTTP.
call() { curl -s -w '\n<- HTTP %{http_code}\n' "$@"; }

first_id() { python3 -c "import sys,json;print(json.load(sys.stdin)['payload'][0]['_id'])"; }

echo "=== 1. Health check ==="
call "$BASE/health"; echo

echo "=== 2. Generar datos de prueba (2 usuarios, 2 mascotas) ==="
call -X POST "$BASE/api/mocks/generateData" \
  -H 'Content-Type: application/json' \
  -d '{"users":2,"pets":2}'; echo

USER_ID=$(curl -s "$BASE/api/users" | first_id)
PET_ID=$(curl -s "$BASE/api/pets" | first_id)
echo "user id: $USER_ID"
echo "pet  id: $PET_ID"; echo

echo "=== 3. POST /api/adoptions/:uid/:pid  -> 200 alta de adopción ==="
call -X POST "$BASE/api/adoptions/$USER_ID/$PET_ID"; echo

ADOPTION_ID=$(curl -s "$BASE/api/adoptions" | first_id)

echo "=== 4. GET /api/adoptions/:aid  -> 200 detalle ==="
call "$BASE/api/adoptions/$ADOPTION_ID"; echo

echo "=== 5. GET /api/adoptions  -> 200 listado ==="
call "$BASE/api/adoptions"; echo

echo "=== 6. POST repetido  -> 400 mascota ya adoptada ==="
call -X POST "$BASE/api/adoptions/$USER_ID/$PET_ID"; echo

echo "=== 7. GET id inexistente  -> 404 ==="
call "$BASE/api/adoptions/507f1f77bcf86cd799439011"; echo

echo "=== 8. GET id mal formado  -> 400 ==="
call "$BASE/api/adoptions/id-invalido"; echo

echo "=== 9. POST con usuario inexistente  -> 404 ==="
call -X POST "$BASE/api/adoptions/507f1f77bcf86cd799439011/$PET_ID"
