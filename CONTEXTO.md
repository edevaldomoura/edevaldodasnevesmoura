# CONTEXTO.md — Memória Viva do Projeto

> **Documento de continuidade entre sessões, modelos e ferramentas.**
> As regras permanentes estão em [`AGENTS.md`](./AGENTS.md). Este arquivo registra **histórico, decisões, estado técnico atual e próximos passos**.
> Em caso de conflito, **`AGENTS.md` prevalece**.

| Campo | Valor |
|---|---|
| Projeto | Currículo oficial e portfólio de Edevaldo das Neves Moura |
| Domínio | `https://edevaldodasnevesmoura.com.br` |
| Stack | Angular 22 standalone + SSR/SSG + Vitest |
| Deploy | Cloudflare Pages |
| Última atualização | 2026-12-04 |
| Commit de referência | `4bbf686` |
| Total de commits | 29 |
| Build | Validado com `npm run build`, sem erros ou avisos |

> **Nota de manutenção:** o arquivo `revisao-projeto.txt` não existe na raiz nesta data; portanto, não houve nada a remover.

---

## 1. Papel deste Arquivo vs. `AGENTS.md`

### `AGENTS.md` — regras permanentes
É a **fonte única das regras imutáveis/atuais** do projeto:
- identidade visual e paleta do tema escuro;
- SSG obrigatório em todas as rotas de conteúdo;
- SEO extremo (HTML semântico, metadados, canonical, JSON-LD);
- arquivos de descoberta obrigatórios;
- regras de logos, favicon e certificados;
- budgets, performance e proibições técnicas.

### `CONTEXTO.md` — memória viva
É o **registro histórico e operacional**:
- o que já foi entregue e validado;
- decisões técnicas tomadas e seus motivos;
- estado atual do código e da infraestrutura;
- pendências e próximos passos;
- instruções de handoff entre sessões e modelos.

### Como atualizar este arquivo
Ao **fechar cada marco importante** (feature, correção relevante, auditoria, deploy ou decisão arquitetural):
1. Adicionar uma entrada na seção de histórico cronológico com data, commit (se houver), o que mudou e o motivo.
2. Atualizar o estado técnico afetado (rotas, SEO, formulário, testes, build).
3. Marcar pendências concluídas e adicionar novas.
4. Atualizar a data e o commit de referência no topo.
5. **Nunca** mover regras permanentes para cá: elas continuam em `AGENTS.md`.

---

## 2. Stack e Arquitetura Base

### 2.1 Stack vigente
| Item | Definição |
|---|---|
| Framework | **Angular 22.2** — componentes standalone, signals, Reactive Forms |
| Renderização | **SSG / Prerendering** com `RenderMode.Prerender` |
| SSR | Angular SSR (`@angular/ssr`), `outputMode: server` |
| Testes | **Vitest 5** — builder `@angular/build:unit-test` |
| Estilo | CSS puro, tema escuro, SVGs inline, sem fontes externas |
| Formulário | `ReactiveFormsModule` + `fetch` + `FormData` (sem SDK) |
| Deploy | **Cloudflare Pages** |
| Saída estática | `dist/edevaldodasnevesmoura/browser` |
| Dependências | Apenas Angular oficial, `express` (SSR) e `rxjs` |

### 2.2 Rotas e renderização
| Rota | Componente | RenderMode | Título |
|---|---|---|---|
| `/` | `InicioComponent` | `Prerender` | Edevaldo das Neves Moura \| Analista de Sistemas & Full Stack |
| `/sobre/` | `SobreComponent` | `Prerender` | Sobre & Especialidades \| Edevaldo das Neves Moura |
| `/experiencia/` | `ExperienciaComponent` | `Prerender` | Experiência Profissional \| Edevaldo das Neves Moura |
| `/formacao/` | `FormacaoComponent` | `Prerender` | Formação Acadêmica & Habilidades \| Edevaldo das Neves Moura |
| `/contato/` | `ContatoComponent` | `Prerender` | Contato \| Edevaldo das Neves Moura - Analista de Sistemas |
| `/**` | `NaoEncontradoComponent` | `Server` + `status: 404` | Página Não Encontrada \| Edevaldo das Neves Moura |

