import React, { useState, useMemo } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  BookOpen,
  Search,
  Copy,
  Check,
  Code2,
  Eye,
  FileText,
  TrendingUp,
  FolderKanban,
  Globe,
  Database,
  Layers,
  Sparkles,
  ChevronRight
} from "lucide-react";

export const MANUAL_MARKDOWN = `# Manual do Usuário - LimiteLog (Calculadora Logística)

Bem-vindo ao **LimiteLog**, uma aplicação integrada de planejamento estratégico, análise de capacidade e controle de projetos, esforços financeiros, despesas plurianuais e cotações cambiais.

---

# 1. Visão Geral do Sistema

O **LimiteLog** foi concebido para atender às demandas de planejamento orçamentário e logístico com alto nível de precisão. O sistema opera prioritariamente no modo *offline-first* (armazenamento seguro no navegador via LocalStorage), garantindo que suas alterações sejam salvas automaticamente sem necessidade de conexão contínua com a internet.

## Principais Funcionalidades
- **Gestão de Projetos:** Cadastro de iniciativas vinculadas a Parques operacionais e definição de moedas (BRL, USD, EUR).
- **Controle de Despesas:** Planejamento plurianual de desembolsos em moeda de origem com conversão automática para Real (BRL).
- **Alocação de Esforços:** Definição de esforços orçamentários por ano e por projeto.
- **Distribuições e TDA:** Cálculo do Teto de Disponibilidade Orçamentária e taxas de alocação.
- **Painel Analítico Avançado:** Gráficos interativos de uso de limite, detalhamento em colunas e alternância de séries (Barra, Esforço, TDA).
- **Câmbio & Cotações:** Tabela histórica e projetada de taxas cambiais para conversões automáticas.
- **Definição de Pacotes:** Parametrização anual das diretrizes e limites dos Pacotes A, B, C e D (ICA 400-2), com suporte a clonagem entre anos e visão matricial plurianual.
- **Segurança & Backup:** Exportação e restauração completa de dados em formato JSON.

---

## 1.1. Navegação Superior

A barra de navegação superior permite transitar entre as principais seções da aplicação:

| Seção | Ícone | Finalidade |
| :--- | :--- | :--- |
| **Projetos** | 📁 | Gestão direta do portfólio de projetos, despesas, esforços e detalhamento. |
| **Analítico** | 📈 | Gráficos consolidados de capacidade, esforço vs. teto e matriz de uso. |
| **Cotações** | 🌐 | Cadastro e edição das cotações cambiais anuais de moedas estrangeiras. |
| **Pacotes** | 📦 | Cadastro e gestão das descrições dos pacotes de prioridade (A, B, C e D) por ano. |
| **Manual** | 📖 | Este guia interativo com instruções detalhadas de operação do sistema. |
| **Backup** | 🗄️ | Exportação de snapshots, importação de dados e restauração. |

---

## 1.2. Gestão de Projetos

### 1.2.1 Seleção e Criação de Projetos
- Na barra lateral esquerda (ajustável e colapsável), selecione um projeto existente para editar suas informações ou clique no botão **"+ Novo Projeto"**.
- Para cada projeto, defina:
  - **Sigla:** Identificação militar resumida da iniciativa (ex.: F-5M, A-29).
  - **Parque:** Selecione a unidade responsável (PAMA-GL, PAMA-SP, PAMA-LS e PAMB-RJ). A aplicação aplica automaticamente a paleta temática correspondente.
  - **SILOMS:** Código de identificação do projeto no sistema de logística aeronáutica.
  - **Disponibilidade:** Percentual inteiro (0 a 100, valor padrão 0) posicionado à direita do campo SILOMS, onde o valor informado corresponde ao fator decimal multiplicado por 0,01 (ex.: 10 corresponde a 0,1 ou 10%). Define a fração das aeronaves distribuídas (TDA) consideradas disponíveis no ano.
  - **Esforço Anual Típico por Célula Disponível (EATCD):** Campo numérico inteiro (≥ 0, valor padrão 0) posicionado à direita do campo Disponibilidade. Quando maior que zero e houver aeronaves disponíveis no exercício (TDA × Disponibilidade × 0,01 > 0), caso a razão entre as Horas de Voo apontadas no ano e o número médio de aeronaves disponíveis (HV / (TDA × Disponibilidade × 0,01)) seja superior ao EATCD do projeto, um símbolo de alerta (⚠️) é exibido automaticamente no respectivo campo de HV na matriz comparativa do painel.
  - **Nomenclatura:** Descrição completa do projeto e seus objetivos operacionais.
  - **Equipe e Motor:** Designação do Gerente DIRMAB, Coordenador PARQUE, Gerente COPAC e tipo de Motor.

### 1.2.2 Abas de Trabalho do Projeto
Ao selecionar um projeto, você terá acesso a quatro abas de trabalho:
1. **Despesas:** Lançamento de despesas anuais previstas ou contratadas. O sistema calcula o valor em BRL multiplicando a despesa pela cotação do respectivo ano.
2. **Esforços:** Registro da carga de esforço financeiro/orçamentário planejado para cada exercício.
3. **Distribuições:** Percentuais ou pesos de partição orçamentária do projeto entre anos.
4. **Detalhamento:** Visão consolidada de indicadores e métricas financeiras daquele projeto individual.

---

## 1.3. Módulo Analítico & Gráfico de Uso

O módulo **Analítico** reúne o consolidado de todos os projetos cadastrados, permitindo visualizar a relação entre o **Esforço Planejado**, o **TDA (Teto de Disponibilidade)** e o consumo efetivo.

### 1.3.1 Controles Interativos do Gráfico
No canto superior direito da área do gráfico de uso, você encontra botões de alternância rápida:
- **BARRA:** Exibe ou oculta as barras empilhadas que representam a composição dos projetos ano a ano. Ocultar as barras permite focar exclusivamente na comparação das linhas de tendência.
- **ESFORÇO:** Alterna a visibilidade da linha de Esforço total planejado.
- **TDA:** Alterna a visibilidade da linha de Limite/Teto (TDA).
- **Exportar Imagem:** Permite baixar o gráfico atual em formato PNG de alta resolução para inclusão em relatórios e apresentações.

### 1.3.2 Painel de Detalhamento
- Ao passar o cursor (hover) sobre uma barra ou período no gráfico, abre-se o painel de contexto com o detalhamento dos projetos participantes.

---

## 1.4. Cotações Cambiais

O módulo **Cotações** gerencia as taxas de conversão de moedas estrangeiras para Real (BRL):
- As cotações são registradas por **Ano** e por **Moeda** (USD - Dólar Americano, EUR - Euro).
- Toda alteração nas cotações reflete instantaneamente no cálculo das despesas convertidas em todos os projetos associados àquela moeda e exercício.
- O Real Brasileiro (BRL) possui taxa fixa de conversão 1,00.

---

## 1.5. Módulo Pacotes (Priorização Plurianual)

O módulo **Pacotes** gerencia a definição anual das diretrizes de priorização de despesas (Pacotes A, B, C e D).

### 1.5.1 Codificação por Cores e Prioridade
Cada pacote possui uma cor representativa e estabelece uma gradação hierárquica de prioridade para a tomada de decisão:
- **Pacote A (Azul):** Prioridade máxima.
- **Pacote B (Verde):** Prioridade alta.
- **Pacote C (Amarelo):** Prioridade média.
- **Pacote D (Vermelho):** Prioridade básica.

### 1.5.2 Especificação por Ano
- **Seleção e Adição de Ano:** Utilize os seletores rápidos de anos já cadastrados ou clique no botão **"Adicionar Ano"** para digitar e registrar qualquer exercício novo (passado ou futuro).
- **Cartões de Edição:** Quatro áreas de texto dedicadas para descrever detalhadamente o escopo, limites de **esforço aéreo**, **orçamento**, diretrizes regulatórias e outros critérios específicos aplicáveis àquele exercício.
- **Contador de Caracteres:** Acompanhamento dinâmico da extensão de texto de cada pacote no topo de cada cartão.
- **Salvar Configurações:** As alterações são salvas diretamente no armazenamento local com feedback imediato.
- **Exclusão com Confirmação Integrada:** Botão **"Excluir este Ano"** com diálogo de segurança incorporado à interface (*in-app*), dispensando janelas modais externas e garantindo confiabilidade no navegador.

### 1.5.3 Clonagem / Duplicação entre Anos
- Permite replicar rapidamente todo o conjunto de descrições dos pacotes de um ano de origem para um ano de destino.
- Ideal para agilizar o planejamento de novos exercícios que mantêm premissas semelhantes às de anos anteriores, necessitando apenas de ajustes pontuais.

### 1.5.4 Visão Geral Plurianual (Tabela)
- Alternância entre o modo **"Especificar"** (edição detalhada) e o modo **"Tabela Geral"** (matriz comparativa).
- Exibe todos os anos cadastrados em formato tabular, com colunas identificadas pelas respectivas cores dos Pacotes A, B, C e D.
- **Busca em Tempo Real:** Campo de pesquisa dinâmica para localizar termos técnicos, anos ou palavras-chave presentes em qualquer pacote.
- **Ações Rápidas na Tabela:** Botão de edição direta (que direciona automaticamente para a aba de especificação daquele ano) e botão de exclusão com confirmação rápida.

---

## 1.6. Backup, Exportação e Restauração

Para garantir a total soberania dos seus dados:
- **Exportar Backup:** Baixa um arquivo com extensão \`.json\` contendo o estado integral dos seus projetos, esforços, despesas, distribuições, cotações e pacotes.
- **Importar Backup:** Permite carregar um arquivo \`.json\` previamente salvo em outro computador ou navegador.
- **Restaurar Padrões:** Reverte a base para os dados de exemplo oficiais do sistema caso deseje reiniciar uma simulação.

---

## 1.7. Atalhos & Dicas de Produtividade

1. **Redimensionar Barra Lateral:** Arraste a linha divisória entre a lista de projetos e a área principal para adequar o espaço à sua tela.
2. **Modo Recolhido:** Clique no botão de colapsar a barra lateral para ganhar espaço máximo em resoluções menores.
3. **Persistência Segura:** Todas as edições de valores são salvas imediatamente no armazenamento local do seu navegador.

# 2. Caracterização de Despesas

As despesas são caracterizadas por uma data inicial e uma data final, podendo ser plurianuais.
Deve-se priorizar o lançamento de despesas plurianuais, o que nem sempre é adequado em despesas de *backlog*, como será visto adiante.

## 2.1. Despesa Residual e Backlog

Uma despesa pode ser caracterizada como "residual" ou "backlog".

### 2.1.1 Residual

A despesa residual é consequência direta das condições de suportabilidade logística intrínsecas ao projeto. Como exemplo, podemos considerar:
- inspeções calendáricas e horárias;
- média histórica de reparos não programados;
- renovação de publicações e cartões GPS.

Ou seja, compreende eventos que naturalmente surgem no decorrer da operação do projeto e que podem ser caracterizados de forma plurianual.

### 2.1.2 Backlog

A despesa de *backlog* tem por objetivo **recuperar uma defasagem logística**, como, por exemplo:
- aquisição de equipamentos em falta;
- aquisição de itens para restabelecimento de um estoque de giro adequado;
- realização de inspeções ou manutenções acumuladas de exercícios anteriores;
- ações para elevação da distribuição de aeronaves.

Ou seja, compreende eventos pontuais para resgatar ou elevar a condição de suportabilidade almejada, não ocorrendo necessariamente de forma plurianual.

## 2.2. Despesas Mensais e Horárias e suas Variações (Recorrente e Pontual)

Uma despesa pode ser caracterizada como "mensal" ou "horária", aplicando-se as variações "recorrente" e "pontual".

### 2.2.1 Mensal

A despesa mensal ocorre com frequência mensal e **independe do esforço aéreo**. Como exemplo, podemos citar:
- inspeção calendárica de assento ejetável;
- inspeção calendárica de célula de aeronave;
- atualização de cartão GPS e publicações técnicas;
- suporte técnico de representante de fábrica.

A despesa "mensal" é classificada como "recorrente" quando se deseja representá-la com uma frequência mensal preestabelecida, ou seja, a cada X meses.
Já a modalidade "pontual" aplica-se a determinado mês do ano.

### 2.2.2 Horária

A despesa horária ocorre com frequência horária e **depende diretamente do esforço aéreo**. Como exemplo, podemos citar:
- inspeção horária de motor e célula;
- reparos não programados;
- módulos contratuais relacionados ao esforço aéreo.

A despesa horária "recorrente" equivale à despesa por hora de voo.
Já a modalidade "pontual" aplica-se com determinada periodicidade, ou seja, a cada X horas de esforço aéreo.

A despesa "pontual" ainda apresenta as variantes "hora inicial" e "pular a cada X horas":
- A variante **"hora inicial"** tem o intuito de antecipar a incidência da despesa. Por exemplo: se uma despesa ocorre a cada 1.000 horas, mas já se passaram 700 horas, a "hora inicial" corresponde a 700; desse modo, após 300 horas adicionais (e não 1.000 horas), a despesa se fará presente.
- A variante **"pular a cada X horas"** permite que a despesa não seja computada em determinados intervalos. Isso pode ser útil, por exemplo, quando a despesa reflete uma inspeção menor (ex.: HSI de motor) que não precisará ser repetida quando for executada uma inspeção maior concomitante (ex.: *overhaul* programado de motor).

## 2.4. Pacotes

Os pacotes são utilizados na priorização das despesas, sendo classificados como A, B, C e D em ordem de prioridade.

A definição geral de pacotes é encontrada na ICA 400-2, podendo ser complementada com aspectivos especificos relacionados a limites de **esforço áereo**, **orçamento** entre outros, aplicável a cada exercício financeiro.

`;

