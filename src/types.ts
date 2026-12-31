export type ParqueOption = "PAMA-GL" | "PAMA-SP" | "PAMA-LS" | "PAMB-RJ";

export const PARQUE_OPTIONS: ParqueOption[] = [
  "PAMA-GL",
  "PAMA-SP",
  "PAMA-LS",
  "PAMB-RJ"
];

export interface Projeto {
  id: string; // Internal unique ID
  Sigla: string;
  Parque: ParqueOption;
  SILOMS: string; // Stored as string to support both numeric/alphas nicely
  Disponibilidade?: number; // Percentual inteiro (0-100), ex: 10 corresponde a 0.1
  EATC?: number; // Esforço Anual Típico por Célula (EATC) - integer >= 0, default 0
  Nomenclatura: string;
  GerenteDirmab?: string;
  CoordenadorParque?: string;
  GerenteCopac?: string;
  Motor?: string;
}

export interface Esforco {
  id: string;
  Projeto_ID: string;
  Ano: number; // Integer year, e.g., 2026
  Valor: number; // Integer, >= 0
}

export interface Distribuicao {
  id: string;
  Projeto_ID: string;
  Valor: number; // Integer, >= 0
  Inicio: string; // Format YYYY-MM
  Fim: string; // Format YYYY-MM
}

export type UsoOption =
  | "apoio"
  | "assento"
  | "bélico"
  | "capacitação"
  | "célula"
  | "engenharia"
  | "GPS"
  | "modernização"
  | "motor"
  | "publicação"
  | "total care"
  | "sensor"
  | "outros";

export const USO_OPTIONS: UsoOption[] = [
  "apoio",
  "assento",
  "bélico",
  "capacitação",
  "célula",
  "engenharia",
  "GPS",
  "modernização",
  "motor",
  "publicação",
  "total care",
  "sensor",
  "outros"
];

export type MoedaOption = string;

export const MOEDA_OPTIONS: MoedaOption[] = [
  "BRL",
  "USD",
  "GBP",
  "EUR",
  "SEK"
];

export type TipoOption = "M" | "H"; // e.g., Material vs Homem-hora or similar

export type AplicacaoOption = "R" | "P"; // e.g., Recorrente vs Pontual

export type InducaoOption = "residual" | "backlog";

export interface DespesaFaixa {
  de: number;
  ate: number;
  custo: number;
  fixo?: boolean;
}

export interface Despesa {
  id: string;
  Projeto_ID: string;
  Instrumento: string;
  Descricao: string;
  Uso: UsoOption;
  Moeda: MoedaOption;
  Valor: number; // Float/Decimal
  Intervalo: number; // Integer, >= 0
  Tipo: TipoOption;
  Aplicacao: AplicacaoOption;
  Inducao?: InducaoOption;
  Observacao?: string;
  Inicio: string; // Format YYYY-MM
  Fim: string; // Format YYYY-MM
  Inicial?: string;
  Pular?: number;
  ReajusteDataInicial?: string; // Format YYYY-MM
  ReajusteFrequencia?: number; // Integer (months)
  ReajusteTaxa?: number; // Percentage float (e.g., 5 for 5%)
  HoraRecorrenteTipo?: "FIXO" | "FAIXAS";
  Faixas?: DespesaFaixa[];
  Pacote?: "blue" | "green" | "yellow" | "red";
  Grupo?: "blue" | "green" | "yellow" | "red";
}

export interface Cotacao {
  id: string;
  Moeda: MoedaOption;
  Ano: number; // Integer year, e.g., 2026
  Taxa: number; // Decimal exchange rate (e.g., standard conversion or value multiplier) [Highly helpful addition]
}

export interface PacoteConfig {
  id: string;
  Ano: number; // Integer year, e.g., 2026
  descricaoA: string;
  descricaoB: string;
  descricaoC: string;
  descricaoD: string;
}

// Regex to validate YYYY-MM format
export const YYYY_MM_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Validates a YYYY-MM string.
 * Returns null if valid, or an error string if invalid.
 */
export function validateYYYY_MM(val: string): string | null {
  if (!val) return "Campo obrigatório";
  if (!YYYY_MM_REGEX.test(val)) {
    return "Formato inválido. Deve ser AAAA-MM (Ex: 2026-05)";
  }
  return null;
}

/**
 * Checks if key Fim is chronologically after or equal to Inicio.
 * Standard lexicographical works since they are YYYY-MM format of same length.
 */
export function validateDateRange(inicio: string, fim: string): string | null {
  const errIn = validateYYYY_MM(inicio);
  if (errIn) return `Início: ${errIn}`;
  const errFi = validateYYYY_MM(fim);
  if (errFi) return `Fim: ${errFi}`;
  
  // Lexicographical comparison works perfectly for YYYY-MM formatted strings
  if (fim < inicio) {
    return "A data de Fim não pode ser anterior à data de Início.";
  }
  return null;
}

export interface Cenario {
  id: string;
  nome: string;
  selectedProjectIds: string[];
  initialYear: number;
  finalYear: number;
  horasDeVoo: Record<string, number>;
}