- As **5 rotas de conteúdo** são pré-renderizadas.
- O wildcard `**` é servido dinamicamente com **HTTP 404**.
- `public/404.html` é o fallback estático da Cloudflare Pages, com `noindex, nofollow`.
- `public/404.html` **não** entra no sitemap e **não** possui canonical.

### 2.3 Estrutura relevante
```text
src/
  app/
    app.routes.ts                  # rotas e títulos
    app.routes.server.ts           # RenderMode por rota
    app.config.ts                  # UrlSerializer + hydration
    trailing-slash-url-serializer.ts
    services/seo.service.ts
    components/navbar/
    components/logos-tecnologia/
    pages/inicio|sobre|experiencia|formacao|contato|nao-encontrado/
  index.html                       # JSON-LD global, favicons, meta base
public/
  404.html
  robots.txt
  sitemap.xml
  llms.txt
  .well-known/ai-catalog.json
  favicon.ico | favicon.svg | favicon-96x96.png
  img/
```

### 2.4 Build, deploy e budgets
- Build de produção: `npm run build`.
- Saída: `dist/edevaldodasnevesmoura/browser`.
- Deploy: Cloudflare Pages.
- `security.allowedHosts`: `edevaldodasnevesmoura.com.br`, `www.edevaldodasnevesmoura.com.br`, `localhost`.
- Budgets de produção (`angular.json`):
  - Bundle inicial: aviso **500 kB** / erro **1 MB**.
  - Estilo por componente: aviso **4 kB** / erro **8 kB**.
- Regra prática: CSS de componente abaixo de 4 kB; estilos compartilhados vão para `src/styles.css`.
- **Última medição (2026-12-04):** bundle inicial de **433,85 kB** (≈114,52 kB transferidos), CSS global de 6,59 kB, **5 rotas pré-renderizadas** e nenhum aviso.

### 2.5 Tipagem e plataforma
- TypeScript em modo estrito.
- Acesso a `document`, `window` e APIs de browser sempre protegido por `isPlatformBrowser(this.platformId)`.
- O build SSR/prerender não pode depender de APIs exclusivas do browser.

---

## 3. Marcos de SEO Extremo & Navegação

### 3.1 `TrailingSlashUrlSerializer` — URLs com barra final
- Arquivo: `src/app/trailing-slash-url-serializer.ts`.
- Registrado em `src/app/app.config.ts` como `UrlSerializer`.
- Função: fazer todo `routerLink` gerar `/sobre/`, `/contato/` etc., preservando query strings e fragments.
- Motivo: a Cloudflare Pages redireciona `/sobre` → `/sobre/` com **308**. Sem o serializador, cada clique no menu passaria por um redirecionamento.
- Contrato de consistência: **canonical + `og:url` + sitemap + links internos** usam sempre a barra final.
- **Nunca remover o serializador** sem antes repadronizar todas as URLs.

### 3.2 `SeoService` — metadados dinâmicos e tipagem estrita
- Arquivo: `src/app/services/seo.service.ts`.
- Método principal: `atualizarMetaTags({ titulo, descricao, rota, tipo?, comCanonical? })`.
- Atualiza:
  - `<title>` e `<meta name="description">`;
  - Open Graph: `og:title`, `og:description`, `og:type`, `og:site_name`, `og:locale`, `og:url`;
  - Twitter Card: `summary`, `twitter:title`, `twitter:description` (sem imagem);
  - `<link rel="canonical">`.
- `comCanonical: false` remove `og:url` e o canonical — usado pela página 404.
- O helper de canonical usa tipagem estrita:
  ```ts
  let element: HTMLLinkElement | null = this.dom.querySelector(`link[rel='canonical']`);
  ```
  Se não existir, cria o `<link>`; se existir, apenas atualiza o `href`.
