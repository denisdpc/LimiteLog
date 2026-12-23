import React, { useState } from "react";
import * as XLSX from "xlsx";
import { Despesa, MoedaOption, MOEDA_OPTIONS, UsoOption, USO_OPTIONS, TipoOption, AplicacaoOption, Cotacao, validateDateRange, Esforco } from "../types";
import { Plus, Edit2, Trash2, Tag, Calendar, DollarSign, RefreshCw, X, AlertCircle, Save, Percent, HelpCircle, GripVertical, Download, Search, Check, ArrowUpDown, ArrowUp, ArrowDown, Copy, Filter } from "lucide-react";

interface DespesasTabProps {
  projetoId: string;
  despesas: Despesa[];
  cotacoes: Cotacao[];
  esforcos: Esforco[];
  onAddDespesa: (despesa: Omit<Despesa, 'id'>, insertAfterId?: string) => void;
  onUpdateDespesa: (id: string, despesa: Omit<Despesa, 'id'>) => void;
  onDeleteDespesa: (id: string) => void;
  onReorderDespesas?: (newDespesas: Despesa[]) => void;
}

export default function DespesasTab({
  projetoId,
  despesas,
  cotacoes,
  esforcos,
  onAddDespesa,
  onUpdateDespesa,
  onDeleteDespesa,
  onReorderDespesas,
}: DespesasTabProps) {
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [notificationMessage, setNotificationMessage] = useState("Gerado em Downloads");
  const [showNotification, setShowNotification] = useState(false);

  const triggerNotification = (msg: string = "Gerado em Downloads") => {
    setNotificationMessage(msg);
    setShowNotification(true);
    setTimeout(() => {
      setShowNotification(false);
    }, 3000);
  };

  // Form states
  const [formInstrumento, setFormInstrumento] = useState("");
  const [formDescricao, setFormDescricao] = useState("");
  const [formUso, setFormUso] = useState<UsoOption>("outros");
  const [formMoeda, setFormMoeda] = useState<MoedaOption>("BRL");
  const [formValor, setFormValor] = useState("");
  const [formIntervalo, setFormIntervalo] = useState("");
  const [formTipo, setFormTipo] = useState<TipoOption>("M");
  const [formAplicacao, setFormAplicacao] = useState<AplicacaoOption>("P");
  const [formInicio, setFormInicio] = useState("");
  const [formFim, setFormFim] = useState("");
  const [formInicial, setFormInicial] = useState("");
  const [formPular, setFormPular] = useState("");
  const [formReajusteDataInicial, setFormReajusteDataInicial] = useState("");
  const [formReajusteFrequencia, setFormReajusteFrequencia] = useState("");
  const [formReajusteTaxa, setFormReajusteTaxa] = useState("");
  const [formInducao, setFormInducao] = useState<"residual" | "backlog">("residual");
  const [formObservacao, setFormObservacao] = useState("");
  const [formHoraRecorrenteTipo, setFormHoraRecorrenteTipo] = useState<"FIXO" | "FAIXAS">("FIXO");
  interface FormFaixa {
    de: string;
    ate: string;
    custo: string;
    fixo?: boolean;
  }
  const [formFaixas, setFormFaixas] = useState<FormFaixa[]>([]);

  const checkIntersection = (faixas: FormFaixa[]): boolean => {
    for (let i = 0; i < faixas.length; i++) {
      const f1 = faixas[i];
      const de1Str = f1.de.trim();
      const ate1Str = f1.ate.trim();
      if (!de1Str || !ate1Str) continue;
      const de1 = parseInt(de1Str, 10);
      const ate1 = parseInt(ate1Str, 10);
      if (isNaN(de1) || isNaN(ate1)) continue;

      for (let j = i + 1; j < faixas.length; j++) {
        const f2 = faixas[j];
        const de2Str = f2.de.trim();
        const ate2Str = f2.ate.trim();
        if (!de2Str || !ate2Str) continue;
        const de2 = parseInt(de2Str, 10);
        const ate2 = parseInt(ate2Str, 10);
        if (isNaN(de2) || isNaN(ate2)) continue;

        // Intersection condition: overlapping intervals
        if (de1 <= ate2 && de2 <= ate1) {
          return true;
        }
      }
    }
    return false;
  };

  const handleAddFaixaRow = () => {
    // Check if there are any intersections or overlaps among current ranges first
    if (checkIntersection(formFaixas)) {
      setErrors((prev) => ({
        ...prev,
        Faixas: "Não é permitido adicionar uma nova faixa enquanto houver interseção entre os intervalos atuais.",
      }));
      return;
    }

    // Clear previous faixas errors
    setErrors((prev) => {
      const next = { ...prev };
      delete next.Faixas;
      return next;
    });

    // Smart defaults for DE to prevent intersection automatically
    let nextDe = "";
    if (formFaixas.length > 0) {
      const maxAte = Math.max(...formFaixas.map(f => parseInt(f.ate, 10)).filter(n => !isNaN(n)));
      if (maxAte >= 0 && isFinite(maxAte)) {
        nextDe = (maxAte + 1).toString();
      }
    } else {
      nextDe = "0";
    }

    const updated = [...formFaixas, { de: nextDe, ate: "", custo: "", fixo: false }];
    updated.sort((a, b) => (parseInt(a.de, 10) || 0) - (parseInt(b.de, 10) || 0));
    setFormFaixas(updated);
  };

  const handleRemoveFaixaRow = (index: number) => {
    const updated = formFaixas.filter((_, i) => i !== index);
    setFormFaixas(updated);
    if (checkIntersection(updated)) {
      setErrors((prev) => ({
        ...prev,
        Faixas: "Há faixas com intervalos sobrepostos (interseção).",
      }));
    } else {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.Faixas;
        return next;
      });
    }
  };

  const sortFaixasByDe = () => {
    setFormFaixas((prev) => {
      const sorted = [...prev].sort((a, b) => {
        const aDe = parseInt(a.de, 10) || 0;
        const bDe = parseInt(b.de, 10) || 0;
        return aDe - bDe;
      });
      return sorted;
    });
  };

  const handleUpdateFaixaCell = (index: number, field: keyof FormFaixa, value: string | boolean) => {
    const updated = [...formFaixas];
    if (field === "custo") {
      updated[index].custo = formatCurrencyPTBR(value as string);
    } else if (field === "fixo") {
      updated[index].fixo = value as boolean;
    } else {
      updated[index][field] = (value as string).replace(/\D/g, "") as any; // Integers only
    }
    setFormFaixas(updated);

    // Validate in real time for intersections
    if (checkIntersection(updated)) {
      setErrors((prev) => ({
        ...prev,
        Faixas: "Há faixas com intervalos sobrepostos (interseção não permitida).",
      }));
    } else {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.Faixas;
        return next;
      });
    }
  };

  // Error state
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const buildCombinacaoTexto = (params: {
    valor: string;
    moeda: MoedaOption;
    intervalo: string;
    tipo: TipoOption;
    aplicacao: AplicacaoOption;
    inicio: string;
    fim: string;
    inicial: string;
    pular: string;
    reajusteDataInicial: string;
    reajusteFrequencia: string;
    reajusteTaxa: string;
    isFaixaFixo?: boolean;
  }) => {
    const {
      valor,
      moeda,
      intervalo,
      tipo,
      aplicacao,
      inicio,
      fim,
      inicial,
      pular,
      reajusteDataInicial,
      reajusteFrequencia,
      reajusteTaxa,
      isFaixaFixo,
    } = params;

    const valorStr = valor ? `${moeda} ${valor}` : `VALOR (${moeda})`;
    const intervaloNum = parseInt(intervalo, 10);
    const isUnitario = intervaloNum === 1;

    let baseText = "";

    if (tipo === "M" && aplicacao === "R") {
      // 1) MENSAL + RECORRENTE: "VALOR a cada INTERVALO meses" ou "VALOR a cada mês"
      if (isUnitario) {
        baseText = `${valorStr} a cada mês`;
      } else {
        baseText = `${valorStr} a cada ${intervalo || "0"} meses`;
      }
    } else if (tipo === "M" && aplicacao === "P") {
      // 2) MENSAL + PONTUAL: "VALOR no INTERVALO º mês, repetindo anualmente"
      baseText = `${valorStr} no ${intervalo || "0"}º mês, repetindo anualmente`;
    } else if (tipo === "H" && aplicacao === "R") {
      // 3) HORA + RECORRENTE: "VALOR a cada INTERVALO horas de voo" ou "VALOR por hora de voo"
      if (isFaixaFixo) {
        baseText = `${valorStr} fixo ao ano`;
      } else if (isUnitario) {
        baseText = `${valorStr} por hora de voo`;
      } else {
        baseText = `${valorStr} a cada ${intervalo || "0"} horas de voo`;
      }
    } else if (tipo === "H" && aplicacao === "P") {
      // 4) HORA + PONTUAL: "VALOR a cada INTERVALO hora(s) de voo, iniciando em INICIAL horas" ou "VALOR a cada INTERVALO hora(s) de voo" se o valor INICIAL for zero ou nulo.
      const parsedInicial = parseFloat(inicial);
      const isInicialZeroOrNull = !inicial || inicial.trim() === "" || isNaN(parsedInicial) || parsedInicial === 0;
      
      const parsedPular = parseInt(pular, 10);
      const hasPular = !isNaN(parsedPular) && parsedPular > 0;
      const suffixPular = hasPular ? ` e pulando a cada ${pular} horas` : "";

      if (!isInicialZeroOrNull) {
        baseText = `${valorStr} a cada ${intervalo || "0"} hora(s) de voo, iniciando em ${inicial} horas${suffixPular}`;
      } else {
        baseText = `${valorStr} a cada ${intervalo || "0"} hora(s) de voo${suffixPular}`;
      }
    }

    if (baseText) {
      const periodoStr = `\nAplicável no período de ${inicio || "INÍCIO"} a ${fim || "FIM"}.`;
      const hasReajusteInfo = Boolean(
        reajusteDataInicial.trim() ||
        reajusteFrequencia.trim() ||
        reajusteTaxa.trim()
      );
      let reajusteStr = "";
      if (hasReajusteInfo) {
        const taxaVal = reajusteTaxa.trim() || "0";
        const dataVal = reajusteDataInicial.trim() || "INÍCIO";
        const freqTrim = reajusteFrequencia.trim();
        const freqNum = parseInt(freqTrim, 10);
        const freqLabel = freqNum === 1 ? "mês" : "meses";
        reajusteStr = `\nReajuste de ${taxaVal}% aplicado inicialmente em ${dataVal} e novamente a cada ${freqTrim || "0"} ${freqLabel}`;
      }
      return baseText + periodoStr + reajusteStr;
    }
    return "";
  };

  const getCombinacaoTexto = () => {
    return buildCombinacaoTexto({
      valor: formValor,
      moeda: formMoeda,
      intervalo: formIntervalo,
      tipo: formTipo,
      aplicacao: formAplicacao,
      inicio: formInicio,
      fim: formFim,
      inicial: formInicial,
      pular: formPular,
      reajusteDataInicial: formReajusteDataInicial,
      reajusteFrequencia: formReajusteFrequencia,
      reajusteTaxa: formReajusteTaxa,
    });
  };

  const getDespesaCombinacaoTexto = (d: Despesa) => {
    const normalizedTipo: TipoOption = d.Tipo && String(d.Tipo).toUpperCase().startsWith("H") ? "H" : "M";
    const normalizedAplicacao: AplicacaoOption = d.Aplicacao && String(d.Aplicacao).toUpperCase().startsWith("R") ? "R" : "P";

    let resolvedValor = d.Valor ?? 0;
    let isFaixaFixo = false;

    if (d.HoraRecorrenteTipo === "FAIXAS" && d.Faixas && d.Faixas.length > 0) {
      const initialYear = parseInt((d.Inicio || "").slice(0, 4), 10);
      const baseYearEfforts = !isNaN(initialYear)
        ? (esforcos || []).filter(
            (e) => e && e.Projeto_ID === d.Projeto_ID && e.Ano === initialYear
          )
        : [];

      if (baseYearEfforts.length > 0) {
        const baseEffortVal = baseYearEfforts.reduce((sum, e) => sum + (e.Valor || 0), 0);
        const matchingFaixa = d.Faixas.find(
          (f) => baseEffortVal >= f.de && baseEffortVal <= f.ate
        );
        if (matchingFaixa) {
          resolvedValor = matchingFaixa.custo;
          isFaixaFixo = !!matchingFaixa.fixo;
        }
      }
    }

    const formattedValor = resolvedValor.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return buildCombinacaoTexto({
      valor: formattedValor,
      moeda: d.Moeda,
      intervalo: (d.Intervalo ?? 0).toString(),
      tipo: normalizedTipo,
      aplicacao: normalizedAplicacao,
      inicio: d.Inicio || "",
      fim: d.Fim || "",
      inicial: d.Inicial || "",
      pular: d.Pular !== undefined ? d.Pular.toString() : "",
      reajusteDataInicial: d.ReajusteDataInicial || "",
      reajusteFrequencia: d.ReajusteFrequencia !== undefined ? d.ReajusteFrequencia.toString() : "",
      reajusteTaxa: d.ReajusteTaxa !== undefined ? d.ReajusteTaxa.toString() : "",
      isFaixaFixo,
    });
  };

  const [filterText, setFilterText] = useState("");
  const [filterUso, setFilterUso] = useState<string>("ALL");
  const [showResidual, setShowResidual] = useState<boolean>(true);
  const [showBacklog, setShowBacklog] = useState<boolean>(true);
  const [showBlue, setShowBlue] = useState<boolean>(true);
  const [showGreen, setShowGreen] = useState<boolean>(true);
  const [showYellow, setShowYellow] = useState<boolean>(true);
  const [showRed, setShowRed] = useState<boolean>(true);
  const [isolatedDespesaId, setIsolatedDespesaId] = useState<string | null>(null);
  const [savedSelectedIds, setSavedSelectedIds] = useState<string[] | null>(null);

  // Sorting state for table columns
  type SortColumn = "index" | "instrumento" | "pct" | "inducao" | "uso" | "tipo" | "periodo" | "valor";
  type SortDirection = "asc" | "desc";

  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      if (sortDirection === "asc") {
        setSortDirection("desc");
      } else {
        // 3rd state: reset to unsorted
        setSortColumn(null);
        setSortDirection("asc");
      }
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  // Reset isolation if project changes or item is removed
  React.useEffect(() => {
    setIsolatedDespesaId(null);
    setSavedSelectedIds(null);
  }, [projetoId]);

  React.useEffect(() => {
    if (isolatedDespesaId && !despesas.some(d => d.id === isolatedDespesaId && d.Projeto_ID === projetoId)) {
      setIsolatedDespesaId(null);
      setSavedSelectedIds(null);
    }
  }, [despesas, projetoId, isolatedDespesaId]);

  const filteredDespesas = React.useMemo(() => {
    if (isolatedDespesaId) {
      const single = despesas.find(d => d.Projeto_ID === projetoId && d.id === isolatedDespesaId);
      if (single) return [single];
    }

    return despesas.filter(d => {
      if (d.Projeto_ID !== projetoId) return false;

      const inducao = d.Inducao || "residual";
      if (inducao === "residual" && !showResidual) return false;
      if (inducao === "backlog" && !showBacklog) return false;

      const pacote = d.Pacote || d.Grupo || "blue";
      if (pacote === "blue" && !showBlue) return false;
      if (pacote === "green" && !showGreen) return false;
      if (pacote === "yellow" && !showYellow) return false;
      if (pacote === "red" && !showRed) return false;

      if (filterUso && filterUso !== "ALL") {
        if (d.Uso !== filterUso) return false;
      }

      if (filterText.trim() === "") return true;
      const lower = filterText.toLowerCase();
      const matchesInstrumento = d.Instrumento?.toLowerCase().includes(lower);
      const matchesDescricao = d.Descricao?.toLowerCase().includes(lower);
      return matchesInstrumento || matchesDescricao;
    });
  }, [despesas, projetoId, isolatedDespesaId, showResidual, showBacklog, showBlue, showGreen, showYellow, showRed, filterUso, filterText]);

  // Selection and Year Tab states
  const [selectedDespesaIds, setSelectedDespesaIds] = useState<string[]>([]);
  const selectedDespesaId = selectedDespesaIds.length > 0 ? selectedDespesaIds[selectedDespesaIds.length - 1] : null;
  const setSelectedDespesaId = (id: string | null) => {
    setSelectedDespesaIds(id ? [id] : []);
  };
  const [activeYear, setActiveYear] = useState<number | null>(null);

  const handleToggleIsolate = (e: React.MouseEvent, itemId: string) => {
    e.stopPropagation();
    if (isolatedDespesaId === itemId) {
      // Toggle off: restore previous filters and previous selected despesas
      setIsolatedDespesaId(null);
      if (savedSelectedIds !== null) {
        setSelectedDespesaIds(savedSelectedIds);
        setSavedSelectedIds(null);
      }
    } else {
      // Toggle on: remember previous selection and isolate only this row
      setSavedSelectedIds(selectedDespesaIds);
      setIsolatedDespesaId(itemId);
      setSelectedDespesaIds([itemId]);
    }
  };

  const selectedDespesa = filteredDespesas.find(d => d.id === selectedDespesaId);

  const getYearsList = (despesa: Despesa) => {
    const startYear = parseInt(despesa.Inicio.slice(0, 4), 10);
    const endYear = parseInt(despesa.Fim.slice(0, 4), 10);
    const years: number[] = [];
    if (!isNaN(startYear) && !isNaN(endYear) && startYear <= endYear) {
      for (let y = startYear; y <= endYear; y++) {
        years.push(y);
      }
    } else if (!isNaN(startYear)) {
      years.push(startYear);
    }
    return years;
  };

  const selectedDespesas = React.useMemo(() => {
    return filteredDespesas.filter(d => selectedDespesaIds.includes(d.id));
  }, [filteredDespesas, selectedDespesaIds]);

  const yearsList = React.useMemo(() => {
    if (selectedDespesas.length === 0) return [];
    const allYears = new Set<number>();
    selectedDespesas.forEach(d => {
      getYearsList(d).forEach(y => allYears.add(y));
    });
    return Array.from(allYears).sort((a, b) => a - b);
  }, [selectedDespesas]);

  // Automatically select the first available year tab when changing selection
  React.useEffect(() => {
    if (yearsList.length > 0) {
      if (activeYear === null || !yearsList.includes(activeYear)) {
        setActiveYear(yearsList[0]);
      }
    } else {
      setActiveYear(null);
    }
  }, [yearsList]);

  // Set formIntervalo to 1 when combination is HORA and RECORRENTE
  React.useEffect(() => {
    if (formTipo === "H" && formAplicacao === "R") {
      setFormIntervalo("1");
    }
  }, [formTipo, formAplicacao]);

  const handleRowClick = (e: React.MouseEvent<HTMLTableRowElement>, itemId: string) => {
    const target = e.target as HTMLElement;
    if (
      target.closest("button") || 
      target.closest(".cursor-grab") || 
      target.closest("svg") ||
      target.closest("input") ||
      target.closest("select")
    ) {
      return;
    }
    
    if (e.ctrlKey || e.metaKey) {
      setSelectedDespesaIds(prev => {
        if (prev.includes(itemId)) {
          return prev.filter(id => id !== itemId);
        } else {
          return [...prev, itemId];
        }
      });
    } else {
      setSelectedDespesaIds(prev => {
        if (prev.length === 1 && prev[0] === itemId) {
          return [];
        }
        return [itemId];
      });
    }
  };

  const getMonthsForYear = (despesa: Despesa, year: number) => {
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
      return months.map(m => ({ ...m, isActive: false, value: 0 }));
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
            // - filtrar os esforços cujos anos tem interseção com o período da despesa.
            const effortsFiltered = (esforcos || []).filter(e => {
              if (!e || !e.Projeto_ID) return false;
              const eInicio = `${e.Ano}-01`;
              const eFim = `${e.Ano}-12`;
              return e.Projeto_ID === despesa.Projeto_ID &&
                eInicio <= despesa.Fim &&
                despesa.Inicio <= eFim;
            });

            // - para cada esforço anual filtrado, calcular o esforço mensal
            const effortMensalByYear: Record<number, number> = {};
            effortsFiltered.forEach(e => {
              if (e && e.Ano) {
                effortMensalByYear[e.Ano] = (e.Valor || 0) / 12;
              }
            });

            // Generate chronological list of months for the despesa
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

            // - para cada mês da despesa, acumule o esforço mensal 
            // - se um múltiplo do número de horas da despesa for menor ou igual ao esforço mensal acumulado do mês atual e maior que o esforço mensal acumulado do mês anterior, registrar o valor da despesa neste mês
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
            const effortsFiltered = (esforcos || []).filter(e => {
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

  // Drag and drop states
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent<HTMLTableRowElement>, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", index.toString());
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableRowElement>, index: number) => {
    e.preventDefault();
    if (draggedIndex === index) return;
    setDragOverIndex(index);
  };

  const handleDrop = (e: React.DragEvent<HTMLTableRowElement>, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const draggedItem = sortedDespesas[draggedIndex];
    const targetItem = sortedDespesas[targetIndex];

    if (!draggedItem || !targetItem || draggedItem.id === targetItem.id) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const fullList = [...despesas];
    const fromIndex = fullList.findIndex((d) => d && d.id === draggedItem.id);
    const toIndex = fullList.findIndex((d) => d && d.id === targetItem.id);

    if (fromIndex !== -1 && toIndex !== -1) {
      const [removed] = fullList.splice(fromIndex, 1);
      const newTargetIndex = fullList.findIndex((d) => d && d.id === targetItem.id);
      if (newTargetIndex !== -1) {
        const insertIndex = draggedIndex < targetIndex ? newTargetIndex + 1 : newTargetIndex;
        fullList.splice(insertIndex, 0, removed);
      } else {
        fullList.splice(toIndex, 0, removed);
      }

      // Reset explicit column sort to allow manual order to be reflected
      if (sortColumn) {
        setSortColumn(null);
      }

      if (onReorderDespesas) {
        onReorderDespesas(fullList.filter(Boolean));
      }
    }

    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleExportExcel = () => {
    const headers = [
      "Instrumento",
      "Descrição",
      "Tipo de Indução",
      "Grupo",
      "Categoria de Uso",
      "Tipo",
      "Aplicação de Custo",
      "Data Inicial",
      "Data Final",
      "Moeda",
      "Valor Original",
      "Taxa de Câmbio",
      "Valor Convertido (BRL)"
    ];

    const rows = filteredDespesas.map(item => {
      const { rate } = getExchangeRateInfo(item.Moeda, item.Inicio);
      const valBRL = item.Valor * rate;
      const tipoLabel = item.Tipo === "M" ? "Mensal" : "Hora";
      const aplicacaoLabel = item.Aplicacao === "R"
        ? `Recorrente (a cada ${item.Intervalo}${item.Tipo === "H" ? "H" : "M"})`
        : item.Tipo === "H"
        ? `Pontual em ${item.Intervalo} horas`
        : `Pontual no mês ${item.Intervalo}`;

      return [
        item.Instrumento,
        item.Descricao,
        item.Inducao === "backlog" ? "Backlog" : "Residual",
        item.Grupo === "green" ? "Verde" : item.Grupo === "yellow" ? "Amarelo" : item.Grupo === "red" ? "Vermelho" : "Azul",
        item.Uso.toUpperCase(),
        tipoLabel,
        aplicacaoLabel,
        item.Inicio,
        item.Fim,
        item.Moeda,
        item.Valor,
        rate,
        valBRL
      ];
    });

    const data = [headers, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Consolidado");
    XLSX.writeFile(workbook, "despesas_consolidado.xlsx");
    triggerNotification();
  };

  const handleExportExcelDetalhado = () => {
    const targetDespesas = selectedDespesaIds.length > 0
      ? filteredDespesas.filter(d => selectedDespesaIds.includes(d.id))
      : filteredDespesas;
    
    if (targetDespesas.length === 0) {
      alert("Nenhuma despesa cadastrada neste projeto para detalhar.");
      return;
    }

    const headers = [
      "ano",
      "instrumento",
      "descrição",
      "tipo de indução",
      "grupo",
      "categoria",
      "tipo",
      "jan",
      "fev",
      "mar",
      "abr",
      "mai",
      "jun",
      "jul",
      "ago",
      "set",
      "out",
      "nov",
      "dez",
      "total"
    ];

    const rows: (string | number)[][] = [];

    targetDespesas.forEach(despesa => {
      const years = getYearsList(despesa);
      years.forEach(yr => {
        const months = getMonthsForYear(despesa, yr);
        const tipoLabel = despesa.Tipo === "M" ? "Mensal" : "Hora";
        const rowData: (string | number)[] = [
          yr.toString(),
          despesa.Instrumento,
          despesa.Descricao,
          despesa.Inducao === "backlog" ? "Backlog" : "Residual",
          despesa.Grupo === "green" ? "Verde" : despesa.Grupo === "yellow" ? "Amarelo" : despesa.Grupo === "red" ? "Vermelho" : "Azul",
          despesa.Uso.toUpperCase(),
          tipoLabel
        ];

        let totalBRL = 0;
        months.forEach(m => {
          const rateInfo = getExchangeRateInfo(despesa.Moeda, `${yr}-${m.num}`);
          const valBRL = m.value * rateInfo.rate;
          totalBRL += valBRL;
          rowData.push(valBRL);
        });

        rowData.push(totalBRL);
        rows.push(rowData);
      });
    });

    // Sort rows by year (the first element of each row) in ascending order
    rows.sort((a, b) => {
      const yearA = parseInt(a[0] as string, 10) || 0;
      const yearB = parseInt(b[0] as string, 10) || 0;
      return yearA - yearB;
    });

    const data = [headers, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Detalhado");
    XLSX.writeFile(workbook, "despesas_detalhado.xlsx");
    triggerNotification();
  };

  // Helper function to find cotação rate
  const getExchangeRateInfo = (moeda: MoedaOption, dataString: string) => {
    if (moeda === "BRL") return { rate: 1.0, source: "Default" };
    
    const year = dataString ? parseInt(dataString.slice(0, 4), 10) : NaN;
    if (!isNaN(year)) {
      const match = cotacoes.find(
        (c) =>
          c.Moeda === moeda &&
          c.Ano === year
      );
      if (match) return { rate: match.Taxa, source: `Ano ${match.Ano}` };
    }

    // Secondary fallback to latest rate of the same currency
    const sameCurrency = cotacoes.filter((c) => c.Moeda === moeda);
    if (sameCurrency.length > 0) {
      // Return highest end period
      const sorted = [...sameCurrency].sort((a, b) => b.Ano - a.Ano);
      return { rate: sorted[0].Taxa, source: `Cotação Geral (${sorted[0].Ano})` };
    }

    // Static placeholders standard for standard mockup if absolutely no custom rates
    const staticFallbacks: { [key in MoedaOption]: number } = {
      BRL: 1.0,
      USD: 5.45,
      EUR: 5.92,
      GBP: 6.85,
      SEK: 0.51,
    };
    return { rate: staticFallbacks[moeda] || 1.0, source: "Estimado (Falta Cotação)" };
  };

  const sortedDespesas = React.useMemo(() => {
    if (!sortColumn) return filteredDespesas;

    const list = [...filteredDespesas];
    list.sort((a, b) => {
      let comparison = 0;

      switch (sortColumn) {
        case "index": {
          const idxA = despesas.indexOf(a);
          const idxB = despesas.indexOf(b);
          comparison = idxA - idxB;
          break;
        }
        case "instrumento": {
          const instA = (a.Instrumento || "").toLowerCase();
          const instB = (b.Instrumento || "").toLowerCase();
          if (instA !== instB) {
            comparison = instA.localeCompare(instB, "pt-BR");
          } else {
            comparison = (a.Descricao || "").toLowerCase().localeCompare((b.Descricao || "").toLowerCase(), "pt-BR");
          }
          break;
        }
        case "pct": {
          const pacoteOrder: Record<string, number> = { blue: 1, green: 2, yellow: 3, red: 4 };
          const pA = pacoteOrder[a.Pacote || a.Grupo || "blue"] || 99;
          const pB = pacoteOrder[b.Pacote || b.Grupo || "blue"] || 99;
          comparison = pA - pB;
          break;
        }
        case "inducao": {
          const indA = a.Inducao || "residual";
          const indB = b.Inducao || "residual";
          comparison = indA.localeCompare(indB, "pt-BR");
          break;
        }
        case "uso": {
          const usoA = a.Uso || "";
          const usoB = b.Uso || "";
          comparison = usoA.localeCompare(usoB, "pt-BR");
          break;
        }
        case "tipo": {
          const tipoA = `${a.Tipo}_${a.Aplicacao}_${a.Intervalo || 0}`;
          const tipoB = `${b.Tipo}_${b.Aplicacao}_${b.Intervalo || 0}`;
          comparison = tipoA.localeCompare(tipoB, "pt-BR");
          break;
        }
        case "periodo": {
          const perA = `${a.Inicio || ""}_${a.Fim || ""}`;
          const perB = `${b.Inicio || ""}_${b.Fim || ""}`;
          comparison = perA.localeCompare(perB);
          break;
        }
        case "valor": {
          const rateA = getExchangeRateInfo(a.Moeda, a.Inicio).rate;
          const valA = (a.Valor || 0) * rateA;
          const rateB = getExchangeRateInfo(b.Moeda, b.Inicio).rate;
          const valB = (b.Valor || 0) * rateB;
          comparison = valA - valB;
          break;
        }
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });

    return list;
  }, [filteredDespesas, sortColumn, sortDirection, despesas, cotacoes]);

  const aggregatedMonths = React.useMemo(() => {
    if (!activeYear || selectedDespesas.length === 0) return [];
    
    const months = [
      { name: "Janeiro", short: "Jan", num: "01", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Fevereiro", short: "Fev", num: "02", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Março", short: "Mar", num: "03", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Abril", short: "Abr", num: "04", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Maio", short: "Mai", num: "05", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Junho", short: "Jun", num: "06", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Julho", short: "Jul", num: "07", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Agosto", short: "Ago", num: "08", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Setembro", short: "Set", num: "09", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Outubro", short: "Out", num: "10", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Novembro", short: "Nov", num: "11", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
      { name: "Dezembro", short: "Dez", num: "12", isActive: false, valueBRL: 0, currencies: {} as Record<string, number> },
    ];

    selectedDespesas.forEach(despesa => {
      const despesaMonths = getMonthsForYear(despesa, activeYear);
      despesaMonths.forEach((dMon, idx) => {
        if (dMon.isActive) {
          months[idx].isActive = true;
          let valBRL = dMon.value;
          if (despesa.Moeda !== "BRL") {
            const rateInfo = getExchangeRateInfo(despesa.Moeda, `${activeYear}-${dMon.num}`);
            valBRL = dMon.value * rateInfo.rate;
          }
          months[idx].valueBRL += valBRL;
          
          if (!months[idx].currencies[despesa.Moeda]) {
            months[idx].currencies[despesa.Moeda] = 0;
          }
          months[idx].currencies[despesa.Moeda] += dMon.value;
        }
      });
    });

    return months;
  }, [selectedDespesas, activeYear, esforcos, cotacoes]);

  const currencyTotals = React.useMemo(() => {
    const totals: Record<string, number> = {};
    aggregatedMonths.forEach(m => {
      Object.entries(m.currencies).forEach(([curr, val]) => {
        const numVal = val as number;
        totals[curr] = (totals[curr] || 0) + numVal;
      });
    });
    return totals;
  }, [aggregatedMonths]);

  const formatNumberToPTBR = (num: number): string => {
    return num.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatCurrencyPTBR = (valStr: string): string => {
    const digits = valStr.replace(/\D/g, "");
    if (!digits) return "";
    const centsVal = parseInt(digits, 10);
    const valueFloat = centsVal / 100;
    return valueFloat.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const parsePTBRToFloat = (valueStr: string): number => {
    if (!valueStr) return 0;
    const clean = valueStr.replace(/\./g, "").replace(",", ".");
    return parseFloat(clean) || 0;
  };

  const handleOpenNew = () => {
    setEditingId(null);
    setFormInstrumento("");
    setFormDescricao("");
    setFormUso("outros");
    setFormMoeda("BRL");
    setFormValor("");
    setFormIntervalo("0");
    setFormTipo("M");
    setFormAplicacao("P");
    setFormInicio("2026-01");
    setFormFim("2026-12");
    setFormInicial("");
    setFormPular("");
    setFormReajusteDataInicial("");
    setFormReajusteFrequencia("");
    setFormReajusteTaxa("");
    setFormInducao("residual");
    setFormObservacao("");
    setFormHoraRecorrenteTipo("FIXO");
    setFormFaixas([]);
    setErrors({});
    setIsOpenForm(true);
  };

  const handleOpenEdit = (d: Despesa) => {
    setEditingId(d.id);
    setFormInstrumento(d.Instrumento);
    setFormDescricao(d.Descricao);
    setFormUso(d.Uso);
    setFormMoeda(d.Moeda);
    setFormValor(formatNumberToPTBR(d.Valor));
    setFormIntervalo(d.Intervalo.toString());
    const normalizedTipo = d.Tipo && String(d.Tipo).toUpperCase().startsWith("H") ? "H" : "M";
    const normalizedAplicacao = d.Aplicacao && String(d.Aplicacao).toUpperCase().startsWith("R") ? "R" : "P";
    setFormTipo(normalizedTipo);
    setFormAplicacao(normalizedAplicacao);
    setFormInicio(d.Inicio);
    setFormFim(d.Fim);
    setFormInicial(d.Inicial || "");
    setFormPular(d.Pular !== undefined ? d.Pular.toString() : "");
    setFormReajusteDataInicial(d.ReajusteDataInicial || "");
    setFormReajusteFrequencia(d.ReajusteFrequencia !== undefined ? d.ReajusteFrequencia.toString() : "");
    setFormReajusteTaxa(d.ReajusteTaxa !== undefined ? d.ReajusteTaxa.toString() : "");
    setFormInducao(d.Inducao || "residual");
    setFormObservacao(d.Observacao || "");
    setFormHoraRecorrenteTipo(d.HoraRecorrenteTipo || "FIXO");
    if (d.Faixas && d.Faixas.length > 0) {
      setFormFaixas(
        d.Faixas.map((f) => ({
          de: f.de.toString(),
          ate: f.ate.toString(),
          custo: formatNumberToPTBR(f.custo),
          fixo: !!f.fixo,
        })).sort((a, b) => (parseInt(a.de, 10) || 0) - (parseInt(b.de, 10) || 0))
      );
    } else {
      setFormFaixas([]);
    }
    setErrors({});
    setIsOpenForm(true);
  };

  const isFormChanged = (): boolean => {
    if (editingId) {
      const d = despesas.find((item) => item.id === editingId);
      if (!d) return false;
      const normalizedTipo = d.Tipo && String(d.Tipo).toUpperCase().startsWith("H") ? "H" : "M";
      const normalizedAplicacao = d.Aplicacao && String(d.Aplicacao).toUpperCase().startsWith("R") ? "R" : "P";

      const currentFaixas = d.Faixas || [];
      const hasFaixasLengthMismatch = formFaixas.length !== currentFaixas.length;
      let hasFaixasContentMismatch = false;
      if (!hasFaixasLengthMismatch) {
        for (let i = 0; i < formFaixas.length; i++) {
          const fForm = formFaixas[i];
          const fCurr = currentFaixas[i];
          if (
            (parseInt(fForm.de, 10) || 0) !== fCurr.de ||
            (parseInt(fForm.ate, 10) || 0) !== fCurr.ate ||
            parsePTBRToFloat(fForm.custo) !== fCurr.custo ||
            !!fForm.fixo !== !!fCurr.fixo
          ) {
            hasFaixasContentMismatch = true;
            break;
          }
        }
      }
      const areFaixasChanged = hasFaixasLengthMismatch || hasFaixasContentMismatch;

      const hasChange =
        formInstrumento !== d.Instrumento ||
        formDescricao !== d.Descricao ||
        formUso !== d.Uso ||
        formMoeda !== d.Moeda ||
        parsePTBRToFloat(formValor) !== d.Valor ||
        formIntervalo !== d.Intervalo.toString() ||
        formTipo !== normalizedTipo ||
        formAplicacao !== normalizedAplicacao ||
        formInicio !== d.Inicio ||
        formFim !== d.Fim ||
        formInicial !== (d.Inicial || "") ||
        formPular !== (d.Pular !== undefined ? d.Pular.toString() : "") ||
        formReajusteDataInicial !== (d.ReajusteDataInicial || "") ||
        formReajusteFrequencia !== (d.ReajusteFrequencia !== undefined ? d.ReajusteFrequencia.toString() : "") ||
        formReajusteTaxa !== (d.ReajusteTaxa !== undefined ? d.ReajusteTaxa.toString() : "") ||
        formInducao !== (d.Inducao || "residual") ||
        formObservacao !== (d.Observacao || "") ||
        formHoraRecorrenteTipo !== (d.HoraRecorrenteTipo || "FIXO") ||
        areFaixasChanged;
      return hasChange;
    } else {
      const isMoedaChanged = formMoeda !== "BRL";
      const isTipoChanged = formTipo !== "M";
      const isAplicacaoChanged = formAplicacao !== "P";
      const isHoraRecorrenteTipoChanged = formHoraRecorrenteTipo !== "FIXO";
      const areFaixasChangedNew = formFaixas.length > 0;
      
      const hasChange =
        formInstrumento !== "" ||
        formDescricao !== "" ||
        formUso !== "outros" ||
        isMoedaChanged ||
        formValor !== "" ||
        (formIntervalo !== "0" && formIntervalo !== "") ||
        isTipoChanged ||
        isAplicacaoChanged ||
        formInicio !== "2026-01" ||
        formFim !== "2026-12" ||
        formInicial !== "" ||
        formPular !== "" ||
        formReajusteDataInicial !== "" ||
        formReajusteFrequencia !== "" ||
        formReajusteTaxa !== "" ||
        formInducao !== "residual" ||
        formObservacao !== "" ||
        isHoraRecorrenteTipoChanged ||
        areFaixasChangedNew;
      return hasChange;
    }
  };

  const handleValidate = (): boolean => {
    const errs: { [key: string]: string } = {};

    if (!formInstrumento.trim()) errs.Instrumento = "Instrumento contratual é obrigatório.";
    if (!formDescricao.trim()) errs.Descricao = "Descrição é obrigatória.";
    
    const isFaixas = formTipo === "H" && formAplicacao === "R" && formHoraRecorrenteTipo === "FAIXAS";
    const valorNum = parsePTBRToFloat(formValor);
    if (!isFaixas && (isNaN(valorNum) || valorNum <= 0)) {
      errs.Valor = "Valor deve ser maior que zero.";
    }

    if (isFaixas) {
      if (formFaixas.length === 0) {
        errs.Faixas = "Deve haver pelo menos uma faixa cadastrada.";
      } else {
        for (let i = 0; i < formFaixas.length; i++) {
          const f = formFaixas[i];
          const deNum = parseInt(f.de, 10);
          const ateNum = parseInt(f.ate, 10);
          const custoNum = parsePTBRToFloat(f.custo);
          
          if (isNaN(deNum) || deNum < 0) {
            errs.Faixas = `A faixa ${i + 1} possui valor inválido para o campo DE.`;
            break;
          }
          if (isNaN(ateNum) || ateNum < 0) {
            errs.Faixas = `A faixa ${i + 1} possui valor inválido para o campo ATÉ.`;
            break;
          }
          if (deNum > ateNum) {
            errs.Faixas = `A faixa ${i + 1} possui o valor de início (DE) maior que o fim (ATÉ).`;
            break;
          }
          if (isNaN(custoNum) || custoNum <= 0) {
            errs.Faixas = `A faixa ${i + 1} deve possuir um custo maior que zero.`;
            break;
          }
        }

        // Check for intersections / overlaps if all ranges are individually valid
        if (!errs.Faixas && checkIntersection(formFaixas)) {
          errs.Faixas = "Há faixas com intervalos sobrepostos (interseção não permitida).";
        }
      }
    }

    const intervaloNum = parseInt(formIntervalo, 10);
    if (isNaN(intervaloNum) || intervaloNum < 0) {
      errs.Intervalo = "Intervalo deve ser um número inteiro igual ou superior a zero.";
    }

    const dateErr = validateDateRange(formInicio, formFim);
    if (dateErr) {
      errs.Periodo = dateErr;
    }

    if (formTipo === "H" && formAplicacao === "P" && formInicial !== "") {
      const inicialNum = parseInt(formInicial, 10);
      if (isNaN(inicialNum) || inicialNum < 0) {
        errs.Inicial = "O campo INICIAL deve ser um número inteiro igual ou superior a zero.";
      }
    }

    if (formTipo === "H" && formAplicacao === "P" && formPular !== "") {
      const pularNum = parseInt(formPular, 10);
      if (isNaN(pularNum) || pularNum < 0) {
        errs.Pular = "O campo PULAR deve ser um número inteiro igual ou superior a zero.";
      }
    }

    // Validate Reajuste
    if (formReajusteDataInicial || formReajusteFrequencia || formReajusteTaxa) {
      if (!formReajusteDataInicial) {
        errs.ReajusteDataInicial = "A data inicial de reajuste é obrigatória.";
      } else if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(formReajusteDataInicial)) {
        errs.ReajusteDataInicial = "Formato inválido. Deve ser AAAA-MM (Ex: 2026-05)";
      }

      if (!formReajusteFrequencia) {
        errs.ReajusteFrequencia = "A frequência de reajuste é obrigatória.";
      } else {
        const freqNum = parseInt(formReajusteFrequencia, 10);
        if (isNaN(freqNum) || freqNum <= 0) {
          errs.ReajusteFrequencia = "Frequência deve ser um número inteiro maior que zero.";
        }
      }

      if (formReajusteTaxa) {
        const taxaNum = parseFloat(formReajusteTaxa.replace(",", "."));
        if (isNaN(taxaNum) || taxaNum < 0) {
          errs.ReajusteTaxa = "Taxa de reajuste deve ser um número positivo ou zero.";
        }
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePacoteClick = (e: React.MouseEvent, item: Despesa) => {
    e.stopPropagation();
    const current = item.Pacote || item.Grupo || "blue";
    let next: "blue" | "green" | "yellow" | "red";
    if (current === "blue") next = "green";
    else if (current === "green") next = "yellow";
    else if (current === "yellow") next = "red";
    else next = "blue";

    const { id, ...payload } = item;
    onUpdateDespesa(item.id, {
      ...payload,
      Pacote: next,
    });
  };

  const handleInducaoClick = (e: React.MouseEvent, item: Despesa) => {
    e.stopPropagation();
    const current = item.Inducao || "residual";
    const next: "residual" | "backlog" = current === "residual" ? "backlog" : "residual";

    const { id, ...payload } = item;
    onUpdateDespesa(item.id, {
      ...payload,
      Inducao: next,
    });
  };

  const handleDuplicateDespesa = (e: React.MouseEvent, item: Despesa) => {
    e.stopPropagation();
    const { id, ...dataToDuplicate } = item;
    onAddDespesa({
      ...dataToDuplicate,
      Instrumento: `${item.Instrumento} (Cópia)`,
      Faixas: item.Faixas ? item.Faixas.map(f => ({ ...f })) : undefined,
    }, item.id);
    triggerNotification("duplicado !");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handleValidate()) return;

    const isFaixas = formTipo === "H" && formAplicacao === "R" && formHoraRecorrenteTipo === "FAIXAS";
    const payload = {
      Projeto_ID: projetoId,
      Instrumento: formInstrumento.trim(),
      Descricao: formDescricao.trim(),
      Uso: formUso,
      Moeda: formMoeda,
      Valor: isFaixas ? 0 : parsePTBRToFloat(formValor),
      Intervalo: parseInt(formIntervalo, 10),
      Tipo: formTipo,
      Aplicacao: formAplicacao,
      Inicio: formInicio,
      Fim: formFim,
      Inducao: formInducao,
      Observacao: formObservacao.trim() || undefined,
      Inicial: (formTipo === "H" && formAplicacao === "P" && formInicial) ? formInicial : undefined,
      Pular: (formTipo === "H" && formAplicacao === "P" && formPular) ? parseInt(formPular, 10) : undefined,
      ReajusteDataInicial: formReajusteDataInicial || undefined,
      ReajusteFrequencia: formReajusteFrequencia ? parseInt(formReajusteFrequencia, 10) : undefined,
      ReajusteTaxa: formReajusteTaxa ? parseFloat(formReajusteTaxa.replace(",", ".")) : undefined,
      HoraRecorrenteTipo: formTipo === "H" && formAplicacao === "R" ? formHoraRecorrenteTipo : undefined,
      Faixas: isFaixas
        ? formFaixas.map((f) => ({
            de: parseInt(f.de, 10) || 0,
            ate: parseInt(f.ate, 10) || 0,
            custo: parsePTBRToFloat(f.custo),
            fixo: !!f.fixo,
          }))
        : undefined,
      Pacote: editingId ? (despesas.find(d => d.id === editingId)?.Pacote || despesas.find(d => d.id === editingId)?.Grupo || "blue") : "blue",
    };

    if (editingId) {
      onUpdateDespesa(editingId, payload);
    } else {
      onAddDespesa(payload);
    }

    setIsOpenForm(false);
  };

  return (
    <div className="space-y-4" id="despesas-tab-root">
      {/* Tab Tools Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-150" id="despesas-tools">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Despesas programadas e estimativa de não programadas</h3>
          <p className="text-xs text-slate-500">Mapeamento de instrumentos de despesas logísticas.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              const areAllSelected = filteredDespesas.length > 0 && filteredDespesas.every(d => selectedDespesaIds.includes(d.id));
              if (areAllSelected) {
                setSelectedDespesaIds([]);
              } else {
                const allIds = filteredDespesas.map(d => d.id);
                setSelectedDespesaIds(allIds);
              }
            }}
            id="btn-toggle-todas-despesas"
            title="manter CTRL pressionado para marcar múltiplas despesas"
            disabled={filteredDespesas.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 bg-white border border-slate-200 hover:border-slate-300 rounded-lg shadow-2xs cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {filteredDespesas.length > 0 && filteredDespesas.every(d => selectedDespesaIds.includes(d.id))
              ? "Desmarcar todas as despesas"
              : "Marcar todas as despesas"}
          </button>
          <button
            onClick={handleOpenNew}
            id="btn-add-despesa"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-slate-850 rounded-lg shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Inserir Despesa
          </button>
        </div>
      </div>

      {/* Search Filter Bar */}
      {despesas.some(d => d.Projeto_ID === projetoId) && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3" id="despesas-search-field-wrapper">
          <div className="relative flex-1 flex items-center">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filtrar despesas por instrumento ou descrição..."
              id="input-despesas-filtro"
              className="w-full pl-9 pr-10 py-2 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-lg text-sm bg-white placeholder-slate-400 text-slate-700 transition-all shadow-2xs font-medium"
            />
            {filterText && (
              <button
                onClick={() => setFilterText("")}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-450 hover:text-slate-600 transition-colors cursor-pointer"
                title="Limpar filtro de busca"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Combobox for USO filter */}
          <div className="relative shrink-0 sm:w-48" id="despesas-uso-filter-wrapper">
            <select
              id="select-despesas-filtro-uso"
              value={filterUso}
              onChange={(e) => setFilterUso(e.target.value)}
              className="w-full h-[38px] px-3 py-2 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-lg text-xs font-semibold bg-white text-slate-700 transition-all shadow-2xs cursor-pointer capitalize"
              title="Filtrar por Categoria de Uso"
            >
              <option value="ALL">Todos os Usos</option>
              {USO_OPTIONS.map((uso) => (
                <option key={uso} value={uso} className="capitalize">
                  {uso}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0" id="despesas-inducao-filters">
            <button
              type="button"
              onClick={() => setShowResidual(!showResidual)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1.5 cursor-pointer h-[38px] ${
                showResidual
                  ? "bg-slate-900 text-white border-slate-950 shadow-3xs"
                  : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"
              }`}
              id="btn-toggle-residual-despesas"
              title={showResidual ? "Ocultar despesas residuais" : "Exibir despesas residuais"}
            >
              {showResidual ? <Check className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 border border-slate-300 rounded-xs" />}
              residual
            </button>
            <button
              type="button"
              onClick={() => setShowBacklog(!showBacklog)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1.5 cursor-pointer h-[38px] ${
                showBacklog
                  ? "bg-slate-900 text-white border-slate-950 shadow-3xs"
                  : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-700"
              }`}
              id="btn-toggle-backlog-despesas"
              title={showBacklog ? "Ocultar despesas backlog" : "Exibir despesas backlog"}
            >
              {showBacklog ? <Check className="w-3.5 h-3.5" /> : <div className="w-3.5 h-3.5 border border-slate-300 rounded-xs" />}
              backlog
            </button>

            <div className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:block" />

            {/* Pacote Filters */}
            <button
              type="button"
              onClick={() => setShowBlue(!showBlue)}
              className={`w-6 h-6 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-[10px] leading-none select-none ${
                showBlue
                  ? "bg-blue-500 text-white ring-2 ring-blue-500 ring-offset-1 shadow-2xs opacity-100"
                  : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
              }`}
              id="btn-toggle-pacote-blue"
              title={showBlue ? "Ocultar Pacote A (Azul)" : "Exibir Pacote A (Azul)"}
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setShowGreen(!showGreen)}
              className={`w-6 h-6 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-[10px] leading-none select-none ${
                showGreen
                  ? "bg-emerald-500 text-white ring-2 ring-emerald-500 ring-offset-1 shadow-2xs opacity-100"
                  : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
              }`}
              id="btn-toggle-pacote-green"
              title={showGreen ? "Ocultar Pacote B (Verde)" : "Exibir Pacote B (Verde)"}
            >
              B
            </button>
            <button
              type="button"
              onClick={() => setShowYellow(!showYellow)}
              className={`w-6 h-6 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-[10px] leading-none select-none ${
                showYellow
                  ? "bg-amber-400 text-slate-900 ring-2 ring-amber-400 ring-offset-1 shadow-2xs opacity-100"
                  : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
              }`}
              id="btn-toggle-pacote-yellow"
              title={showYellow ? "Ocultar Pacote C (Amarelo)" : "Exibir Pacote C (Amarelo)"}
            >
              C
            </button>
            <button
              type="button"
              onClick={() => setShowRed(!showRed)}
              className={`w-6 h-6 rounded-full border border-black/10 transition-all cursor-pointer active:scale-90 flex items-center justify-center font-bold text-[10px] leading-none select-none ${
                showRed
                  ? "bg-red-500 text-white ring-2 ring-red-500 ring-offset-1 shadow-2xs opacity-100"
                  : "bg-slate-200 text-slate-500 border-slate-300 opacity-40 ring-0 hover:opacity-60 grayscale scale-90"
              }`}
              id="btn-toggle-pacote-red"
              title={showRed ? "Ocultar Pacote D (Vermelho)" : "Exibir Pacote D (Vermelho)"}
            >
              D
            </button>
          </div>
        </div>
      )}

      {/* Table Container */}
      {filteredDespesas.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-xl border border-dashed border-slate-200 bg-white" id="despesas-empty">
          {filterText.trim() !== "" || filterUso !== "ALL" || !showResidual || !showBacklog || !showBlue || !showGreen || !showYellow || !showRed ? (
            <>
              <Search className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
              <h4 className="text-sm font-semibold text-slate-700">Nenhum resultado encontrado</h4>
              <p className="text-xs text-slate-500 mt-1">
                {!showResidual && !showBacklog && !showBlue && !showGreen && !showYellow && !showRed
                  ? "Todos os filtros de Indução e Grupo estão desativados."
                  : filterText.trim() !== ""
                  ? `Não encontramos despesas correspondentes ao termo "${filterText}".`
                  : filterUso !== "ALL"
                  ? `Não encontramos despesas correspondentes ao uso "${filterUso}".`
                  : "Nenhuma despesa para os filtros selecionados."}
              </p>
              <button
                onClick={() => {
                  setFilterText("");
                  setFilterUso("ALL");
                  setShowResidual(true);
                  setShowBacklog(true);
                  setShowBlue(true);
                  setShowGreen(true);
                  setShowYellow(true);
                  setShowRed(true);
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer transition-colors"
              >
                Limpar filtros
              </button>
            </>
          ) : (
            <>
              <DollarSign className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
              <h4 className="text-sm font-semibold text-slate-700">Nenhuma despesa para este projeto</h4>
              <p className="text-xs text-slate-500 mt-1">Adicione despesas relativas a materiais, horas ou suporte técnico militar.</p>
            </>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-300 overflow-hidden" id="despesas-table-holder">
          {isolatedDespesaId && (
            <div
              className="flex items-center justify-between px-3.5 py-2 bg-indigo-50 border-b border-indigo-150 text-xs text-indigo-900 font-medium"
              id="isolated-despesa-banner"
            >
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-indigo-600 fill-indigo-600 shrink-0" />
                <span>Visualização isolada: exibindo exclusivamente o registro selecionado.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsolatedDespesaId(null);
                  if (savedSelectedIds !== null) {
                    setSelectedDespesaIds(savedSelectedIds);
                    setSavedSelectedIds(null);
                  }
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-white hover:bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md shadow-2xs cursor-pointer transition-colors"
                title="Restaurar registros com os filtros anteriores"
              >
                <X className="w-3 h-3" />
                Restaurar filtros anteriores
              </button>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse" id="table-despesas">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-500 text-[11px] font-semibold uppercase tracking-wider select-none">
                  {/* Posição / Grip */}
                  <th
                    className={`w-10 px-2 py-3 text-center cursor-pointer select-none transition-colors group ${
                      sortColumn === "index" ? "bg-indigo-50/80 text-indigo-900 font-bold" : "hover:bg-slate-100/90 hover:text-slate-800"
                    }`}
                    onClick={() => handleSort("index")}
                    title="Ordenar por Posição Original (clique para alternar: crescente / decrescente / sem ordenação)"
                    id="th-sort-index"
                  >
                    <div className="flex items-center justify-center gap-0.5">
                      <span>#</span>
                      {sortColumn === "index" ? (
                        sortDirection === "asc" ? <ArrowUp className="w-3 h-3 text-indigo-600 shrink-0" /> : <ArrowDown className="w-3 h-3 text-indigo-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-2.5 h-2.5 text-slate-300 group-hover:text-slate-500 opacity-50 group-hover:opacity-100 transition-all shrink-0" />
                      )}
                    </div>
                  </th>

                  {/* Instrumento / Descrição */}
                  <th
                    className={`px-4 py-3 cursor-pointer select-none transition-colors group ${
                      sortColumn === "instrumento" ? "bg-indigo-50/80 text-indigo-900 font-bold" : "hover:bg-slate-100/90 hover:text-slate-800"
                    }`}
                    onClick={() => handleSort("instrumento")}
                    title="Ordenar por Instrumento / Descrição (clique para alternar: crescente / decrescente / sem ordenação)"
                    id="th-sort-instrumento"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Instrumento / Descrição</span>
                      {sortColumn === "instrumento" ? (
                        sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> : <ArrowDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500 opacity-50 group-hover:opacity-100 transition-all shrink-0" />
                      )}
                    </div>
                  </th>

                  {/* INDUÇÃO */}
                  <th
                    className={`px-4 py-3 text-center cursor-pointer select-none transition-colors group ${
                      sortColumn === "inducao" ? "bg-indigo-50/80 text-indigo-900 font-bold" : "hover:bg-slate-100/90 hover:text-slate-800"
                    }`}
                    onClick={() => handleSort("inducao")}
                    title="Ordenar por Indução (clique para alternar: crescente / decrescente / sem ordenação)"
                    id="th-sort-inducao"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>INDUÇÃO</span>
                      {sortColumn === "inducao" ? (
                        sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> : <ArrowDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500 opacity-50 group-hover:opacity-100 transition-all shrink-0" />
                      )}
                    </div>
                  </th>

                  {/* PCT */}
                  <th
                    className={`px-4 py-3 text-center cursor-pointer select-none transition-colors group ${
                      sortColumn === "pct" ? "bg-indigo-50/80 text-indigo-900 font-bold" : "hover:bg-slate-100/90 hover:text-slate-800"
                    }`}
                    onClick={() => handleSort("pct")}
                    title="Ordenar por Pacote (clique para alternar: crescente / decrescente / sem ordenação)"
                    id="th-sort-pct"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>PCT</span>
                      {sortColumn === "pct" ? (
                        sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> : <ArrowDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500 opacity-50 group-hover:opacity-100 transition-all shrink-0" />
                      )}
                    </div>
                  </th>

                  {/* Uso */}
                  <th
                    className={`px-4 py-3 cursor-pointer select-none transition-colors group ${
                      sortColumn === "uso" ? "bg-indigo-50/80 text-indigo-900 font-bold" : "hover:bg-slate-100/90 hover:text-slate-800"
                    }`}
                    onClick={() => handleSort("uso")}
                    title="Ordenar por Categoria de Uso (clique para alternar: crescente / decrescente / sem ordenação)"
                    id="th-sort-uso"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Uso</span>
                      {sortColumn === "uso" ? (
                        sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> : <ArrowDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500 opacity-50 group-hover:opacity-100 transition-all shrink-0" />
                      )}
                    </div>
                  </th>

                  {/* Tipo / Aplicação */}
                  <th
                    className={`px-4 py-3 cursor-pointer select-none transition-colors group ${
                      sortColumn === "tipo" ? "bg-indigo-50/80 text-indigo-900 font-bold" : "hover:bg-slate-100/90 hover:text-slate-800"
                    }`}
                    onClick={() => handleSort("tipo")}
                    title="Ordenar por Tipo e Aplicação (clique para alternar: crescente / decrescente / sem ordenação)"
                    id="th-sort-tipo"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Tipo / Aplicação</span>
                      {sortColumn === "tipo" ? (
                        sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> : <ArrowDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500 opacity-50 group-hover:opacity-100 transition-all shrink-0" />
                      )}
                    </div>
                  </th>

                  {/* Período */}
                  <th
                    className={`px-4 py-3 cursor-pointer select-none transition-colors group ${
                      sortColumn === "periodo" ? "bg-indigo-50/80 text-indigo-900 font-bold" : "hover:bg-slate-100/90 hover:text-slate-800"
                    }`}
                    onClick={() => handleSort("periodo")}
                    title="Ordenar por Período (clique para alternar: crescente / decrescente / sem ordenação)"
                    id="th-sort-periodo"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Período</span>
                      {sortColumn === "periodo" ? (
                        sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> : <ArrowDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500 opacity-50 group-hover:opacity-100 transition-all shrink-0" />
                      )}
                    </div>
                  </th>

                  {/* VALOR */}
                  <th
                    className={`px-4 py-3 text-right font-mono cursor-pointer select-none transition-colors group ${
                      sortColumn === "valor" ? "bg-indigo-50/80 text-indigo-900 font-bold" : "hover:bg-slate-100/90 hover:text-slate-800"
                    }`}
                    onClick={() => handleSort("valor")}
                    title="Ordenar por Valor Convertido BRL (clique para alternar: crescente / decrescente / sem ordenação)"
                    id="th-sort-valor"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>VALOR</span>
                      {sortColumn === "valor" ? (
                        sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> : <ArrowDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500 opacity-50 group-hover:opacity-100 transition-all shrink-0" />
                      )}
                    </div>
                  </th>

                  {/* Ações */}
                  <th className="px-4 py-3 text-center" id="th-acoes">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {sortedDespesas.map((item, index) => {
                  const { rate, source } = getExchangeRateInfo(item.Moeda, item.Inicio);
                  const valBRL = item.Valor * rate;

                  return (
                    <tr
                      key={item.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDrop={(e) => handleDrop(e, index)}
                      onDragEnd={handleDragEnd}
                      onClick={(e) => handleRowClick(e, item.id)}
                      className={`transition-all text-xs border-l-3 select-none cursor-pointer ${
                        selectedDespesaIds.includes(item.id)
                          ? "bg-indigo-50/80 border-l-indigo-600 font-medium"
                          : draggedIndex === index
                          ? "opacity-30 bg-slate-100 border-l-transparent"
                          : dragOverIndex === index
                          ? "bg-indigo-50 border-l-indigo-600 shadow-sm"
                          : "hover:bg-indigo-50/15 border-l-transparent"
                      }`}
                      id={`despesa-row-${item.id}`}
                      title="Clique para selecionar e ver o cronograma anual detalhado abaixo"
                    >
                      {/* Drag Handle cell */}
                      <td className="w-10 px-2 py-3.5 text-center text-slate-400 hover:text-indigo-600 cursor-grab active:cursor-grabbing">
                        <GripVertical className="w-3.5 h-3.5 mx-auto opacity-60 hover:opacity-100 transition-opacity" />
                      </td>

                      {/* Nome e Descrição */}
                      <td
                        className="px-4 py-3.5 max-w-xs"
                        id={`despesa-cell-instrumento-desc-${item.id}`}
                        title={getDespesaCombinacaoTexto(item)}
                      >
                        <span className="font-bold text-slate-900 block truncate">
                          {item.Instrumento}
                        </span>
                        <p className="text-slate-500 text-[11px] truncate mt-0.5">
                          {item.Descricao}
                        </p>
                        {item.Observacao && (
                          <p className="text-slate-500 italic text-[10.5px] mt-1 leading-tight line-clamp-2 bg-slate-50 p-1.5 rounded-md border border-slate-100">
                            {item.Observacao}
                          </p>
                        )}
                      </td>

                      {/* Indução */}
                      <td className="px-4 py-3.5 text-center" id={`despesa-cell-inducao-${item.id}`} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => handleInducaoClick(e, item)}
                          title="Clique para alternar entre residual e backlog"
                          className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider cursor-pointer select-none transition-all hover:scale-105 active:scale-95 border ${
                            (item.Inducao || "residual") === "backlog" 
                              ? "bg-orange-100 text-orange-800 border-orange-300 hover:bg-orange-200" 
                              : "bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200"
                          }`}
                          id={`btn-inducao-${item.id}`}
                        >
                          {item.Inducao || "residual"}
                        </button>
                      </td>

                      {/* Pacote */}
                      <td className="px-4 py-3.5 text-center" id={`despesa-cell-pacote-${item.id}`} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => handlePacoteClick(e, item)}
                          className={`w-5.5 h-5.5 rounded-full inline-flex items-center justify-center font-bold text-[9.5px] leading-none select-none cursor-pointer transition-all duration-200 active:scale-90 shadow-2xs border border-black/10 ring-2 ring-offset-1 focus:outline-none ${
                            (item.Pacote || item.Grupo || "blue") === "blue"
                              ? "bg-blue-500 text-white ring-blue-100 hover:bg-blue-600"
                              : (item.Pacote || item.Grupo || "blue") === "green"
                              ? "bg-emerald-500 text-white ring-emerald-100 hover:bg-emerald-600"
                              : (item.Pacote || item.Grupo || "blue") === "yellow"
                              ? "bg-amber-400 text-slate-900 ring-amber-100 hover:bg-amber-500"
                              : "bg-red-500 text-white ring-red-100 hover:bg-red-600"
                          }`}
                          title="Clique para mudar o estado do pacote"
                          id={`btn-pacote-${item.id}`}
                        >
                          {(item.Pacote || item.Grupo || "blue") === "blue"
                            ? "A"
                            : (item.Pacote || item.Grupo || "blue") === "green"
                            ? "B"
                            : (item.Pacote || item.Grupo || "blue") === "yellow"
                            ? "C"
                            : "D"}
                        </button>
                      </td>

                      {/* Uso Category */}
                      <td className="px-4 py-3.5 uppercase text-[10px] font-serif tracking-wider font-semibold">
                        <span className="inline-block px-1.5 py-0.5 rounded-sm bg-slate-100 border border-slate-200/50 text-slate-700">
                          {item.Uso}
                        </span>
                      </td>

                      {/* Tipo / Freq */}
                      <td className="px-4 py-3.5 space-y-0.5 font-mono text-[10px] uppercase">
                        <p className="text-indigo-600 font-bold">
                          {item.Tipo === "M" ? "Mensal" : "Hora"}
                        </p>
                        <p className="text-slate-400">
                          {item.Aplicacao === "R"
                            ? `Recorrente (a cada ${item.Intervalo}${item.Tipo === "H" ? "H" : "M"})`
                            : item.Tipo === "H"
                            ? `Pontual em ${item.Intervalo} horas`
                            : `Pontual no mês ${item.Intervalo}`}
                        </p>
                      </td>

                      {/* Period */}
                      <td className="px-4 py-3 font-mono text-[11px] leading-snug">
                        <div className="flex flex-col">
                          <span className="text-slate-700 font-medium">{item.Inicio}</span>
                          <span className="text-slate-700 font-medium">{item.Fim}</span>
                        </div>
                      </td>

                      {/* Original Amount */}
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {item.HoraRecorrenteTipo === "FAIXAS" ? (
                          <span 
                            className="bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-bold uppercase py-1 px-2 rounded-md hover:bg-indigo-100 transition-colors inline-block cursor-help"
                            title={(item.Faixas || []).map(f => `De ${f.de} a ${f.ate} H: ${item.Moeda} ${f.custo.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`).join("\n")}
                          >
                            [FAIXAS]
                          </span>
                        ) : (
                          <>{item.Moeda} {item.Valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-center">
                        {deleteConfirmId === item.id ? (
                          <div className="inline-flex items-center justify-center gap-1" id={`delete-confirm-despesa-${item.id}`}>
                            <button
                              onClick={() => {
                                onDeleteDespesa(item.id);
                                setDeleteConfirmId(null);
                              }}
                              id={`btn-delete-despesa-yes-${item.id}`}
                              title="Confirmar"
                              className="px-2 py-0.5 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 rounded transition-colors cursor-pointer"
                            >
                              Sim
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              id={`btn-delete-despesa-no-${item.id}`}
                              title="Cancelar"
                              className="px-2 py-0.5 text-[10px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 transition-colors cursor-pointer"
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleOpenEdit(item)}
                              id={`btn-edit-despesa-${item.id}`}
                              title="Editar"
                              className="p-1 text-slate-500 hover:text-indigo-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleToggleIsolate(e, item.id)}
                              id={`btn-toggle-isolate-despesa-${item.id}`}
                              title={
                                isolatedDespesaId === item.id
                                  ? "Restaurar registros com os filtros anteriores"
                                  : "Isolar e exibir apenas esta linha"
                              }
                              className={`p-1 rounded transition-colors cursor-pointer ${
                                isolatedDespesaId === item.id
                                  ? "text-indigo-700 bg-indigo-100 hover:bg-indigo-200 ring-1 ring-indigo-400"
                                  : "text-slate-500 hover:text-indigo-600 hover:bg-slate-100"
                              }`}
                            >
                              <Filter className={`w-3.5 h-3.5 ${isolatedDespesaId === item.id ? "fill-indigo-600" : ""}`} />
                            </button>
                            <button
                              onClick={(e) => handleDuplicateDespesa(e, item)}
                              id={`btn-duplicate-despesa-${item.id}`}
                              title="Duplicar despesa"
                              className="p-1 text-slate-500 hover:text-emerald-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(item.id)}
                              id={`btn-delete-despesa-${item.id}`}
                              title="Deletar"
                              className="p-1 text-slate-500 hover:text-red-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Export buttons in yellow highlighted position on the left, and consolidated on the right */}
          <div className="flex justify-between items-center p-3 bg-slate-50 border-t border-slate-150 gap-2" id="export-excel-container">
            <button
              onClick={handleExportExcelDetalhado}
              id="btn-export-excel-detalhado"
              title={selectedDespesaIds.length > 0 ? `Exportar cronograma mensal detalhado de ${selectedDespesaIds.length} instrumento(s) selecionado(s)` : "Selecione uma despesa na tabela acima para exportar seu detalhamento completo"}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-lg shadow-xs cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar Excel (detalhado)
            </button>

            <button
              onClick={handleExportExcel}
              id="btn-export-excel-consolidado"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-lg shadow-xs cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar Excel (consolidado)
            </button>
          </div>
        </div>
      )}

      {/* Cronograma de Execução Anual Section */}
      {selectedDespesa && (
        <div 
          className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-6 hover:shadow-md transition-all duration-300"
          id="despesa-cronograma-secao"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-4 mb-4 gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-sm text-[10px] uppercase font-bold bg-indigo-100 text-indigo-700">
                  CRONOGRAMA OPERACIONAL
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-800 mt-1">
                Planejamento Anual de Desembolso / Execução
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedDespesaIds.length > 1 ? (
                  <span>
                    Exibindo desdobramento do instrumento mais recente selecionado: <span className="font-bold text-slate-700">{selectedDespesa.Instrumento}</span> ({selectedDespesa.Inicio} a {selectedDespesa.Fim}). Total de <span className="font-bold text-indigo-600">{selectedDespesaIds.length}</span> instrumentos selecionados para exportação.
                  </span>
                ) : (
                  <span>
                    Exibindo desdobramento do instrumento contractuado <span className="font-semibold text-slate-700">{selectedDespesa.Instrumento}</span> ({selectedDespesa.Inicio} a {selectedDespesa.Fim})
                  </span>
                )}
              </p>
            </div>
            
            <button
              onClick={() => setSelectedDespesaId(null)}
              className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-50 border border-slate-200/80 rounded-lg transition-colors cursor-pointer self-start md:self-auto"
            >
              Fechar Detalhes
            </button>
          </div>

          {/* Year Tabs */}
          {yearsList.length === 0 ? (
            <p className="text-xs text-slate-400 font-medium font-mono">As datas do registro estão inválidas ou incompletas.</p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-2">
                {yearsList.map((yr) => {
                  const isYrActive = activeYear === yr;
                  return (
                    <button
                      key={yr}
                      onClick={() => setActiveYear(yr)}
                      id={`tab-cronograma-ano-${yr}`}
                      className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        isYrActive
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>

              {/* Tab Contents for Active Year */}
              {activeYear && (
                <div className="space-y-4" id={`cronograma-conteudo-${activeYear}`}>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-150">
                      <p className="text-[10px] uppercase font-bold text-slate-400">Ano de Exercício</p>
                      <p className="text-lg font-bold text-slate-800 mt-0.5">{activeYear}</p>
                    </div>

                    <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-150">
                      <p className="text-[10px] uppercase font-bold text-slate-400">Meses de Atividade no Ano</p>
                      <p className="text-lg font-bold text-slate-800 mt-0.5">
                        {aggregatedMonths.filter(m => m.isActive).length} meses
                      </p>
                    </div>

                    <div className="p-3 bg-indigo-50/30 rounded-xl border border-indigo-100/80">
                      <p className="text-[10px] uppercase font-bold text-indigo-800/80">Despesa Total Estimada (Ano)</p>
                      <p className="text-lg font-bold font-mono text-indigo-700 mt-0.5">
                        R$ {
                          aggregatedMonths.reduce((sum, m) => sum + m.valueBRL, 0)
                            .toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                        }
                      </p>
                      {Object.keys(currencyTotals).some(curr => curr !== "BRL") && (
                        <div className="text-[10px] font-mono text-slate-500 font-medium mt-1 uppercase border-t border-indigo-100/60 pt-1">
                          Componentes: {
                            Object.entries(currencyTotals)
                              .map(([curr, val]) => `${curr} ${formatNumberToPTBR(val as number)}`)
                              .join(" + ")
                          }
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Months grid */}
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                      Distribuição Mensal de Custos
                    </h4>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                      {aggregatedMonths.map((m) => {
                        const hasNonBRL = Object.keys(m.currencies).some(curr => curr !== "BRL");
                        return (
                          <div
                            key={m.num}
                            className={`p-3 rounded-lg border text-xs flex flex-col justify-between transition-all ${
                              m.isActive
                                ? "bg-indigo-50/35 border-indigo-200/80 text-indigo-950 shadow-3xs"
                                : "bg-slate-50/40 border-slate-100 text-slate-400/80 border-dashed"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800">{m.name}</span>
                            </div>
                            
                            <div className="mt-3 text-right">
                              {m.isActive ? (
                                <div className="space-y-0.5">
                                  {m.valueBRL > 0 ? (
                                    <>
                                      <span className="font-mono font-black text-indigo-700 block text-[11px] sm:text-xs">
                                        R$ {m.valueBRL.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </span>
                                      {hasNonBRL && (
                                        <span className="font-mono text-[9px] text-slate-500 block font-medium">
                                          {Object.entries(m.currencies)
                                            .map(([curr, val]) => `${curr} ${formatNumberToPTBR(val as number)}`)
                                            .join(" + ")
                                          }
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <span className="text-[10px] font-mono text-slate-400 font-bold block pb-1">
                                      R$ 0,00
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[9px] font-medium tracking-wide uppercase text-slate-400 block pb-1">
                                  Inativo
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Expense Modal Form */}
      {isOpenForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto" id="modal-form-despesa">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full border border-slate-200 overflow-hidden transform transition-all my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
              <h3 className="text-base font-bold text-slate-800">
                {editingId ? "Editar Detalhes da Despesa" : "Inserir Nova Despesa Contratual"}
              </h3>
              <button
                onClick={() => setIsOpenForm(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {errors.Periodo && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 text-red-700 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errors.Periodo}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Instrumento */}
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    INSTRUMENTO *
                  </label>
                  <input
                    type="text"
                    value={formInstrumento}
                    onChange={(e) => setFormInstrumento(e.target.value)}
                    placeholder="Ex: Contrato 023/GAP-SP/2026, PAGAD"
                    id="form-despesa-instrumento"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-semibold"
                  />
                  {errors.Instrumento && (
                    <p className="text-red-500 text-xs mt-1">{errors.Instrumento}</p>
                  )}
                </div>

                {/* Descrição */}
                <div className="md:col-span-8">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    DESCRIÇÃO *
                  </label>
                  <input
                    type="text"
                    value={formDescricao}
                    onChange={(e) => setFormDescricao(e.target.value)}
                    placeholder="Ex: Peças sobressalentes para trem de pouso, ou consultoria"
                    id="form-despesa-descricao"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                  />
                  {errors.Descricao && (
                    <p className="text-red-500 text-xs mt-1">{errors.Descricao}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Tipo de Custo (M vs H) */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Tipo do Custo *
                  </label>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setFormTipo("M")}
                      className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-bold font-mono transition-colors text-center cursor-pointer ${
                        formTipo === "M"
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      MENSAL
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormTipo("H")}
                      className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-bold font-mono transition-colors text-center cursor-pointer ${
                        formTipo === "H"
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      HORA
                    </button>
                  </div>

                  {/* Option for HORA + RECORRENTE: FIXO vs FAIXAS */}
                  {formTipo === "H" && formAplicacao === "R" && (
                    <div className="mt-3 bg-slate-50 p-2 rounded-lg border border-slate-100 flex flex-col gap-2">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Cálculo da despesa
                      </span>
                      <div className="flex gap-4">
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors">
                          <input
                            type="radio"
                            name="horaRecorrenteTipo"
                            value="FIXO"
                            checked={formHoraRecorrenteTipo === "FIXO"}
                            onChange={() => setFormHoraRecorrenteTipo("FIXO")}
                            className="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span>FIXO</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors">
                          <input
                            type="radio"
                            name="horaRecorrenteTipo"
                            value="FAIXAS"
                            checked={formHoraRecorrenteTipo === "FAIXAS"}
                            onChange={() => setFormHoraRecorrenteTipo("FAIXAS")}
                            className="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span>FAIXAS</span>
                        </label>
                      </div>
                    </div>
                  )}

                  {/* INICIAL Field */}
                  {formTipo === "H" && formAplicacao === "P" && (
                    <div className="mt-2">
                      <input
                        type="text"
                        value={formInicial}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, "");
                          setFormInicial(digits);
                        }}
                        placeholder="hora inicial"
                        id="form-despesa-inicial"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                      />
                      {errors.Inicial && (
                        <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.Inicial}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Aplicação (R vs P) */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Aplicação *
                  </label>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setFormAplicacao("R")}
                      className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-bold font-mono transition-colors text-center cursor-pointer ${
                        formAplicacao === "R"
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      RECORRENTE
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormAplicacao("P")}
                      className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-bold font-mono transition-colors text-center cursor-pointer ${
                        formAplicacao === "P"
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      PONTUAL
                    </button>
                  </div>

                  {/* PULAR Field */}
                  {formTipo === "H" && formAplicacao === "P" && (
                    <div className="mt-2">
                      <input
                        type="text"
                        value={formPular}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, "");
                          setFormPular(digits);
                        }}
                        placeholder="pular a cada YYY horas"
                        id="form-despesa-pular"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                      />
                      {errors.Pular && (
                        <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.Pular}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Intervalo */}
                <div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      {formTipo === "M" && formAplicacao === "R" && "a cada YYY meses *"}
                      {formTipo === "M" && formAplicacao === "P" && "no YYY mês a cada ano *"}
                      {formTipo === "H" && formAplicacao === "R" && "por hora de voo *"}
                      {formTipo === "H" && formAplicacao === "P" && "a cada YYY horas de voo *"}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formIntervalo}
                      onChange={(e) => setFormIntervalo(e.target.value)}
                      disabled={formTipo === "H" && formAplicacao === "R"}
                      placeholder="Ex: 0 para único, 3 para parcelamento de 3 m/m"
                      id="form-despesa-intervalo"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                    />
                    {errors.Intervalo && (
                      <p className="text-red-500 text-xs mt-1">{errors.Intervalo}</p>
                    )}
                  </div>
                </div>
              </div>

              {formTipo === "H" && formAplicacao === "R" && formHoraRecorrenteTipo === "FAIXAS" && (
                <div className="space-y-4">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="flex justify-between items-center mb-2">
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Tabela de Faixas (Horas de Voo)
                    </span>
                    <button
                      type="button"
                      onClick={handleAddFaixaRow}
                      className="flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-md text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Adicionar Faixa
                    </button>
                  </div>
                  <div className="overflow-x-auto border border-slate-100 rounded-lg">
                    <table className="min-w-full divide-y divide-slate-100 text-xs">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-3 py-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider w-1/5">DE (H)</th>
                          <th className="px-3 py-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider w-1/5">ATÉ (H)</th>
                          <th className="px-3 py-2 text-right text-[10px] font-bold text-slate-400 uppercase tracking-wider w-1/4">CUSTO ({formMoeda})</th>
                          <th className="px-3 py-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider w-16">FIXO</th>
                          <th className="px-2 py-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider w-12">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {formFaixas.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-3 py-4 text-center text-slate-400 italic">
                              Nenhuma faixa cadastrada.
                            </td>
                          </tr>
                        ) : (
                          formFaixas.map((faixa, index) => (
                            <tr key={index} className="hover:bg-slate-50/55 transition-colors">
                              <td className="px-2 py-1.5">
                                <input
                                  type="text"
                                  placeholder="0"
                                  value={faixa.de}
                                  onChange={(e) => handleUpdateFaixaCell(index, "de", e.target.value)}
                                  onBlur={sortFaixasByDe}
                                  className="w-full px-2 py-1 border border-slate-200 rounded-md text-slate-800 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono font-medium text-xs text-center"
                                />
                              </td>
                              <td className="px-2 py-1.5">
                                <input
                                  type="text"
                                  placeholder="100"
                                  value={faixa.ate}
                                  onChange={(e) => handleUpdateFaixaCell(index, "ate", e.target.value)}
                                  onBlur={sortFaixasByDe}
                                  className="w-full px-2 py-1 border border-slate-200 rounded-md text-slate-800 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono font-medium text-xs text-center"
                                />
                              </td>
                              <td className="px-2 py-1.5">
                                <input
                                  type="text"
                                  placeholder="0,00"
                                  value={faixa.custo}
                                  onChange={(e) => handleUpdateFaixaCell(index, "custo", e.target.value)}
                                  className="w-full px-2 py-1 border border-slate-200 rounded-md text-slate-800 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono font-medium text-xs text-right"
                                />
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={!!faixa.fixo}
                                  onChange={(e) => handleUpdateFaixaCell(index, "fixo", e.target.checked)}
                                  className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 transition-all cursor-pointer align-middle"
                                />
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFaixaRow(index)}
                                  className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                  title="Remover faixa"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  {errors.Faixas && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.Faixas}</p>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  {/* Moeda Financeira */}
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Moeda *
                    </label>
                    <select
                      value={formMoeda}
                      onChange={(e) => setFormMoeda(e.target.value as MoedaOption)}
                      id="form-despesa-moeda"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-medium"
                    >
                      {MOEDA_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Campo Indução */}
                  <div className="md:col-span-9">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Indução *
                    </span>
                    <div id="form-despesa-inducao" className="flex flex-row items-center gap-4 py-2">
                      <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors">
                        <input
                          type="radio"
                          name="inducao"
                          value="residual"
                          checked={formInducao === "residual"}
                          onChange={() => setFormInducao("residual")}
                          className="w-4.5 h-4.5 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                        />
                        <span className="capitalize">residual</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors">
                        <input
                          type="radio"
                          name="inducao"
                          value="backlog"
                          checked={formInducao === "backlog"}
                          onChange={() => setFormInducao("backlog")}
                          className="w-4.5 h-4.5 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                        />
                        <span className="capitalize">backlog</span>
                      </label>
                    </div>
                  </div>
                </div>
                </div>
              )}

              {!(formTipo === "H" && formAplicacao === "R" && formHoraRecorrenteTipo === "FAIXAS") && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  {/* Moeda Financeira */}
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Moeda *
                    </label>
                    <select
                      value={formMoeda}
                      onChange={(e) => setFormMoeda(e.target.value as MoedaOption)}
                      id="form-despesa-moeda"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-medium"
                    >
                      {MOEDA_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Valor original */}
                  <div className="md:col-span-5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Valor *
                    </label>
                    <input
                      type="text"
                      value={formValor}
                      onChange={(e) => {
                        const formatted = formatCurrencyPTBR(e.target.value);
                        setFormValor(formatted);
                      }}
                      placeholder="125.000,50"
                      id="form-despesa-valor"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-semibold"
                    />
                    {errors.Valor && (
                      <p className="text-red-500 text-xs mt-1">{errors.Valor}</p>
                    )}
                  </div>

                  {/* Campo Indução */}
                  <div className="md:col-span-4">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Indução *
                    </span>
                    <div id="form-despesa-inducao" className="flex flex-row items-center gap-4 py-2">
                      <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors">
                        <input
                          type="radio"
                          name="inducao"
                          value="residual"
                          checked={formInducao === "residual"}
                          onChange={() => setFormInducao("residual")}
                          className="w-4.5 h-4.5 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                        />
                        <span className="capitalize">residual</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors">
                        <input
                          type="radio"
                          name="inducao"
                          value="backlog"
                          checked={formInducao === "backlog"}
                          onChange={() => setFormInducao("backlog")}
                          className="w-4.5 h-4.5 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                        />
                        <span className="capitalize">backlog</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 bg-slate-50/60 rounded-xl border border-slate-100">
                {/* Mês Início */}
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Início (AAAA-MM) *
                  </label>
                  <input
                    type="text"
                    maxLength={7}
                    value={formInicio}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "");
                      if (digits.length <= 4) {
                        setFormInicio(digits);
                      } else {
                        setFormInicio(`${digits.slice(0, 4)}-${digits.slice(4, 6)}`);
                      }
                    }}
                    placeholder="2026-01"
                    id="form-despesa-inicio"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                  />
                </div>

                {/* Mês Fim */}
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Fim (AAAA-MM) *
                  </label>
                  <input
                    type="text"
                    maxLength={7}
                    value={formFim}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "");
                      if (digits.length <= 4) {
                        setFormFim(digits);
                      } else {
                        setFormFim(`${digits.slice(0, 4)}-${digits.slice(4, 6)}`);
                      }
                    }}
                    placeholder="2026-12"
                    id="form-despesa-fim"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                  />
                </div>

                {/* Uso/Categoria */}
                <div className="md:col-span-6">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Categoria de Uso *
                  </label>
                  <select
                    value={formUso}
                    onChange={(e) => setFormUso(e.target.value as UsoOption)}
                    id="form-despesa-uso"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium uppercase"
                  >
                    {USO_OPTIONS.map((uso) => (
                      <option key={uso} value={uso}>
                        {uso}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Seção de Reajuste */}
              <div className="p-4 bg-slate-50/60 rounded-xl border border-slate-100 space-y-3">
                <p className="text-[11px] font-bold tracking-wider text-slate-700 uppercase flex items-center gap-1">
                  Reajuste de Valores
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Data Inicial Reajuste */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Data Inicial (AAAA-MM)
                    </label>
                    <input
                      type="text"
                      maxLength={7}
                      value={formReajusteDataInicial}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "");
                        if (digits.length <= 4) {
                          setFormReajusteDataInicial(digits);
                        } else {
                          setFormReajusteDataInicial(`${digits.slice(0, 4)}-${digits.slice(4, 6)}`);
                        }
                      }}
                      placeholder="Ex: 2027-01"
                      id="form-despesa-reajuste-data-inicial"
                      className="w-full max-w-[160px] px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                    />
                    {errors.ReajusteDataInicial && (
                      <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.ReajusteDataInicial}</p>
                    )}
                  </div>

                  {/* Frequência Reajuste */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Frequência (Meses)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formReajusteFrequencia}
                      onChange={(e) => setFormReajusteFrequencia(e.target.value)}
                      placeholder="Ex: 12"
                      id="form-despesa-reajuste-frequencia"
                      className="w-full max-w-[160px] px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                    />
                    {errors.ReajusteFrequencia && (
                      <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.ReajusteFrequencia}</p>
                    )}
                  </div>

                  {/* Taxa de Reajuste */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Taxa do Reajuste (%)
                    </label>
                    <input
                      type="text"
                      value={formReajusteTaxa}
                      onChange={(e) => setFormReajusteTaxa(e.target.value)}
                      placeholder="Ex: 5.5 ou 10"
                      id="form-despesa-reajuste-taxa"
                      className="w-full max-w-[160px] px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                    />
                    {errors.ReajusteTaxa && (
                      <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.ReajusteTaxa}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Campo Observação */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Observação
                </label>
                <input
                  type="text"
                  value={formObservacao}
                  onChange={(e) => setFormObservacao(e.target.value)}
                  placeholder="Informações adicionais..."
                  id="form-despesa-observacao"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium bg-white"
                />
              </div>

              {/* Caixa de texto com a combinação de cálculo */}
              <div className="space-y-1.5" id="form-despesa-combinacao-box">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Modelo de Cálculo de Desembolso
                </label>
                <div className="relative">
                  <textarea
                    readOnly
                    rows={
                      formReajusteDataInicial.trim() ||
                      formReajusteFrequencia.trim() ||
                      formReajusteTaxa.trim()
                        ? 3
                        : 2
                    }
                    value={getCombinacaoTexto()}
                    id="form-despesa-combinacao-texto"
                    className="w-full px-3 py-2.5 bg-indigo-50/50 border border-indigo-100/80 rounded-lg text-indigo-950 text-[11px] font-normal focus:outline-hidden cursor-default resize-none"
                  />
                </div>
              </div>

              {/* Submission Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsOpenForm(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  id="btn-despesa-submit"
                  disabled={!isFormChanged() || (formTipo === "H" && formAplicacao === "R" && formHoraRecorrenteTipo === "FAIXAS" && checkIntersection(formFaixas))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showNotification && (
        <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
          <div className="bg-slate-900/95 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700/80 backdrop-blur-xs transition-all animate-bounce">
            <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white text-xs font-bold">
              ✓
            </div>
            <span className="text-sm font-semibold tracking-wide">
              {notificationMessage}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
