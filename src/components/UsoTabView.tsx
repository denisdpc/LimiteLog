import React, { useState, useMemo, useRef } from "react";
import * as XLSX from "xlsx";
import { toJpeg } from "html-to-image";
import { Download, X, Filter, Check, Layers, ArrowUpDown, ArrowUp, ArrowDown, Camera, Loader2, Search } from "lucide-react";
import { Projeto, Despesa, Esforco, Distribuicao, USO_OPTIONS, MOEDA_OPTIONS } from "../types";
import { getParqueStyles } from "../utils/parqueColors";
import UsoChart, {
  StackDimension,
  getDimensionColorInfo,
  getUsoColorInfo,
  getMoedaColorInfo,
  TIPO_DESPESA_COLOR_CONFIG,
  UsoChartDataEntry,
} from "./UsoChart";

export const TIPO_DESPESA_OPTIONS = [
  "MENSAL + RECORRENTE",
  "MENSAL + PONTUAL",
  "HORA + RECORRENTE",
  "HORA + PONTUAL",
];

export const getDespesaTipoComb = (d: Despesa): string => {
  const t = d.Tipo === "H" ? "HORA" : "MENSAL";
  const a = d.Aplicacao === "P" ? "PONTUAL" : "RECORRENTE";
  return `${t} + ${a}`;
};

interface UsoTabViewProps {
  projetos: Projeto[];
  despesas: Despesa[];
  esforcos: Esforco[];
  distribuicoes?: Distribuicao[];
  getExchangeRate: (moeda: string, dataStr: string) => number;
  getProjColor: (id: string) => { bg: string; hex: string; border: string };
  availableYears: number[];
  selectedProjectIds: string[];
  onToggleProjectFilter: (id: string) => void;
  onSelectAllProjects: () => void;
  onDeselectAllProjects: () => void;
  selectedYears: number[];
  onToggleYearFilter: (yr: number) => void;
  clickedSegment: { year: number; groupByKey?: string; tab: string; stackDimension?: string } | null;
  setClickedSegment: (val: { year: number; groupByKey?: string; tab: string; stackDimension?: string } | null) => void;
  renderDrillDownTable: () => React.ReactNode;
  getMonthsForYearHelper: (despesa: Despesa, year: number, currentEsforcos: Esforco[]) => any[];
}