- `adicionarProfilePage(titulo)` cria o JSON-LD `ProfilePage` com `id="ld-profilepage"`.
- `removerProfilePage()` remove o script no `ngOnDestroy` da Home.

### 3.3 JSON-LD
- **Global em `src/index.html`:** `@graph` com:
  - `Person` (`#person`): nome, `alternateName`, cargo, localização, formação, competências e `sameAs` (LinkedIn e GitHub);
  - `WebSite` (`#website`): URL, idioma, `publisher` e `about` apontando para `#person`.
- **`ProfilePage`:** injetado **somente na Home**:
  - `@id`: `https://edevaldodasnevesmoura.com.br/#profilepage`
  - `isPartOf`: `#website`
  - `mainEntity`: `Person` `#person`
- Removido no `ngOnDestroy` para não vazar entre navegações.
- Decisão: **não** usar `og:image`/`twitter:image`; `twitter:card` permanece `summary`.

### 3.4 Página 404 real e limpeza de `robots`
- `public/404.html`: página estática completa, tema escuro, `noindex, nofollow`, sem canonical, fora do sitemap.
- `NaoEncontradoComponent`:
  - chama `atualizarMetaTags` com `comCanonical: false`;
  - adiciona `<meta name="robots" content="noindex, nofollow">` no `ngOnInit`;
  - **remove a tag `robots` no `ngOnDestroy`** com `this.meta.removeTag("name='robots'")`, evitando que o `noindex` contamine outras rotas em navegação SPA.
- A rota `**` responde com status **404** via `RenderMode.Server`.

### 3.5 Padronização de 20 anos e conteúdo profissional
- Discurso unificado em todo o site: **20 anos de atuação em TI**.
- Perfil: Analista de Sistemas, AI-First Developer, Full Stack, DevOps, Cloud, DBA, Data Analyst, Pentester e DPO.
- Títulos, descrições e textos revisados para manter consistência e evitar listas de cargos em inglês nos `<h2>`.

### 3.6 Favicon oficial
- Arquivos em `public/`:
  - `favicon.ico` (camadas 16/32/48 px);
  - `favicon.svg`;
  - `favicon-96x96.png`.
- Identidade: logo do GitHub em branco sobre fundo `#0b0f19`.
- Licença: Font Awesome Free (CC BY 4.0), com atribuição mantida no SVG.
- Versionamento por `?v=4` em `src/index.html` e `public/404.html`.
- URLs estáveis: `/favicon.ico`, `/favicon.svg`, `/favicon-96x96.png`.

### 3.7 Arquivos de descoberta
| Arquivo | Papel |
|---|---|
| `public/robots.txt` | Libera rastreamento e aponta o sitemap |
| `public/sitemap.xml` | 5 URLs canônicas com barra final e `lastmod` |
| `public/llms.txt` | Resumo e links para agentes de IA |
| `public/.well-known/ai-catalog.json` | Catálogo com `did:web` e entrada apontando para `llms.txt` |
| `public/404.html` | Fallback 404 real da Cloudflare Pages |

- `lastmod` atual do sitemap: **2026-12-03** em todas as URLs.
- Regra: ao criar/remover página, atualizar **sitemap.xml**, **llms.txt** e **ai-catalog.json**.

