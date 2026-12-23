import React, { useState, useMemo } from "react";
import { Projeto, Despesa, Esforco, Distribuicao, Cotacao } from "../types";
import {
  Sliders,
  Play,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  TrendingUp,
  Check,
} from "lucide-react";
import { getParqueStyles } from "../utils/parqueColors";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
} from "recharts";

// Helper function to calculate months values for a despesa given a year and synthetic efforts
const getMonthsForYearHelper = (despesa: Despesa, year: number, currentEsforcos: Esforco[]) => {
  const months = [
    { name: "Janeiro", short: "Jan", num: "01" },
    { name: "Fevereiro", short: "Fev", num: "02" },
    { name: "Março", short: "Mar", num: "03" },
    { name: "Abril", short: "Abr", num: "04" },
    { name: "Maio", short: "Mai", num: "05" },
    { name: "Junho", short: "Jun", num: "06" },
    { name: "Julho", short: "Jul", num: "07" },
    { name: "Agosto", short: "Ago", num: "08" },
    { name: "Setembro", short: "Set", num: "09" },
    { name: "Outubro", short: "Out", num: "10" },
    { name: "Novembro", short: "Nov", num: "11" },
    { name: "Dezembro", short: "Dez", num: "12" },
  ];

  if (!despesa || !despesa.Inicio || !despesa.Fim || !despesa.Projeto_ID) {
    return months.map(m => ({ ...m, value: 0 }));
  }

  const startStr = despesa.Inicio; // YYYY-MM
  const endStr = despesa.Fim;     // YYYY-MM

  return months.map((m) => {
    const currentMonthStr = `${year}-${m.num}`;
    const isActive = currentMonthStr >= startStr && currentMonthStr <= endStr;

    let monthValue = 0;
    if (isActive) {
      if (despesa.Aplicacao === "P") {
        if (despesa.Tipo === "M") {
          const targetMonthStr = (despesa.Intervalo >= 1 && despesa.Intervalo <= 12)
            ? String(despesa.Intervalo).padStart(2, "0")
            : despesa.Inicio.slice(5, 7);
          if (m.num === targetMonthStr) {
            monthValue = despesa.Valor || 0;
          }
        } else {
          const effortsFiltered = (currentEsforcos || []).filter(e => {
            if (!e || !e.Projeto_ID) return false;
            const eInicio = `${e.Ano}-01`;
            const eFim = `${e.Ano}-12`;
            return e.Projeto_ID === despesa.Projeto_ID &&
              eInicio <= despesa.Fim &&
              despesa.Inicio <= eFim;
          });

          const effortMensalByYear: Record<number, number> = {};
          effortsFiltered.forEach(e => {
            if (e && e.Ano) {
              effortMensalByYear[e.Ano] = (e.Valor || 0) / 12;
            }
          });

          const getMonthsInRange = (inicio: string, fim: string): string[] => {
            const list: string[] = [];
            const startYr = parseInt(inicio.slice(0, 4), 10);
            const startMo = parseInt(inicio.slice(5, 7), 10);
            const endYr = parseInt(fim.slice(0, 4), 10);
            const endMo = parseInt(fim.slice(5, 7), 10);

            let cYr = startYr;
            let cMo = startMo;

            while (cYr < endYr || (cYr === endYr && cMo <= endMo)) {
              const moStr = String(cMo).padStart(2, "0");
              list.push(`${cYr}-${moStr}`);
              cMo++;
              if (cMo > 12) {
                cMo = 1;
                cYr++;
              }
            }
            return list;
          };

          const despesaMonths = getMonthsInRange(despesa.Inicio, despesa.Fim);

          let acumuladoEsforcoAnterior = 0;
          if (despesa.Tipo === "H" && despesa.Aplicacao === "P" && despesa.Inicial) {
            const initVal = parseInt(despesa.Inicial, 10);
            if (!isNaN(initVal)) {
              acumuladoEsforcoAnterior = initVal;
            }
          }
          let acumuladoEsforcoAtual = 0;
          const horaDespesa = despesa.Intervalo > 0 ? despesa.Intervalo : 1;
          const despesaValuesByMonth: Record<string, number> = {};

          for (const mStr of despesaMonths) {
            const yrVal = parseInt(mStr.slice(0, 4), 10);
            const eMensal = effortMensalByYear[yrVal] || 0;
            
            acumuladoEsforcoAtual = acumuladoEsforcoAnterior + eMensal;
            const k = Math.floor(acumuladoEsforcoAtual / horaDespesa);
            const multiplo = k * horaDespesa;
            
            let skipMonth = false;
            if (despesa.Pular && despesa.Pular > 0) {
              const countAtual = Math.floor(acumuladoEsforcoAtual / despesa.Pular);
              const countAnterior = Math.floor(acumuladoEsforcoAnterior / despesa.Pular);
              if (countAtual > countAnterior) {
                skipMonth = true;
              }
            }

            if (!skipMonth && k >= 1 && multiplo > acumuladoEsforcoAnterior && multiplo <= acumuladoEsforcoAtual) {
              despesaValuesByMonth[mStr] = despesa.Valor;
            } else {
              despesaValuesByMonth[mStr] = 0;
            }
            
            acumuladoEsforcoAnterior = acumuladoEsforcoAtual;
          }

          monthValue = despesaValuesByMonth[currentMonthStr] || 0;
        }
      } else {
        // Recorrente
        if (despesa.Tipo === "H") {
          const effortsFiltered = (currentEsforcos || []).filter(e => {
            if (!e || !e.Projeto_ID) return false;
            const eInicio = `${e.Ano}-01`;
            const eFim = `${e.Ano}-12`;
            return e.Projeto_ID === despesa.Projeto_ID &&
              eInicio <= despesa.Fim &&
              despesa.Inicio <= eFim;
          });

          let totalEsforcoMensalParaOMes = 0;
          let totalEsforcoAnualParaOAno = 0;
          for (const e of effortsFiltered) {
            if (!e) continue;
            const eInicio = `${e.Ano}-01`;
            const eFim = `${e.Ano}-12`;
            if (currentMonthStr >= eInicio && currentMonthStr <= eFim) {
              const eMonths = 12;
              const eMensal = (e.Valor || 0) / eMonths;
              totalEsforcoMensalParaOMes += eMensal;
              totalEsforcoAnualParaOAno += (e.Valor || 0);
            }
          }

          const divisor = despesa.Intervalo > 0 ? despesa.Intervalo : 1;
          const hoursVal = totalEsforcoMensalParaOMes / divisor;
          if (despesa.HoraRecorrenteTipo === "FAIXAS" && despesa.Faixas && despesa.Faixas.length > 0) {
            const matchingFaixa = despesa.Faixas.find(f => totalEsforcoAnualParaOAno >= f.de && totalEsforcoAnualParaOAno <= f.ate);
            if (matchingFaixa) {
              monthValue = matchingFaixa.fixo ? (matchingFaixa.custo / 12) : (hoursVal * matchingFaixa.custo);
            } else {
              monthValue = 0;
            }
          } else {
            monthValue = hoursVal * despesa.Valor;
          }
        } else {
          const startYearNum = parseInt(startStr.slice(0, 4), 10);
          const startMonthNum = parseInt(startStr.slice(5, 7), 10);
          const monthDiff = (year - startYearNum) * 12 + (parseInt(m.num, 10) - startMonthNum);
          const interval = despesa.Intervalo || 1;
          
          if (monthDiff >= 0 && monthDiff % interval === 0) {
            monthValue = despesa.Valor;
          }
        }
      }
    }

    // Reajuste
    if (isActive && despesa.ReajusteDataInicial && despesa.ReajusteFrequencia && despesa.ReajusteFrequencia > 0 && monthValue > 0) {
      const getMonthDiffHelper = (m1: string, m2: string): number => {
        const y1 = parseInt(m1.slice(0, 4), 10);
        const m1Num = parseInt(m1.slice(5, 7), 10);
        const y2 = parseInt(m2.slice(0, 4), 10);
        const m2Num = parseInt(m2.slice(5, 7), 10);
        return (y1 - y2) * 12 + (m1Num - m2Num);
      };
      const diff = getMonthDiffHelper(currentMonthStr, despesa.ReajusteDataInicial);
      if (diff >= 0) {
        const times = Math.floor(diff / despesa.ReajusteFrequencia) + 1;
        const taxa = despesa.ReajusteTaxa || 0;
        monthValue = monthValue * Math.pow(1 + taxa / 100, times);
      }
    }

    return {
      ...m,
      isActive,
      value: monthValue,
    };
  });
};

