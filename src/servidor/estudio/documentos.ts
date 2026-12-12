import { buffer } from 'node:stream/consumers';
import mammoth from 'mammoth';
import Papa from 'papaparse';
import { zipSync, type Zippable } from 'fflate';
import { fromBufferPromise } from 'yauzl';
import { LIMITES_ESTUDIO, type PaginaMaterial } from '@studoo/contratos';
import { FalhaApi } from '../acesso/http';

const MAX_ENTRADAS_DOCX = 1500;
const MAX_BYTES_DOCX_EXPANDIDO = 20 * 1024 * 1024;

async function docxValidado(bytes: Buffer): Promise<Buffer> {
  const zip = await fromBufferPromise(bytes, { strictFileNames: true, validateEntrySizes: true });
  const partes: Zippable = Object.create(null);
  let compactado = 0;
  let expandido = 0;
  try {
    if (zip.entryCount > MAX_ENTRADAS_DOCX) throw new Error('entradas');
    for await (const entrada of zip.eachEntry()) {
      compactado += entrada.compressedSize;
      expandido += entrada.uncompressedSize;
      const nome = entrada.fileName;
      if (compactado > bytes.length || expandido > MAX_BYTES_DOCX_EXPANDIDO ||
          nome.includes('\0') || nome.includes('//') || nome.split('/').includes('.')) throw new Error('arquivo');
      if (nome.endsWith('/')) continue;
      if (!nome || Object.hasOwn(partes, nome) || Object.hasOwn(Object.prototype, nome)) throw new Error('nome');

      // O leitor verifica o tamanho real durante a descompactação. O Mammoth recebe apenas as partes verificadas.
      const parte = await buffer(await zip.openReadStreamPromise(entrada));
      if (/\.(?:xml|rels)$/i.test(nome)) {
        const xml = new TextDecoder().decode(parte);
        if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('xml');
        // O extrator descarta as equações do Word (OMML). O aviso orienta a usar PDF ou foto (#208).
        if (nome === 'word/document.xml' && /<(?:[\w-]+:)?oMath[\s>]/.test(xml)) throw new FalhaApi('material_equacao');
      }
      partes[nome] = parte;
    }
    if (!Object.hasOwn(partes, 'word/document.xml')) throw new Error('formato');
    const validado = zipSync(partes, { level: 0 });
    return Buffer.from(validado.buffer, validado.byteOffset, validado.byteLength);
  } finally {
    zip.close();
  }
}

/** Somente texto: DOCX não é convertido em HTML e não recebe caminho de acesso ao disco. */
export async function lerDocx(bytes: Buffer): Promise<PaginaMaterial[]> {
  try {
    const resultado = await mammoth.extractRawText({ buffer: await docxValidado(bytes) });
    const paragrafos = resultado.value
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (!paragrafos.length || resultado.value.length > LIMITES_ESTUDIO.texto)
      throw new Error('tamanho');
    const paginas: PaginaMaterial[] = [];
    let grupo: string[] = [];
    let tamanhoDoGrupo = 0;
    let inicio = 1;
    const fechar = (fim: number) => {
      if (!grupo.length) return;
      paginas.push({
        numero: paginas.length + 1,
        rotulo:
          inicio === fim
            ? `Parágrafo ${inicio}`
            : `Parágrafos ${inicio}–${fim}`,
        texto: grupo.join('\n\n'),
      });
      grupo = [];
      tamanhoDoGrupo = 0;
      inicio = fim + 1;
    };
    paragrafos.forEach((p, i) => {
      if (grupo.length && tamanhoDoGrupo + p.length > 4000) fechar(i);
      tamanhoDoGrupo += p.length + (grupo.length ? 2 : 0);
      grupo.push(p);
    });
    fechar(paragrafos.length);
    if (paginas.length > LIMITES_ESTUDIO.paginas) throw new Error('tamanho');
    return paginas;
  } catch (erro) {
    if (erro instanceof FalhaApi) throw erro;
    throw new FalhaApi('material_invalido');
  }
}

/** Valores continuam strings: zeros à esquerda, datas e fórmulas não são executados nem convertidos. */
export function lerCsv(bytes: Buffer): PaginaMaterial[] {
  try {
    const texto = new TextDecoder('utf-8', { fatal: true })
      .decode(bytes)
      .replace(/^\uFEFF/, '');
    if (
      texto.length > LIMITES_ESTUDIO.texto ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(texto)
    )
      throw new Error('texto');
    const csv = Papa.parse<string[]>(texto, {
      dynamicTyping: false,
      skipEmptyLines: 'greedy',
      delimitersToGuess: [',', ';', '\t', '|'],
    });
    if (
      csv.errors.some((e) => e.code !== 'UndetectableDelimiter') ||
      !csv.data.length ||
      csv.data.length > LIMITES_ESTUDIO.csvLinhas ||
      csv.data.some(
        (l) =>
          l.length > LIMITES_ESTUDIO.csvColunas ||
          l.some((c) => c.length > 2000),
      )
    )
      throw new Error('tabela');
    const paginas: PaginaMaterial[] = [];
    for (let i = 0; i < csv.data.length; i += 40) {
      const tabela = csv.data.slice(i, i + 40);
      paginas.push({
        numero: paginas.length + 1,
        rotulo: `Linhas ${i + 1}–${i + tabela.length}`,
        tabela,
        texto: tabela
          .map((linha, j) => `Linha ${i + j + 1}: ${JSON.stringify(linha)}`)
          .join('\n'),
      });
    }
    return paginas;
  } catch {
    throw new FalhaApi('material_invalido');
  }
}
