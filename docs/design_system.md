# Design System & Manual da Marca - Minha Agenda

Este documento padroniza a linguagem visual, paleta de cores, componentes de UI, tipografia e padrões de interação de todo o ecossistema "Minha Agenda".

---

## 1. Fundamentos Visuais

### Tema Base
* **Estilo Geral:** Modern Dark Mode com Neumorphism sutil e Glassmorphism.
* **Fundo Principal (`Background`):** `bg-background` (`slate-950` / `oklch(0.141 0.005 285.823)`).
* **Superfície dos Cards (`Card`):** `bg-card` (`slate-900/90` / `oklch(0.21 0.006 285.885)`) com efeito vidro `backdrop-blur-md`.
* **Bordas (`Border`):** `border-border` (`slate-800` / `oklch(0.274 0.006 286.033)`).
* **Bordas dos Cards:**
  * Padrão: `border border-border bg-card`
  * Quadradinho/Checkbox: `border border-foreground/40 bg-background hover:border-foreground/80`
  * Hover do Card: `hover:border-border/80`

### Raios de Curvatura (Border Radius)
* **Cards Principais:** `rounded-xl` (12px)
* **Modais e Diálogos:** `rounded-2xl` (16px)
* **Botões e Campos de Entrada:** `rounded-lg` (8px)
* **Badges e Pílulas:** `rounded-full` (9999px)

### Tipografia
* **Família de Fontes:** Inter / Outfit (Sans-serif moderna e limpa).
* **Títulos de Página (`h1`):** `text-2xl font-bold tracking-tight text-foreground sm:text-3xl`
* **Subtítulos:** `text-sm text-muted-foreground`
* **Títulos de Cards (`h3`):** `text-sm font-semibold text-foreground`
* **Números e Contadores:** `tabular-nums font-semibold`

---

## 2. Paleta de Cores de Contexto e Disciplinas

### Cores de Contexto
* **PROFISSIONAL:** Índigo / Violeta (`bg-indigo-500/10 text-indigo-400 border-indigo-500/20`)
* **ACADÊMICO:** Esmeralda / Ciano (`bg-emerald-500/10 text-emerald-400 border-emerald-500/20`)
* **PESSOAL:** Rosa / Âmbar (`bg-rose-500/10 text-rose-400 border-rose-500/20`)

### Paleta de Disciplinas Acadêmicas (UnB)
| Nome da Cor | Valor Hexadecimal | Estilo Badge Dinâmico |
| :--- | :--- | :--- |
| **Verde UnB** | `#006633` | `bg-[#006633]/20 text-[#006633] border-[#006633]/45` |
| **Azul** | `#3b82f6` | `bg-[#3b82f6]/20 text-[#3b82f6] border-[#3b82f6]/45` |
| **Roxo** | `#8b5cf6` | `bg-[#8b5cf6]/20 text-[#8b5cf6] border-[#8b5cf6]/45` |
| **Âmbar** | `#f59e0b` | `bg-[#f59e0b]/20 text-[#f59e0b] border-[#f59e0b]/45` |
| **Rosa** | `#ec4899` | `bg-[#ec4899]/20 text-[#ec4899] border-[#ec4899]/45` |
| **Ciano** | `#06b6d4` | `bg-[#06b6d4]/20 text-[#06b6d4] border-[#06b6d4]/45` |

---

## 3. Cores de Status e Urgência

* **Atrasada / Urgência Crítica (Score > 30 ou Faltas no Limite):**
  - Estilo: `bg-destructive/15 text-destructive border-destructive/30`
  - Ícone: Ícone de Chama (`FlameclassName="size-3.5"`) ou Alerta (`AlertTriangle`)
* **Atenção / Urgência Média (Score 5 a 30):**
  - Estilo: `bg-amber-500/15 text-amber-400 border-amber-500/30`
* **Normal / Segura (Score < 5):**
  - Estilo: `bg-muted text-muted-foreground border-border/40`
* **Concluída / Arquivada (Score 0.0):**
  - Estilo: `bg-muted/50 text-muted-foreground border-border/30 line-through opacity-60`

---

## 4. Estrutura de Layout de Páginas

Toda tela do Minha Agenda segue o mesmo esqueleto responsivo:

1. **Cabeçalho (`Header`):**
   - Lado Esquerdo: Ícone da página + Título `h1` + Contador Badge + Subtítulo descritivo.
   - Lado Direito: Botão primário com ícone (`+ Novo...`).
2. **Barra de Métricas (`Summary Bar`):**
   - Grade de 4 cards estatísticos (`grid grid-cols-2 lg:grid-cols-4 gap-3`).
   - Cada card possui ícone com anel de destaque + número grande em `tabular-nums` + legenda.
3. **Barra de Ferramentas (`Toolbar`):**
   - Abas de contexto à esquerda (`TabsList className="bg-card border border-border"`).
   - Campo de busca rápida + Seletor de status à direita.
4. **Fila de Cards (`List Queue`):**
   - Lista vertical encadeada com espaçamento `gap-3`.

---

## 5. Padrões de Interação e UX

### Confirmação em 2 Toques (Double-Tap Pattern)
* Aplicado a todas as ações críticas (exclusão de itens, registro de faltas, conclusão de tarefas).
* **1º Toque:** Ativa o estado de confirmação por 3 segundos com feedback visual em tempo real (0 deslocamento de layout).
* **2º Toque:** Executa a ação.

### Atualização Otimista (Optimistic UI)
* Mutações de estado acontecem instantaneamente no React local, reordenando ou atualizando a tela sem recarregar a árvore DOM nem pular a barra de rolagem do usuário.
* Atualização do backend acontece em segundo plano de forma silenciosa (`silent: true`).

### Regra Híbrida de Auto-Omissão de Tarefas Concluídas
* Mantém visíveis na visão "Todas" apenas tarefas concluídas cuja data de entrega seja hoje/futura OU que foram concluídas no dia de hoje.
* Omite automaticamente tarefas concluídas antigas para evitar poluição visual.

---

## 6. Formulários e Modais (`Dialog`)

* **Backdrop:** `bg-black/80 backdrop-blur-sm`
* **Contêiner:** `border-border bg-card text-card-foreground sm:max-w-md rounded-xl p-6`
* **Campos Obrigatórios:** Marcados com asterisco vermelho `<span className="text-destructive">*</span>`.
* **Mensagens de Erro:** Exibidas diretamente abaixo do campo em texto vermelho `<span className="text-xs text-destructive font-medium">`.
* **Rodapé:** Botão *"Cancelar"* estilo outline à esquerda / botão de ação estilo primário à direita.

---

## 7. Preparação para Temas Customizados (Theme Switcher)

O Minha Agenda foi desenhado utilizando **Variáveis CSS Nativas (`OKLCH`)** importadas no `globals.css`:
* `--background` / `--foreground`
* `--card` / `--card-foreground`
* `--popover` / `--popover-foreground`
* `--primary` / `--primary-foreground`
* `--secondary` / `--secondary-foreground`
* `--muted` / `--muted-foreground`
* `--accent` / `--accent-foreground`
* `--destructive` / `--border` / `--input` / `--ring`

Como todas as telas consomem estritamente essas variáveis do Shadcn UI/Tailwind CSS v4, a futura implementação do suporte a temas dinâmicos (ex: *OLED Midnight*, *Cyberpunk Neon*, *Nord Frost*, *Dracula*) dependerá apenas de redefinir estas variáveis no CSS, sem alterar uma única linha de código nos componentes JSX!

