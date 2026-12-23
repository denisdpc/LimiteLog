import { Projeto, Esforco, Distribuicao, Despesa, Cotacao, PacoteConfig } from "./types";

export const INITIAL_PROJETOS: Projeto[] = [];

export const INITIAL_ESFORCOS: Esforco[] = [];

export const INITIAL_DISTRIBUICOES: Distribuicao[] = [];

export const INITIAL_DESPESAS: Despesa[] = [];

export const INITIAL_COTACOES: Cotacao[] = [];

export const INITIAL_PACOTES: PacoteConfig[] = [
  {
    id: "pacote_2026",
    Ano: 2026,
    descricaoA: "Aeronavegabilidade continuada e itens mandatários inadiáveis",
    descricaoB: "Manutenções programadas de frota e reposição de estoque de giro",
    descricaoC: "Modernizações, capacitação técnica e serviços de engenharia especializada",
    descricaoD: "Demandas operacionais secundárias e investimentos discricionários"
  },
  {
    id: "pacote_2027",
    Ano: 2027,
    descricaoA: "Aeronavegabilidade continuada e itens mandatários inadiáveis",
    descricaoB: "Manutenções programadas de frota e reposição de estoque de giro",
    descricaoC: "Modernizações, capacitação técnica e serviços de engenharia especializada",
    descricaoD: "Demandas operacionais secundárias e investimentos discricionários"
  }
];
