# Plano de atualização de todas as telas para a Fita (28/11/2026)

**Objetivo: a direção B · Fita em todas as telas do app e da web, com foco em movimento, no ar hoje.** O contrato visual e de
movimento está em [DIRECAO-FITA.md](DIRECAO-FITA.md). Branch `design/fita-app`, a partir da `main` em `8fab8319`.

## Como a mudança chega a todas as telas

1. **Onda 0, o sistema.** Tokens e componentes-base nas duas plataformas: papel, tinta, botão retrô, campo, cartão-bilhete,
   olho mono, título com marca-texto, cápsula de abas, avisos, confirmações, menus e estados de erro, vazio e carregando.
   Só com isso, toda tela já veste a Fita.
2. **Onda 1, as assinaturas.** As metáforas nas seis telas da jornada central: pedido, criação, mapa, Minhas trilhas,
   exercício e conclusão, com o movimento de cada uma.
3. **Onda 2, o resto da casa.** As demais telas recebem a gramática (bilhete, picote, olho, marca-texto) sem mudar
   fluxo nem texto.
4. **Stu.** Novos estados para os momentos da Fita, no mesmo kit, com animação curta.
5. **Prova e entrega:**
   - typecheck e suítes rápidas;
   - capturas pareadas em 390×844 e 360×800 (a web local e o app pelo workflow Capturas nativas);
   - PR;
   - **confirmação do Miguel**, merge na `main` e build `testflight` do EAS;
   - **confirmação do Miguel** e envio à Apple.

## Equipe (terminais separados no canvas do Maestri)

| Agente | Esforço | Área |
|---|---|---|
| Claude Code (maestro) | xhigh | Onda 0, integração, testes, capturas, PR e build |
| Prensa | high | Pedido, material, criação ao vivo, prévia/proposta |
| Rumo | high | Mapa da trilha, Minhas trilhas, retomada |
| Lacre | high | Aula, exercícios, retorno, ponte, ensine ao Stu, resolva comigo, conclusões |
| Vitrine | high | Explorar, perfil, comunidade, configurações, segurança, acesso, apresentação |
| Codex | GPT-6.2-Astra xhigh | Novos estados e animações do Stu |

## Telas

Legenda das ondas: **0** = só o sistema; **1** = assinatura com movimento; **2** = gramática da Fita.

### Jornada central

| Tela | Web | App | Onda | O que muda | Dono |
|---|---|---|---|---|---|
| Nova trilha (pedido) | `pedido.tsx`, `pedido.css` | `estudo.tsx` (pedido) | 1 | Título gigante com marca-texto, ingresso com furos, ideias em fitas adesivas que deslizam | Prensa |
| Material (foto, PDF, DOCX, CSV) | `estudio.tsx`, `estudio.css` | `estudio-adaptativo.tsx`, `recorte.tsx` | 2 | Bilhete do material e olho mono nas etapas | Prensa |
| Criação ao vivo | `estudo.tsx`, `geracao-ao-vivo.ts` | `acompanhar-criacao.tsx`, `espera-viva.tsx` | 1 | Impressora com papel descendo, texto decodificando e contador grande | Prensa |
| Prévia / proposta | `previa-trilha.tsx`, `.css` | `estudo.tsx` (prévia) | 2 | Papel impresso com partes picotadas | Prensa |
| Criações em curso / retomada da criação | `criacoes-em-curso.tsx` | `use-criacoes-pendentes.ts` (tela em `estudo.tsx`) | 2 | Bilhete com olho mono | Prensa |
| Mapa da trilha | `src/ui/caminho.tsx`, `trilha.css` | `caminho.tsx`, `mundo.tsx` | 1 | Fita em zigue-zague com o assunto impresso, legendas mono e etiqueta-bilhete na lição atual | Rumo |
| Minhas trilhas (com e sem trilhas, menu, apagar) | `estudo.tsx` (planos), `globals.css` `.plano-*` | `estudo.tsx` (planos) | 1 | Pilha inclinada, próximo passo em azul na frente, "Nova trilha" tracejada | Rumo |
| Aula: explicação e exemplos curto e longo | `aula.tsx`, `aula.css` | `licao.tsx`, `aula-formatos.tsx` | 2 | Etapa com fio de contas, balões como bilhetes, código como editor | Lacre |
| Exercícios: múltipla escolha, V/F, lacuna, associar, ordenar, aberta | `aula.tsx`, `ordenar.tsx` | `aula-formatos.tsx`, `opcao.tsx`, `ordenar.tsx` | 1 | Opções-bilhete com letra mono e relevo na tinta | Lacre |
| Resposta certa / errada | `aula.tsx` | `licao.tsx` | 1 | Carimbo gentil na errada e painel com faixa ouro | Lacre |
| Ponte de reforço | `ponte-reforco.tsx` | `estudio-cenas.tsx` | 2 | Tábuas como bilhetes picotados | Lacre |
| Ensine ao Stu, voz ao vivo | `aula.tsx`, `voz-ao-vivo.ts` | `voz-ao-vivo-painel.tsx` | 2 | Etapas no olho mono e onda na tinta | Lacre |
| Resolva comigo | `resolva-comigo.tsx` | `resolva-comigo.tsx` | 2 | Bilhetes e picote | Lacre |
| Conclusão da lição | `estudo.tsx` (concluída), `globals.css` `.conclusao-*` | `estudo.tsx`, `festa.tsx` | 1 | Recibo picotado com números rolando | Lacre |
| Conclusão da trilha | idem | idem | 1 | Recibo maior com o caminho todo | Lacre |
| Diagnóstico | `diagnostico.tsx` | `diagnostico.tsx` | 2 | Bilhete | Lacre |

