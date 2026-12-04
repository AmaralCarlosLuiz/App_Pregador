# 📐 Padrão Institucional HSF — Responsividade Multi-Tela & Modo Projeção (Auditório)

> **Hospital São Francisco na Providência de Deus (HSF)**  
> **Setor:** TI Corporativo & Inovação Digital  
> **Projeto de Referência:** Sistema Sabbaga — PEP Transplante Renal (UTR)  
> **Stack Alvo:** React 18/19 + TypeScript + Tailwind CSS v4 + Lucide Icons  
> **Finalidade:** Guia técnico reutilizável para garantir visualização nítida, proporcional e objetiva em qualquer tela, monitor, TV ou projetor do parque hospitalar (de **800×600 SVGA** até **4K**).

---

## 1. 🎯 Problema Resolvido no Ambiente Hospitalar

Em hospitais e ambientes corporativos, os sistemas web rodam em um parque heterogêneo de dispositivos:
* **Projetores de Auditório antigos (SVGA `800×600` ou XGA `1024×768`)** — baixa resolução, pouca altura útil (~`500px` livres) e lâmpadas que lavam cores claras e bordas suaves.
* **Projetores que recebem Full HD (`1920×1080`) e reduzem opticamente** — o navegador acha que está num monitor de mesa de perto, mas a plateia está a 10 metros.
* **Notebooks corporativos (`1366×768`) com escala do Windows em `125%` ou `150%`** — o viewport lógico cai para `1092×614` ou `910×512`.
* **Monitores clínicos 4:3 antigos (`1024×768` / `1280×1024`)** em postos de enfermagem.
* **Monitores Full HD (`1920×1080`), Ultrawide, 4K e TVs (32" a 65")**.
* **Tablets e celulares** durante passagem de visita.

### Por que o Zoom do navegador (`Ctrl +`) quebra sistemas tradicionais?
1. A **Sidebar fixa** (`288px`) continua consumindo 35%–50% da tela quando o viewport lógico encolhe.
2. **Media Queries** (`md:`, `lg:`) medem a janela inteira, não o espaço útil real do `<main>`, espremendo grids de 4–6 colunas em `500px`.
3. **Header + Footer fixos (`fixed bottom-0`)** consomem mais de 50% da altura em telas de `600px`.
4. **Micro-fontes em pixels fixos** (`text-[9px]`, `text-[10px]`, `text-[11px]`) não escalam com `rem`.

---

## 2. 🏗️ Arquitetura dos 5 Pilares

```mermaid
flowchart LR
    A["1. Hook useDisplayMode<br/>Monitora W × H, DPR e Fullscreen"] --> B["2. Shell Adaptativo<br/>Drawer < 960px · Auto-colapso < 1280px<br/>Header Compacto · Footer Estático <= 720px"]
    A --> C["3. Escala Fluida Raiz (rem)<br/>clamp() automático + Escala 90%–140%"]
    B --> D["4. CSS Container Queries (@container)<br/>Grids respondem ao espaço real do main"]
    C --> D
    E["5. Modo Projeção / Auditório<br/>1 Clique no Header ou Alt+P"] --> B
    E --> C
    E --> F["Alto Contraste para Projetor<br/>Bordas nítidas + Piso tipográfico"]
```

---

## 3. 📊 Matriz de Comportamento Automático por Resolução

