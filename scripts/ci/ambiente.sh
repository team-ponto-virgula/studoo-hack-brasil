#!/usr/bin/env bash
# .env do piloto local para a verificação (.github/workflows/verificacao.yml): só os adaptadores falsos (IA=falsa,
# EMAIL=falso) e credenciais geradas na hora. O banco é o da porta 5432; os testes com banco trocam a porta pelo
# ambiente (DATABASE_URL do ambiente vale mais que a do arquivo, no `node --env-file` e no Prisma).
set -euo pipefail
{
  echo "DATABASE_URL=postgresql://studoo:studoo-ci@127.0.0.1:5432/studoo_local"
  echo "STUDOO_ORIGEM=http://localhost:3000"
  echo "STUDOO_DOMINIO_EMAIL=example.test"
  echo "STUDOO_EMAIL=piloto@example.test"
  echo "STUDOO_SENHA=$(openssl rand -base64 18 | tr '+/' '-_')"
  echo "STUDOO_CHAVE_ASSINATURA=$(openssl rand -hex 32)"
  echo "STUDOO_SESSAO_MOBILE_PILOTO=0"
  echo "IA=falsa"
  echo "EMAIL=falso"
} > .env
