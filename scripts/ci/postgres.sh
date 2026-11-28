#!/usr/bin/env bash
# PostgreSQL 17 da verificação, um contêiner por porta, todos com o banco `studoo_local` (usuário studoo, senha de teste).
#
#   bash scripts/ci/postgres.sh ligar 5432 5433 ...     baixa a imagem e liga os contêineres em segundo plano, para
#                                                       isso correr junto com o checkout e o `npm ci`
#   bash scripts/ci/postgres.sh preparar 5432 5433 ...  espera cada um aceitar conexões e roda migrações e seed em todos,
#                                                       ao mesmo tempo
#
# Sem fsync: o banco some no fim do job, e não há o que proteger de uma queda de energia.
set -euo pipefail
acao="$1"; shift
url() { echo "postgresql://studoo:studoo-ci@127.0.0.1:$1/studoo_local"; }

case "$acao" in
  ligar)
    nohup bash -c '
      docker pull --quiet postgres:17
      for porta in "$@"; do
        docker run --detach --name "postgres-$porta" --publish "127.0.0.1:$porta:5432" \
          --env POSTGRES_USER=studoo --env POSTGRES_PASSWORD=studoo-ci --env POSTGRES_DB=studoo_local \
          postgres:17 -c fsync=off -c synchronous_commit=off -c full_page_writes=off -c max_connections=200
      done
    ' ligar "$@" > postgres-ligar.log 2>&1 < /dev/null &
    ;;
  preparar)
    for porta in "$@"; do
      # Pelo TCP, dentro do contêiner: na inicialização da imagem, o servidor provisório só escuta no socket local.
      for _ in $(seq 1 120); do
        docker exec "postgres-$porta" pg_isready --quiet --host 127.0.0.1 --username studoo --dbname studoo_local 2> /dev/null && break
        sleep 0.5
      done
      docker exec "postgres-$porta" pg_isready --host 127.0.0.1 --username studoo --dbname studoo_local \
        || { cat postgres-ligar.log; docker logs "postgres-$porta" 2>&1 | tail -n 50; exit 1; }
    done
    pids=()
    for porta in "$@"; do
      ( export DATABASE_URL; DATABASE_URL="$(url "$porta")"; npm run --silent db:migrate && npm run --silent db:seed ) > "postgres-$porta.log" 2>&1 &
      pids+=("$!")
    done
    falhou=0
    for i in "${!pids[@]}"; do
      if ! wait "${pids[$i]}"; then
        falhou=1
        echo "::error::Migrações ou seed falharam no banco da porta ${*:$((i + 1)):1}"
        cat "postgres-${*:$((i + 1)):1}.log"
      fi
    done
    [ "$falhou" = 0 ] && echo "Bancos prontos (migrados e semeados): portas $*"
    exit "$falhou"
    ;;
  *)
    echo "Uso: bash scripts/ci/postgres.sh ligar|preparar <porta>..." >&2
    exit 2
    ;;
esac
