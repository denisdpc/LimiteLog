import React, { useState } from "react";
import { Projeto, Despesa, Esforco, Cotacao, Distribuicao, Cenario } from "../types";
import { 
  FolderLock, 
  BadgeAlert,
  DollarSign,
  Calendar,
  Filter,
  FileSpreadsheet,
  Plus,
  Trash2,
  Edit2,
  Save,
  Search,
  Check,
  Bookmark,
  X,
  ArrowUpRight,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import * as XLSX from "xlsx";

interface PainelDashboardProps {
  projetos: Projeto[];
  despesas: Despesa[];
  esforcos: Esforco[];
  distribuicoes: Distribuicao[];
  cotacoes: Cotacao[];
  onSelectProjeto: (id: string) => void;
  getExchangeRate: (moeda: string, dataStr: string) => number;
  onAddEsforco: (esforco: Omit<Esforco, "id">) => void;
  onUpdateEsforco: (id: string, esforco: Omit<Esforco, "id">) => void;
  onUpdateMultipleEsforcosSandbox: (updates: { Projeto_ID: string; Ano: number; Valor: number }[]) => void;
  onResetEsforcosSandbox: () => void;
  onCommitEsforcosDefaults: (updates: { Projeto_ID: string; Ano: number; Valor: number }[]) => void;
}

interface MetaOrcamentariaInputProps {
  year: number;
  value: number;
  onChange: (year: number, val: number) => void;
}

const MetaOrcamentariaInput: React.FC<MetaOrcamentariaInputProps> = ({
  year,
  value,
  onChange,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [displayString, setDisplayString] = useState("");

  const formattedValue = (val: number) => {
    return Math.round(val).toLocaleString("pt-BR");
  };

  React.useEffect(() => {
    if (!isFocused) {
      setDisplayString(formattedValue(value));
    }
  }, [value, isFocused]);

  const parseInputValue = (raw: string): number | null => {
    if (!raw || !raw.trim()) return 0;
    let clean = raw.replace(/[^\d.,]/g, "").trim();
    if (!clean) return 0;
    if (clean.includes(",") && clean.includes(".")) {
      clean = clean.replace(/\./g, "").replace(",", ".");
    } else if (clean.includes(",")) {
      clean = clean.replace(",", ".");
    } else if (clean.includes(".")) {
      const parts = clean.split(".");
      if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
        clean = clean.replace(/\./g, "");
      }
    }
    const num = Math.round(parseFloat(clean));
    if (!isNaN(num) && num >= 0) {
      return num;
    }
    return null;
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    if (value === 0) {
      setDisplayString("");
    } else {
      setDisplayString(formattedValue(value));
    }
    e.target.select();
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = parseInputValue(displayString);
    if (parsed !== null) {
      onChange(year, parsed);
      setDisplayString(formattedValue(parsed));
    } else {
      setDisplayString(formattedValue(value));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDisplayString(raw);
    const parsed = parseInputValue(raw);
    if (parsed !== null) {
      onChange(year, parsed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  return (
    <input
      type="text"
      value={displayString}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      placeholder="0"
      className="w-full px-2 py-0.5 text-right bg-white/90 border border-dashed border-emerald-300 hover:border-emerald-500 focus:border-emerald-600 rounded font-mono text-xs font-bold text-emerald-950 focus:outline-hidden focus:ring-2 focus:ring-emerald-200 transition-all"
      style={{ minWidth: "5.5rem" }}
      id={`input-meta-orcamentaria-${year}`}
      title={`Meta Orçamentária para o ano ${year}`}
    />
  );
};

export default function PainelDashboard({
  projetos,
  despesas,
  esforcos,
  distribuicoes,
  cotacoes,
  onSelectProjeto,
  getExchangeRate,
  onAddEsforco,
  onUpdateEsforco,
  onUpdateMultipleEsforcosSandbox,
  onResetEsforcosSandbox,
  onCommitEsforcosDefaults,
}: PainelDashboardProps) {

  // Global calculations

  // Filter States
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>(() => {
    const saved = localStorage.getItem("gpc_dashboard_projects");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const existingIds = projetos.map(p => p.id);
          return parsed.filter(id => existingIds.includes(id));
        }
      } catch (e) {
        // Fallback on corrupt JSON
      }
    }
    return projetos.map(p => p.id);
  });

  const [initialYear, setInitialYear] = useState<number>(() => {
    const saved = localStorage.getItem("gpc_dashboard_min_year");
    return saved ? parseInt(saved, 10) || 2027 : 2027;
  });

  const [finalYear, setFinalYear] = useState<number>(() => {
    const saved = localStorage.getItem("gpc_dashboard_max_year");
    return saved ? parseInt(saved, 10) || 2030 : 2030;
  });

  const [showResidual, setShowResidual] = useState<boolean>(() => {
    const saved = localStorage.getItem("gpc_dashboard_show_residual");
    return saved !== "false"; // Default true
  });

  const [showBacklog, setShowBacklog] = useState<boolean>(() => {
    const saved = localStorage.getItem("gpc_dashboard_show_backlog");
    return saved !== "false"; // Default true
  });

  const [activeColors, setActiveColors] = useState<("blue" | "green" | "yellow" | "red")[]>(() => {
    const saved = localStorage.getItem("gpc_dashboard_active_colors");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return ["blue", "green", "yellow", "red"];
  });

  const togglePacoteColor = (color: "blue" | "green" | "yellow" | "red") => {
    setActiveColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const [showNotification, setShowNotification] = useState(false);
  const [projectSearchFilter, setProjectSearchFilter] = useState("");

  // Meta Orçamentária State
  const [metaOrcamentaria, setMetaOrcamentaria] = useState<Record<number, number>>(() => {
    const saved = localStorage.getItem("gpc_dashboard_meta_orcamentaria");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (typeof parsed === "object" && parsed !== null) return parsed;
      } catch (e) {}
    }
    return {};
  });

  React.useEffect(() => {
    localStorage.setItem("gpc_dashboard_meta_orcamentaria", JSON.stringify(metaOrcamentaria));
  }, [metaOrcamentaria]);

  React.useEffect(() => {
    const handleStorageUpdate = () => {
      const saved = localStorage.getItem("gpc_dashboard_meta_orcamentaria");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
            setMetaOrcamentaria(parsed);
          }
        } catch (e) {}
      } else {
        setMetaOrcamentaria({});
      }
    };

    window.addEventListener("gpc_meta_orcamentaria_updated", handleStorageUpdate);
    window.addEventListener("storage", handleStorageUpdate);
    return () => {
      window.removeEventListener("gpc_meta_orcamentaria_updated", handleStorageUpdate);
      window.removeEventListener("storage", handleStorageUpdate);
    };
  }, []);

  const handleEditMetaOrcamentaria = (year: number, value: number) => {
    setMetaOrcamentaria((prev) => {
      const next = { ...prev, [year]: value };
      localStorage.setItem("gpc_dashboard_meta_orcamentaria", JSON.stringify(next));
      return next;
    });
  };

  // Scenarios State Setup
  const [cenarios, setCenarios] = useState<Cenario[]>(() => {
    const saved = localStorage.getItem("gpc_dashboard_cenarios");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        // Fallback
      }
    }
    return [];
  });

  const [scenariosSearch, setScenariosSearch] = useState("");
  const [newScenarioName, setNewScenarioName] = useState("");
  const [editingScenarioId, setEditingScenarioId] = useState<string | null>(null);
  const [editingScenarioName, setEditingScenarioName] = useState("");
  const [confirmOverwriteScenarioId, setConfirmOverwriteScenarioId] = useState<string | null>(null);
  const [confirmDeleteScenarioId, setConfirmDeleteScenarioId] = useState<string | null>(null);
  const [scenarioSuccessMessage, setScenarioSuccessMessage] = useState("");
  const [isConfirmUpdateEffortOpen, setIsConfirmUpdateEffortOpen] = useState(false);
  const [selectedEffortUpdateProjectIds, setSelectedEffortUpdateProjectIds] = useState<string[]>([]);

  React.useEffect(() => {
    localStorage.setItem("gpc_dashboard_cenarios", JSON.stringify(cenarios));
  }, [cenarios]);

  const showScenarioSuccess = (msg: string) => {
    setScenarioSuccessMessage(msg);
    setTimeout(() => {
      setScenarioSuccessMessage("");
    }, 4000);
  };

  const handleCreateScenario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScenarioName.trim()) return;

    // Capture hours of flight for selected projects in active sandbox
    const horasMap: Record<string, number> = {};
    esforcos.forEach((esf) => {
      if (selectedProjectIds.includes(esf.Projeto_ID)) {
        horasMap[`${esf.Projeto_ID}_${esf.Ano}`] = esf.Valor;
      }
    });

    const newScen: Cenario = {
      id: "scen_" + Date.now().toString(36),
      nome: newScenarioName.trim(),
      selectedProjectIds: [...selectedProjectIds],
      initialYear,
      finalYear,
      horasDeVoo: horasMap,
    };

    setCenarios((prev) => [...prev, newScen]);
    setNewScenarioName("");
    showScenarioSuccess("Cenário salvo com sucesso!");
  };

  const handleLoadScenarioObj = (sc: Cenario) => {
    // Apply project filters
    setSelectedProjectIds([...sc.selectedProjectIds]);
    setInitialYear(sc.initialYear);
    setFinalYear(sc.finalYear);

    // Apply multiple esfuerzo values in bulk state update
    const updates: { Projeto_ID: string; Ano: number; Valor: number }[] = [];
    Object.entries(sc.horasDeVoo).forEach(([key, val]) => {
      const parts = key.split("_");
      const yearStr = parts[parts.length - 1];
      const year = parseInt(yearStr, 10);
      const projectId = parts.slice(0, parts.length - 1).join("_");

      if (projectId && !isNaN(year)) {
        updates.push({
          Projeto_ID: projectId,
          Ano: year,
          Valor: val,
        });
      }
    });

    if (updates.length > 0) {
      onUpdateMultipleEsforcosSandbox(updates);
    }
    showScenarioSuccess(`Cenário "${sc.nome}" carregado com sucesso!`);
  };

  const handleOverwriteScenario = (id: string, name: string) => {
    const horasMap: Record<string, number> = {};
    esforcos.forEach((esf) => {
      if (selectedProjectIds.includes(esf.Projeto_ID)) {
        horasMap[`${esf.Projeto_ID}_${esf.Ano}`] = esf.Valor;
      }
    });

    setCenarios((prev) =>
      prev.map((sc) => {
        if (sc.id === id) {
          return {
            ...sc,
            selectedProjectIds: [...selectedProjectIds],
            initialYear,
            finalYear,
            horasDeVoo: horasMap,
          };
        }
        return sc;
      })
    );
    showScenarioSuccess(`Cenário "${name}" atualizado com os filtros e HVs atuais!`);
  };

  const handleSaveScenarioEdit = (id: string, newName: string) => {
    if (!newName.trim()) return;
    setCenarios((prev) =>
      prev.map((sc) => {
        if (sc.id === id) {
          return { ...sc, nome: newName.trim() };
        }
        return sc;
      })
    );
    setEditingScenarioId(null);
    showScenarioSuccess("Cenário renomeado com sucesso!");
  };

  const handleDeleteScenario = (id: string) => {
    setCenarios((prev) => prev.filter((sc) => sc.id !== id));
    showScenarioSuccess("Cenário excluído!");
  };

  const handleOpenConfirmUpdateEffort = () => {
    setSelectedEffortUpdateProjectIds([]);
    setIsConfirmUpdateEffortOpen(true);
  };

  const handleToggleEffortUpdateProject = (projectId: string) => {
    setSelectedEffortUpdateProjectIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId]
    );
  };

  const handleConfirmUpdateDefaultEfforts = () => {
    const targetProjetos = selectedProjetos.filter((p) =>
      selectedEffortUpdateProjectIds.includes(p.id)
    );
    if (targetProjetos.length === 0) return;

    const updates: { Projeto_ID: string; Ano: number; Valor: number }[] = [];
    targetProjetos.forEach((p) => {
      filteredYears.forEach((y) => {
        const existingEffort = esforcos.find((e) => e.Projeto_ID === p.id && e.Ano === y);
        if (existingEffort) {
          updates.push({
            Projeto_ID: p.id,
            Ano: y,
            Valor: existingEffort.Valor,
          });
        }
      });
    });

    if (updates.length > 0) {
      onCommitEsforcosDefaults(updates);
      showScenarioSuccess("Esforço padrão dos projetos atualizado com sucesso!");
    } else {
      showScenarioSuccess("Nenhum esforço registrado nos projetos/anos selecionados.");
    }
    setIsConfirmUpdateEffortOpen(false);
  };

  const triggerNotification = () => {
    setShowNotification(true);
    setTimeout(() => {
      setShowNotification(false);
    }, 3000);
  };

  // Persist transitions using primitive values in dependency arrays
  const selectedKeysSerialized = selectedProjectIds.join(",");
  React.useEffect(() => {
    localStorage.setItem("gpc_dashboard_projects", JSON.stringify(selectedProjectIds));
  }, [selectedKeysSerialized]);

  React.useEffect(() => {
    localStorage.setItem("gpc_dashboard_min_year", String(initialYear));
  }, [initialYear]);

  React.useEffect(() => {
    localStorage.setItem("gpc_dashboard_max_year", String(finalYear));
  }, [finalYear]);

  React.useEffect(() => {
    localStorage.setItem("gpc_dashboard_show_residual", String(showResidual));
  }, [showResidual]);

  React.useEffect(() => {
    localStorage.setItem("gpc_dashboard_show_backlog", String(showBacklog));
  }, [showBacklog]);

  React.useEffect(() => {
    localStorage.setItem("gpc_dashboard_active_colors", JSON.stringify(activeColors));
  }, [activeColors]);

  // Helper to calculate despesa values for each month of activeYear based on current efforts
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

  // Sum total project costs converted to BRL for a given year based on current efforts
  const getResourceBRLHelper = (prjId: string, year: number, currentEsforcos: Esforco[]): number => {
    const prjDespesas = despesas.filter(d => {
      if (d.Projeto_ID !== prjId) return false;
      const inducao = d.Inducao || "residual";
      if (inducao === "residual" && !showResidual) return false;
      if (inducao === "backlog" && !showBacklog) return false;
      const pacote = d.Pacote || d.Grupo || "blue";
      if (!activeColors.includes(pacote)) return false;
      return true;
    });
    let totalBRL = 0;
    prjDespesas.forEach(d => {
      const months = getMonthsForYearHelper(d, year, currentEsforcos);
      months.forEach(m => {
        const rate = getExchangeRate(d.Moeda, `${year}-${m.num}`);
        totalBRL += m.value * rate;
      });
    });
    return totalBRL;
  };

  // Get TDA sum for a given year based on overlap or its chronological transitions
  const getTdaForYearHelper = (prjId: string, year: number): string | number => {
    const prjDists = distribuicoes.filter(d => d.Projeto_ID === prjId);
    
    // Find chronological distribution values for each active month of the year
    const activeMonthsValues: number[] = [];
    for (let m = 1; m <= 12; m++) {
      const monthStr = `${year}-${String(m).padStart(2, "0")}`;
      const activeDist = prjDists.find(d => monthStr >= d.Inicio && monthStr <= d.Fim);
      if (activeDist) {
        activeMonthsValues.push(activeDist.Valor);
      }
    }

    if (activeMonthsValues.length === 0) return 0;
    
    const firstVal = activeMonthsValues[0];
    const lastVal = activeMonthsValues[activeMonthsValues.length - 1];
    
    if (firstVal === lastVal) {
      return firstVal;
    }
    
    return `${firstVal} → ${lastVal}`;
  };

  // Numeric TDA value for calculations (average across active months of the year)
  const getTdaNumericForYearHelper = (prjId: string, year: number): number => {
    const prjDists = (distribuicoes || []).filter(d => d && d.Projeto_ID === prjId);
    const activeMonthsValues: number[] = [];
    for (let m = 1; m <= 12; m++) {
      const monthStr = `${year}-${String(m).padStart(2, "0")}`;
      const activeDist = prjDists.find(d => monthStr >= d.Inicio && monthStr <= d.Fim);
      if (activeDist) {
        activeMonthsValues.push(Number(activeDist.Valor) || 0);
      }
    }
    if (activeMonthsValues.length === 0) return 0;
    const sum = activeMonthsValues.reduce((acc, val) => acc + val, 0);
    return sum / activeMonthsValues.length;
  };

  // Handlers for manual effort editing in the grid
  const handleEditEffort = (projectId: string, year: number, val: number) => {
    const existing = esforcos.find(e => e.Projeto_ID === projectId && e.Ano === year);
    if (existing) {
      onUpdateEsforco(existing.id, {
        Projeto_ID: projectId,
        Ano: year,
        Valor: val
      });
    } else {
      onAddEsforco({
        Projeto_ID: projectId,
        Ano: year,
        Valor: val
      });
    }
  };



  // Filter selection calculation
  const selectedProjetos = projetos.filter(p => selectedProjectIds.includes(p.id));
  const filteredYears: number[] = [];
  for (let y = initialYear; y <= finalYear; y++) {
    filteredYears.push(y);
  }

  const getCombinedTdaForYear = (year: number): string | number => {
    const activeMonthsValues: number[] = [];
    for (let m = 1; m <= 12; m++) {
      const monthStr = `${year}-${String(m).padStart(2, "0")}`;
      let monthSum = 0;
      let hasActive = false;
      selectedProjetos.forEach(p => {
        const prjDists = distribuicoes.filter(d => d.Projeto_ID === p.id);
        const activeDist = prjDists.find(d => monthStr >= d.Inicio && monthStr <= d.Fim);
        if (activeDist) {
          monthSum += activeDist.Valor;
          hasActive = true;
        }
      });
      if (hasActive) {
        activeMonthsValues.push(monthSum);
      }
    }

    if (activeMonthsValues.length === 0) return 0;
    
    const firstVal = activeMonthsValues[0];
    const lastVal = activeMonthsValues[activeMonthsValues.length - 1];
    
    if (firstVal === lastVal) {
      return firstVal;
    }
    
    return `${firstVal} → ${lastVal}`;
  };

  const getCombinedHvForYear = (year: number): number => {
    return selectedProjetos.reduce((acc, p) => {
      const existingEffort = esforcos.find(e => e.Projeto_ID === p.id && e.Ano === year);
      return acc + (existingEffort ? existingEffort.Valor : 0);
    }, 0);
  };

  const getCombinedRsForYear = (year: number): number => {
    return selectedProjetos.reduce((acc, p) => {
      return acc + (getResourceBRLHelper(p.id, year, esforcos) || 0);
    }, 0);
  };

  const handleExportExcel = () => {
    // 1. Column headers: TDA columns first, then HV (Hours of Flight) columns, then R$ (Budget) columns
    const cols = [
      "Projetos",
      ...filteredYears.map(y => `${y} (TDA)`),
      ...filteredYears.map(y => `${y} (HV)`),
      ...filteredYears.map(y => `${y} (R$)`)
    ];

    // 2. Data rows matching the exact header column indices
    const rows = selectedProjetos.map(p => {
      const rowData: (string | number)[] = [p.Sigla];

      // TDA columns
      filteredYears.forEach(y => {
        const val = getTdaForYearHelper(p.id, y);
        rowData.push(typeof val === "number" ? val : val || "-");
      });

      // HV (Hours of Flight/Esforço) columns - placed directly after TDA columns
      filteredYears.forEach(y => {
        const existingEffort = esforcos.find(e => e.Projeto_ID === p.id && e.Ano === y);
        if (existingEffort) {
          const numValue = Number(existingEffort.Valor);
          rowData.push(isNaN(numValue) ? 0 : numValue);
        } else {
          rowData.push(0);
        }
      });

      // R$ (Budget/Recursos) columns
      filteredYears.forEach(y => {
        const resourceBRL = getResourceBRLHelper(p.id, y, esforcos);
        const numBRL = Number(resourceBRL);
        rowData.push(isNaN(numBRL) ? 0 : numBRL);
      });

      return rowData;
    });

    // Add "Total" row
    const totalRowData: (string | number)[] = ["Total"];

    // Combined TDA columns
    filteredYears.forEach(y => {
      const val = getCombinedTdaForYear(y);
      totalRowData.push(typeof val === "number" ? val : val || "-");
    });

    // Combined HV columns
    filteredYears.forEach(y => {
      const val = getCombinedHvForYear(y);
      totalRowData.push(val);
    });

    // Combined R$ columns
    filteredYears.forEach(y => {
      const val = getCombinedRsForYear(y);
      totalRowData.push(val);
    });

    rows.push(totalRowData);

    // Add "META ORÇAMENTÁRIA" row
    const metaRowData: (string | number)[] = ["META ORÇAMENTÁRIA"];
    filteredYears.forEach(() => metaRowData.push(""));
    filteredYears.forEach(() => metaRowData.push(""));
    filteredYears.forEach(y => {
      metaRowData.push(metaOrcamentaria[y] || 0);
    });
    rows.push(metaRowData);

    const ws = XLSX.utils.aoa_to_sheet([cols, ...rows]);

    // Apply auto column widths to look super polished in Excel
    const colWidths = cols.map((h, i) => {
      let maxLen = h.length;
      rows.forEach(r => {
        const val = r[i];
        if (val !== undefined && val !== null) {
          const formatted = typeof val === "number" ? val.toLocaleString("pt-BR") : String(val);
          if (formatted.length > maxLen) {
            maxLen = formatted.length;
          }
        }
      });
      return { wch: Math.max(maxLen + 3, 12) };
    });
    ws["!cols"] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Cobertura");

    XLSX.writeFile(wb, "projeção_físico_financeira.xlsx");
    triggerNotification();
  };

  return (
    <div className="bg-slate-50/50 rounded-xl border border-slate-200/80 p-6 sm:p-8 flex flex-col h-full overflow-y-auto space-y-8" id="dashboard-global-panel">
      
      {/* FILTROS DO PAINEL (Ano e Projetos) & TABELA DE CENÁRIOS */}
      <div className="bg-gradient-to-r from-white via-indigo-50/10 to-white border border-slate-200/80 rounded-2xl p-6 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-6 ring-1 ring-slate-100/50 hover:shadow-md transition-all duration-300" id="dashboard-filters-box">
        
        {/* Coluna 1: Filtros de Período e Projetos */}
        <div className="space-y-4" id="filters-column-container">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
            <Filter className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Filtros do Painel de Distribuição & Esforços
            </h3>
          </div>

          <div className="space-y-4">
            {/* Seleção de Anos */}
            <div className="flex flex-wrap items-end gap-4 max-w-3xl" id="filter-years-inputs">
              <div className="w-28">
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Ano Inicial
                </label>
                <select
                  value={initialYear}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setInitialYear(val);
                    if (val > finalYear) {
                      setFinalYear(val);
                    }
                  }}
                  className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg px-2 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-mono"
                  id="filter-select-initial-year"
                >
                  {[2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035].map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              <div className="w-28">
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Ano Final
                </label>
                <select
                  value={finalYear}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setFinalYear(val);
                    if (val < initialYear) {
                      setInitialYear(val);
                    }
                  }}
                  className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg px-2 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-mono"
                  id="filter-select-final-year"
                >
                  {[2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035].map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              {/* Toggles to the right of Ano Final */}
              <div className="w-48">
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Tipo de Despesa
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowResidual(!showResidual)}
                    className={`flex-1 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1.5 cursor-pointer h-[34px] ${
                      showResidual
                        ? "bg-slate-900 text-white border-slate-950 shadow-3xs"
                        : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"
                    }`}
                    id="btn-toggle-residual"
                  >
                    {showResidual ? <Check className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 border border-slate-300 rounded-xs" />}
                    residual
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBacklog(!showBacklog)}
                    className={`flex-1 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1.5 cursor-pointer h-[34px] ${
                      showBacklog
                        ? "bg-slate-900 text-white border-slate-950 shadow-3xs"
                        : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"
                    }`}
                    id="btn-toggle-backlog"
                  >
                    {showBacklog ? <Check className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 border border-slate-300 rounded-xs" />}
                    backlog
                  </button>
                </div>
              </div>

              {/* Filtro Pacote */}
              <div className="w-auto min-w-[130px]" id="filter-pacote-box">
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Pacote
                </label>
                <div className="flex gap-3 items-center h-[34px]">
                  <button
                    type="button"
                    onClick={() => togglePacoteColor("blue")}
                    className={`w-6 h-6 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-[10px] leading-none select-none ${
                      activeColors.includes("blue")
                        ? "bg-blue-500 text-white ring-2 ring-blue-500 ring-offset-1 shadow-2xs opacity-100"
                        : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
                    }`}
                    id="btn-filter-pacote-blue"
                    title={activeColors.includes("blue") ? "Ocultar Pacote A (Azul)" : "Exibir Pacote A (Azul)"}
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePacoteColor("green")}
                    className={`w-6 h-6 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-[10px] leading-none select-none ${
                      activeColors.includes("green")
                        ? "bg-emerald-500 text-white ring-2 ring-emerald-500 ring-offset-1 shadow-2xs opacity-100"
                        : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
                    }`}
                    id="btn-filter-pacote-green"
                    title={activeColors.includes("green") ? "Ocultar Pacote B (Verde)" : "Exibir Pacote B (Verde)"}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePacoteColor("yellow")}
                    className={`w-6 h-6 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-[10px] leading-none select-none ${
                      activeColors.includes("yellow")
                        ? "bg-amber-400 text-slate-900 ring-2 ring-amber-400 ring-offset-1 shadow-2xs opacity-100"
                        : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
                    }`}
                    id="btn-filter-pacote-yellow"
                    title={activeColors.includes("yellow") ? "Ocultar Pacote C (Amarelo)" : "Exibir Pacote C (Amarelo)"}
                  >
                    C
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePacoteColor("red")}
                    className={`w-6 h-6 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-[10px] leading-none select-none ${
                      activeColors.includes("red")
                        ? "bg-red-500 text-white ring-2 ring-red-500 ring-offset-1 shadow-2xs opacity-100"
                        : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
                    }`}
                    id="btn-filter-pacote-red"
                    title={activeColors.includes("red") ? "Ocultar Pacote D (Vermelho)" : "Exibir Pacote D (Vermelho)"}
                  >
                    D
                  </button>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100/60 pt-1" />

            {/* Seleção de Projeto */}
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="input-filter-project-highlight"
                  className="text-[10px] font-bold text-slate-400 uppercase tracking-wider cursor-pointer select-none"
                >
                  PROJETOS
                </label>
                <div className="relative flex items-center">
                  <Search className="w-3 h-3 text-slate-400 absolute left-2 pointer-events-none" />
                  <input
                    type="text"
                    value={projectSearchFilter}
                    onChange={(e) => setProjectSearchFilter(e.target.value)}
                    placeholder="Buscar..."
                    id="input-filter-project-highlight"
                    className="w-32 sm:w-40 pl-6 pr-6 py-1 bg-white border border-slate-200 rounded-md text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-slate-900 focus:ring-1 focus:ring-slate-900/20 transition-all"
                  />
                  {projectSearchFilter && (
                    <button
                      type="button"
                      onClick={() => setProjectSearchFilter("")}
                      className="absolute right-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title="Limpar busca"
                      id="btn-clear-project-highlight"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 items-center" id="filter-project-pills">
                <button
                  type="button"
                  onClick={() => setSelectedProjectIds(projetos.map(p => p.id))}
                  className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border border-emerald-250 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-600 active:bg-emerald-100 transition-all cursor-pointer"
                  id="btn-filter-select-all"
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectIds([]);
                    onResetEsforcosSandbox();
                  }}
                  className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border border-red-250 bg-red-50/40 hover:bg-red-50 text-red-600 active:bg-red-100 transition-all cursor-pointer"
                  id="btn-filter-clear-all"
                >
                  Limpar
                </button>
                <div className="h-5 w-[1px] bg-slate-200 mx-1" />
                {projetos.map(p => {
                  const isSelected = selectedProjectIds.includes(p.id);
                  const searchQuery = projectSearchFilter.trim().toLowerCase();
                  const isSearchMatch =
                    searchQuery.length > 0 &&
                    p.Sigla.toLowerCase().includes(searchQuery);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedProjectIds(prev => prev.filter(id => id !== p.id));
                        } else {
                          setSelectedProjectIds(prev => [...prev, p.id]);
                        }
                      }}
                      className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? "bg-indigo-600 text-white shadow-3xs"
                          : "bg-white text-slate-600 hover:bg-slate-50"
                      } ${
                        isSearchMatch
                          ? "border-black ring-1 ring-black"
                          : isSelected
                            ? "border-indigo-700"
                            : "border-slate-200"
                      }`}
                      id={`btn-filter-pj-${p.id}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-white" : "bg-slate-300"}`} />
                      {p.Sigla}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Coluna 2: Memorização / Tabela de Cenários */}
        <div className="border-t lg:border-t-0 lg:border-l border-slate-100 pt-5 lg:pt-0 lg:pl-6 flex flex-col space-y-4" id="scenarios-column-container">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Bookmark className="w-4 h-4 text-indigo-600" />
              Tabela de Cenários
            </h3>
            {scenarioSuccessMessage && (
              <span className="text-[11px] font-semibold text-emerald-600 animate-fade-in font-sans">
                {scenarioSuccessMessage}
              </span>
            )}
          </div>

          {/* Form para Adição de Cenários */}
          <form onSubmit={handleCreateScenario} className="flex gap-2 items-end" id="scenarios-add-form">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Novo Cenário (a partir da seleção/HVs atuais)
              </label>
              <input
                type="text"
                placeholder="Ex: Cenário Otimista F-5"
                value={newScenarioName}
                onChange={(e) => setNewScenarioName(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                id="input-new-scenario-name"
              />
            </div>
            <button
              type="submit"
              disabled={!newScenarioName.trim()}
              className="bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Salvar filtros e horas de voo atuais neste cenário"
              id="btn-add-scenario"
            >
              <Plus className="w-3.5 h-3.5" />
              Salvar
            </button>
          </form>

          {/* Campo de Busca para Filtragem de Cenários + Botão Atualizar Esforço */}
          <div className="flex items-center gap-2" id="scenarios-search-container">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                placeholder="Filtrar cenários..."
                value={scenariosSearch}
                onChange={(e) => setScenariosSearch(e.target.value)}
                className="w-full bg-slate-50/50 border border-slate-200 text-slate-800 text-xs rounded-lg pl-8 pr-2.5 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500"
                id="input-filter-scenarios"
              />
            </div>
            <button
              type="button"
              onClick={handleOpenConfirmUpdateEffort}
              disabled={selectedProjetos.length === 0 || filteredYears.length === 0}
              title="Atualiza esforço dos projetos a partir dos dados do cenário"
              id="btn-atualizar-esforco-cenario"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg shadow-xs transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Atualizar Esforço
            </button>
          </div>

          {/* Tabela/Lista de Cenários */}
          <div className="flex-1 max-h-[170px] overflow-y-auto rounded-lg border border-slate-100 bg-slate-50/20" id="scenarios-list-container">
            {cenarios.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs font-medium">
                Nenhum cenário salvo. Crie um acima!
              </div>
            ) : (() => {
              const filteredCenarios = cenarios.filter(sc => 
                sc.nome.toLowerCase().includes(scenariosSearch.toLowerCase())
              );
              if (filteredCenarios.length === 0) {
                return (
                  <div className="p-6 text-center text-slate-400 text-xs font-medium">
                    Nenhum cenário correspondente à busca.
                  </div>
                );
              }
              return (
                <table className="w-full text-left text-xs text-slate-700 border-collapse" id="scenarios-table">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                      <th className="px-3 py-2">Cenário</th>
                      <th className="px-3 py-2 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCenarios.map((sc) => {
                      const isEditing = editingScenarioId === sc.id;
                      const pSglais = sc.selectedProjectIds
                        .map((id) => projetos.find((p) => p.id === id)?.Sigla)
                        .filter(Boolean)
                        .join(", ");

                      return (
                        <tr key={sc.id} className="hover:bg-slate-50/60 transition-colors" id={`sc-row-${sc.id}`}>
                          <td className="px-3 py-2">
                            {isEditing ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={editingScenarioName}
                                  onChange={(e) => setEditingScenarioName(e.target.value)}
                                  className="px-1.5 py-1 border border-slate-300 rounded font-semibold text-xs text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-400 bg-white"
                                  id={`edit-scen-name-input-${sc.id}`}
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveScenarioEdit(sc.id, editingScenarioName)}
                                  className="p-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded transition"
                                  title="Salvar nome"
                                  id={`btn-save-edit-name-${sc.id}`}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingScenarioId(null)}
                                  className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition"
                                  title="Cancelar"
                                  id={`btn-cancel-edit-name-${sc.id}`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-0.5">
                                <div className="font-bold text-slate-800">{sc.nome}</div>
                                <div className="text-[10px] text-slate-400 truncate max-w-[200px]" title={pSglais || "Nenhum projeto selecionado"}>
                                  {pSglais ? `${sc.initialYear}-${sc.finalYear} • [${pSglais}]` : "Nenhum projeto"}
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap font-sans">
                            <div className="flex items-center justify-end gap-1.5">
                              {!isEditing && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleLoadScenarioObj(sc)}
                                    className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded text-[10px] font-bold tracking-wide transition uppercase cursor-pointer"
                                    title="Carregar filtros, período e carregar horas de voo na matriz"
                                    id={`btn-load-scenario-${sc.id}`}
                                  >
                                    Carregar
                                  </button>
                                  {confirmOverwriteScenarioId === sc.id ? (
                                    <div className="inline-flex items-center gap-1" id={`overwrite-confirm-scenario-${sc.id}`}>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          handleOverwriteScenario(sc.id, sc.nome);
                                          setConfirmOverwriteScenarioId(null);
                                        }}
                                        id={`btn-overwrite-scenario-yes-${sc.id}`}
                                        title={`Confirmar sobrescrita do cenário ${sc.nome}`}
                                        className="px-2 py-0.5 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 rounded transition-colors cursor-pointer"
                                      >
                                        Sim
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmOverwriteScenarioId(null)}
                                        id={`btn-overwrite-scenario-no-${sc.id}`}
                                        title="Cancelar"
                                        className="px-2 py-0.5 text-[10px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 transition-colors cursor-pointer"
                                      >
                                        Não
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteScenarioId(null);
                                        setConfirmOverwriteScenarioId(sc.id);
                                      }}
                                      className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded transition cursor-pointer"
                                      title="Sobrescrever este cenário com filtros e HVs atuais"
                                      id={`btn-overwrite-scenario-${sc.id}`}
                                    >
                                      <Save className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmOverwriteScenarioId(null);
                                      setConfirmDeleteScenarioId(null);
                                      setEditingScenarioId(sc.id);
                                      setEditingScenarioName(sc.nome);
                                    }}
                                    className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded transition cursor-pointer"
                                    title="Renomear Cenário"
                                    id={`btn-start-edit-scenario-${sc.id}`}
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {confirmDeleteScenarioId === sc.id ? (
                                <div className="inline-flex items-center gap-1" id={`delete-confirm-scenario-${sc.id}`}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleDeleteScenario(sc.id);
                                      setConfirmDeleteScenarioId(null);
                                    }}
                                    id={`btn-delete-scenario-yes-${sc.id}`}
                                    title={`Confirmar exclusão do cenário ${sc.nome}`}
                                    className="px-2 py-0.5 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 rounded transition-colors cursor-pointer"
                                  >
                                    Sim
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteScenarioId(null)}
                                    id={`btn-delete-scenario-no-${sc.id}`}
                                    title="Cancelar"
                                    className="px-2 py-0.5 text-[10px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 transition-colors cursor-pointer"
                                  >
                                    Não
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmOverwriteScenarioId(null);
                                    setConfirmDeleteScenarioId(sc.id);
                                  }}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                                  title="Excluir Cenário"
                                  id={`btn-delete-scenario-${sc.id}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              );
            })()}
          </div>
        </div>
      </div>

      {/* COMPARATIVE TDA, HV & RECURSOS GRID TABLE */}
      <div className="bg-gradient-to-br from-white via-slate-50/30 to-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:shadow-sm transition-all duration-300 ring-1 ring-slate-100/50" id="dashboard-filtered-comparison-table-box">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100" id="filtered-table-title-block">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-600" />
              DISTRIBUIÇÃO, ESFORÇO E ORÇAMENTO POR PROJETO
            </h3>
          </div>
          {selectedProjetos.length > 0 && (
            <button
              onClick={handleExportExcel}
              id="btn-exportar-excel"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs rounded-lg shadow-2xs font-sans transition-colors cursor-pointer shrink-0"
              title="Exportar dados para planilha Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Exportar Excel</span>
            </button>
          )}
        </div>

        {selectedProjetos.length === 0 ? (
          <div className="bg-slate-50 text-center py-10 rounded-xl border border-dashed border-slate-200/80" id="comparison-table-empty">
            <BadgeAlert className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-medium text-slate-500">Selecione pelo menos um projeto nos filtros para carregar as informações.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-100" id="comparison-table-scroll-container">
            <table className="w-full text-xs text-left border-collapse" id="filtered-comparison-matrix">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-500 text-[10px] font-bold uppercase tracking-wider text-center">
                  <th className="px-5 py-2 text-left border-r border-slate-200 font-sans sticky left-0 bg-slate-50 z-10">
                    PROJETOS
                  </th>
                  {filteredYears.map(y => (
                    <th key={`head-tda-${y}`} className="px-3 py-2 border-r border-slate-200 font-mono font-medium text-slate-600 bg-slate-50/30">
                      {y} (TDA)
                    </th>
                  ))}
                  {filteredYears.map(y => (
                    <th key={`head-hv-${y}`} className="px-3 py-2 border-r border-slate-200 font-mono font-bold text-blue-900 bg-blue-50/20">
                      {y} (HV)
                    </th>
                  ))}
                  {filteredYears.map(y => (
                    <th key={`head-rs-${y}`} className="px-3 py-2 border-r last:border-r-0 border-slate-200 font-mono font-medium text-slate-600 bg-slate-50/30">
                      {y} (R$)
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {selectedProjetos.map(p => {
                  return (
                    <tr
                      key={`comp-row-${p.id}`}
                      className="bg-white hover:bg-slate-50/40 transition-colors border-b border-slate-200 last:border-b-0"
                      id={`p-row-${p.id}`}
                    >
                      {/* Project Header Column */}
                      <td className="px-5 py-2 font-extrabold text-slate-900 text-sm border-r border-slate-200 font-sans sticky left-0 bg-white z-10 shadow-r-sm shadow-slate-100">
                        <a
                          href={`#projeto-${p.id}-despesas`}
                          onClick={(e) => {
                            e.preventDefault();
                            onSelectProjeto(p.id);
                          }}
                          id={`link-projeto-despesas-${p.id}`}
                          title={`Ir para a lista de despesas de ${p.Sigla}`}
                          className="inline-flex items-center gap-1 text-indigo-700 hover:text-indigo-900 hover:underline transition-colors cursor-pointer group whitespace-nowrap"
                        >
                          <span>{p.Sigla}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-indigo-400 group-hover:text-indigo-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                        </a>
                      </td>

                      {/* TDA (Distribuição) Values */}
                      {filteredYears.map(y => {
                        const tdaVal = getTdaForYearHelper(p.id, y);
                        return (
                          <td key={`comp-tda-${p.id}-${y}`} className="px-3 py-2 text-center font-mono text-xs font-semibold text-slate-700 border-r border-slate-200">
                            {tdaVal === 0 ? "-" : typeof tdaVal === "number" ? tdaVal.toLocaleString("pt-BR") : tdaVal}
                          </td>
                        );
                      })}

                      {/* HV (Esforço) Inputs */}
                      {filteredYears.map(y => {
                        const existingEffort = esforcos.find(e => e.Projeto_ID === p.id && e.Ano === y);
                        const effortVal = existingEffort ? existingEffort.Valor : 0;
                        const tdaNumeric = getTdaNumericForYearHelper(p.id, y);
                        const disponibilidade = Number(p.Disponibilidade ?? 0);
                        const aeronavesDisponiveis = tdaNumeric * disponibilidade * 0.01;
                        const eatcd = Number(p.EATC || 0);
                        const hvPerDisp = aeronavesDisponiveis > 0 ? (effortVal / aeronavesDisponiveis) : 0;
                        const limiteHoras = Math.floor((tdaNumeric * disponibilidade * eatcd) / 100 + 1e-9);
                        const hasAlert = eatcd > 0 && aeronavesDisponiveis > 0 && hvPerDisp > eatcd;

                        return (
                          <td
                            key={`comp-hv-${p.id}-${y}`}
                            className={`px-2.5 py-1 text-center border-r border-slate-200 transition-all ${
                              hasAlert
                                ? "bg-amber-50/50 hover:bg-amber-50/70"
                                : "bg-blue-50/15 hover:bg-blue-50/25"
                            }`}
                            id={`comp-hv-cell-${p.id}-${y}`}
                          >
                            <div className="flex items-center justify-center gap-1 relative" id={`comp-hv-box-${p.id}-${y}`}>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={effortVal === 0 ? "" : effortVal}
                                placeholder="0"
                                onChange={(e) => {
                                  const valString = e.target.value;
                                  const valInt = valString === "" ? 0 : parseInt(valString, 10);
                                  if (!isNaN(valInt)) {
                                    handleEditEffort(p.id, y, valInt);
                                  }
                                }}
                                className={`w-16 sm:w-20 px-2 py-0.5 text-center rounded font-mono text-xs font-bold transition-all border border-dashed focus:outline-hidden focus:ring-2 focus:bg-white ${
                                  hasAlert
                                    ? "border-amber-400 bg-amber-50/70 text-amber-950 hover:border-amber-500 focus:border-amber-500 focus:ring-amber-200"
                                    : "border-slate-250 bg-transparent text-slate-800 hover:border-indigo-400 focus:border-indigo-600 focus:ring-indigo-100"
                                }`}
                                style={{ minWidth: "4.5rem" }}
                                title={
                                  hasAlert
                                    ? `Alerta: HV/Anv. Disp. (${hvPerDisp.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} h/célula disp.) > EATCD (${eatcd} h/célula disp.)`
                                    : undefined
                                }
                                id={`input-hv-${p.id}-${y}`}
                              />
                              {hasAlert && (
                                <span
                                  className="inline-flex items-center justify-center text-amber-600 text-xs font-bold cursor-help select-none shrink-0 transition-transform hover:scale-125"
                                  title={`ALERTA: considerar limite de ${limiteHoras} horas = ${aeronavesDisponiveis.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} anv. disp. (TDA ${tdaNumeric.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} x ${disponibilidade}%) x ${eatcd} (EATCD)`}
                                  id={`alert-eatc-${p.id}-${y}`}
                                >
                                  ⚠️
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      })}

                      {/* R$ (Recursos) Computed values */}
                      {filteredYears.map(y => {
                        const resourceBRL = getResourceBRLHelper(p.id, y, esforcos);
                        return (
                          <td key={`comp-rs-${p.id}-${y}`} className="px-3 py-2 text-right font-mono text-xs font-bold text-slate-900 border-r last:border-r-0 border-slate-200 whitespace-nowrap">
                            {resourceBRL === 0 ? "R$ 0,00" : `R$ ${resourceBRL.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-bold text-slate-900" id="comparison-table-total-row">
                  <td className="px-5 py-2 font-bold text-slate-900 text-xs border border-black font-sans sticky left-0 bg-slate-100 z-10 shadow-r-sm shadow-slate-100 uppercase">
                    Total
                  </td>
                  {/* TDA combined */}
                  {filteredYears.map(y => {
                    const combinedTda = getCombinedTdaForYear(y);
                    return (
                      <td key={`total-tda-${y}`} className="px-3 py-2 text-center font-mono text-xs font-bold text-slate-800 border border-black bg-slate-100/30">
                        {combinedTda === 0 ? "-" : typeof combinedTda === "number" ? combinedTda.toLocaleString("pt-BR") : combinedTda}
                      </td>
                    );
                  })}
                  {/* HV combined */}
                  {filteredYears.map(y => {
                    const combinedHv = getCombinedHvForYear(y);
                    return (
                      <td key={`total-hv-${y}`} className="px-3 py-2 text-center font-mono text-xs font-bold text-blue-950 border border-black bg-blue-100/30">
                        {combinedHv === 0 ? "0" : combinedHv.toLocaleString("pt-BR")}
                      </td>
                    );
                  })}
                  {/* R$ combined */}
                  {filteredYears.map(y => {
                    const combinedRs = getCombinedRsForYear(y);
                    const metaVal = Number(metaOrcamentaria[y] || metaOrcamentaria[Number(y)] || 0);
                    const exceeds = metaVal > 0 && combinedRs > metaVal;
                    const diff = combinedRs - metaVal;
                    const formattedDiff = diff.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

                    return (
                      <td
                        key={`total-rs-${y}`}
                        className={`px-3 py-2 text-right font-mono text-xs font-extrabold border border-black whitespace-nowrap relative group transition-colors ${
                          exceeds ? "bg-amber-100/80 text-amber-950" : "bg-slate-100/30 text-slate-950"
                        }`}
                        id={`total-rs-cell-${y}`}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          {exceeds && (
                            <span className="inline-flex items-center justify-center text-[10px] text-amber-700 font-sans font-extrabold cursor-help">
                              ⚠️
                            </span>
                          )}
                          <span>
                            {combinedRs === 0 ? "R$ 0,00" : `R$ ${combinedRs.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                          </span>
                        </div>

                        {exceeds && (
                          <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col items-center z-50 whitespace-nowrap">
                            <div className="bg-slate-900 text-white text-xs font-mono font-bold py-1 px-2.5 rounded-md shadow-xl border border-slate-700 text-center">
                              R$ {formattedDiff}
                            </div>
                            <div className="w-2 h-2 -mt-1 bg-slate-900 rotate-45 border-r border-b border-slate-700"></div>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* META ORÇAMENTÁRIA Row */}
                <tr className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900" id="comparison-table-meta-row">
                  <td
                    colSpan={1 + filteredYears.length * 2}
                    className="px-5 py-2.5 font-extrabold text-slate-900 text-xs border-r border-slate-200 font-sans sticky left-0 bg-slate-100 z-10 uppercase tracking-wider shadow-r-sm shadow-slate-100 text-right"
                    id="cell-meta-orcamentaria-label"
                  >
                    META ORÇAMENTÁRIA
                  </td>
                  {filteredYears.map(y => {
                    const metaVal = metaOrcamentaria[y] || 0;
                    return (
                      <td key={`meta-rs-${y}`} className="px-3 py-1.5 text-right font-mono text-xs font-bold border-r last:border-r-0 border-slate-200 bg-emerald-50/20 hover:bg-emerald-50/40 transition-all" id={`cell-meta-orcamentaria-year-${y}`}>
                        <div className="w-full flex items-center justify-end">
                          <MetaOrcamentariaInput
                            year={y}
                            value={metaVal}
                            onChange={handleEditMetaOrcamentaria}
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {showNotification && (
        <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
          <div className="bg-slate-900/95 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700/80 backdrop-blur-xs transition-all animate-bounce">
            <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white text-xs font-bold">
              ✓
            </div>
            <span className="text-sm font-semibold tracking-wide">
              Gerado em Downloads
            </span>
          </div>
        </div>
      )}

      {isConfirmUpdateEffortOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
          id="modal-confirm-atualizar-esforco"
        >
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/60">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Confirmar Atualização de Esforço
              </h3>
              <button
                type="button"
                onClick={() => setIsConfirmUpdateEffortOpen(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-600 leading-relaxed">
              <p>
                Marque os projetos de interesse para atualizar o esforço padrão no período de{" "}
                <strong className="text-slate-800 font-mono">
                  {initialYear} a {finalYear}
                </strong>{" "}
                com os valores do cenário atual ({selectedEffortUpdateProjectIds.length}/{selectedProjetos.length} selecionado(s)):
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1" id="confirm-atualizar-esforco-projetos">
                {selectedProjetos.map((p) => {
                  const isMarked = selectedEffortUpdateProjectIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleToggleEffortUpdateProject(p.id)}
                      id={`btn-mark-effort-project-${p.id}`}
                      className={`px-2.5 py-1 rounded font-mono text-[11px] font-semibold border transition-colors cursor-pointer ${
                        isMarked
                          ? "bg-blue-600 text-white border-blue-700 shadow-xs"
                          : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                      }`}
                    >
                      {p.Sigla}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500">
                Esta ação substituirá o esforço padrão salvo para os projetos marcados e anos exibidos na matriz.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/40">
              <button
                type="button"
                onClick={() => setIsConfirmUpdateEffortOpen(false)}
                id="btn-cancel-atualizar-esforco"
                className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 bg-white border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmUpdateDefaultEfforts}
                disabled={selectedEffortUpdateProjectIds.length === 0}
                id="btn-confirm-atualizar-esforco"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