### 3.8 Modal e lightbox da Formação
- `FormacaoComponent` controla `modalAberto`, `lightboxAberto`, `diplomaAtivo` e `zoomNivel` com signals.
- Ao abrir modal/lightbox: `document.body.style.overflow = 'hidden'` (somente no browser).
- Ao fechar: restaura `''`, considerando se o modal continua aberto.
- No **`ngOnDestroy`**: fecha modal/lightbox e **restaura `document.body.style.overflow = ''`**, evitando scroll travado após navegação.
- **Estado atual dos certificados (2026-12-04):** todos os **28 itens** (1 diploma + 27 certificados) apontam para imagens reais em `public/img/`; nenhum item usa mais o arquivo-modelo `exemplo.jpg`.
- O diploma usa `/img/diploma-curso-superior-ads.png`, que substituiu o antigo `diploma-cst-unicsul.jpg`.
- Os certificados usam arquivos `.jpg` nomeados por curso/instituição (ex.: `/img/GIAC-Security-Essentials.jpg`, `/img/Programacao-PHP.jpg`, `/img/Certificado-Google-for-Education.jpg`).
- Verificação do repositório: **28/28 caminhos de imagem existem** em `public/img/`.
- `IMAGEM_MODELO` e `temImagem()` permanecem como proteção: se um novo item for cadastrado com `exemplo.jpg`, a imagem não é exibida.
- As imagens são servidas estaticamente a partir de `public/img/`, com dados sensíveis tarjados antes da publicação.

---

## 4. Formulário de Contato & Integração Forminit

### 4.1 Arquitetura do componente
- Arquivo: `src/app/pages/contato/contato.ts`.
- `ReactiveFormsModule` + **Angular Signals** para estado de UI:
  - `arquivoSelecionado`, `erroArquivo`, `statusEnvio`, `mensagemFeedback`.
- Endpoint: `https://forminit.com/f/y4c2cctpfj0`.
- **Sem SDK externo**: `fetch` nativo + `FormData`.
- `fetch` protegido por `isPlatformBrowser(this.platformId)` — no SSR/prerender não executa.
- Resposta válida exige:
  - `success === true`;
  - `submission.hashId` do tipo `string`.

### 4.2 Layout e experiência
- Card único de contato com **pills de canais diretos no topo**: e-mail, LinkedIn e GitHub.
- Formulário abaixo, no mesmo card, com hierarquia visual limpa.
- Upload customizado e acessível:
  - input real visualmente oculto (`.sr-only`), label estilizada como área de upload;
  - estados de hover, foco (`:focus-within`), erro e arquivo selecionado;
  - exibe nome e tamanho formatado do arquivo;
  - botão para remover o anexo.
- Layout responsivo: campos duplos em desktop, coluna única em mobile (`<= 768px`).
- Feedback com `role="status"`, `aria-live="polite"` e `aria-atomic="true"`.

### 4.3 Validação client-side
| Campo | Regra |
|---|---|
| `nome` | obrigatório, 3–100 caracteres |
| `email` | obrigatório, e-mail válido |
| `assunto` | obrigatório, 4–120 caracteres |
| `mensagem` | obrigatório, 10–2000 caracteres |
| `consentimentoLgpd` | obrigatório (`requiredTrue`) |
| `_gotcha` | honeypot — deve permanecer vazio |

- Validação no submit com `markAllAsTouched()`.
- Mensagens específicas para `required`, `requiredTrue`, `email`, `minlength` e `maxlength`.
- Erros acessíveis via `aria-invalid` e `aria-describedby`.
- Texto LGPD: dados e anexos usados exclusivamente para retorno do contato profissional, sem compartilhamento com terceiros.

