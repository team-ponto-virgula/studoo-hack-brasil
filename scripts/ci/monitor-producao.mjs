// Checagem leve do site publicado, sem IA e sem conta: roda a cada 30 minutos pelo workflow `monitor-producao.yml`.
// Confere o que o júri do Hack Brasil abre primeiro: a saúde da API, a página de apresentação, a entrada do app, o
// caminho do visitante (inclusive a criação da sessão no banco) e a página de download. Não chama a IA, então não gasta
// a cota do provedor; o percurso completo com IA é o `scripts/verificar-publicado.mjs`, agendado no servidor.
// Uso: node scripts/ci/monitor-producao.mjs [--resumo arquivo.md]
// Lê do ambiente: STUDOO_SITE (padrão https://hellostudoo.com.br) e STUDOO_APP (padrão https://app.hellostudoo.com.br).
// Uma linha por etapa e saída diferente de zero se qualquer etapa falhar. Com --resumo, grava a tabela em Markdown.
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const SITE = process.env.STUDOO_SITE ?? "https://hellostudoo.com.br";
const APP = process.env.STUDOO_APP ?? "https://app.hellostudoo.com.br";
const LIMITE_MS = 20_000;

/** Cada etapa devolve null quando passa, ou o motivo da falha. */
export const ETAPAS = [
  {
    nome: "API: saúde",
    url: `${APP}/api/saude`,
    conferir: async (r) => (r.status === 200 && (await r.json()).ok === true ? null : `HTTP ${r.status}`),
  },
  {
    nome: "Página de apresentação",
    url: `${SITE}/`,
    conferir: async (r) => (r.status === 200 && (await r.text()).includes("Studoo") ? null : `HTTP ${r.status}`),
  },
  {
    nome: "Entrada do app",
    url: `${APP}/`,
    conferir: async (r) => (r.status === 200 ? null : `HTTP ${r.status}`),
  },
  {
    nome: "Experimentar sem conta",
    url: `${APP}/conheca/continuar`,
    conferir: async (r) => (r.status === 200 ? null : `HTTP ${r.status}`),
  },
  {
    nome: "Sessão de visitante",
    url: `${APP}/api/visitante`,
    init: { method: "POST", headers: { Origin: APP } },
    conferir: async (r) => (r.status === 200 && (await r.json()).autenticado === true ? null : `HTTP ${r.status}`),
  },
  {
    nome: "Baixar o app",
    url: `${SITE}/baixar`,
    conferir: async (r) => (r.status === 200 ? null : `HTTP ${r.status}`),
  },
];

async function rodarEtapa({ nome, url, init, conferir }) {
  const inicio = performance.now();
  try {
    const resposta = await fetch(url, { redirect: "follow", ...init, signal: AbortSignal.timeout(LIMITE_MS) });
    const motivo = await conferir(resposta);
    return { nome, url, ok: motivo === null, motivo, ms: Math.round(performance.now() - inicio) };
  } catch (erro) {
    const motivo = erro?.name === "TimeoutError" ? `sem resposta em ${LIMITE_MS / 1000} s` : String(erro?.message ?? erro);
    return { nome, url, ok: false, motivo, ms: Math.round(performance.now() - inicio) };
  }
}

export function tabela(resultados) {
  const linhas = resultados.map((r) => `| ${r.ok ? "ok" : "**falhou**"} | ${r.nome} | ${r.ok ? "" : r.motivo} | ${r.ms} ms |`);
  return ["| Situação | Etapa | Motivo | Tempo |", "|---|---|---|---:|", ...linhas].join("\n");
}

async function principal() {
  const resultados = [];
  for (const etapa of ETAPAS) {
    // Uma nova tentativa antes de dar falha: um soluço de rede não abre aviso.
    let resultado = await rodarEtapa(etapa);
    if (!resultado.ok) resultado = await rodarEtapa(etapa);
    resultados.push(resultado);
    console.log(`${etapa.nome}: ${resultado.ok ? "ok" : `falhou (${resultado.motivo})`} em ${resultado.ms} ms`);
  }
  const posResumo = process.argv.indexOf("--resumo");
  if (posResumo > 0 && process.argv[posResumo + 1]) writeFileSync(process.argv[posResumo + 1], `${tabela(resultados)}\n`);
  if (resultados.some((r) => !r.ok)) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