export default function UsoTabView({
  projetos,
  despesas,
  esforcos,
  distribuicoes = [],
  getExchangeRate,
  getProjColor,
  availableYears,
  selectedProjectIds,
  onToggleProjectFilter,
  onSelectAllProjects,
  onDeselectAllProjects,
  selectedYears,
  onToggleYearFilter,
  clickedSegment,
  setClickedSegment,
  renderDrillDownTable,
  getMonthsForYearHelper,
}: UsoTabViewProps) {
  // Stacking dimension state ("uso" | "inducao" | "pacote" | "despesa" | "projeto" | "moeda")
  const [stackDimension, setStackDimension] = useState<StackDimension>(() => {
    const saved = localStorage.getItem("gpc_analitico_uso_stack_dimension");
    if (saved === "uso" || saved === "inducao" || saved === "pacote" || saved === "despesa" || saved === "projeto" || saved === "moeda") return saved;
    return "uso";
  });

  // Local Filter: Inducao ("residual" | "backlog")
  const [selectedInducoes, setSelectedInducoes] = useState<string[]>(() => {
    const saved = localStorage.getItem("gpc_analitico_uso_selected_inducoes");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // Fallthrough
      }
    }
    return ["residual", "backlog"];
  });

  // Local Filter: Pacote ("blue" | "green" | "yellow" | "red")
  const [selectedPacotes, setSelectedPacotes] = useState<string[]>(() => {
    const saved = localStorage.getItem("gpc_analitico_uso_selected_pacotes");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // Fallthrough
      }
    }
    return ["blue", "green", "yellow", "red"];
  });

  // Local Filter: Tipo de Despesa ("MENSAL + RECORRENTE", "MENSAL + PONTUAL", "HORA + RECORRENTE", "HORA + PONTUAL")
  const [selectedTiposDespesa, setSelectedTiposDespesa] = useState<string[]>(() => {
    const saved = localStorage.getItem("gpc_analitico_uso_selected_tipos_despesa");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // Fallthrough
      }
    }
    return [...TIPO_DESPESA_OPTIONS];
  });

  // Local Filter: Usos
  const [selectedUsos, setSelectedUsos] = useState<string[]>(() => {
    const saved = localStorage.getItem("gpc_analitico_uso_selected_usos");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // Fallthrough
      }
    }
    return [...USO_OPTIONS];
  });

  // Available currencies from default options + any currency present in expenses
  const availableMoedas = useMemo(() => {
    const ordered = [...MOEDA_OPTIONS];
    const extras = new Set<string>();
    (despesas || []).forEach((d) => {
      const m = (d?.Moeda || "").trim();
      if (m && !ordered.includes(m)) {
        extras.add(m);
      }
    });
    return [...ordered, ...Array.from(extras).sort()];
  }, [despesas]);

  // Local Filter: Moedas
  const [selectedMoedas, setSelectedMoedas] = useState<string[]>(() => {
    const saved = localStorage.getItem("gpc_analitico_uso_selected_moedas");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // Fallthrough
      }
    }
    const initialOrdered = [...MOEDA_OPTIONS];
    (despesas || []).forEach((d) => {
      const m = (d?.Moeda || "").trim();
      if (m && !initialOrdered.includes(m)) {
        initialOrdered.push(m);
      }
    });
    return initialOrdered;
  });

  // Local Filter Highlight: Project search input
  const [projectSearchFilter, setProjectSearchFilter] = useState("");

  // Hover state for chart
  const [hoveredUso, setHoveredUso] = useState<{
    year: number;
    total: number;
    breakdown: Record<string, number>;
    esforco?: number;
    tda?: number;
  } | null>(null);

  // Table Sorting state (Accumulative multi-column with recent column priority)
  type SortField =
    | "projeto"
    | "descricao"
    | "uso"
    | "pacote"
    | "inducao"
    | "despesa"
    | "moeda"
    | "valor";
  type SortDirection = "asc" | "desc";

  interface SortRule {
    field: SortField;
    direction: SortDirection;
  }

  const [sortCriteria, setSortCriteria] = useState<SortRule[]>([]);

  const handleHeaderSort = (field: SortField) => {
    setSortCriteria((prev) => {
      const existingIndex = prev.findIndex((s) => s.field === field);
      if (existingIndex === -1) {
        // New sort column: add as highest priority (index 0) in ascending order
        return [{ field, direction: "asc" }, ...prev];
      }

      const current = prev[existingIndex];
      if (current.direction === "asc") {
        // Toggle to descending order and elevate to highest priority (index 0)
        const remaining = prev.filter((s) => s.field !== field);
        return [{ field, direction: "desc" }, ...remaining];
      }

      // Third click: remove from sort criteria (state: none)
      return prev.filter((s) => s.field !== field);
    });
  };

  // Persist preferences
  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_uso_stack_dimension", stackDimension);
  }, [stackDimension]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_uso_selected_inducoes", JSON.stringify(selectedInducoes));
  }, [selectedInducoes]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_uso_selected_pacotes", JSON.stringify(selectedPacotes));
  }, [selectedPacotes]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_uso_selected_tipos_despesa", JSON.stringify(selectedTiposDespesa));
  }, [selectedTiposDespesa]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_uso_selected_usos", JSON.stringify(selectedUsos));
  }, [selectedUsos]);

  React.useEffect(() => {
    localStorage.setItem("gpc_analitico_uso_selected_moedas", JSON.stringify(selectedMoedas));
  }, [selectedMoedas]);

  // Toggle helpers
  const handleToggleInducao = (ind: string) => {
    setSelectedInducoes((prev) =>
      prev.includes(ind) ? prev.filter((i) => i !== ind) : [...prev, ind]
    );
  };

  const handleTogglePacote = (pac: string) => {
    setSelectedPacotes((prev) =>
      prev.includes(pac) ? prev.filter((p) => p !== pac) : [...prev, pac]
    );
  };

  const handleToggleTipoDespesa = (tipo: string) => {
    setSelectedTiposDespesa((prev) =>
      prev.includes(tipo) ? prev.filter((t) => t !== tipo) : [...prev, tipo]
    );
  };

  const selectAllTiposDespesa = () => {
    setSelectedTiposDespesa([...TIPO_DESPESA_OPTIONS]);
  };

  const deselectAllTiposDespesa = () => {
    setSelectedTiposDespesa([]);
  };

  const handleToggleUso = (u: string) => {
    setSelectedUsos((prev) =>
      prev.includes(u) ? prev.filter((item) => item !== u) : [...prev, u]
    );
  };

  const selectAllUsos = () => {
    setSelectedUsos([...USO_OPTIONS]);
  };

  const deselectAllUsos = () => {
    setSelectedUsos([]);
  };

  const handleToggleMoeda = (moeda: string) => {
    setSelectedMoedas((prev) =>
      prev.includes(moeda) ? prev.filter((item) => item !== moeda) : [...prev, moeda]
    );
  };

  const selectAllMoedas = () => {
    setSelectedMoedas([...availableMoedas]);
  };

  const deselectAllMoedas = () => {
    setSelectedMoedas([]);
  };

  // Sorted active selected years
  const activeSelectedYears = useMemo(() => {
    const intersection = selectedYears.filter((y) => availableYears.includes(y));
    return (intersection.length > 0 ? intersection : availableYears).sort((a, b) => a - b);
  }, [selectedYears, availableYears]);

  // Active keys corresponding to the chosen stacking dimension
  const activeDimensionKeys = useMemo(() => {
    if (stackDimension === "inducao") {
      return ["residual", "backlog"].filter((i) => selectedInducoes.includes(i));
    }
    if (stackDimension === "pacote") {
      return ["blue", "green", "yellow", "red"].filter((p) => selectedPacotes.includes(p));
    }
    if (stackDimension === "despesa") {
      return TIPO_DESPESA_OPTIONS.filter((t) => selectedTiposDespesa.includes(t));
    }
    if (stackDimension === "projeto") {
      return selectedProjectIds;
    }
    if (stackDimension === "moeda") {
      return availableMoedas.filter((m) => selectedMoedas.includes(m));
    }
    return selectedUsos;
  }, [stackDimension, selectedInducoes, selectedPacotes, selectedTiposDespesa, selectedUsos, selectedProjectIds, availableMoedas, selectedMoedas]);

  // Compute filtered expenses matching ALL 5 filters:
  // 1. Projeto
  // 2. Ano
  // 3. Indução (Residual e/ou Backlog)
  // 4. Pacote
  // 5. Tipo de Despesa
  // 6. Uso
  const filteredDespesas = useMemo(() => {
    return (despesas || []).filter((d) => {
      if (!d || !d.Projeto_ID) return false;
      // 1. Projeto filter
      if (!selectedProjectIds.includes(d.Projeto_ID)) return false;

      // 3. Inducao filter
      const dInducao = d.Inducao || "residual";
      if (!selectedInducoes.includes(dInducao)) return false;

      // 4. Pacote filter
      const dPacote = d.Pacote || d.Grupo || "blue";
      if (!selectedPacotes.includes(dPacote)) return false;

      // 5. Tipo de Despesa filter
      const dTipoComb = getDespesaTipoComb(d);
      if (!selectedTiposDespesa.includes(dTipoComb)) return false;

      // 6. Uso filter
      if (!selectedUsos.includes(d.Uso)) return false;

      // 7. Moeda filter
      const dMoeda = (d.Moeda || "BRL").trim();
      if (!selectedMoedas.includes(dMoeda)) return false;

      return true;
    });
  }, [despesas, selectedProjectIds, selectedInducoes, selectedPacotes, selectedTiposDespesa, selectedUsos, selectedMoedas]);

  // Compute stacked chart data dynamically based on the selected stackDimension
  const usoChartData = useMemo<UsoChartDataEntry[]>(() => {
    return activeSelectedYears.map((year) => {
      // Calculate total effort (HV) accumulated for this year across selected projects
      const yearEsforco = (esforcos || []).reduce((sum, e) => {
        if (e && e.Ano === year && e.Projeto_ID && selectedProjectIds.includes(e.Projeto_ID)) {
          return sum + (Number(e.Valor) || 0);
        }
        return sum;
      }, 0);

      // Calculate total TDA (aeronaves distribuídas) accumulated for this year across selected projects
      let yearTda = 0;
      selectedProjectIds.forEach((projId) => {
        const dists = (distribuicoes || []).filter((d) => d && d.Projeto_ID === projId);
        let pYearTda = 0;
        for (let m = 1; m <= 12; m++) {
          const monthStr = `${year}-${String(m).padStart(2, "0")}`;
          const activeDist = dists.find((d) => d && monthStr >= d.Inicio && monthStr <= d.Fim);
          if (activeDist) {
            pYearTda += (activeDist.Valor || 0) / 12;
          }
        }
        yearTda += Math.round(pYearTda);
      });

      const entry: UsoChartDataEntry = {
        year,
        yearLabel: `${year}`,
        total: 0,
        esforco: yearEsforco,
        tda: yearTda,
      };

      activeDimensionKeys.forEach((k) => {
        entry[k] = 0;
      });

      filteredDespesas.forEach((d) => {
        const months = getMonthsForYearHelper(d, year, esforcos);
        let dYearTotalBRL = 0;
        months.forEach((m) => {
          const rate = getExchangeRate(d.Moeda, `${year}-${m.num}`);
          dYearTotalBRL += m.value * rate;
        });

        if (dYearTotalBRL > 0) {
          let dimKey = "";
          if (stackDimension === "inducao") {
            dimKey = d.Inducao || "residual";
          } else if (stackDimension === "pacote") {
            dimKey = d.Pacote || d.Grupo || "blue";
          } else if (stackDimension === "despesa") {
            dimKey = getDespesaTipoComb(d);
          } else if (stackDimension === "projeto") {
            dimKey = d.Projeto_ID;
          } else if (stackDimension === "moeda") {
            dimKey = (d.Moeda || "BRL").trim();
          } else {
            dimKey = d.Uso;
          }

          if (activeDimensionKeys.includes(dimKey)) {
            entry[dimKey] = (Number(entry[dimKey]) || 0) + dYearTotalBRL;
            entry.total += dYearTotalBRL;
          }
        }
      });

      return entry;
    });
  }, [
    activeSelectedYears,
    filteredDespesas,
    activeDimensionKeys,
    stackDimension,
    esforcos,
    distribuicoes,
    selectedProjectIds,
    getExchangeRate,
    getMonthsForYearHelper,
  ]);

  // Only render bars for dimension options that have non-zero total in the chart or are selected
  const activeCategoriesForChart = useMemo(() => {
    const present = new Set<string>();
    usoChartData.forEach((entry) => {
      activeDimensionKeys.forEach((k) => {
        if (Number(entry[k] || 0) > 0) {
          present.add(k);
        }
      });
    });
    if (present.size === 0) return activeDimensionKeys;
    return activeDimensionKeys.filter((k) => present.has(k));
  }, [usoChartData, activeDimensionKeys]);

  // Dynamic KPI Stats calculation
  const dimensionStats = useMemo(() => {
    let grandTotal = 0;
    const totalsByCategory: Record<string, number> = {};

    filteredDespesas.forEach((d) => {
      let dimKey = "";
      if (stackDimension === "inducao") {
        dimKey = d.Inducao || "residual";
      } else if (stackDimension === "pacote") {
        dimKey = d.Pacote || d.Grupo || "blue";
      } else if (stackDimension === "despesa") {
        dimKey = getDespesaTipoComb(d);
      } else if (stackDimension === "projeto") {
        dimKey = d.Projeto_ID;
      } else if (stackDimension === "moeda") {
        dimKey = (d.Moeda || "BRL").trim();
      } else {
        dimKey = d.Uso;
      }

      activeSelectedYears.forEach((year) => {
        const months = getMonthsForYearHelper(d, year, esforcos);
        months.forEach((m) => {
          const rate = getExchangeRate(d.Moeda, `${year}-${m.num}`);
          const costBRL = m.value * rate;
          grandTotal += costBRL;
          totalsByCategory[dimKey] = (totalsByCategory[dimKey] || 0) + costBRL;
        });
      });
    });

    let topCategory = "";
    let topCategoryValue = 0;
    Object.entries(totalsByCategory).forEach(([k, val]) => {
      if (val > topCategoryValue) {
        topCategoryValue = val;
        topCategory = k;
      }
    });

    const topCategoryPercent = grandTotal > 0 ? (topCategoryValue / grandTotal) * 100 : 0;
    const activeCategoriesCount = Object.keys(totalsByCategory).filter(
      (k) => totalsByCategory[k] > 0
    ).length;
    const averageYearly = activeSelectedYears.length > 0 ? grandTotal / activeSelectedYears.length : 0;

    return {
      grandTotal,
      topCategory,
      topCategoryValue,
      topCategoryPercent,
      activeCategoriesCount,
      averageYearly,
      totalsByCategory,
    };
  }, [
    filteredDespesas,
    activeSelectedYears,
    stackDimension,
    esforcos,
    getExchangeRate,
    getMonthsForYearHelper,
  ]);

  // Granular list of despesas for the table below (supports clickedSegment drilldown)
  const detailedTableDespesas = useMemo(() => {
    return filteredDespesas
      .map((d) => {
        const prj = projetos.find((p) => p.id === d.Projeto_ID);
        let totalBRL = 0;
        const yearsToSum =
          clickedSegment && clickedSegment.tab === "uso"
            ? [clickedSegment.year]
            : activeSelectedYears;

        yearsToSum.forEach((year) => {
          const months = getMonthsForYearHelper(d, year, esforcos);
          months.forEach((m) => {
            const rate = getExchangeRate(d.Moeda, `${year}-${m.num}`);
            totalBRL += m.value * rate;
          });
        });

        return {
          ...d,
          projectSigla: prj ? prj.Sigla : "Indefinido",
          totalBRL,
        };
      })
      .filter((d) => {
        if (d.totalBRL <= 0) return false;

        // If a specific segment in a specific year was clicked
        if (clickedSegment && clickedSegment.tab === "uso" && clickedSegment.groupByKey) {
          if (stackDimension === "inducao") {
            const dInducao = d.Inducao || "residual";
            if (dInducao !== clickedSegment.groupByKey) return false;
          } else if (stackDimension === "pacote") {
            const dPacote = d.Pacote || d.Grupo || "blue";
            if (dPacote !== clickedSegment.groupByKey) return false;
          } else if (stackDimension === "despesa") {
            const dTipoComb = getDespesaTipoComb(d);
            if (dTipoComb !== clickedSegment.groupByKey) return false;
          } else if (stackDimension === "projeto") {
            if (d.Projeto_ID !== clickedSegment.groupByKey) return false;
          } else if (stackDimension === "moeda") {
            const dMoeda = (d.Moeda || "BRL").trim();
            if (dMoeda !== clickedSegment.groupByKey) return false;
          } else {
            if (d.Uso !== clickedSegment.groupByKey) return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        const siglaComp = a.projectSigla.localeCompare(b.projectSigla);
        if (siglaComp !== 0) return siglaComp;
        return b.totalBRL - a.totalBRL;
      });
  }, [
    filteredDespesas,
    projetos,
    activeSelectedYears,
    clickedSegment,
    stackDimension,
    esforcos,
    getExchangeRate,
    getMonthsForYearHelper,
  ]);

  // Apply accumulative multi-column sorting (index 0 in sortCriteria has highest priority)
  const sortedTableDespesas = useMemo(() => {
    if (sortCriteria.length === 0) {
      return detailedTableDespesas;
    }

    return [...detailedTableDespesas].sort((a, b) => {
      for (const rule of sortCriteria) {
        let comp = 0;
        const factor = rule.direction === "asc" ? 1 : -1;

        switch (rule.field) {
          case "projeto": {
            comp = (a.projectSigla || "").localeCompare(b.projectSigla || "", "pt-BR", {
              numeric: true,
              sensitivity: "base",
            });
            break;
          }
          case "descricao": {
            comp = (a.Descricao || "").localeCompare(b.Descricao || "", "pt-BR", {
              numeric: true,
              sensitivity: "base",
            });
            break;
          }
          case "uso": {
            const labelA = getUsoColorInfo(a.Uso).label;
            const labelB = getUsoColorInfo(b.Uso).label;
            comp = labelA.localeCompare(labelB, "pt-BR", {
              numeric: true,
              sensitivity: "base",
            });
            break;
          }
          case "pacote": {
            const pA = a.Pacote || a.Grupo || "blue";
            const pB = b.Pacote || b.Grupo || "blue";
            comp = pA.localeCompare(pB, "pt-BR", {
              numeric: true,
              sensitivity: "base",
            });
            break;
          }
          case "inducao": {
            const indA = a.Inducao === "backlog" ? "Backlog" : "Residual";
            const indB = b.Inducao === "backlog" ? "Backlog" : "Residual";
            comp = indA.localeCompare(indB, "pt-BR", {
              numeric: true,
              sensitivity: "base",
            });
            break;
          }
          case "despesa": {
            const dA = getDespesaTipoComb(a);
            const dB = getDespesaTipoComb(b);
            comp = dA.localeCompare(dB, "pt-BR", {
              numeric: true,
              sensitivity: "base",
            });
            break;
          }
          case "moeda": {
            comp = (a.Moeda || "").localeCompare(b.Moeda || "", "pt-BR", {
              sensitivity: "base",
            });
            break;
          }
          case "valor": {
            comp = a.totalBRL - b.totalBRL;
            break;
          }
          default:
            comp = 0;
        }

        if (comp !== 0) {
          return comp * factor;
        }
      }

      return 0;
    });
  }, [detailedTableDespesas, sortCriteria]);

  // Dynamic titles and labels based on stackDimension
  const dimensionTitle =
    stackDimension === "inducao"
      ? "Residual e/ou Backlog"
      : stackDimension === "pacote"
      ? "Pacote"
      : stackDimension === "despesa"
      ? "Tipo de Despesa"
      : stackDimension === "projeto"
      ? "Projetos"
      : stackDimension === "moeda"
      ? "Moeda"
      : "Categoria de Uso";

  const dimensionNoun =
    stackDimension === "inducao"
      ? "tipo de indução"
      : stackDimension === "pacote"
      ? "pacote"
      : stackDimension === "despesa"
      ? "tipo de despesa"
      : stackDimension === "projeto"
      ? "projeto"
      : stackDimension === "moeda"
      ? "moeda"
      : "categoria de uso";

  // Export chart card as JPG
  const chartCardRef = useRef<HTMLDivElement>(null);
  const chartExportRef = useRef<HTMLDivElement>(null);
  const [isExportingJpg, setIsExportingJpg] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const handleExportCardJpg = async () => {
    const element =
      chartExportRef.current ||
      document.getElementById("uso-chart-export-area") ||
      chartCardRef.current;
    if (!element || isExportingJpg) return;

    setIsExportingJpg(true);
    setExportSuccess(false);

    try {
      // Pause briefly so state is stable
      await new Promise((resolve) => setTimeout(resolve, 150));

      const fullWidth = Math.max(element.scrollWidth, element.offsetWidth, element.clientWidth);
      const fullHeight = Math.max(element.scrollHeight, element.offsetHeight, element.clientHeight);

      const dataUrl = await toJpeg(element, {
        quality: 0.95,
        backgroundColor: "#ffffff",
        pixelRatio: 2,
        width: fullWidth,
        height: fullHeight,
        style: {
          height: `${fullHeight}px`,
          maxHeight: "none",
          overflow: "visible",
          backgroundColor: "#ffffff",
        },
        filter: (node: Node) => {
          if (node instanceof HTMLElement && node.classList.contains("no-export")) {
            return false;
          }
          return true;
        },
      });

      const link = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      link.download = `grafico-barras-${stackDimension}-${dateStr}.jpg`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 2500);
    } catch (err) {
      console.error("Erro ao gerar imagem JPG:", err);
    } finally {
      setIsExportingJpg(false);
    }
  };

  // Export to Excel XLSX
  const handleExportSpreadsheetUso = () => {
    const dataToExport = detailedTableDespesas.map((d) => {
      const pacoteLabel =
        (d.Pacote || d.Grupo) === "green"
          ? "B"
          : (d.Pacote || d.Grupo) === "yellow"
          ? "C"
          : (d.Pacote || d.Grupo) === "red"
          ? "D"
          : "A";

      return {
        "Projeto (Sigla)": d.projectSigla,
        "Instrumento / Descrição": d.Descricao,
        "Categoria de Uso": getUsoColorInfo(d.Uso).label,
        Pacote: pacoteLabel,
        "Tipo de Indução": d.Inducao === "backlog" ? "Backlog" : "Residual",
        "Tipo de Despesa": getDespesaTipoComb(d),
        Moeda: d.Moeda,
        "Valor Original": d.Valor,
        "Custo BRL (Período Selecionado)": Math.round(d.totalBRL),
      };
    });

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    const sheetName =
      stackDimension === "inducao"
        ? "Analise por Inducao"
        : stackDimension === "pacote"
        ? "Analise por Pacote"
        : stackDimension === "despesa"
        ? "Analise por Despesa"
        : stackDimension === "projeto"
        ? "Analise por Projeto"
        : stackDimension === "moeda"
        ? "Analise por Moeda"
        : "Analise por Uso";
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(
      wb,
      `analise_${
        stackDimension === "inducao"
          ? "inducao"
          : stackDimension === "pacote"
          ? "pacote"
          : stackDimension === "despesa"
          ? "despesa"
          : stackDimension === "projeto"
          ? "projeto"
          : stackDimension === "moeda"
          ? "moeda"
          : "uso"
      }_pama.xlsx`
    );
  };

  return (
    <div className="space-y-6" id="view-uso-container">
      {/* 1. Specialized 5-Dimension Filter Controls Panel */}
      <div
        className="p-5 bg-white border border-slate-200 rounded-xl shadow-3xs space-y-4"
        id="uso-filter-panel"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-slate-800 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-indigo-500" />
            <h4 className="text-xs font-bold uppercase tracking-wider font-sans">
              Filtros e Dimensões de Empilhamento
            </h4>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Empilhado por:</span>
            <span className="font-bold text-indigo-700 uppercase bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
              {dimensionTitle}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: ANOS & Projetos do Portfólio */}
          <div className="space-y-4 lg:col-span-5 xl:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-100 pb-4 lg:pb-0 lg:pr-5">
            {/* Filter: ANOS */}
            <div className="space-y-2 border border-dotted border-slate-300 rounded-lg p-2.5 bg-slate-50/30">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                ANOS ({activeSelectedYears.length})
              </label>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {availableYears.map((yr) => {
                  const isSelected = activeSelectedYears.includes(yr);
                  return (
                    <button
                      key={yr}
                      onClick={() => onToggleYearFilter(yr)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-slate-800 text-white border-slate-900 shadow-3xs"
                          : "bg-slate-50 text-slate-500 hover:bg-slate-100 border-slate-200"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 text-indigo-400" />}
                      <span>{yr}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter: Projetos do Portfólio */}
            <div
              id="uso-filter-projetos-card"
              className={`space-y-2 border border-dotted rounded-lg p-2.5 transition-all ${
                stackDimension === "projeto"
                  ? "border-indigo-400 bg-indigo-50/30 ring-2 ring-indigo-500/20"
                  : "border-slate-300 bg-slate-50/30"
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <label
                    htmlFor="input-uso-filter-project-highlight"
                    className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono flex items-center gap-1.5 cursor-pointer select-none"
                  >
                    <span>PROJETOS ({selectedProjectIds.length})</span>
                  </label>
                  <div className="relative flex items-center">
                    <Search className="w-3 h-3 text-slate-400 absolute left-2 pointer-events-none" />
                    <input
                      type="text"
                      value={projectSearchFilter}
                      onChange={(e) => setProjectSearchFilter(e.target.value)}
                      placeholder="Buscar..."
                      id="input-uso-filter-project-highlight"
                      className="w-28 sm:w-36 pl-6 pr-6 py-0.5 bg-white border border-slate-200 rounded-md text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-slate-900 focus:ring-1 focus:ring-slate-900/20 transition-all"
                    />
                    {projectSearchFilter && (
                      <button
                        type="button"
                        onClick={() => setProjectSearchFilter("")}
                        className="absolute right-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                        title="Limpar busca"
                        id="btn-clear-uso-project-highlight"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label
                    id="btn-stack-projeto"
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase cursor-pointer border transition-all ${
                      stackDimension === "projeto"
                        ? "bg-indigo-600 border-indigo-700 text-white shadow-3xs"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                    title="Empilhar gráfico por Projetos"
                  >
                    <input
                      type="radio"
                      name="stack-dimension-group"
                      checked={stackDimension === "projeto"}
                      onChange={() => {
                        setStackDimension("projeto");
                        setClickedSegment(null);
                      }}
                      className="w-3 h-3 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                    />
                    <span>Empilhar</span>
                  </label>
                  <button
                    onClick={onSelectAllProjects}
                    className="text-[10px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Todos
                  </button>
                  <span className="text-slate-300 text-[10px]">•</span>
                  <button
                    onClick={onDeselectAllProjects}
                    className="text-[10px] font-semibold text-slate-500 hover:underline cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-0.5" id="uso-filter-project-pills">
                {projetos.map((p) => {
                  const isSelected = selectedProjectIds.includes(p.id);
                  const pColor = getProjColor(p.id);
                  const pClasses = getParqueStyles(p.Parque);
                  const searchQuery = projectSearchFilter.trim().toLowerCase();
                  const isSearchMatch =
                    searchQuery.length > 0 &&
                    p.Sigla.toLowerCase().includes(searchQuery);
                  return (
                    <button
                      key={p.id}
                      onClick={() => onToggleProjectFilter(p.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        isSelected
                          ? `${pClasses} shadow-3xs`
                          : "bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-700 border-slate-200"
                      } ${
                        isSearchMatch
                          ? "!border-black ring-1 ring-black"
                          : isSelected
                            ? "ring-1 ring-black/5"
                            : ""
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${pColor.bg}`} />
                      <span>{p.Sigla}</span>
                      {isSelected && <Check className="w-3 h-3 text-slate-900 ml-0.5 stroke-[2.5]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Parameters Section */}
          <div className="space-y-4 lg:col-span-7 xl:col-span-8 flex flex-col justify-between">
            {/* Top row with RESIDUAL E/OU BACKLOG and PACOTE */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Filter: Residual e/ou Backlog with Radio Button */}
              <div
                className={`space-y-2 border border-dotted rounded-lg p-2.5 transition-all ${
                  stackDimension === "inducao"
                    ? "border-indigo-400 bg-indigo-50/30 ring-2 ring-indigo-500/20"
                    : "border-slate-300 bg-slate-50/30"
                }`}
              >
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <span>Residual e/ou Backlog</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <label
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase cursor-pointer border transition-all ${
                        stackDimension === "inducao"
                          ? "bg-indigo-600 border-indigo-700 text-white shadow-3xs"
                          : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                      title="Empilhar gráfico por Residual / Backlog"
                    >
                      <input
                        type="radio"
                        name="stack-dimension-group"
                        checked={stackDimension === "inducao"}
                        onChange={() => {
                          setStackDimension("inducao");
                          setClickedSegment(null);
                        }}
                        className="w-3 h-3 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                      />
                      <span>Empilhar</span>
                    </label>
                    <button
                      onClick={() => setSelectedInducoes(["residual", "backlog"])}
                      className="text-[10px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Ambos
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <button
                    onClick={() => handleToggleInducao("residual")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      selectedInducoes.includes("residual")
                        ? "bg-slate-800 text-white border-slate-900 shadow-3xs"
                        : "bg-slate-50 text-slate-500 hover:bg-slate-100 border-slate-200"
                    }`}
                  >
                    {selectedInducoes.includes("residual") && (
                      <Check className="w-3 h-3 text-indigo-400" />
                    )}
                    <span>Residual</span>
                  </button>

                  <button
                    onClick={() => handleToggleInducao("backlog")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      selectedInducoes.includes("backlog")
                        ? "bg-slate-800 text-white border-slate-900 shadow-3xs"
                        : "bg-slate-50 text-slate-500 hover:bg-slate-100 border-slate-200"
                    }`}
                  >
                    {selectedInducoes.includes("backlog") && (
                      <Check className="w-3 h-3 text-indigo-400" />
                    )}
                    <span>Backlog</span>
                  </button>
                </div>
              </div>

              {/* Filter: Pacote with Radio Button */}
              <div
                className={`space-y-2 border border-dotted rounded-lg p-2.5 transition-all ${
                  stackDimension === "pacote"
                    ? "border-indigo-400 bg-indigo-50/30 ring-2 ring-indigo-500/20"
                    : "border-slate-300 bg-slate-50/30"
                }`}
              >
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <span>Pacote</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <label
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase cursor-pointer border transition-all ${
                        stackDimension === "pacote"
                          ? "bg-indigo-600 border-indigo-700 text-white shadow-3xs"
                          : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                      title="Empilhar gráfico por Pacote (A, B, C, D)"
                    >
                      <input
                        type="radio"
                        name="stack-dimension-group"
                        checked={stackDimension === "pacote"}
                        onChange={() => {
                          setStackDimension("pacote");
                          setClickedSegment(null);
                        }}
                        className="w-3 h-3 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                      />
                      <span>Empilhar</span>
                    </label>
                    <button
                      onClick={() => setSelectedPacotes(["blue", "green", "yellow", "red"])}
                      className="text-[10px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Todos
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {[
                    { id: "blue", label: "A", bg: "bg-blue-500", border: "border-blue-600" },
                    { id: "green", label: "B", bg: "bg-emerald-500", border: "border-emerald-600" },
                    { id: "yellow", label: "C", bg: "bg-amber-500", border: "border-amber-600" },
                    { id: "red", label: "D", bg: "bg-rose-500", border: "border-rose-600" },
                  ].map((p) => {
                    const isSelected = selectedPacotes.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => handleTogglePacote(p.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? `${p.bg} text-white ${p.border} shadow-3xs`
                            : "bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Filter: DESPESA (Tipo de Despesa) with Radio Button */}
            <div
              className={`space-y-2 border border-dotted rounded-lg p-2.5 transition-all ${
                stackDimension === "despesa"
                  ? "border-indigo-400 bg-indigo-50/30 ring-2 ring-indigo-500/20"
                  : "border-slate-300 bg-slate-50/30"
              }`}
            >
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <span>DESPESA ({selectedTiposDespesa.length} selecionados)</span>
                </label>
                <div className="flex items-center gap-2">
                  <label
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase cursor-pointer border transition-all ${
                      stackDimension === "despesa"
                        ? "bg-indigo-600 border-indigo-700 text-white shadow-3xs"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                    title="Empilhar gráfico por Tipo de Despesa"
                  >
                    <input
                      type="radio"
                      name="stack-dimension-group"
                      checked={stackDimension === "despesa"}
                      onChange={() => {
                        setStackDimension("despesa");
                        setClickedSegment(null);
                      }}
                      className="w-3 h-3 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                    />
                    <span>Empilhar</span>
                  </label>
                  <button
                    onClick={selectAllTiposDespesa}
                    className="text-[10px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Todos
                  </button>
                  <span className="text-slate-300 text-[10px]">•</span>
                  <button
                    onClick={deselectAllTiposDespesa}
                    className="text-[10px] font-semibold text-slate-500 hover:underline cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {TIPO_DESPESA_OPTIONS.map((tipo) => {
                  const isSelected = selectedTiposDespesa.includes(tipo);
                  const info = TIPO_DESPESA_COLOR_CONFIG[tipo] || {
                    bg: "bg-slate-500",
                    border: "border-slate-600",
                    hex: "#64748b",
                  };
                  return (
                    <button
                      key={tipo}
                      onClick={() => handleToggleTipoDespesa(tipo)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        isSelected
                          ? `${info.bg} text-white ${info.border} shadow-3xs`
                          : "bg-slate-50 text-slate-500 hover:bg-slate-100 border-slate-200"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 text-white" />}
                      <span>{tipo}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter: Moeda with Radio Button */}
            <div
              id="uso-filter-moeda-card"
              className={`space-y-2 border border-dotted rounded-lg p-2.5 transition-all ${
                stackDimension === "moeda"
                  ? "border-indigo-400 bg-indigo-50/30 ring-2 ring-indigo-500/20"
                  : "border-slate-300 bg-slate-50/30"
              }`}
            >
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <span>MOEDA ({selectedMoedas.length} selecionadas)</span>
                </label>
                <div className="flex items-center gap-2">
                  <label
                    id="btn-stack-moeda"
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase cursor-pointer border transition-all ${
                      stackDimension === "moeda"
                        ? "bg-indigo-600 border-indigo-700 text-white shadow-3xs"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                    title="Empilhar gráfico por Moeda da despesa"
                  >
                    <input
                      type="radio"
                      name="stack-dimension-group"
                      checked={stackDimension === "moeda"}
                      onChange={() => {
                        setStackDimension("moeda");
                        setClickedSegment(null);
                      }}
                      className="w-3 h-3 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                    />
                    <span>Empilhar</span>
                  </label>
                  <button
                    onClick={selectAllMoedas}
                    className="text-[10px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Todos
                  </button>
                  <span className="text-slate-300 text-[10px]">•</span>
                  <button
                    onClick={deselectAllMoedas}
                    className="text-[10px] font-semibold text-slate-500 hover:underline cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {availableMoedas.map((moeda) => {
                  const isSelected = selectedMoedas.includes(moeda);
                  const info = getMoedaColorInfo(moeda);
                  return (
                    <button
                      key={moeda}
                      onClick={() => handleToggleMoeda(moeda)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer font-mono ${
                        isSelected
                          ? `${info.bg} text-white ${info.border} shadow-3xs`
                          : "bg-slate-50 text-slate-500 hover:bg-slate-100 border-slate-200"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 text-white" />}
                      <span>{moeda}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter: Categoria de Uso with Radio Button */}
            <div
              className={`space-y-2 border border-dotted rounded-lg p-2.5 transition-all ${
                stackDimension === "uso"
                  ? "border-indigo-400 bg-indigo-50/30 ring-2 ring-indigo-500/20"
                  : "border-slate-300 bg-slate-50/30"
              }`}
            >
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <span>Categoria de Uso ({selectedUsos.length} selecionados)</span>
                </label>
                <div className="flex items-center gap-2">
                  <label
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase cursor-pointer border transition-all ${
                      stackDimension === "uso"
                        ? "bg-indigo-600 border-indigo-700 text-white shadow-3xs"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                    title="Empilhar gráfico por Categoria de Uso"
                  >
                    <input
                      type="radio"
                      name="stack-dimension-group"
                      checked={stackDimension === "uso"}
                      onChange={() => {
                        setStackDimension("uso");
                        setClickedSegment(null);
                      }}
                      className="w-3 h-3 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                    />
                    <span>Empilhar</span>
                  </label>
                  <button
                    onClick={selectAllUsos}
                    className="text-[10px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Selecionar Todos
                  </button>
                  <span className="text-slate-300 text-[10px]">•</span>
                  <button
                    onClick={deselectAllUsos}
                    className="text-[10px] font-semibold text-slate-500 hover:underline cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5 max-h-28 overflow-y-auto">
                {USO_OPTIONS.map((u) => {
                  const isSelected = selectedUsos.includes(u);
                  const info = getUsoColorInfo(u);
                  return (
                    <button
                      key={u}
                      onClick={() => handleToggleUso(u)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        isSelected
                          ? "bg-white text-black font-bold border-slate-800 shadow-xs ring-1 ring-slate-800/20"
                          : "bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800 border-slate-200"
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: info.hex }}
                      />
                      <span className={isSelected ? "text-black font-bold" : "text-slate-600"}>
                        {info.label}
                      </span>
                      {isSelected && <Check className="w-3 h-3 text-slate-900 ml-0.5 stroke-[2.5]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* 3. Main Stacked Bar Chart Card (Cost on Y-axis, Year on X-axis, colored by chosen dimension) */}
      <div
        ref={chartCardRef}
        className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 relative transition-all duration-200 hover:border-slate-300"
        id="uso-chart-card"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 font-sans">
              Evolução de Custos por {dimensionTitle}
            </h3>
          </div>
        </div>

        <div className="min-h-88 w-full flex justify-center" id="uso-chart-container">
          <UsoChart
            usoChartData={usoChartData}
            activeCategories={activeCategoriesForChart}
            stackDimension={stackDimension}
            clickedSegment={clickedSegment}
            setClickedSegment={setClickedSegment}
            hoveredUso={hoveredUso}
            setHoveredUso={setHoveredUso}
            projetos={projetos}
            selectedProjectIds={selectedProjectIds}
            isExporting={isExportingJpg}
            grandTotal={dimensionStats.grandTotal}
            exportRef={chartExportRef}
            onExportJpg={handleExportCardJpg}
            exportSuccess={exportSuccess}
          />
        </div>
      </div>

      {/* 4. Interactive Drilldown Detailed Table if chart segment clicked */}
      {renderDrillDownTable()}

      {/* 5. Detailed Tabular Overview Section */}
      <div
        className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden"
        id="uso-detailed-table-card"
      >
        <div className="p-5 border-b border-slate-150 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900 font-sans">
              {clickedSegment && clickedSegment.tab === "uso" ? (
                <span>
                  Detalhamento por {dimensionTitle} em {clickedSegment.year}{" "}
                  {clickedSegment.groupByKey && (
                    <span className="text-indigo-650 font-black">
                      ({getDimensionColorInfo(stackDimension, clickedSegment.groupByKey, projetos).label})
                    </span>
                  )}
                </span>
              ) : (
                <span>Detalhamento Geral por {dimensionTitle}</span>
              )}
            </h4>
            <p className="text-xs text-slate-500">
              {clickedSegment && clickedSegment.tab === "uso"
                ? "Exibindo despesas filtradas pela seleção interativa no gráfico"
                : "Exibindo todas as despesas filtradas agrupadas pelos critérios de consulta"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {sortCriteria.length > 0 && (
              <button
                onClick={() => setSortCriteria([])}
                className="px-2.5 py-1.5 text-xs text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-all font-bold cursor-pointer flex items-center gap-1.5 shadow-3xs"
                title={`Limpar ordenação acumulada: ${sortCriteria
                  .map(
                    (s, idx) =>
                      `${idx + 1}º ${
                        s.field === "projeto"
                          ? "Projeto"
                          : s.field === "descricao"
                          ? "Descrição"
                          : s.field === "uso"
                          ? "Categoria de Uso"
                          : s.field === "pacote"
                          ? "Pacote"
                          : s.field === "inducao"
                          ? "Indução"
                          : s.field === "despesa"
                          ? "Despesa"
                          : s.field === "moeda"
                          ? "Moeda"
                          : "Valor"
                      } (${s.direction === "asc" ? "crescente" : "decrescente"})`
                  )
                  .join(" → ")}`}
              >
                <X className="w-3.5 h-3.5" />
                <span>
                  Limpar Ordem ({sortCriteria.length}{" "}
                  {sortCriteria.length === 1 ? "coluna" : "colunas"})
                </span>
              </button>
            )}

            {clickedSegment && clickedSegment.tab === "uso" && (
              <button
                onClick={() => setClickedSegment(null)}
                className="px-3 py-1.5 text-xs text-slate-650 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-350 rounded-lg transition-all font-bold cursor-pointer flex items-center gap-1.5 shadow-3xs"
              >
                <X className="w-3.5 h-3.5" />
                Limpar Filtro do Gráfico
              </button>
            )}

            <button
              onClick={handleExportSpreadsheetUso}
              className="px-3 py-1.5 text-xs bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800 rounded-lg transition-all font-bold cursor-pointer flex items-center gap-1.5 shadow-2xs"
              id="btn-export-excel-uso"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar Planilha (XLSX)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs" id="table-uso-details">
            <thead>
              <tr className="bg-slate-50/75 text-slate-500 uppercase tracking-wider border-b border-slate-150 font-mono text-[10px]">
                {/* PROJETO */}
                {(() => {
                  const idx = sortCriteria.findIndex((s) => s.field === "projeto");
                  const item = idx !== -1 ? sortCriteria[idx] : null;
                  return (
                    <th
                      onClick={() => handleHeaderSort("projeto")}
                      className={`px-5 py-3 font-bold cursor-pointer select-none group hover:bg-slate-100/80 transition-colors ${
                        stackDimension === "projeto"
                          ? "text-indigo-700 bg-indigo-50/50"
                          : item
                          ? "bg-indigo-50/60 text-indigo-900"
                          : ""
                      }`}
                      title="Clique para alternar: Crescente, Decrescente, Desativar (A mais recente tem maior prioridade)"
                    >
                      <div className="flex items-center gap-1.5 justify-start">
                        <span>Projeto {stackDimension === "projeto" && "•"}</span>
                        {item ? (
                          <span className="inline-flex items-center gap-0.5 text-indigo-700 bg-indigo-100/90 px-1 py-0.5 rounded text-[9px] font-bold border border-indigo-300">
                            {item.direction === "asc" ? <ArrowUp className="w-3 h-3 stroke-[2.5]" /> : <ArrowDown className="w-3 h-3 stroke-[2.5]" />}
                            {sortCriteria.length > 1 && (
                              <span className="font-mono text-[8px] bg-indigo-600 text-white px-1 rounded-sm leading-tight ml-0.5 font-black">
                                {idx + 1}
                              </span>
                            )}
                          </span>
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-350 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </th>
                  );
                })()}

                {/* DESCRICAO */}
                {(() => {
                  const idx = sortCriteria.findIndex((s) => s.field === "descricao");
                  const item = idx !== -1 ? sortCriteria[idx] : null;
                  return (
                    <th
                      onClick={() => handleHeaderSort("descricao")}
                      className={`px-5 py-3 font-bold cursor-pointer select-none group hover:bg-slate-100/80 transition-colors ${
                        item ? "bg-indigo-50/60 text-indigo-900" : ""
                      }`}
                      title="Clique para alternar: Crescente, Decrescente, Desativar (A mais recente tem maior prioridade)"
                    >
                      <div className="flex items-center gap-1.5 justify-start">
                        <span>Descrição do Instrumento</span>
                        {item ? (
                          <span className="inline-flex items-center gap-0.5 text-indigo-700 bg-indigo-100/90 px-1 py-0.5 rounded text-[9px] font-bold border border-indigo-300">
                            {item.direction === "asc" ? <ArrowUp className="w-3 h-3 stroke-[2.5]" /> : <ArrowDown className="w-3 h-3 stroke-[2.5]" />}
                            {sortCriteria.length > 1 && (
                              <span className="font-mono text-[8px] bg-indigo-600 text-white px-1 rounded-sm leading-tight ml-0.5 font-black">
                                {idx + 1}
                              </span>
                            )}
                          </span>
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-350 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </th>
                  );
                })()}

                {/* USO */}
                {(() => {
                  const idx = sortCriteria.findIndex((s) => s.field === "uso");
                  const item = idx !== -1 ? sortCriteria[idx] : null;
                  return (
                    <th
                      onClick={() => handleHeaderSort("uso")}
                      className={`px-5 py-3 font-bold cursor-pointer select-none group hover:bg-slate-100/80 transition-colors ${
                        stackDimension === "uso"
                          ? "text-indigo-700 bg-indigo-50/50"
                          : item
                          ? "bg-indigo-50/60 text-indigo-900"
                          : ""
                      }`}
                      title="Clique para alternar: Crescente, Decrescente, Desativar (A mais recente tem maior prioridade)"
                    >
                      <div className="flex items-center gap-1.5 justify-start">
                        <span>Categoria de Uso {stackDimension === "uso" && "•"}</span>
                        {item ? (
                          <span className="inline-flex items-center gap-0.5 text-indigo-700 bg-indigo-100/90 px-1 py-0.5 rounded text-[9px] font-bold border border-indigo-300">
                            {item.direction === "asc" ? <ArrowUp className="w-3 h-3 stroke-[2.5]" /> : <ArrowDown className="w-3 h-3 stroke-[2.5]" />}
                            {sortCriteria.length > 1 && (
                              <span className="font-mono text-[8px] bg-indigo-600 text-white px-1 rounded-sm leading-tight ml-0.5 font-black">
                                {idx + 1}
                              </span>
                            )}
                          </span>
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-350 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </th>
                  );
                })()}

                {/* PACOTE */}
                {(() => {
                  const idx = sortCriteria.findIndex((s) => s.field === "pacote");
                  const item = idx !== -1 ? sortCriteria[idx] : null;
                  return (
                    <th
                      onClick={() => handleHeaderSort("pacote")}
                      className={`px-5 py-3 font-bold text-center cursor-pointer select-none group hover:bg-slate-100/80 transition-colors ${
                        stackDimension === "pacote"
                          ? "text-indigo-700 bg-indigo-50/50"
                          : item
                          ? "bg-indigo-50/60 text-indigo-900"
                          : ""
                      }`}
                      title="Clique para alternar: Crescente, Decrescente, Desativar (A mais recente tem maior prioridade)"
                    >
                      <div className="flex items-center gap-1.5 justify-center">
                        <span>Pacote {stackDimension === "pacote" && "•"}</span>
                        {item ? (
                          <span className="inline-flex items-center gap-0.5 text-indigo-700 bg-indigo-100/90 px-1 py-0.5 rounded text-[9px] font-bold border border-indigo-300">
                            {item.direction === "asc" ? <ArrowUp className="w-3 h-3 stroke-[2.5]" /> : <ArrowDown className="w-3 h-3 stroke-[2.5]" />}
                            {sortCriteria.length > 1 && (
                              <span className="font-mono text-[8px] bg-indigo-600 text-white px-1 rounded-sm leading-tight ml-0.5 font-black">
                                {idx + 1}
                              </span>
                            )}
                          </span>
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-350 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </th>
                  );
                })()}

                {/* INDUCAO */}
                {(() => {
                  const idx = sortCriteria.findIndex((s) => s.field === "inducao");
                  const item = idx !== -1 ? sortCriteria[idx] : null;
                  return (
                    <th
                      onClick={() => handleHeaderSort("inducao")}
                      className={`px-5 py-3 font-bold text-center cursor-pointer select-none group hover:bg-slate-100/80 transition-colors ${
                        stackDimension === "inducao"
                          ? "text-indigo-700 bg-indigo-50/50"
                          : item
                          ? "bg-indigo-50/60 text-indigo-900"
                          : ""
                      }`}
                      title="Clique para alternar: Crescente, Decrescente, Desativar (A mais recente tem maior prioridade)"
                    >
                      <div className="flex items-center gap-1.5 justify-center">
                        <span>Indução {stackDimension === "inducao" && "•"}</span>
                        {item ? (
                          <span className="inline-flex items-center gap-0.5 text-indigo-700 bg-indigo-100/90 px-1 py-0.5 rounded text-[9px] font-bold border border-indigo-300">
                            {item.direction === "asc" ? <ArrowUp className="w-3 h-3 stroke-[2.5]" /> : <ArrowDown className="w-3 h-3 stroke-[2.5]" />}
                            {sortCriteria.length > 1 && (
                              <span className="font-mono text-[8px] bg-indigo-600 text-white px-1 rounded-sm leading-tight ml-0.5 font-black">
                                {idx + 1}
                              </span>
                            )}
                          </span>
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-350 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </th>
                  );
                })()}

                {/* DESPESA */}
                {(() => {
                  const idx = sortCriteria.findIndex((s) => s.field === "despesa");
                  const item = idx !== -1 ? sortCriteria[idx] : null;
                  return (
                    <th
                      onClick={() => handleHeaderSort("despesa")}
                      className={`px-5 py-3 font-bold text-center cursor-pointer select-none group hover:bg-slate-100/80 transition-colors ${
                        stackDimension === "despesa"
                          ? "text-indigo-700 bg-indigo-50/50"
                          : item
                          ? "bg-indigo-50/60 text-indigo-900"
                          : ""
                      }`}
                      title="Clique para alternar: Crescente, Decrescente, Desativar (A mais recente tem maior prioridade)"
                    >
                      <div className="flex items-center gap-1.5 justify-center">
                        <span>Despesa {stackDimension === "despesa" && "•"}</span>
                        {item ? (
                          <span className="inline-flex items-center gap-0.5 text-indigo-700 bg-indigo-100/90 px-1 py-0.5 rounded text-[9px] font-bold border border-indigo-300">
                            {item.direction === "asc" ? <ArrowUp className="w-3 h-3 stroke-[2.5]" /> : <ArrowDown className="w-3 h-3 stroke-[2.5]" />}
                            {sortCriteria.length > 1 && (
                              <span className="font-mono text-[8px] bg-indigo-600 text-white px-1 rounded-sm leading-tight ml-0.5 font-black">
                                {idx + 1}
                              </span>
                            )}
                          </span>
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-350 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </th>
                  );
                })()}

                {/* MOEDA */}
                {(() => {
                  const idx = sortCriteria.findIndex((s) => s.field === "moeda");
                  const item = idx !== -1 ? sortCriteria[idx] : null;
                  return (
                    <th
                      onClick={() => handleHeaderSort("moeda")}
                      className={`px-5 py-3 font-bold text-center cursor-pointer select-none group hover:bg-slate-100/80 transition-colors ${
                        stackDimension === "moeda"
                          ? "text-indigo-700 bg-indigo-50/50"
                          : item
                          ? "bg-indigo-50/60 text-indigo-900"
                          : ""
                      }`}
                      title="Clique para alternar: Crescente, Decrescente, Desativar (A mais recente tem maior prioridade)"
                    >
                      <div className="flex items-center gap-1.5 justify-center">
                        <span>Moeda {stackDimension === "moeda" && "•"}</span>
                        {item ? (
                          <span className="inline-flex items-center gap-0.5 text-indigo-700 bg-indigo-100/90 px-1 py-0.5 rounded text-[9px] font-bold border border-indigo-300">
                            {item.direction === "asc" ? <ArrowUp className="w-3 h-3 stroke-[2.5]" /> : <ArrowDown className="w-3 h-3 stroke-[2.5]" />}
                            {sortCriteria.length > 1 && (
                              <span className="font-mono text-[8px] bg-indigo-600 text-white px-1 rounded-sm leading-tight ml-0.5 font-black">
                                {idx + 1}
                              </span>
                            )}
                          </span>
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-350 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </th>
                  );
                })()}

                {/* VALOR */}
                {(() => {
                  const idx = sortCriteria.findIndex((s) => s.field === "valor");
                  const item = idx !== -1 ? sortCriteria[idx] : null;
                  return (
                    <th
                      onClick={() => handleHeaderSort("valor")}
                      className={`px-5 py-3 font-bold text-right cursor-pointer select-none group hover:bg-slate-100/80 transition-colors ${
                        item ? "bg-indigo-50/60 text-indigo-900" : ""
                      }`}
                      title="Clique para alternar: Crescente, Decrescente, Desativar (A mais recente tem maior prioridade)"
                    >
                      <div className="flex items-center gap-1.5 justify-end">
                        <span>
                          {clickedSegment && clickedSegment.tab === "uso"
                            ? `Valor em ${clickedSegment.year} BRL`
                            : "Valor Acumulado BRL"}
                        </span>
                        {item ? (
                          <span className="inline-flex items-center gap-0.5 text-indigo-700 bg-indigo-100/90 px-1 py-0.5 rounded text-[9px] font-bold border border-indigo-300">
                            {item.direction === "asc" ? <ArrowUp className="w-3 h-3 stroke-[2.5]" /> : <ArrowDown className="w-3 h-3 stroke-[2.5]" />}
                            {sortCriteria.length > 1 && (
                              <span className="font-mono text-[8px] bg-indigo-600 text-white px-1 rounded-sm leading-tight ml-0.5 font-black">
                                {idx + 1}
                              </span>
                            )}
                          </span>
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-350 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>
                    </th>
                  );
                })()}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 text-slate-700">
              {sortedTableDespesas.map((row) => {
                const usoInfo = getUsoColorInfo(row.Uso);
                const tipoComb = getDespesaTipoComb(row);
                const tipoInfo = TIPO_DESPESA_COLOR_CONFIG[tipoComb];
                return (
                  <tr key={row.id} className="hover:bg-slate-50/65 transition-colors">
                    <td className={`px-5 py-3 font-bold text-slate-900 font-sans ${stackDimension === "projeto" ? "bg-indigo-50/20" : ""}`}>
                      <span className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${getProjColor(row.Projeto_ID).bg}`} />
                        {row.projectSigla}
                      </span>
                    </td>
                    <td
                      className="px-5 py-3 text-slate-800 font-medium truncate max-w-xs"
                      title={row.Descricao}
                    >
                      {row.Descricao}
                    </td>
                    <td className={`px-5 py-3 ${stackDimension === "uso" ? "bg-indigo-50/20" : ""}`}>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-slate-100 text-slate-700 border border-slate-200">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: usoInfo.hex }} />
                        {usoInfo.label}
                      </span>
                    </td>
                    <td className={`px-5 py-3 text-center ${stackDimension === "pacote" ? "bg-indigo-50/20" : ""}`}>
                      {(() => {
                        const g = row.Pacote || row.Grupo || "blue";
                        if (g === "green") {
                          return (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/65">
                              B
                            </span>
                          );
                        } else if (g === "yellow") {
                          return (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/65">
                              C
                            </span>
                          );
                        } else if (g === "red") {
                          return (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200/65">
                              D
                            </span>
                          );
                        } else {
                          return (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/65">
                              A
                            </span>
                          );
                        }
                      })()}
                    </td>
                    <td className={`px-5 py-3 text-center ${stackDimension === "inducao" ? "bg-indigo-50/20" : ""}`}>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${
                          row.Inducao === "backlog"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {row.Inducao === "backlog" ? "Backlog" : "Residual"}
                      </span>
                    </td>
                    <td className={`px-5 py-3 text-center ${stackDimension === "despesa" ? "bg-indigo-50/20" : ""}`}>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono border ${
                          tipoInfo
                            ? `${tipoInfo.lightBg} ${tipoInfo.text} ${tipoInfo.border}`
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {tipoComb}
                      </span>
                    </td>
                    <td className={`px-5 py-3 text-center font-mono font-bold text-slate-500 ${stackDimension === "moeda" ? "bg-indigo-50/20" : ""}`}>
                      {stackDimension === "moeda" ? (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${getMoedaColorInfo(row.Moeda).lightBg} ${getMoedaColorInfo(row.Moeda).text} ${getMoedaColorInfo(row.Moeda).border}`}
                        >
                          {row.Moeda}
                        </span>
                      ) : (
                        row.Moeda
                      )}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold text-slate-900 bg-slate-50/20">
                      {row.totalBRL > 0
                        ? `R$ ${Math.round(row.totalBRL).toLocaleString("pt-BR")}`
                        : "-"}
                    </td>
                  </tr>
                );
              })}

              {detailedTableDespesas.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-400 italic">
                    Nenhuma despesa para os critérios e filtros selecionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