### 4.4 Anexos
- Tamanho máximo: **4 MB** (`4 * 1024 * 1024`).
- Extensões permitidas: **PDF, DOC, DOCX, PNG, JPG, JPEG**.
- Validação por **extensão + MIME type** (`File.type`), na seleção e novamente no envio.
- MIME esperado:
  - PDF → `application/pdf`
  - DOC → `application/msword`
  - DOCX → `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
  - PNG → `image/png`
  - JPG/JPEG → `image/jpeg`
- Arquivo inválido é descartado, o input é limpo e uma mensagem é exibida.
- Anexo é opcional.

### 4.5 Campos enviados ao Forminit
| Campo no `FormData` | Origem |
|---|---|
| `fi-sender-fullName` | nome (normaliza aspas tipográficas) |
| `fi-sender-email` | e-mail |
| `fi-text-subject` | assunto |
| `fi-text-message` | mensagem |
| `fi-checkbox-consentimentoLgpd` | `'yes'` quando aceito |
| `fi-file-attachment` | anexo opcional |
| `_gotcha` | honeypot |

- Header enviado: `Accept: application/json`.
- Honeypot: container `.hp` fora da tela, `aria-hidden="true"`, `tabindex="-1"`, `autocomplete="off"`.
- Sucesso: limpa formulário, remove anexo e exibe mensagem de retorno.
- Erro: orienta tentar novamente ou usar `wwwconsultorti@gmail.com`.

---

## 5. Qualidade, Testes e Workflow

### 5.1 Testes unitários com Vitest
Specs existentes:
- `src/app/app.spec.ts`
- `src/app/components/logos-tecnologia/logos-tecnologia.spec.ts`
- `src/app/components/navbar/navbar.spec.ts`
- `src/app/pages/contato/contato.spec.ts`
- `src/app/pages/experiencia/experiencia.spec.ts`
- `src/app/pages/formacao/formacao.spec.ts`
- `src/app/pages/inicio/inicio.spec.ts`
- `src/app/pages/sobre/sobre.spec.ts`
- `src/app/trailing-slash-url-serializer.spec.ts`

Cobertura relevante:
- validação e envio do formulário de contato;
- montagem do `FormData` com campos `fi-*`, LGPD, anexo e `_gotcha`;
- respostas de sucesso/falha do Forminit;
- serialização de URLs com barra final;
- metadados e comportamento das páginas.

Comando de validação:
```bash
npm test -- --watch=false
```

### 5.2 Correção de specs e build
- Specs quebrados foram corrigidos ao longo das entregas (especialmente após mudanças de SEO, navbar, favicon e formulário).
- Toda entrega estrutural deve fechar com:
  ```bash
  npm test -- --watch=false
  npm run build
  ```
- O build deve gerar as 5 rotas estáticas em `dist/edevaldodasnevesmoura/browser` sem erros nem avisos.
- **Última execução (2026-12-03):** **9 arquivos de teste, 32 testes, todos passando**; build com 5 rotas pré-renderizadas e nenhum aviso.

### 5.3 Workflow com OpenCode + DeepSeek
- O projeto é conduzido no **OpenCode com DeepSeek**, em dois modos:
  - **`PLAN`**: análise, auditoria e desenho da solução, sem editar arquivos;
  - **`BUILD`**: implementação, testes, build e atualização deste documento.
- Decisão registrada: **não depender da extensão descontinuada do Gemini Code Assist para contas individuais no VS Code**. O fluxo oficial é OpenCode + `AGENTS.md` + `CONTEXTO.md`.
- Antes de qualquer alteração, o agente deve ler `AGENTS.md` e este arquivo, conferir `git status` e o histórico recente.

---

## 6. Histórico Cronológico Completo

> 29 commits registrados até `4bbf686` (2026-12-04). Ordem cronológica crescente.

### Fase 1 — Fundação do site (2026-11-14)
| Data | Commit | Marco |
|---|---|---|
| 2026-11-14 | `5752c44` | `initial commit` — base do projeto Angular CLI. |
| 2026-11-14 | `a8ca665` | Estrutura completa do currículo com **5 páginas**, navbar, rotas, SEO inicial, `robots.txt` e `sitemap.xml`. |
| 2026-11-14 | `04eec2f` | Correção do `sitemap.xml` e ajustes finais da estrutura. |
| 2026-11-14 | `1523dc1` | Adição do `llms.txt` para agentes de IA. |
| 2026-11-14 | `048fb47` | Adição do manifesto `.well-known/ai-catalog.json`. |

### Fase 2 — Identidade, perfil e favicon (2026-11-15)
| Data | Commit | Marco |
|---|---|---|
| 2026-11-15 | `403ba48` | Menu responsivo mobile e ícones SVG inline. |
| 2026-11-15 | `0e0a3ba` | Perfil atualizado com dados completos do LinkedIn e **20 anos de atuação**. |
| 2026-11-15 | `1331199` | Ícones na página de contato e primeiro favicon do GitHub. |
| 2026-11-15 | `4c2a1e1` | Ajustes de ícones de contato e favicon do GitHub. |
| 2026-11-15 | `0628383` | Remoção do favicon antigo e alinhamento dos links `sameAs`. |
| 2026-11-15 | `175db47` | Correção de JSON-LD, links sociais e estados de hover. |
| 2026-11-15 | `54a6182` | Correção do namespace do favicon SVG e fallback ICO com cache-busting. |

### Fase 3 — Formação, URLs e SEO dinâmico (2026-11-16 a 2026-11-19)
| Data | Commit | Marco |
|---|---|---|
| 2026-11-16 | `ccf1c05` | Modal com zoom para o diploma e organização dos assets em `public/img/`. |
| 2026-11-19 | `37dc223` | **Trailing slash no sitemap** para corrigir loop de redirecionamento de SEO. |
| 2026-11-19 | `0a2c1bd` | Alinhamento de URLs com barra final em `llms.txt` e `ai-catalog.json` (SEO/AIO). |
| 2026-11-19 | `7cccc55` | **`SeoService` dinâmico** para canonical e Open Graph, com tipagem estrita `HTMLLinkElement \| null`. |
| 2026-11-19 | `c268dac` | Tempo de experiência atualizado para 20 anos e favicon alterado para o GitHub. |

### Fase 4 — UI, logos e auditoria de SEO (2026-11-21 a 2026-11-25)
| Data | Commit | Marco |
|---|---|---|
| 2026-11-21 | `d4e99fe` | Atualização de links e ajustes gerais. |
| 2026-11-21 | `1999050` | Lightbox, ícones SVG contextuais nos títulos e responsividade mobile. |
| 2026-11-23 | `f3725b9` | Componente `app-logos-tecnologia` na navbar + auditoria SEO completa. |
| 2026-11-23 | `005eea1` | JSON-LD `ProfilePage` na Home, **404 real**, descrições ≤155 caracteres e rótulos curtos nos logos. |
| 2026-11-24 | `0da389a` | Ajustes gerais de conteúdo e layout. |
| 2026-11-24 | `d15b86d` | Remoção da imagem-modelo obsoleta. |
| 2026-11-24 | `6642446` | Remoção de referências ao `og-image` inexistente; consolidação da ausência de imagem social. |
| 2026-11-25 | `cec622c` | Favicon do GitHub em 48/96 px com fundo escuro e atribuição de licença. |
| 2026-11-25 | `880d991` | Revisão e ajuste de textos. |

### Fase 5 — Formulário de contato e fechamento atual (2026-12-03)
| Data | Commit | Marco |
|---|---|---|
| 2026-12-03 | `da83e77` | **Formulário Forminit completo**, padronização de 20 anos, favicon atualizado, correção de specs e validação de build. |

### Fase 6 — Certificados e imagens reais (2026-12-03 a 2026-12-04)
| Data | Commit | Marco |
|---|---|---|
| 2026-12-03 | `07ca8eb` | Upload e vinculação das imagens reais dos certificados em `public/img/`; `formacao.ts` passa a apontar para os arquivos, o diploma vira PNG e o antigo JPG é removido. |
| 2026-12-04 | `4bbf686` | Atualização da imagem do diploma (`diploma-curso-superior-ads.png`) para a versão sem assinatura. |

### 6.1 Detalhamento do marco do formulário (`da83e77`)
- `ContatoComponent` reescrito com:
  - Reactive Forms + Signals;
  - validação de nome, e-mail, assunto, mensagem, LGPD e anexo;
  - honeypot `_gotcha`;
  - upload acessível de até 4 MB;
  - envio `FormData` + `fetch` para o Forminit;
  - validação de `success` + `submission.hashId`;
  - feedback de sucesso/erro e fallback por e-mail.
- `contato.html` refatorado para **card único** com pills de canais diretos no topo.
- `contato.css` criado com layout responsivo, upload customizado, estados de erro e foco.
- Testes de contato ampliados para validação, envio, anexos e falhas.
- Specs de navbar, experiência, formação, início e 404 ajustados.
- Discurso de **20 anos** padronizado.
- `lastmod` do sitemap atualizado para **2026-12-03**.
- Build estático validado com **5 rotas pré-renderizadas** e sem avisos.

### 6.2 Detalhamento do marco de certificados (`07ca8eb`, `4bbf686`)
- **28 itens** em `FormacaoComponent`: 1 diploma (`diplomaAds`) + 27 certificados.
- Todos os campos `imagemUrl` foram vinculados a arquivos reais em `public/img/`; o arquivo-modelo `exemplo.jpg` deixou de ser usado.
- Diploma: `/img/diploma-curso-superior-ads.png`; o commit `4bbf686` atualizou a imagem para a versão sem assinatura.
- Certificados: imagens `.jpg` por curso/instituição, incluindo Alura, Curso em Vídeo, MicrocampSP, CENLEP, Senai, Google Labs e Núcleo Cultural Santo Expedito.
- `temImagem()` continua ativo como guarda: qualquer item futuro com `imagemUrl: 'exemplo.jpg'` não exibe imagem.
- As imagens são copiadas de `public/img/` para `dist/edevaldodasnevesmoura/browser/img/` no build estático.
- Nenhuma rota, metadado ou arquivo de descoberta precisou ser alterado por esse marco.

### 6.3 Entregas consolidadas
- [x] Angular standalone com 5 páginas de conteúdo + 404.
- [x] SSG de todas as rotas de conteúdo e fallback 404 com status correto.
- [x] `SeoService` com title, description, OG, Twitter, canonical condicional e `ProfilePage`.
- [x] JSON-LD global `Person` + `WebSite` e `sameAs` coerente.
- [x] URLs com barra final em links, canonical, `og:url` e sitemap.
- [x] `sitemap.xml`, `llms.txt`, `ai-catalog.json`, `robots.txt` e `404.html`.
- [x] Navbar com logos de tecnologias e perfis, sem bibliotecas de ícones.
- [x] Tema escuro, responsividade mobile, lightbox e zoom do diploma.
- [x] **28 imagens reais** de diploma e certificados vinculadas em `public/img/`, com `temImagem()` preservado como guarda.
- [x] Formulário Forminit com LGPD, anexos, honeypot e fallback por e-mail.
- [x] Suite Vitest corrigida e ampliada.
- [x] Favicons estáveis e versionados.
- [x] Remoção de referências a imagens sociais inexistentes.
- [x] Discurso profissional padronizado em 20 anos de TI.

---

## 7. Próximos Passos & Pendências

### Prioridade alta
- [ ] **Validar o envio real em produção** no Cloudflare Pages: `https://edevaldodasnevesmoura.com.br/contato/`.
  - Testar mensagem simples, consentimento LGPD, anexo válido, anexo inválido e mensagens de erro.
  - Confirmar recebimento no painel do Forminit.
