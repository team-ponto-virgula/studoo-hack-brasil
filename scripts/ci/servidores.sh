#!/usr/bin/env bash
# Os dois `next start` dos percursos HTTP da verificação, sobre o mesmo build e o mesmo banco (porta 5432):
#   - web, em http://localhost:3000, com o .env da verificação (test:marco e test:trilha);
#   - app, em http://localhost:3001, atrás do proxy HTTPS da conferência nativa em https://127.0.0.1:3443, com a sessão do
#     app ligada (test:mobile). O certificado é de uma CA gerada aqui, que só vale neste job.
# Os registros ficam em servidor-web.log, servidor-app.log e proxy.log.
set -euo pipefail
TLS=.studoo-local/ci-tls
mkdir -p "$TLS"
openssl req -x509 -newkey rsa:2048 -sha256 -days 1 -noenc -subj "/CN=Studoo Verificacao CA" \
  -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,keyCertSign,cRLSign" \
  -keyout "$TLS/ca.key" -out "$TLS/ca.crt" 2> /dev/null
openssl req -new -newkey rsa:2048 -noenc -subj "/CN=127.0.0.1" \
  -addext "subjectAltName=IP:127.0.0.1,DNS:localhost" -addext "basicConstraints=critical,CA:FALSE" \
  -addext "keyUsage=critical,digitalSignature,keyEncipherment" -addext "extendedKeyUsage=serverAuth" \
  -keyout "$TLS/local.key" -out "$TLS/local.csr" 2> /dev/null
openssl x509 -req -sha256 -days 1 -copy_extensions copy -in "$TLS/local.csr" \
  -CA "$TLS/ca.crt" -CAkey "$TLS/ca.key" -CAcreateserial -out "$TLS/local.crt" 2> /dev/null

next=node_modules/next/dist/bin/next
STUDOO_IA_FALSA_PAUSA_MS=0 nohup node "$next" start --hostname localhost --port 3000 > servidor-web.log 2>&1 < /dev/null &
STUDOO_IA_FALSA_PAUSA_MS=0 STUDOO_ORIGEM=https://127.0.0.1:3443 STUDOO_SESSAO_MOBILE_PILOTO=1 STUDOO_PROXY_HTTPS=1 \
  nohup node "$next" start --hostname localhost --port 3001 > servidor-app.log 2>&1 < /dev/null &
nohup node apps/mobile/conferencia-nativa/servidor/proxy-https.mjs --cert "$TLS/local.crt" --chave "$TLS/local.key" \
  --porta 3443 --destino http://localhost:3001 > proxy.log 2>&1 < /dev/null &

for endereco in http://localhost:3000/api/saude http://localhost:3001/api/saude; do
  for _ in $(seq 1 120); do curl -sf "$endereco" > /dev/null && break; sleep 0.5; done
  curl -sf "$endereco" > /dev/null || { echo "::error::$endereco não respondeu em 60 s"; tail -n 50 servidor-*.log; exit 1; }
done
echo "Servidores prontos: web em :3000; app em :3001, e em HTTPS pelo proxy em :3443."
