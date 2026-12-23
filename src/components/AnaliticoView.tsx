import React, { useState, useMemo } from "react";
import { Projeto, Esforco, Distribuicao, Despesa, Cotacao } from "../types";
import { getParqueStyles } from "../utils/parqueColors";
import { 
  DollarSign, 
  Calendar, 
  FileSpreadsheet, 
  Filter, 
  RefreshCw, 
  HelpCircle,
  Hash,
  Download,
  Check,
  ToggleLeft,
  ChevronRight,
  X,
  Sliders,
  Tag
} from "lucide-react";
import * as XLSX from "xlsx";

import UsoTabView from "./UsoTabView";
import SimuladorTabView from "./SimuladorTabView";

// Copy of getMonthsForYearHelper to guarantee exact calculations matching PainelDashboard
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
            effortMensalByYear[e.Ano] = e.Valor / 12;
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

interface AnaliticoViewProps {
  projetos: Projeto[];
  esforcos: Esforco[];
  distribuicoes: Distribuicao[];
  despesas: Despesa[];
  cotacoes: Cotacao[];
  getExchangeRate: (moeda: string, dataStr: string) => number;
}

export default function AnaliticoView({
  projetos,
  esforcos,
  distribuicoes,
  despesas,
  cotacoes,
  getExchangeRate,
}: AnaliticoViewProps) {
  // Tabs
  const [activeTab, setActiveTab] = useState<"uso" | "simulador">(() => {
    const saved = localStorage.getItem("gpc_analitico_active_tab");
    return saved === "simulador" ? saved : "uso";
  });

  // Filters state
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>(() => {
    const defaultIds = projetos.map(p => p.id);
    const saved = localStorage.getItem("gpc_analitico_selected_project_ids");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const existingSelected = parsed.filter(id => projetos.some(p => p.id === id));
          const newProjectIds = defaultIds.filter(id => !parsed.includes(id));
          return [...existingSelected, ...newProjectIds];
        }
      } catch (e) {
        // Fallthrough
      }
    }
    return defaultIds;
  });
  
  // Year range - dynamically computed based on chosen projects
  const availableYears = useMemo(() => {
    const yearsToCheck = [2026, 2027, 2028, 2029, 2030];
    return yearsToCheck.filter(year => {
      // 1. Check if configured esforcos exist for any of the selected projects in this year with non-zero effort
      const hasEsforço = (esforcos || []).some(e => 
        e && e.Projeto_ID && selectedProjectIds.includes(e.Projeto_ID) && e.Ano === year && (e.Valor || 0) > 0
      );
      if (hasEsforço) return true;

      // 2. Check if active TDA distributions overlays this year for any selected project with non-zero distribution
      const hasTda = (distribuicoes || []).some(dist => {
        if (!dist || !dist.Projeto_ID || !selectedProjectIds.includes(dist.Projeto_ID)) return false;
        // Verify if any month in 'year' falls into the range dist.Inicio to dist.Fim
        for (let m = 1; m <= 12; m++) {
          const monthStr = `${year}-${String(m).padStart(2, "0")}`;
          if (monthStr >= dist.Inicio && monthStr <= dist.Fim && (dist.Valor || 0) > 0) {
            return true;
          }
        }
        return false;
      });
      if (hasTda) return true;

      // 3. Check if there are active despesas with positive values/months in this year
      const hasDespesa = (despesas || []).some(d => {
        if (!d || !d.Projeto_ID || !selectedProjectIds.includes(d.Projeto_ID)) return false;
        const months = getMonthsForYearHelper(d, year, esforcos);
        return months.some(m => m.value > 0);
      });
      if (hasDespesa) return true;

      return false;
    });
  }, [selectedProjectIds, despesas, esforcos, distribuicoes]);

  const [selectedYears, setSelectedYears] = useState<number[]>(() => {
    const saved = localStorage.getItem("gpc_analitico_selected_years");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(Number);
        }
      } catch (e) {
        // Fallthrough
      }
    }
    return [2026, 2027, 2028, 2029, 2030];
  });

  const activeSelectedYears = useMemo(() => {
    const intersection = selectedYears.filter(y => availableYears.includes(y));
    if (intersection.length > 0) return intersection;
    return availableYears;
  }, [selectedYears, availableYears]);
  
  const sortedSelectedYears = useMemo(() => {
    return [...activeSelectedYears].sort((a, b) => a - b);
  }, [activeSelectedYears]);
  
  // Group stack by option
  const [groupBy, setGroupBy] = useState<"projeto" | "uso" | "combinacao">(() => {
    const saved = localStorage.getItem("gpc_analitico_group_by");
    return (saved === "projeto" || saved === "uso" || saved === "combinacao") ? saved : "combinacao";
  });
  const [chartScaleMode, setChartScaleMode] = useState<"valor" | "percentual">(() => {
    const saved = localStorage.getItem("gpc_analitico_chart_scale_mode");
    return (saved === "valor" || saved === "percentual") ? saved : "percentual";
  });

  // Secondary interactive state
  const [hoveredStack, setHoveredStack] = useState<{
    year: number;
    key: string;
    value: number;
    percent: number;
  } | null>(null);

  const [drillDownProject, setDrillDownProject] = useState<string>(() => {
    const saved = localStorage.getItem("gpc_analitico_drill_down_project");
    return saved && (saved === "all" || projetos.some(p => p.id === saved)) ? saved : "all";
  });

  // Clicked segment state for drilldown detailed table
  interface ClickedChartSegment {
    year: number;
    groupByKey?: string;
    tab: string;
    stackDimension?: string;
  }
  const [clickedSegment, setClickedSegment] = useState<ClickedChartSegment | null>(null);

  // Clear drilldown state when major filters or tabs change
  React.useEffect(() => {
    setClickedSegment(null);
  }, [activeTab, selectedProjectIds, groupBy, drillDownProject]);

  // Compute underlying expenses for the clicked chart segment or year
  const clickedSegmentExpenses = useMemo(() => {
    if (!clickedSegment) return [];
    const { year, groupByKey, tab } = clickedSegment;

    return despesas
      .filter(d => {
        // Must match active projects filter
        if (!selectedProjectIds.includes(d.Projeto_ID)) return false;

        // Check if has value in this year
        const months = getMonthsForYearHelper(d, year, esforcos);
        let dYearTotalBRL = 0;
        months.forEach(m => {
          const rate = getExchangeRate(d.Moeda, `${year}-${m.num}`);
          dYearTotalBRL += m.value * rate;
        });
        
        if (dYearTotalBRL <= 0) return false;

        // Further filters based on what tab or segment was clicked:
        if (tab === "empilhado" && groupByKey) {
          if (groupBy === "projeto") {
            const prj = projetos.find(p => p.id === d.Projeto_ID);
            if (!prj || prj.Sigla !== groupByKey) return false;
          } else if (groupBy === "uso") {
            if (d.Uso !== groupByKey) return false;
          } else {
            const t = d.Tipo === "H" ? "HORA" : "MENSAL";
            const a = d.Aplicacao === "P" ? "PONTUAL" : "RECORRENTE";
            const comb = `${t} + ${a}`;
            if (comb !== groupByKey) return false;
          }
        } else if (tab === "uso" && groupByKey) {
          const segDim = clickedSegment.stackDimension;
          if (segDim === "moeda") {
            const dMoeda = (d.Moeda || "BRL").trim();
            if (dMoeda !== groupByKey) return false;
          } else if (segDim === "inducao" || (!segDim && (groupByKey === "residual" || groupByKey === "backlog"))) {
            const dInducao = d.Inducao || "residual";
            if (dInducao !== groupByKey) return false;
          } else if (segDim === "pacote" || (!segDim && ["blue", "green", "yellow", "red"].includes(groupByKey))) {
            const dPacote = d.Pacote || d.Grupo || "blue";
            if (dPacote !== groupByKey) return false;
          } else if (segDim === "despesa") {
            const t = d.Tipo === "H" ? "HORA" : "MENSAL";
            const a = d.Aplicacao === "P" ? "PONTUAL" : "RECORRENTE";
            if (`${t} + ${a}` !== groupByKey) return false;
          } else if (segDim === "projeto") {
            if (d.Projeto_ID !== groupByKey) return false;
          } else {
            if (d.Uso !== groupByKey) return false;
          }
        } else if (tab !== "empilhado" && tab !== "uso") {
          // If on other tabs with drillDownProject active
          if (drillDownProject !== "all" && d.Projeto_ID !== drillDownProject) return false;
        }

        return true;
      })
      .map(d => {
        const prj = projetos.find(p => p.id === d.Projeto_ID);
        const months = getMonthsForYearHelper(d, year, esforcos);
        let dYearTotalBRL = 0;
        months.forEach(m => {
          const rate = getExchangeRate(d.Moeda, `${year}-${m.num}`);
          dYearTotalBRL += m.value * rate;
        });

        return {
          despesa: d,
          projectSigla: prj ? prj.Sigla : "Outro",
          yearTotalBRL: dYearTotalBRL,
        };
      })
      .sort((a, b) => b.yearTotalBRL - a.yearTotalBRL); // descending order of value
  }, [clickedSegment, despesas, esforcos, selectedProjectIds, groupBy, projetos, getExchangeRate, drillDownProject]);

  // Persist analytical filter states to localStorage
  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_active_tab", activeTab);
  }, [activeTab]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_selected_project_ids", JSON.stringify(selectedProjectIds));
  }, [selectedProjectIds]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_selected_years", JSON.stringify(selectedYears));
  }, [selectedYears]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_group_by", groupBy);
  }, [groupBy]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_chart_scale_mode", chartScaleMode);
  }, [chartScaleMode]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_drill_down_project", drillDownProject);
  }, [drillDownProject]);



  // Color mappings
  const projectColors: Record<string, { bg: string; border: string; hex: string }> = {
    p1: { bg: "bg-indigo-500", border: "border-indigo-600", hex: "#6366f1" },
    p2: { bg: "bg-emerald-500", border: "border-emerald-600", hex: "#10b981" },
    p3: { bg: "bg-amber-500", border: "border-amber-600", hex: "#f59e0b" },
    p4: { bg: "bg-sky-500", border: "border-sky-600", hex: "#0ea5e9" },
    p5: { bg: "bg-violet-500", border: "border-violet-600", hex: "#8b5cf6" },
    p6: { bg: "bg-rose-500", border: "border-rose-600", hex: "#f43f5e" },
    default: { bg: "bg-slate-400", border: "border-slate-500", hex: "#94a3b8" }
  };

  const colorPool = [
    { bg: "bg-indigo-500", border: "border-indigo-600", hex: "#6366f1" },
    { bg: "bg-emerald-500", border: "border-emerald-600", hex: "#10b981" },
    { bg: "bg-amber-500", border: "border-amber-600", hex: "#f59e0b" },
    { bg: "bg-sky-500", border: "border-sky-600", hex: "#0ea5e9" },
    { bg: "bg-violet-500", border: "border-violet-600", hex: "#8b5cf6" },
    { bg: "bg-rose-500", border: "border-rose-600", hex: "#f43f5e" },
    { bg: "bg-teal-500", border: "border-teal-600", hex: "#14b8a6" },
    { bg: "bg-fuchsia-500", border: "border-fuchsia-600", hex: "#d946ef" },
    { bg: "bg-orange-500", border: "border-orange-600", hex: "#f97316" },
    { bg: "bg-cyan-500", border: "border-cyan-600", hex: "#06b6d4" },
  ];

  const usoColors: Record<string, { bg: string; hex: string }> = {
    apoio: { bg: "bg-blue-400", hex: "#60a5fa" },
    assento: { bg: "bg-rose-450", hex: "#fb7185" },
    bélico: { bg: "bg-red-500", hex: "#ef4444" },
    célula: { bg: "bg-emerald-400", hex: "#34d399" },
    GPS: { bg: "bg-sky-400", hex: "#38bdf8" },
    modernização: { bg: "bg-indigo-450", hex: "#818cf8" },
    motor: { bg: "bg-amber-500", hex: "#f59e0b" },
    publicação: { bg: "bg-amber-300", hex: "#fcd34d" },
    "total care": { bg: "bg-purple-400", hex: "#c084fc" },
    sensor: { bg: "bg-teal-400", hex: "#2dd4bf" },
    outros: { bg: "bg-slate-400", hex: "#94a3b8" }
  };

  const combinacaoColors: Record<string, { bg: string; hex: string }> = {
    "MENSAL + RECORRENTE": { bg: "bg-indigo-500", hex: "#6366f1" },
    "MENSAL + PONTUAL": { bg: "bg-amber-500", hex: "#f59e0b" },
    "HORA + RECORRENTE": { bg: "bg-emerald-500", hex: "#10b981" },
    "HORA + PONTUAL": { bg: "bg-rose-500", hex: "#f43f5e" }
  };

  const getProjColor = (id: string) => {
    if (projectColors[id]) return projectColors[id];
    // Find index in dynamic proyectos state
    const idx = projetos.findIndex(p => p.id === id);
    if (idx !== -1) {
      return colorPool[idx % colorPool.length];
    }
    // Stable hash fallback
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    const poolIndex = Math.abs(hash) % colorPool.length;
    return colorPool[poolIndex];
  };

  // Compile full database grid values
  const compiledData = useMemo(() => {
    // Structure: Record<Year, Record<key, value BRL>>
    // For stack by project: key is projectSigla
    // For stack by usage: key is Uso category
    const grid: Record<number, Record<string, number>> = {};
    const yearlyTotals: Record<number, number> = {};
    const combinationsByYear: Record<number, Record<string, number>> = {};

    availableYears.forEach(year => {
      grid[year] = {};
      yearlyTotals[year] = 0;
      combinationsByYear[year] = {
        "HORA + PONTUAL": 0,
        "HORA + RECORRENTE": 0,
        "MENSAL + PONTUAL": 0,
        "MENSAL + RECORRENTE": 0,
      };
    });

    (despesas || []).forEach(d => {
      if (!d || !d.Projeto_ID) return;
      // Apply project filter
      if (!selectedProjectIds.includes(d.Projeto_ID)) return;
      
      const prj = projetos.find(p => p.id === d.Projeto_ID);
      if (!prj) return;

      availableYears.forEach(year => {
        const months = getMonthsForYearHelper(d, year, esforcos);
        let dYearTotalBRL = 0;
        months.forEach(m => {
          const rate = getExchangeRate(d.Moeda, `${year}-${m.num}`);
          dYearTotalBRL += m.value * rate;
        });

        if (dYearTotalBRL > 0) {
          const t = d.Tipo === "H" ? "HORA" : "MENSAL";
          const a = d.Aplicacao === "P" ? "PONTUAL" : "RECORRENTE";
          const combKey = `${t} + ${a}`;

          // Keep always track of combination totals
          if (combinationsByYear[year]) {
            combinationsByYear[year][combKey] = (combinationsByYear[year][combKey] || 0) + dYearTotalBRL;
          }

          let keyName = "";
          if (groupBy === "projeto") {
            keyName = prj.Sigla;
          } else if (groupBy === "uso") {
            keyName = d.Uso;
          } else {
            keyName = combKey;
          }
          grid[year][keyName] = (grid[year][keyName] || 0) + dYearTotalBRL;
          yearlyTotals[year] += dYearTotalBRL;
        }
      });
    });

    return { grid, yearlyTotals, combinationsByYear };
  }, [despesas, projetos, esforcos, selectedProjectIds, groupBy, availableYears]);

  // Unique keys representing current configuration stack
  const stackKeys = useMemo(() => {
    const keys = new Set<string>();
    Object.values(compiledData.grid).forEach(yearData => {
      Object.keys(yearData).forEach(k => keys.add(k));
    });
    return Array.from(keys).sort();
  }, [compiledData.grid]);

  // Calculate analytical aggregate stats safely
  const aggregateStats = useMemo(() => {
    let totalFinancialBRL = 0;
    let totalHV = 0;
    let maxYearlyFinancial = 0;
    let maxYearlyFinancialYear = 2026;

    activeSelectedYears.forEach(y => {
      totalFinancialBRL += compiledData.yearlyTotals[y] || 0;
      if ((compiledData.yearlyTotals[y] || 0) > maxYearlyFinancial) {
        maxYearlyFinancial = compiledData.yearlyTotals[y];
        maxYearlyFinancialYear = y;
      }

      // Sum efforts (HV) over selected projects and years
      (esforcos || []).forEach(e => {
        if (e && e.Ano === y && e.Projeto_ID && selectedProjectIds.includes(e.Projeto_ID)) {
          totalHV += (e.Valor || 0);
        }
      });
    });

    const averageCostPerHV = totalHV > 0 ? totalFinancialBRL / totalHV : 0;

    return {
      totalFinancialBRL,
      totalHV,
      averageCostPerHV,
      maxYearlyFinancial,
      maxYearlyFinancialYear,
    };
  }, [compiledData, esforcos, selectedProjectIds, activeSelectedYears]);

  const handleToggleProjectFilter = (projId: string) => {
    setSelectedProjectIds(prev => 
      prev.includes(projId) ? prev.filter(id => id !== projId) : [...prev, projId]
    );
  };

  const handleToggleYearFilter = (yr: number) => {
    setSelectedYears(prev => 
      prev.includes(yr) ? prev.filter(y => y !== yr) : [...prev, yr]
    );
  };

  const selectAllProjects = () => {
    setSelectedProjectIds(projetos.map(p => p.id));
  };

  const deselectAllProjects = () => {
    setSelectedProjectIds([]);
  };

  const renderDrillDownTable = () => {
    if (!clickedSegment) return null;
    
    return (
      <div 
        className="bg-white rounded-xl border-2 border-indigo-500 shadow-xs overflow-hidden animate-fade-in"
        id="clicked-segment-details-panel"
      >
        <div className="px-5 py-4 bg-indigo-50/40 border-b border-indigo-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-700 bg-indigo-100 font-mono px-2 py-0.5 rounded">
              Detalhamento Ativo do Gráfico
            </span>
            <h3 className="text-sm font-bold text-slate-900 font-sans mt-1 flex items-center gap-2">
              <span>Instrumentos no Ano {clickedSegment.year}</span>
              {clickedSegment.groupByKey && (
                <span className="text-xs bg-indigo-200 text-indigo-805 px-2 py-0.5 rounded font-mono font-semibold">
                  {clickedSegment.stackDimension === "projeto"
                    ? (projetos.find((p) => p.id === clickedSegment.groupByKey)?.Sigla || clickedSegment.groupByKey)
                    : clickedSegment.groupByKey}
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500">
              Exibindo {clickedSegmentExpenses.length} despesa{clickedSegmentExpenses.length !== 1 ? "s" : ""} correspondente{clickedSegmentExpenses.length !== 1 ? "s" : ""} à parte do gráfico selecionada.
            </p>
          </div>
          
          <button
            type="button"
            onClick={() => setClickedSegment(null)}
            className="p-1.5 px-3 text-xs font-semibold text-slate-650 hover:text-red-650 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-350 rounded-lg cursor-pointer transition-all flex items-center gap-1.5 shadow-3xs"
          >
            <X className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-500" />
            Limpar Filtro
          </button>
        </div>

        <div className="overflow-x-auto max-h-[350px] overflow-y-auto">
          <table className="w-full text-left font-sans text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-mono text-[10px] uppercase font-bold sticky top-0 bg-slate-50 z-20 shadow-xs">
                <th className="px-5 py-2.5">Instrumento</th>
                <th className="px-5 py-2.5">Projeto</th>
                <th className="px-5 py-2.5">Uso / Sistema</th>
                <th className="px-5 py-2.5">Fórmula & Intervalo</th>
                <th className="px-5 py-2.5">Início / Fim</th>
                <th className="px-5 py-2.5 text-right">Valor Original</th>
                <th className="px-5 py-2.5 text-right bg-indigo-50/50 text-indigo-700">Apurado no Ano (BRL)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 text-slate-650">
              {clickedSegmentExpenses.map(({ despesa, projectSigla, yearTotalBRL }) => {
                const prjColor = getProjColor(despesa.Projeto_ID);
                const isHora = despesa.Tipo === "H";
                const isPontual = despesa.Aplicacao === "P";
                return (
                  <tr key={despesa.id} className="hover:bg-slate-50/40 transition-colors">
                    <td className="px-5 py-3">
                      <span className="font-bold text-slate-900 block truncate max-w-[200px]" title={despesa.Instrumento}>
                        {despesa.Instrumento}
                      </span>
                      <span className="text-slate-400 text-[10px] block truncate max-w-[200px]" title={despesa.Descricao}>
                        {despesa.Descricao}
                      </span>
                      {despesa.Observacao && (
                        <span className="text-[10px] italic text-indigo-650 font-semibold block mt-0.5 truncate max-w-[200.000px] text-left" title={despesa.Observacao}>
                          {despesa.Observacao}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 col-project">
                      <span className="flex items-center gap-1.5 font-bold text-slate-800">
                        <span className={`w-2 h-2 rounded ${prjColor.bg}`} />
                        {projectSigla}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold font-mono bg-slate-100 text-slate-700 border border-slate-200 capitalize">
                        {despesa.Uso}
                      </span>
                      {despesa.Inducao && (
                        <span className={`ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                          despesa.Inducao === "backlog" 
                            ? "bg-orange-100 text-orange-805 border border-orange-200/55" 
                            : "bg-emerald-105 text-emerald-805 border border-emerald-200/55"
                        }`}>
                          {despesa.Inducao}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-semibold text-slate-700 block">
                        {isHora ? "Faturamento (HV)" : "Faturamento (Mensal)"}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {isPontual 
                          ? `Pontual ${isHora && despesa.Inicial ? `(Inic: ${despesa.Inicial} / Int: ${despesa.Intervalo} HV)` : `(Int: ${despesa.Intervalo} M)`}` 
                          : `Recorrente ${isHora ? `(Fator: ${despesa.Intervalo} HV)` : `(Mensal)`}`}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-slate-500 font-semibold">
                      {despesa.Inicio} a {despesa.Fim}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-semibold text-slate-800 block font-mono">
                        {despesa.Moeda} {despesa.Valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold text-indigo-700 bg-indigo-50/15">
                      R$ {Math.round(yearTotalBRL).toLocaleString("pt-BR")}
                    </td>
                  </tr>
                );
              })}

              {clickedSegmentExpenses.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-400 italic">
                    Nenhuma despesa ativa para esta parcela.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6" id="analitico-view-root">
      
      {/* Upper Descriptive Header card */}
      <div className="bg-slate-900 text-white rounded-xl p-6 shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6" id="analitico-banner-header">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="text-xl font-bold tracking-tight text-white font-sans">Análise Físico-Financeira</h2>
        </div>

        {/* Tab switcher buttons with identical emerald styling rules for active layout */}
        <div className="flex bg-slate-850 p-1 rounded-lg border border-slate-800 self-start md:self-auto" id="analitico-tab-switcher">
          <button
            onClick={() => setActiveTab("uso")}
            id="tab-btn-uso"
            className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === "uso"
                ? "bg-slate-800 text-indigo-400 shadow-xs"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            EMPILHAMENTO
          </button>
          <button
            onClick={() => setActiveTab("simulador")}
            id="tab-btn-simulador"
            className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === "simulador"
                ? "bg-slate-800 text-indigo-400 shadow-xs"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            SIMULADOR
          </button>
        </div>
      </div>



      {/* Main Tab Render viewports */}
      {activeTab === "uso" && (
        <UsoTabView
          projetos={projetos}
          despesas={despesas}
          esforcos={esforcos}
          distribuicoes={distribuicoes}
          getExchangeRate={getExchangeRate}
          getProjColor={getProjColor}
          availableYears={availableYears}
          selectedProjectIds={selectedProjectIds}
          onToggleProjectFilter={handleToggleProjectFilter}
          onSelectAllProjects={selectAllProjects}
          onDeselectAllProjects={deselectAllProjects}
          selectedYears={selectedYears}
          onToggleYearFilter={handleToggleYearFilter}
          clickedSegment={clickedSegment}
          setClickedSegment={setClickedSegment}
          renderDrillDownTable={renderDrillDownTable}
          getMonthsForYearHelper={getMonthsForYearHelper}
        />
      )}

      {activeTab === "simulador" && (
        <SimuladorTabView
          projetos={projetos}
          despesas={despesas}
          esforcos={esforcos}
          distribuicoes={distribuicoes}
          cotacoes={cotacoes}
          getExchangeRate={getExchangeRate}
        />
      )}

    </div>
  );
}