- [ ] **Configurar Authorized Domains no Forminit** após validar em produção:
  - `edevaldodasnevesmoura.com.br`
  - `www.edevaldodasnevesmoura.com.br`
  - Remover `localhost` quando não for mais necessário.
- [ ] **Solicitar reindexação no Google Search Console** para acelerar a exibição de:
  - atualização de **20 anos de atuação**;
  - novo **ícone do GitHub** (favicon);
  - rota **`/contato/`** com o formulário.
- [ ] **Manter este `CONTEXTO.md` atualizado** a cada novo marco importante fechado.

### Prioridade média
- [ ] Conferir em produção:
  - `/sobre` → `/sobre/` com **308**;
  - 404 real com status **404**;
  - canonical e `og:url` com barra final;
  - ausência de `og:image`/`twitter:image`.
- [ ] Rodar **PageSpeed Insights** (mobile e desktop) e confirmar a meta de 100/100.
- [ ] Atualizar `lastmod` do `sitemap.xml` a cada alteração relevante de conteúdo.
- [ ] Validar em produção a exibição e o zoom das **28 imagens** de certificados/diploma em `https://edevaldodasnevesmoura.com.br/formacao/`, incluindo o novo PNG do diploma.
- [ ] Validar acessibilidade do formulário com leitor de tela e navegação por teclado.
- [ ] Verificar Core Web Vitals após cada entrega.