export default function ManualView() {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"rendered" | "raw">("rendered");
  const [copied, setCopied] = useState(false);

  // Filter sections if search query is present
  const displayedMarkdown = useMemo(() => {
    if (!searchQuery.trim()) return MANUAL_MARKDOWN;
    const query = searchQuery.toLowerCase();
    const sections = MANUAL_MARKDOWN.split("\n## ");
    const matchedSections = sections.filter((sec, idx) => {
      if (idx === 0) return sec.toLowerCase().includes(query);
      return ("## " + sec).toLowerCase().includes(query);
    });
    if (matchedSections.length === 0) {
      return `# Busca por "${searchQuery}"\n\nNenhuma seção do manual correspondeu aos termos pesquisados. Tente buscar por termos como *Pacotes*, *Projetos*, *Analítico*, *Cotações*, *BARRA*, *TDA* ou *Backup*.`;
    }
    return matchedSections.map((sec, idx) => (idx === 0 ? sec : "## " + sec)).join("\n\n---\n\n");
  }, [searchQuery]);

  const handleCopy = () => {
    navigator.clipboard.writeText(MANUAL_MARKDOWN);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full pb-12" id="manual-view-container">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-850 tracking-tight">Manual do Usuário</h2>
              <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Documentação Oficial
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Guia completo de operação, regras de cálculo e fluxos do LimiteLog
            </p>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Mode Switcher */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setViewMode("rendered")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                viewMode === "rendered"
                  ? "bg-white text-slate-850 shadow-xs font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
              title="Visualizar manual formatado em HTML"
            >
              <Eye className="w-3.5 h-3.5" />
              Visualização Formatada
            </button>
            <button
              onClick={() => setViewMode("raw")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                viewMode === "raw"
                  ? "bg-white text-slate-850 shadow-xs font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
              title="Visualizar texto fonte em Markdown"
            >
              <Code2 className="w-3.5 h-3.5" />
              Código Markdown
            </button>
          </div>

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            title="Copiar texto Markdown para a área de transferência"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Copiar MD</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Pesquisar tópicos no manual (ex: Pacotes, BARRA, Esforço, TDA, Cotações, Backup)..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-xs"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded-md font-semibold cursor-pointer"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 sm:p-8 lg:p-10">
        {viewMode === "raw" ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100 font-mono">
              <span>Fonte Markdown (.md)</span>
              <span>{displayedMarkdown.length} caracteres</span>
            </div>
            <pre className="p-4 bg-slate-900 text-slate-100 text-xs font-mono rounded-lg overflow-x-auto whitespace-pre-wrap leading-relaxed border border-slate-800">
              {displayedMarkdown}
            </pre>
          </div>
        ) : (
          <div className="manual-rendered-content text-slate-750 space-y-5 leading-relaxed text-sm">
            <Markdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => (
                  <h1 className="text-2xl font-bold text-slate-900 pb-3 border-b border-slate-200 mb-6 flex items-center gap-2.5">
                    <span className="w-2 h-6 bg-indigo-600 rounded-full inline-block" />
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="text-lg font-bold text-slate-850 mt-8 mb-3 pb-1.5 border-b border-slate-100 flex items-center gap-2">
                    <ChevronRight className="w-4 h-4 text-indigo-500" />
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-sm font-bold text-slate-800 mt-5 mb-2 flex items-center gap-1.5">
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="text-xs sm:text-sm text-slate-650 leading-relaxed my-2.5">
                    {children}
                  </p>
                ),
                ul: ({ children }) => (
                  <ul className="list-disc list-inside space-y-1.5 my-3 text-xs sm:text-sm text-slate-650 pl-2">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal list-inside space-y-1.5 my-3 text-xs sm:text-sm text-slate-650 pl-2">
                    {children}
                  </ol>
                ),
                li: ({ children }) => (
                  <li className="text-xs sm:text-sm text-slate-650 leading-relaxed">
                    {children}
                  </li>
                ),
                table: ({ children }) => (
                  <div className="overflow-x-auto my-5 rounded-xl border border-slate-200 shadow-xs bg-white">
                    <table className="min-w-full divide-y divide-slate-200 text-xs sm:text-sm text-left">
                      {children}
                    </table>
                  </div>
                ),
                thead: ({ children }) => (
                  <thead className="bg-slate-50/90 font-semibold text-slate-800 border-b border-slate-200">
                    {children}
                  </thead>
                ),
                tbody: ({ children }) => (
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {children}
                  </tbody>
                ),
                tr: ({ children }) => (
                  <tr className="hover:bg-slate-50/80 transition-colors">
                    {children}
                  </tr>
                ),
                th: ({ children }) => (
                  <th className="px-4 py-3 text-xs font-bold text-slate-750 uppercase tracking-wider bg-slate-50/80">
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td className="px-4 py-3 text-xs sm:text-sm text-slate-650 align-middle">
                    {children}
                  </td>
                ),
                hr: () => <hr className="my-6 border-slate-200" />,
                strong: ({ children }) => (
                  <strong className="font-semibold text-slate-900">
                    {children}
                  </strong>
                ),
                code: ({ children }) => (
                  <code className="px-1.5 py-0.5 bg-slate-100 text-indigo-700 rounded text-[11px] font-mono border border-slate-200">
                    {children}
                  </code>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="border-l-4 border-indigo-500 bg-indigo-50/40 px-4 py-2 my-4 rounded-r-lg text-xs text-indigo-900 italic">
                    {children}
                  </blockquote>
                ),
              }}
            >
              {displayedMarkdown}
            </Markdown>
          </div>
        )}
      </div>
    </div>
  );
}