| Resolução / Cenário | Sidebar | Header | Footer | Escala Raiz (`rem`) | Grids (`@container`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SVGA / Projetor (`800×600`)** | **Menu Gaveta (*Drawer*)** — 100% da largura livre | Compacto (`56px`, sem subtítulo longo) | **Estático** (libera ~50px verticais) | Fluido (`~15px`) | 1 a 2 colunas amplas |
| **XGA / Posto antigo (`1024×768`)** | **Auto-recolhida** (apenas ícones, `80px`) | Compacto | Automático (estático se `H ≤ 720px`) | Fluido (`~15.2px`) | 2 a 3 colunas |
| **Notebook (`1366×768`) c/ DPI 125%** | Auto-recolhida / Drawer conforme largura lógica | Compacto se `H ≤ 720px` | **Estático** se `H ≤ 720px` | Fluido (`~15.5px`) | 2 a 4 colunas |
| **Desktop Full HD (`1920×1080`)** | Expandida (`272px–288px`) | Padrão institucional | Fixo no rodapé | Padrão (`~16.4px`) | Completo (4 a 6 colunas) |
| **Ultrawide / 4K (`2560×1440+`)** | Expandida | Padrão institucional | Fixo no rodapé | Fluido até `17.5px` | Container fluido `max-w-[1600px]` |
| **Modo Projeção (`Alt+P`)** | **Drawer oculto** (100% foco) | Compacto + destaque vermelho | **Estático** | **`115%` proporcional** (ou `90%–140%`) | Alto contraste + piso `0.78rem` |

---

## 4. 🧩 Implementação Reutilizável (Passo a Passo)

### Passo 1 — Hook Corporativo `src/hooks/useDisplayMode.ts`
Centraliza toda a inteligência de viewport, persistência em `localStorage`, atalho `Alt+P` e Fullscreen API:

* **Atributos sincronizados automaticamente no `<html>`:**
  * `data-display-mode="auto | standard | projector"`
  * `data-viewport-tier="mobile | projector-svga | projector-xga | laptop | desktop | ultrawide"`
  * `data-short-viewport="true | false"` (`window.innerHeight <= 720`)
  * `data-compact-header="true | false"` (`height <= 720 || width < 1100 || isProjectorMode`)
  * `data-static-footer="true | false"` (`height <= 720 || width < 960 || isProjectorMode`)
* **Regras de Sidebar:**
  * `useDrawerSidebar = width < 960 || isProjectorMode`
  * `shouldAutoCollapseSidebar = !useDrawerSidebar && width < 1280`
* **Arquivo de referência completo:** `src/hooks/useDisplayMode.ts`.

---

### Passo 2 — CSS Base Fluido & Modo Projeção (`src/index.css`)

Adicione na camada base (`@layer base`) e no escopo global do `index.css`:

```css
@layer base {
  html {
    /* Escala fluida corporativa (800px -> ~14.8px | 1440px -> ~15.7px | 4K -> 17.5px) */
    font-size: clamp(14.75px, 0.14vw + 13.7px, 17.5px);
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
  }

  body {
    margin: 0;
    padding: 0;
    min-height: 100vh;
    overflow-x: clip;
  }
}

/* MODO PROJEÇÃO / AUDITÓRIO (Alto Contraste para Projetores) */
html[data-display-mode="projector"] {
  --hsf-areia: #EDE3D8;
  --hsf-bege: #B3967E;
  --hsf-marrom-cinza: #4A322C;
}

html[data-display-mode="projector"] .hsf-card {
  background: #FFFFFF;
  border-color: #B3967E;
  box-shadow: 0 6px 20px -2px rgba(60, 24, 16, 0.14);
}

html[data-display-mode="projector"] .hsf-input {
  background-color: #FFFFFF;
  border-color: #A68C6D;
  color: #231009;
  font-weight: 500;
}

/* Piso mínimo de legibilidade em auditórios: impede micro-fontes em px */
html[data-display-mode="projector"] [class*="text-[9px]"],
html[data-display-mode="projector"] [class*="text-[10px]"],
html[data-display-mode="projector"] [class*="text-[11px]"] {
  font-size: 0.78rem !important;
  line-height: 1.25rem !important;
}

/* Rodapé deixa de ser fixo em telas baixas (800x600 / 1366x768) ou Modo Projeção */
html[data-static-footer="true"] .hsf-footer {
  position: static !important;
  padding: 0.65rem 1.25rem;
}

html[data-static-footer="true"] main.hsf-main-content {
  padding-bottom: 1.75rem !important;
}

/* Rolagem horizontal suave para tabelas densas sem quebrar a página */
.hsf-table-scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-gutter: stable;
}
```

---

### Passo 3 — Shell Global (`App.tsx`, `Header.tsx`, `Sidebar.tsx`)

1. **Container `<main>` com CSS Container Queries (`@container`) e `min-w-0`:**
   ```tsx
   <div className="flex flex-1 relative min-w-0">
     <Sidebar
       isDrawerMode={display.useDrawerSidebar}
       drawerOpen={drawerOpen}
       onCloseDrawer={() => setDrawerOpen(false)}
       /* ... */
     />
     <main className="@container hsf-main-content flex-1 min-w-0 p-3 sm:p-5 lg:p-6 max-w-[1600px] mx-auto w-full pb-24 overflow-x-clip">
       {/* Conteúdo das rotas / módulos */}
     </main>
   </div>
   ```
   > **Regra Crítica:** Nunca omita `min-w-0` no container `flex-1` nem na `div` pai. Sem `min-w-0`, qualquer `<table>` interna larga força o flex item a ultrapassar a largura do viewport e gera scroll horizontal na página inteira.

2. **Header Adaptativo (`Header.tsx`):**
   * Renderiza botão hambúrguer (`<Menu />`) quando `display.useDrawerSidebar === true`.
   * Reduz altura (`h-14`) e oculta subtítulos longos quando `display.useCompactHeader === true`.
   * Inclui botão **`Tela / Projeção`** com popover contendo:
     * Diagnóstico ao vivo da resolução detectada (`viewport.label`).
     * Modos: **Automático**, **Padrão Clínico** e **Projeção / Auditório**.
     * Escala proporcional: `Auto | 90% | 100% | 115% | 125% | 140%`.
     * Botão **Tela Cheia** (Fullscreen API) e atalho **`Alt + P`**.

3. **Sidebar Híbrida (`Sidebar.tsx`):**
   * `>= 1280px`: Expandida (com toggle manual).
   * `960px–1279px`: Auto-recolhida para barra de ícones (`w-20`), expansível manualmente.
   * `< 960px` ou Modo Projeção: Sai do fluxo e vira **Drawer** sobreposto com backdrop escuro, fechamento automático ao navegar e suporte à tecla `ESC`.

---

### Passo 4 — CSS Container Queries (`@container`) nos Componentes Internos

No Tailwind CSS v4, `@container` é nativo (sem plugins externos). Use os prefixos `@md:`, `@lg:`, `@xl:`, `@4xl:`, `@5xl:` nos grids dentro de `<main>`:

```tsx
{/* Exemplo: 4 Cards KPI que se adaptam ao ESPAÇO REAL do <main> */}
<div className="grid grid-cols-1 @md:grid-cols-2 @5xl:grid-cols-4 gap-3.5 @4xl:gap-4">
  ...
</div>

{/* Exemplo: Linha de 6 campos de formulário */}
<div className="grid grid-cols-2 @xl:grid-cols-3 @4xl:grid-cols-6 gap-3">
  ...
</div>

{/* Exemplo: Tabela clínica protegida contra esmagamento de colunas */}
<div className="hsf-table-scroll">
  <table className="w-full min-w-[760px] text-left text-sm">
    ...
  </table>
</div>
```

---

## 5. 🛡️ Boas Práticas Obrigatórias (Regras de Ouro UX/UI)

| Faça ✅ | Evite ❌ |
| :--- | :--- |
| Use `rem` (classes Tailwind padrão `text-xs`, `text-sm`, `text-base`) para que tudo escale proporcionalmente | Hardcodar fontes minúsculas (`text-[9px]`, `text-[10px]`) em dados clínicos críticos |
| Use `@container` (`@md:`, `@4xl:`, `@5xl:`) para grids dentro de layouts com Sidebar | Confiar apenas em `md:` / `lg:` da janela quando existe Sidebar lateral fixa |
| Converta Footer fixo para `static` quando `height <= 720px` | Manter `Header` + `Footer` fixos comendo > 120px verticais em telas de `600px` |
| Envolva tabelas densas em `.hsf-table-scroll` com `min-w-[...]` | Deixar colunas de tabela quebrarem palavras letra por letra em 800×600 |
| Mantenha larguras fixas (`w-[...]`) em badges/botões de estado no cabeçalho | Deixar badges mudarem de largura dinamicamente (causa *Layout Shift / CLS*) |
| Use `Alt + P` / botão `Projeção` com alto contraste para auditórios | Depender exclusivamente do `Ctrl +` do navegador em telões de projeção |

---

## 6. 🎤 Guia Rápido de Operação em Auditórios e Reuniões

Antes de iniciar uma apresentação no auditório ou sala de reunião:
1. Conecte o cabo HDMI/VGA no projetor (o sistema já detecta automaticamente se a resolução cair para `800×600` ou `1024×768`).
2. Caso o telão esteja longe da plateia ou o projetor esteja recebendo sinal Full HD reduzido:
   * Pressione **`Alt + P`** (ou clique em **`Tela`** no canto superior direito → **`Projeção / Auditório`**).
   * Se desejar ampliar ainda mais, escolha **`125%`** ou **`140%`** em *Escala Proporcional* e clique em **`Tela Cheia`**.
3. Para trocar de página no Modo Projeção, clique no botão de **Menu (`☰`)** no canto superior esquerdo (o menu abre em gaveta e fecha sozinho após a seleção).
4. Ao terminar a apresentação, pressione **`Alt + P`** novamente (ou clique em **`Reset`**) para retornar ao modo **Automático**.

---

## 7. ✅ Checklist de Validação Multi-Resolução (QA antes de Produção)

Antes de liberar qualquer novo projeto ou versão em produção no HSF, testar no DevTools (Modo Responsivo) todas as 6 resoluções abaixo:

- [ ] **`800 × 600` (Projetor SVGA):** Sidebar virou Drawer (`☰`), Header compacto, Footer estático, 0 scroll horizontal na página, KPIs em 2×2 legíveis.
- [ ] **`1024 × 768` (Projetor XGA / Monitor 4:3):** Sidebar auto-colapsada em ícones, formulários e tabelas sem texto cortado.
- [ ] **`1366 × 768` (Notebook Corporativo):** Aproveitamento vertical limpo (mesmo simulando Zoom 125%).
- [ ] **`1920 × 1080` (Monitor Clínico Full HD):** Visual institucional completo preservado, 4 KPIs em linha.
- [ ] **`2560 × 1440` (Monitor QHD / 4K):** Conteúdo fluido sem micro-fontes nem margens excessivas.
- [ ] **Modo Projeção (`Alt + P`) + Escala `125%`:** Alto contraste ativo, bordas nítidas, sem sobreposição de botões ou quebra de layout.

---

## 8. 📋 Prompt Pronto para Replicar em Outros Projetos HSF

> Copie e cole o bloco abaixo ao iniciar ou atualizar outros projetos web da TI HSF:
>
> ```text
> Implemente o Padrão Institucional HSF de Responsividade Multi-Tela & Modo Projeção
> conforme o documento DOCs/PADRAO_RESPONSIVIDADE_MULTI_TELA_E_MODO_PROJECAO_HSF.md:
> 1. Crie o hook src/hooks/useDisplayMode.ts com detecção em tempo real de viewport (W×H, DPR),
>    modos Automático / Padrão / Projeção (atalho Alt+P), escala proporcional em rem (90%–140%) e Fullscreen.
> 2. Configure em src/index.css a escala fluida clamp() na raiz <html>, o tema de alto contraste
>    html[data-display-mode="projector"] (com piso mínimo de fonte 0.78rem) e Footer estático em telas <= 720px.
> 3. Converta a Sidebar em Drawer deslizante para larguras < 960px ou Modo Projeção, com auto-colapso
>    entre 960px e 1279px, e adicione o botão/popover de Exibição & Projeção no Header.
> 4. Ative @container no <main> (com min-w-0 e overflow-x-clip) e adapte grids e tabelas (.hsf-table-scroll)
>    para validação limpa em 800×600, 1024×768, 1366×768, 1920×1080 e 4K.
> ```