### Evoluções futuras (avaliar com o proprietário)
- [ ] Novas seções de conteúdo (ex.: projetos/cases) — atualizar rotas, títulos, descriptions, sitemap, `llms.txt` e `ai-catalog.json`.
- [ ] Ampliar testes de SEO por rota e snapshots de metadados.
- [ ] Automação de verificação de links internos e arquivos de descoberta.
- [ ] Monitoramento de disponibilidade e de envios do formulário.

> Marque cada item concluído e registre a data/commit correspondente no histórico.

---

## 8. Guia de Handoff Entre Modelos e Sessões

### 8.1 Ao iniciar uma nova sessão
1. Ler **`AGENTS.md`** (regras permanentes).
2. Ler **este `CONTEXTO.md`** (histórico e estado atual).
3. Conferir o repositório:
   ```bash
   git status
   git log -n 25 --oneline
   ```
4. Validar a base antes de alterar:
   ```bash
   npm test -- --watch=false
   npm run build
   ```
5. Só então propor ou implementar mudanças.

### 8.2 Modo `PLAN`
- Analisar, auditar, comparar alternativas e desenhar a solução.
- **Não editar arquivos.**
- Registrar a decisão acordada neste documento antes de partir para o `BUILD`.

### 8.3 Modo `BUILD`
- Implementar a mudança aprovada seguindo o padrão existente.
- Respeitar integralmente `AGENTS.md`.
- Se criar/remover rota:
  - atualizar `app.routes.ts` e `app.routes.server.ts`;
  - atualizar `sitemap.xml`, `llms.txt` e `ai-catalog.json`.