### Comunidade, perfil e conta

| Tela | Web | App | Onda | Dono |
|---|---|---|---|---|
| Explorar (lista, busca, rolada) | `comunidade.tsx`, `explorar/` | `comunidade.tsx`, `social.tsx` | 2 | Vitrine |
| Prévia de trilha recebida (`/t/[codigo]`) | `t/`, `publico.tsx` | `app/t/[codigo].tsx` | 2 | Vitrine |
| Perfil público (`/p/[id]`) | `p/`, `publico.tsx` | `app/p/[id].tsx` | 2 | Vitrine |
| Compartilhar, postar no perfil, seguir | `compartilhar.tsx`, `postar-no-perfil.tsx`, `seguir.tsx` | `postar-perfil.tsx`, `social.tsx` | 2 | Vitrine |
| Perfil e editor | `perfil.tsx`, `perfil.css` | `perfil.tsx` | 2 | Vitrine |
| Privacidade, excluir conta | `privacidade-perfil.tsx`, `privacidade/` | `privacidade.tsx` | 2 | Vitrine |
| Configurações, som | `configuracoes.tsx`, `som.tsx` | `configuracoes.tsx`, `som.tsx` | 2 | Vitrine |
| Bloquear e denunciar | `seguranca-comunidade.tsx` | `seguranca.tsx` | 2 | Vitrine |
| Ajuda e suporte, feedback do aluno | `suporte/` | `configuracoes.tsx` | 2 | Vitrine |

### Acesso e primeira vez

| Tela | Web | App | Onda | Dono |
|---|---|---|---|---|
| Abertura | `layout.tsx` | `abertura.tsx` | 2 | Vitrine |
| Apresentação (passos) | `apresentacao.tsx`, `.css` | `apresentacao.tsx` | 2 | Vitrine |
| Entrar, Google, Apple | `login/` | `sessao.tsx`, `app/login.tsx` | 2 | Vitrine |
| Cadastro com código | `cadastro/` | `cadastro.tsx` | 2 | Vitrine |
| Recuperar senha | `recuperar/` | `recuperar.tsx` | 2 | Vitrine |
| Aceite da IA | `aceite-ia.tsx` | `consentimento-ia.tsx` | 2 | Vitrine |
| Aviso de demonstração e visitante | `estudo.tsx` | `aviso-demonstracao.tsx` | 0 | Vitrine |

### Peças comuns (Onda 0, maestro)

Botões, campos, cartões, título, olho, marca-texto, cápsula de abas, cabeçalho, rodapé de ação, avisos, confirmações,
menu de ações, folha de ações, selo de sincronia, selo de demonstração, estado de erro, estado vazio, skeleton e espera viva
(`globals.css`, `apps/mobile/src/interface.tsx`, `tema.ts`).

### Fora deste plano

- A página de apresentação pública (`/conheca`) é outro mundo visual, ligado ao site. Fica para uma rodada própria se o Miguel quiser.
- Os e-mails também ficam de fora.
- A moderação da equipe (`/equipe/moderacao`) é ferramenta interna e só recebe o sistema-base.

## Ordem de hoje

1. Onda 0 (maestro) e, em paralelo, a Onda 1 (Prensa, Rumo, Lacre), a Onda 2 (Vitrine) e o Stu (Codex).
2. Integração: o maestro junta tudo, roda typecheck e as suítes e tira as capturas.
3. Rodada de ajuste com as capturas.
4. PR e capturas nativas no CI. **Confirmação do Miguel** e merge na `main`.
5. Build `testflight` do EAS. **Confirmação do Miguel** e `eas submit`.

## Riscos

- Muitos testes travam medidas e cores da direção anterior. Cada dono atualiza os testes da sua área, com o motivo no comentário.
- O merge na `main` pode publicar a web. Confirme como a produção é publicada antes do merge.
- Sem aparelho Android hoje: a conferência em aparelho fica para depois, como a regra já prevê.
