// Importado apenas pelas suítes sem banco. Os módulos de domínio carregam o
// cliente do Prisma, mas uma conexão inesperada deve falhar, mesmo com .env local.
import { randomBytes } from 'node:crypto';

for (const nome of Object.keys(process.env)) {
  if (/^(STUDOO_|OPENAI_)/i.test(nome)) delete process.env[nome];
}

Object.assign(process.env, {
  DATABASE_URL: 'postgresql://teste@127.0.0.1:1/sem_banco',
  STUDOO_ORIGEM: 'http://localhost:3000',
  STUDOO_CHAVE_ASSINATURA: randomBytes(32).toString('hex'),
  IA: 'falsa',
  EMAIL: 'falso',
});