- Se alterar metadados:
  - `description` ≤155 caracteres;
  - canonical com barra final;
  - `comCanonical: false` apenas em páginas sem URL canônica.
- Rodar **`npm test -- --watch=false`** e **`npm run build`**.
- Confirmar geração em `dist/edevaldodasnevesmoura/browser`.
- Atualizar `CONTEXTO.md` com data, commit, entrega e novas pendências.

### 8.4 Regras de ouro
- **`AGENTS.md` manda.** Este documento complementa, nunca substitui.
- Não instalar bibliotecas de ícones, fontes externas ou SDKs desnecessários.
- Não usar `window`/`document` sem `isPlatformBrowser`.
- Não criar `og:image`/`twitter:image` nem referenciar arquivos inexistentes.
- Não remover `public/404.html` nem incluí-lo no sitemap.
- Não remover o `TrailingSlashUrlSerializer`.
- Não perder a limpeza de `robots` no `ngOnDestroy` da 404.
- Não perder a restauração de `body.style.overflow` no `ngOnDestroy` da Formação.
- Manter o discurso profissional coerente: **20 anos de atuação em TI**.

### 8.5 Comandos úteis
```bash
npm start                    # dev server em http://localhost:4200
npm test -- --watch=false    # testes unitários (Vitest)
npm run build                # build SSG de produção
node dist/edevaldodasnevesmoura/server/server.mjs  # servir SSR localmente
```

---

**Fim do registro.** Ao encerrar uma sessão com mudanças relevantes, atualize o histórico, o estado técnico e as pendências deste arquivo.