interface SimuladorTabViewProps {
  projetos: Projeto[];
  despesas?: Despesa[];
  esforcos?: Esforco[];
  distribuicoes?: Distribuicao[];
  cotacoes?: Cotacao[];
  getExchangeRate?: (moeda: string, dataStr: string) => number;
}

export default function SimuladorTabView({
  projetos,
  despesas = [],
  esforcos = [],
  distribuicoes = [],
  cotacoes = [],
  getExchangeRate,
}: SimuladorTabViewProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    return projetos.length > 0 ? projetos[0].id : "";
  });

  // Automatically find available years from project despesas or esforcos
  const availableYears = useMemo(() => {
    const yearsSet = new Set<number>();
    // Default standard window
    [2026, 2027, 2028, 2029, 2030, 2031].forEach(y => yearsSet.add(y));
    
    if (selectedProjectId) {
      esforcos
        .filter(e => e.Projeto_ID === selectedProjectId)
        .forEach(e => yearsSet.add(e.Ano));
      
      despesas
        .filter(d => d.Projeto_ID === selectedProjectId)
        .forEach(d => {
          if (d.Inicio) yearsSet.add(parseInt(d.Inicio.slice(0, 4), 10));
          if (d.Fim) yearsSet.add(parseInt(d.Fim.slice(0, 4), 10));
        });
    }
    return Array.from(yearsSet).sort((a, b) => a - b);
  }, [selectedProjectId, esforcos, despesas]);

  const [selectedYear, setSelectedYear] = useState<number>(() => {
    return 2027;
  });

  const [minValue, setMinValue] = useState<string>("");
  const [maxValue, setMaxValue] = useState<string>("");

  // Filter States: Tipo de Despesa & Pacote
  const [showResidual, setShowResidual] = useState<boolean>(true);
  const [showBacklog, setShowBacklog] = useState<boolean>(true);
  const [activeColors, setActiveColors] = useState<("blue" | "green" | "yellow" | "red")[]>([
    "blue",
    "green",
    "yellow",
    "red",
  ]);

  const togglePacoteColor = (color: "blue" | "green" | "yellow" | "red") => {
    setActiveColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
    setSimulationResult(null);
  };

  // Result state
  const [simulationResult, setSimulationResult] = useState<{
    timestamp: Date;
    projectId: string;
    projectSigla: string;
    projectName: string;
    year: number;
    min: number;
    max: number;
    baselineEffort: number;
    baselineRs: number;
    minRs: number;
    maxRs: number;
    filteredDespesasCount: number;
    showResidual: boolean;
    showBacklog: boolean;
    activeColors: ("blue" | "green" | "yellow" | "red")[];
    chartData: {
      esforco: number;
      valor: number;
      isBaseline: boolean;
      esforcoLabel: string;
    }[];
  } | null>(null);

  const selectedProject = projetos.find((p) => p.id === selectedProjectId);

  // Current baseline effort for selected project and year
  const baselineEffortRecord = esforcos.find(
    (e) => e.Projeto_ID === selectedProjectId && e.Ano === selectedYear
  );
  const baselineEffort = baselineEffortRecord ? baselineEffortRecord.Valor : 0;

  const minNum = minValue.trim() !== "" ? parseFloat(minValue) : NaN;
  const maxNum = maxValue.trim() !== "" ? parseFloat(maxValue) : NaN;

  const isMinSet = !isNaN(minNum);
  const isMaxSet = !isNaN(maxNum);
  const isMaxGreaterThanMin = isMinSet && isMaxSet && maxNum > minNum;
  const hasTipoDespesaSelected = showResidual || showBacklog;
  const hasPacoteSelected = activeColors.length > 0;
  const isSimularEnabled =
    Boolean(selectedProjectId) &&
    isMinSet &&
    isMaxSet &&
    isMaxGreaterThanMin &&
    hasTipoDespesaSelected &&
    hasPacoteSelected;

  // Filtered despesas for current project based on Tipo de Despesa and Pacote
  const getFilteredProjectDespesas = () => {
    if (!selectedProjectId) return [];
    return despesas.filter((d) => {
      if (d.Projeto_ID !== selectedProjectId) return false;
      const inducao = d.Inducao || "residual";
      if (inducao === "residual" && !showResidual) return false;
      if (inducao === "backlog" && !showBacklog) return false;
      const pacote = d.Pacote || d.Grupo || "blue";
      if (!activeColors.includes(pacote as "blue" | "green" | "yellow" | "red")) return false;
      return true;
    });
  };

  // Helper to compute total project cost (R$) for a specific year given a test effort
  const calculateTotalRsForEffort = (effortVal: number): number => {
    if (!selectedProjectId) return 0;

    // Create synthetic esforcos list replacing effort for (selectedProjectId, selectedYear)
    const syntheticEsforcos = esforcos.filter(
      (e) => !(e.Projeto_ID === selectedProjectId && e.Ano === selectedYear)
    );
    syntheticEsforcos.push({
      id: `synthetic-${selectedProjectId}-${selectedYear}-${effortVal}`,
      Projeto_ID: selectedProjectId,
      Ano: selectedYear,
      Valor: effortVal,
    });

    const prjDespesas = getFilteredProjectDespesas();
    let totalBRL = 0;

    prjDespesas.forEach((d) => {
      const months = getMonthsForYearHelper(d, selectedYear, syntheticEsforcos);
      months.forEach((m) => {
        const rate = getExchangeRate ? getExchangeRate(d.Moeda, `${selectedYear}-${m.num}`) : 1;
        totalBRL += m.value * rate;
      });
    });

    return totalBRL;
  };

  const handleSimular = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSimularEnabled || !selectedProject) return;

    // Generate curve sampling points between min and max
    const pointsCount = Math.min(50, Math.max(25, Math.round(maxNum - minNum)));
    const step = (maxNum - minNum) / (pointsCount - 1);

    const valuesSet = new Set<number>();
    for (let i = 0; i < pointsCount; i++) {
      const val = Math.round((minNum + i * step) * 10) / 10;
      valuesSet.add(val);
    }
    valuesSet.add(minNum);
    valuesSet.add(maxNum);

    // If baseline effort is within [min, max] or close, include it
    if (baselineEffort >= minNum && baselineEffort <= maxNum) {
      valuesSet.add(baselineEffort);
    }

    const sortedEfforts = Array.from(valuesSet).sort((a, b) => a - b);

    const chartData = sortedEfforts.map((eff) => {
      const rsVal = calculateTotalRsForEffort(eff);
      const isBaseline = Math.abs(eff - baselineEffort) < 0.001;
      return {
        esforco: eff,
        valor: Math.round(rsVal * 100) / 100,
        isBaseline,
        esforcoLabel: `${eff} HV`,
      };
    });

    const baselineRs = calculateTotalRsForEffort(baselineEffort);
    const minRs = calculateTotalRsForEffort(minNum);
    const maxRs = calculateTotalRsForEffort(maxNum);
    const filteredDespesasCount = getFilteredProjectDespesas().length;

    setSimulationResult({
      timestamp: new Date(),
      projectId: selectedProject.id,
      projectSigla: selectedProject.Sigla,
      projectName: selectedProject.Nomenclatura,
      year: selectedYear,
      min: minNum,
      max: maxNum,
      baselineEffort,
      baselineRs,
      minRs,
      maxRs,
      filteredDespesasCount,
      showResidual,
      showBacklog,
      activeColors,
      chartData,
    });
  };

  const handleReset = () => {
    setMinValue("");
    setMaxValue("");
    setShowResidual(true);
    setShowBacklog(true);
    setActiveColors(["blue", "green", "yellow", "red"]);
    setSimulationResult(null);
  };

  const chartYDomain = useMemo<[number, number]>(() => {
    if (!simulationResult || simulationResult.chartData.length === 0) {
      return [0, 100];
    }
    const valores = simulationResult.chartData.map((d) => d.valor);
    const minY = Math.min(...valores);
    const maxY = Math.max(...valores);
    const span = maxY - minY;

    if (span <= 0) {
      if (minY === 0) return [0, 100];
      const pad = minY * 0.05;
      return [Math.max(0, Math.floor(minY - pad)), Math.ceil(maxY + pad)];
    }

    const paddingBottom = span * 0.08;
    const paddingTop = span * 0.08;
    const startY = Math.max(0, minY - paddingBottom);
    const endY = maxY + paddingTop;

    return [startY, endY];
  }, [simulationResult]);

  // Format currency helper (R$)
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  return (
    <div className="space-y-6" id="simulador-tab-view-root">
      {/* Main Simulation Configuration Panel */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-6" id="simulador-panel-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans tracking-tight">
                Simulador de Esforço & Orçamento (R$)
              </h3>
              <p className="text-xs text-slate-500 font-normal">
                Selecione o projeto, o ano de referência, aplique os filtros de despesa/pacote e defina os limites de esforço (mínimo e máximo em Horas de Voo) para projetar a curva de custo financeiro (R$).
              </p>
            </div>
          </div>

          {simulationResult && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
              title="Redefinir campos"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpar</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSimular} className="space-y-6" id="form-simulador">
          {/* Main Parameters: Project, Year, Min, Max */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {/* Project Combobox */}
            <div className="space-y-1.5 md:col-span-2" id="simulador-projeto-field-wrapper">
              <label
                htmlFor="select-simulador-projeto"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wider font-mono"
              >
                Projeto <span className="text-rose-500">*</span>
              </label>
              <select
                id="select-simulador-projeto"
                name="projeto"
                value={selectedProjectId}
                onChange={(e) => {
                  setSelectedProjectId(e.target.value);
                  setSimulationResult(null);
                }}
                className="w-full h-10 px-3 py-2 border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-lg text-xs font-medium bg-white text-slate-800 transition-all shadow-2xs cursor-pointer"
              >
                {projetos.length === 0 && <option value="">Nenhum projeto cadastrado</option>}
                {projetos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.Sigla} — {p.Nomenclatura} ({p.Parque})
                  </option>
                ))}
              </select>
              {selectedProject && (
                <div className="flex items-center gap-2 pt-1">
                  <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${getParqueStyles(selectedProject.Parque)}`}>
                    {selectedProject.Parque}
                  </span>
                  <span className="text-[11px] text-slate-500 truncate">
                    {selectedProject.Nomenclatura}
                  </span>
                </div>
              )}
            </div>

            {/* Year Selector */}
            <div className="space-y-1.5" id="simulador-ano-field-wrapper">
              <label
                htmlFor="select-simulador-ano"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wider font-mono"
              >
                Ano de Referência <span className="text-rose-500">*</span>
              </label>
              <select
                id="select-simulador-ano"
                name="ano"
                value={selectedYear}
                onChange={(e) => {
                  setSelectedYear(parseInt(e.target.value, 10));
                  setSimulationResult(null);
                }}
                className="w-full h-10 px-3 py-2 border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-lg text-xs font-bold font-mono bg-white text-slate-800 transition-all shadow-2xs cursor-pointer"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr} {esforcos.some(e => e.Projeto_ID === selectedProjectId && e.Ano === yr) ? `(${esforcos.find(e => e.Projeto_ID === selectedProjectId && e.Ano === yr)?.Valor} HV)` : ""}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-500">
                <span>Esforço configurado:</span>
                <span className="font-bold text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded text-[10px] border border-amber-300">
                  {baselineEffort} HV
                </span>
              </div>
            </div>

            {/* Input Min & Input Max grouped */}
            <div className="grid grid-cols-2 gap-3 md:col-span-1">
              {/* Input Min */}
              <div className="space-y-1.5" id="simulador-min-field-wrapper">
                <label
                  htmlFor="input-simulador-min"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wider font-mono"
                >
                  Min (HV) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="input-simulador-min"
                  name="min"
                  type="number"
                  step="any"
                  value={minValue}
                  onChange={(e) => setMinValue(e.target.value)}
                  placeholder="Ex: 100"
                  className="w-full h-10 px-3 py-2 border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-lg text-xs font-mono font-medium bg-white text-slate-900 transition-all shadow-2xs placeholder:text-slate-400"
                />
              </div>

              {/* Input Max */}
              <div className="space-y-1.5" id="simulador-max-field-wrapper">
                <label
                  htmlFor="input-simulador-max"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wider font-mono"
                >
                  Max (HV) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="input-simulador-max"
                  name="max"
                  type="number"
                  step="any"
                  value={maxValue}
                  onChange={(e) => setMaxValue(e.target.value)}
                  placeholder="Ex: 500"
                  className={`w-full h-10 px-3 py-2 border rounded-lg text-xs font-mono font-medium bg-white text-slate-900 transition-all shadow-2xs placeholder:text-slate-400 ${
                    isMinSet && isMaxSet && !isMaxGreaterThanMin
                      ? "border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
                      : "border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Filter Row: Tipo de Despesa & Pacote */}
          <div className="flex flex-wrap items-center gap-8 pt-4 border-t border-slate-100" id="simulador-filter-controls-row">
            {/* Tipo de Despesa */}
            <div className="space-y-1.5" id="simulador-tipo-despesa-box">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                Tipo de Despesa
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowResidual(!showResidual);
                    setSimulationResult(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1.5 cursor-pointer h-[36px] ${
                    showResidual
                      ? "bg-slate-900 text-white border-slate-950 shadow-3xs"
                      : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"
                  }`}
                  id="btn-simulador-toggle-residual"
                  title={showResidual ? "Desativar despesas do tipo residual" : "Ativar despesas do tipo residual"}
                >
                  {showResidual ? <Check className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 border border-slate-300 rounded-xs" />}
                  <span>residual</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowBacklog(!showBacklog);
                    setSimulationResult(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1.5 cursor-pointer h-[36px] ${
                    showBacklog
                      ? "bg-slate-900 text-white border-slate-950 shadow-3xs"
                      : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"
                  }`}
                  id="btn-simulador-toggle-backlog"
                  title={showBacklog ? "Desativar despesas do tipo backlog" : "Ativar despesas do tipo backlog"}
                >
                  {showBacklog ? <Check className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 border border-slate-300 rounded-xs" />}
                  <span>backlog</span>
                </button>
              </div>
            </div>

            {/* Pacote */}
            <div className="space-y-1.5" id="simulador-pacote-box">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                Pacote
              </label>
              <div className="flex gap-2.5 items-center h-[36px]">
                {/* A (Blue) */}
                <button
                  type="button"
                  onClick={() => togglePacoteColor("blue")}
                  className={`w-7 h-7 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-xs leading-none select-none ${
                    activeColors.includes("blue")
                      ? "bg-blue-500 text-white ring-2 ring-blue-500 ring-offset-1 shadow-2xs opacity-100"
                      : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
                  }`}
                  id="btn-simulador-pacote-blue"
                  title={activeColors.includes("blue") ? "Ocultar Pacote A (Azul)" : "Exibir Pacote A (Azul)"}
                >
                  A
                </button>
                {/* B (Green) */}
                <button
                  type="button"
                  onClick={() => togglePacoteColor("green")}
                  className={`w-7 h-7 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-xs leading-none select-none ${
                    activeColors.includes("green")
                      ? "bg-emerald-500 text-white ring-2 ring-emerald-500 ring-offset-1 shadow-2xs opacity-100"
                      : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
                  }`}
                  id="btn-simulador-pacote-green"
                  title={activeColors.includes("green") ? "Ocultar Pacote B (Verde)" : "Exibir Pacote B (Verde)"}
                >
                  B
                </button>
                {/* C (Yellow) */}
                <button
                  type="button"
                  onClick={() => togglePacoteColor("yellow")}
                  className={`w-7 h-7 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-xs leading-none select-none ${
                    activeColors.includes("yellow")
                      ? "bg-amber-400 text-slate-900 ring-2 ring-amber-400 ring-offset-1 shadow-2xs opacity-100"
                      : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
                  }`}
                  id="btn-simulador-pacote-yellow"
                  title={activeColors.includes("yellow") ? "Ocultar Pacote C (Amarelo)" : "Exibir Pacote C (Amarelo)"}
                >
                  C
                </button>
                {/* D (Red) */}
                <button
                  type="button"
                  onClick={() => togglePacoteColor("red")}
                  className={`w-7 h-7 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-xs leading-none select-none ${
                    activeColors.includes("red")
                      ? "bg-red-500 text-white ring-2 ring-red-500 ring-offset-1 shadow-2xs opacity-100"
                      : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
                  }`}
                  id="btn-simulador-pacote-red"
                  title={activeColors.includes("red") ? "Ocultar Pacote D (Vermelho)" : "Exibir Pacote D (Vermelho)"}
                >
                  D
                </button>
              </div>
            </div>
          </div>

          {/* Validation Notice Helpers */}
          {isMinSet && isMaxSet && !isMaxGreaterThanMin && (
            <div
              className="flex items-center gap-2 p-3 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-medium"
              id="simulador-validation-alert"
            >
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                O valor de <strong>Max</strong> ({maxNum} HV) deve ser estritamente maior que o valor de <strong>Min</strong> ({minNum} HV) para habilitar a simulação.
              </span>
            </div>
          )}

          {(!hasTipoDespesaSelected || !hasPacoteSelected) && (
            <div
              className="flex items-center gap-2 p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-lg text-xs font-medium"
              id="simulador-filter-warning-alert"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                Selecione pelo menos um <strong>Tipo de Despesa</strong> (residual / backlog) e pelo menos um <strong>Pacote</strong> (A, B, C, D) para executar o cálculo.
              </span>
            </div>
          )}

          {/* Action Row */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="text-xs text-slate-500 font-normal">
              {!isMinSet || !isMaxSet ? (
                <span>Preencha os campos <strong>Min</strong> e <strong>Max</strong> para habilitar o botão.</span>
              ) : isMaxGreaterThanMin && hasTipoDespesaSelected && hasPacoteSelected ? (
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 inline" /> Parâmetros válidos para simulação no ano {selectedYear}.
                </span>
              ) : null}
            </div>

            <button
              type="submit"
              id="btn-simular"
              disabled={!isSimularEnabled}
              className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold font-sans uppercase tracking-wider transition-all shadow-xs ${
                isSimularEnabled
                  ? "bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer hover:shadow-md active:scale-98"
                  : "bg-slate-150 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60"
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Simular</span>
            </button>
          </div>
        </form>
      </div>

      {/* Simulation Results Section with Chart */}
      {simulationResult && (
        <div
          className="bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-6 animate-in fade-in duration-200"
          id="simulador-resultado-card"
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 font-sans uppercase tracking-wider">
                  Curva de Sensibilidade Orçamentária: {simulationResult.projectSigla} ({simulationResult.year})
                </h4>
                <p className="text-xs text-slate-500 font-normal">
                  Eixo X: Esforço em Horas de Voo ({simulationResult.min} a {simulationResult.max} HV) | Eixo Y: Custo Total Calculado em R$
                  {" "}| Despesas computadas: {simulationResult.filteredDespesasCount}
                </p>
              </div>
            </div>
            <span className="text-[11px] text-slate-400 font-mono self-start sm:self-auto">
              Simulado às {simulationResult.timestamp.toLocaleTimeString("pt-BR")}
            </span>
          </div>

          {/* Metric Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Baseline Effort (Highlight in Yellow like in the user screenshot) */}
            <div
              className="p-4 bg-yellow-50 border-2 border-yellow-300 rounded-xl space-y-1 relative overflow-hidden shadow-2xs"
              id="card-baseline-esforco"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-yellow-800 uppercase tracking-wider font-mono">
                  Esforço Atual (Configurado)
                </span>
                <span className="text-[9px] font-extrabold bg-yellow-200 text-yellow-900 px-1.5 py-0.5 rounded border border-yellow-400 uppercase">
                  Painel
                </span>
              </div>
              <p className="text-lg font-extrabold font-mono text-slate-900">
                {simulationResult.baselineEffort} <span className="text-xs font-semibold text-slate-600">HV</span>
              </p>
              <p className="text-xs font-bold font-mono text-yellow-900">
                {formatCurrency(simulationResult.baselineRs)}
              </p>
            </div>

            {/* Card 2: Min Value */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                Mínimo Simulado (Min)
              </span>
              <p className="text-base font-bold font-mono text-slate-900">
                {simulationResult.min} <span className="text-xs font-semibold text-slate-500">HV</span>
              </p>
              <p className="text-xs font-semibold font-mono text-slate-700">
                {formatCurrency(simulationResult.minRs)}
              </p>
            </div>

            {/* Card 3: Max Value */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                Máximo Simulado (Max)
              </span>
              <p className="text-base font-bold font-mono text-indigo-600">
                {simulationResult.max} <span className="text-xs font-semibold text-indigo-400">HV</span>
              </p>
              <p className="text-xs font-semibold font-mono text-indigo-700">
                {formatCurrency(simulationResult.maxRs)}
              </p>
            </div>

            {/* Card 4: Delta Variation */}
            <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-1">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono">
                Amplitude Total (Δ Max - Min)
              </span>
              <p className="text-base font-bold font-mono text-emerald-700">
                {formatCurrency(simulationResult.maxRs - simulationResult.minRs)}
              </p>
              <p className="text-[11px] text-emerald-600 font-semibold">
                Intervalo de +{simulationResult.max - simulationResult.min} HV
              </p>
            </div>
          </div>

          {/* Interactive Chart Container */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Gráfico de Custo (R$) vs Esforço (HV)
                </span>
                <span className="text-[11px] text-slate-400">
                  (Passe o cursor sobre os pontos da curva para inspecionar valores)
                </span>
              </div>

              {simulationResult.baselineEffort >= simulationResult.min && simulationResult.baselineEffort <= simulationResult.max && (
                <div className="flex items-center gap-2 text-xs bg-yellow-50 text-yellow-900 px-2.5 py-1 rounded-md border border-yellow-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 border border-yellow-600 inline-block"></span>
                  <span className="font-semibold text-[11px]">
                    Esforço Configurado: <strong>{simulationResult.baselineEffort} HV</strong> ➔ <strong>{formatCurrency(simulationResult.baselineRs)}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="w-full h-80 min-h-[320px] bg-slate-50/50 p-4 rounded-xl border border-slate-200" id="simulador-chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={simulationResult.chartData}
                  margin={{ top: 15, right: 30, left: 25, bottom: 20 }}
                >
                  <defs>
                    <linearGradient id="colorSimulationValor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />

                  {/* X Axis: Esforço from Min to Max */}
                  <XAxis
                    dataKey="esforco"
                    type="number"
                    domain={[simulationResult.min, simulationResult.max]}
                    tickLine={false}
                    axisLine={{ stroke: "#cbd5e1" }}
                    tick={{ fill: "#64748b", fontSize: 11, fontWeight: "600" }}
                    tickFormatter={(val) => `${val} HV`}
                    label={{
                      value: "Esforço (Horas de Voo - HV)",
                      position: "insideBottom",
                      offset: -12,
                      fill: "#475569",
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  />

                  {/* Y Axis: Valor em R$ */}
                  <YAxis
                    domain={chartYDomain}
                    width={76}
                    tickLine={false}
                    axisLine={{ stroke: "#cbd5e1" }}
                    tick={{ fill: "#4f46e5", fontSize: 10, fontWeight: "600" }}
                    tickFormatter={(val) => {
                      const ySpan = chartYDomain[1] - chartYDomain[0];
                      if (val >= 1000000) {
                        const decimals = ySpan < 50000 ? 3 : ySpan < 500000 ? 2 : 1;
                        return `R$ ${(val / 1000000).toFixed(decimals)}M`;
                      }
                      if (val >= 1000) {
                        const decimals = ySpan < 5000 ? 1 : 0;
                        return `R$ ${(val / 1000).toFixed(decimals)}k`;
                      }
                      return `R$ ${Math.round(val)}`;
                    }}
                    label={{
                      value: "Custo Estimado (R$)",
                      angle: -90,
                      position: "insideLeft",
                      offset: -10,
                      fill: "#475569",
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  />

                  {/* Tooltip */}
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const dataPoint = payload[0].payload;
                        const isBase = dataPoint.isBaseline || Math.abs(dataPoint.esforco - simulationResult.baselineEffort) < 0.001;
                        const diffBaseline = dataPoint.valor - simulationResult.baselineRs;

                        return (
                          <div className="bg-white p-3 rounded-lg shadow-lg border border-slate-200 text-xs space-y-1.5 min-w-[210px]">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                              <span className="font-bold text-slate-800">
                                Esforço: {dataPoint.esforco} HV
                              </span>
                              {isBase && (
                                <span className="bg-yellow-100 text-yellow-800 text-[10px] font-extrabold px-1.5 py-0.2 rounded border border-yellow-300">
                                  Atual
                                </span>
                              )}
                            </div>
                            <div className="space-y-0.5 pt-0.5">
                              <div className="flex justify-between items-center">
                                <span className="text-slate-500">Custo Total (R$):</span>
                                <span className="font-bold font-mono text-indigo-600">
                                  {formatCurrency(dataPoint.valor)}
                                </span>
                              </div>

                              {simulationResult.baselineEffort > 0 && !isBase && (
                                <div className="flex justify-between items-center text-[11px] pt-1 border-t border-slate-50">
                                  <span className="text-slate-400">vs. Atual ({simulationResult.baselineEffort} HV):</span>
                                  <span className={`font-mono font-semibold ${diffBaseline >= 0 ? "text-rose-600" : "text-emerald-600"}`}>
                                    {diffBaseline >= 0 ? "+" : ""}{formatCurrency(diffBaseline)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />

                  {/* Highlight for Current Configured Esforço (Yellow Reference Line + Dot) */}
                  {simulationResult.baselineEffort >= simulationResult.min &&
                    simulationResult.baselineEffort <= simulationResult.max && (
                      <ReferenceLine
                        x={simulationResult.baselineEffort}
                        stroke="#eab308"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        label={{
                          value: `Atual: ${simulationResult.baselineEffort} HV`,
                          position: "top",
                          fill: "#854d0e",
                          fontSize: 10,
                          fontWeight: "bold",
                          offset: 5,
                        }}
                      />
                    )}

                  {simulationResult.baselineEffort >= simulationResult.min &&
                    simulationResult.baselineEffort <= simulationResult.max && (
                      <ReferenceDot
                        x={simulationResult.baselineEffort}
                        y={simulationResult.baselineRs}
                        r={6}
                        fill="#facc15"
                        stroke="#ca8a04"
                        strokeWidth={2}
                      />
                    )}

                  {/* Main Curve Area */}
                  <Area
                    type="monotone"
                    dataKey="valor"
                    baseValue={chartYDomain[0]}
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorSimulationValor)"
                    activeDot={{ r: 6, fill: "#4f46e5", stroke: "#ffffff", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
