import React, { useState, useMemo } from "react";
import { Cotacao, Despesa, MoedaOption, MOEDA_OPTIONS } from "../types";
import { Plus, Edit2, Trash2, Globe, X, AlertCircle, Save, Coins } from "lucide-react";

interface CotacoesViewProps {
  cotacoes: Cotacao[];
  despesas?: Despesa[];
  customMoedas?: string[];
  removedDefaultMoedas?: string[];
  onAddMoeda?: (code: string) => void;
  onRemoveMoeda?: (code: string) => void;
  onRemoveAno?: (ano: number) => void;
  onAddCotacao: (cotacao: Omit<Cotacao, 'id'>) => void;
  onUpdateCotacao: (id: string, cotacao: Omit<Cotacao, 'id'>) => void;
  onDeleteCotacao: (id: string) => void;
  onReorderCotacao?: (reordered: Cotacao[]) => void;
}

export default function CotacoesView({
  cotacoes,
  despesas = [],
  customMoedas = [],
  removedDefaultMoedas = [],
  onAddMoeda,
  onRemoveMoeda,
  onRemoveAno,
  onAddCotacao,
  onUpdateCotacao,
}: CotacoesViewProps) {
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [isOpenMoedaForm, setIsOpenMoedaForm] = useState(false);
  const [newMoedaCode, setNewMoedaCode] = useState("");
  const [newMoedaError, setNewMoedaError] = useState<string | null>(null);
  const [confirmRemoveMoeda, setConfirmRemoveMoeda] = useState<string | null>(null);
  const [confirmRemoveAno, setConfirmRemoveAno] = useState<number | null>(null);
  const [removeMoedaError, setRemoveMoedaError] = useState<string | null>(null);

  // Inline cell edit states
  const [editingCell, setEditingCell] = useState<{
    ano: number;
    moeda: MoedaOption;
    cotacaoId?: string;
  } | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [inlineError, setInlineError] = useState<string | null>(null);

  // Filter States
  const [filterMoeda, setFilterMoeda] = useState<string>("all");
  const [filterAno, setFilterAno] = useState<string>("all");

  const distinctYears = useMemo(() => {
    const years = cotacoes.map((c) => c.Ano);
    return Array.from(new Set(years)).sort((a, b) => a - b);
  }, [cotacoes]);

  const filteredCotacoes = useMemo(() => {
    return cotacoes.filter((item) => {
      const matchMoeda = filterMoeda === "all" || item.Moeda === filterMoeda;
      const matchAno = filterAno === "all" || item.Ano.toString() === filterAno;
      return matchMoeda && matchAno;
    });
  }, [cotacoes, filterMoeda, filterAno]);

  const allCurrencyOptions = useMemo(() => {
    const combined = MOEDA_OPTIONS.filter((m) => !removedDefaultMoedas.includes(m));
    customMoedas.forEach((m) => {
      if (!combined.includes(m)) combined.push(m);
    });
    cotacoes.forEach((c) => {
      if (!combined.includes(c.Moeda)) combined.push(c.Moeda);
    });
    return combined;
  }, [customMoedas, removedDefaultMoedas, cotacoes]);

  // Matrix rows (years in ascending order) and columns (currency symbols)
  const matrixYears = useMemo(() => {
    const years = filteredCotacoes.map((c) => c.Ano);
    if (years.length > 0) {
      return Array.from(new Set(years)).sort((a, b) => a - b);
    }
    if (filterMoeda !== "all" && customMoedas.includes(filterMoeda)) {
      const fallbackYears = cotacoes
        .filter((item) => filterAno === "all" || item.Ano.toString() === filterAno)
        .map((c) => c.Ano);
      return Array.from(new Set(fallbackYears)).sort((a, b) => a - b);
    }
    return [];
  }, [filteredCotacoes, filterMoeda, filterAno, customMoedas, cotacoes]);

  const matrixMoedas = useMemo(() => {
    if (filterMoeda !== "all") {
      const hasInFiltered = filteredCotacoes.some((c) => c.Moeda === filterMoeda);
      if (hasInFiltered || customMoedas.includes(filterMoeda)) {
        return [filterMoeda];
      }
      return [];
    }
    const present = new Set(filteredCotacoes.map((c) => c.Moeda));
    customMoedas.forEach((m) => {
      if (m !== "BRL") present.add(m);
    });
    const ordered = MOEDA_OPTIONS.filter((m) => present.has(m));
    const customOrdered = customMoedas.filter(
      (m) => present.has(m) && !MOEDA_OPTIONS.includes(m)
    );
    const extras = Array.from(present).filter(
      (m) => !MOEDA_OPTIONS.includes(m) && !customOrdered.includes(m)
    );
    return [...ordered, ...customOrdered, ...extras];
  }, [filteredCotacoes, filterMoeda, customMoedas]);

  const cotacaoMap = useMemo(() => {
    const map = new Map<string, Cotacao>();
    filteredCotacoes.forEach((c) => {
      map.set(`${c.Ano}-${c.Moeda}`, c);
    });
    return map;
  }, [filteredCotacoes]);

  const handleStartInlineEdit = (ano: number, moeda: MoedaOption, item?: Cotacao) => {
    setEditingCell({ ano, moeda, cotacaoId: item?.id });
    setEditingValue(item ? item.Taxa.toString() : "");
    setInlineError(null);
  };

  const parseRateInput = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    let normalized = trimmed;
    if (normalized.includes(",") && normalized.includes(".")) {
      normalized = normalized.replace(/\./g, "").replace(",", ".");
    } else if (normalized.includes(",")) {
      normalized = normalized.replace(",", ".");
    }
    const parsed = parseFloat(normalized);
    if (isNaN(parsed) || parsed <= 0) return null;
    return parsed;
  };

  const handleSaveInlineEdit = () => {
    if (!editingCell) return;
    const parsed = parseRateInput(editingValue);
    if (parsed === null) {
      setInlineError("Informe um valor positivo");
      return;
    }

    const payload = {
      Moeda: editingCell.moeda,
      Ano: editingCell.ano,
      Taxa: parsed,
    };

    if (editingCell.cotacaoId) {
      onUpdateCotacao(editingCell.cotacaoId, payload);
    } else {
      onAddCotacao(payload);
    }

    setEditingCell(null);
    setEditingValue("");
    setInlineError(null);
  };

  // Form State (modal for adding new currency/year)
  const [formMoeda, setFormMoeda] = useState<MoedaOption>("USD");
  const [formAno, setFormAno] = useState("");
  const [formTaxa, setFormTaxa] = useState("");
  const [initialFormMoeda, setInitialFormMoeda] = useState<MoedaOption>("USD");
  const [initialFormAno, setInitialFormAno] = useState("");
  const [initialFormTaxa, setInitialFormTaxa] = useState("");

  // Validation Error States
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const handleOpenNew = () => {
    const defaultOption = allCurrencyOptions.find((m) => m !== "BRL") || "USD";
    setFormMoeda(defaultOption);
    setFormAno("2026");
    setFormTaxa("5.00");
    setInitialFormMoeda(defaultOption);
    setInitialFormAno("2026");
    setInitialFormTaxa("5.00");
    setErrors({});
    setRemoveMoedaError(null);
    setIsOpenForm(true);
  };

  const handleOpenNewMoeda = () => {
    setNewMoedaCode("");
    setNewMoedaError(null);
    setRemoveMoedaError(null);
    setIsOpenMoedaForm(true);
  };

  const handleClickRemoveMoeda = (moeda: string) => {
    setRemoveMoedaError(null);
    const usedCount = despesas.filter((d) => d.Moeda === moeda).length;
    if (usedCount > 0) {
      setConfirmRemoveMoeda(null);
      setRemoveMoedaError(
        usedCount === 1
          ? `Operação não permitida: a moeda "${moeda}" não pode ser removida porque existe 1 despesa que a utiliza.`
          : `Operação não permitida: a moeda "${moeda}" não pode ser removida porque existem ${usedCount} despesas que a utilizam.`
      );
      return;
    }
    setConfirmRemoveMoeda(moeda);
  };

  const handleConfirmRemoveMoeda = (moeda: string) => {
    const usedCount = despesas.filter((d) => d.Moeda === moeda).length;
    if (usedCount > 0) {
      setConfirmRemoveMoeda(null);
      setRemoveMoedaError(
        usedCount === 1
          ? `Operação não permitida: a moeda "${moeda}" não pode ser removida porque existe 1 despesa que a utiliza.`
          : `Operação não permitida: a moeda "${moeda}" não pode ser removida porque existem ${usedCount} despesas que a utilizam.`
      );
      return;
    }
    if (onRemoveMoeda) {
      onRemoveMoeda(moeda);
    }
    if (filterMoeda === moeda) {
      setFilterMoeda("all");
    }
    setConfirmRemoveMoeda(null);
    setRemoveMoedaError(null);
  };

  const getDespesasInYearCount = (ano: number): number => {
    return despesas.filter((d) => {
      if (!d.Inicio) return false;
      const startYear = parseInt(d.Inicio.slice(0, 4), 10);
      const endYear = d.Fim ? parseInt(d.Fim.slice(0, 4), 10) : startYear;
      if (isNaN(startYear)) return false;
      return ano >= startYear && ano <= (isNaN(endYear) ? startYear : endYear);
    }).length;
  };

  const handleClickRemoveAno = (ano: number) => {
    setRemoveMoedaError(null);
    const usedCount = getDespesasInYearCount(ano);
    if (usedCount > 0) {
      setConfirmRemoveAno(null);
      setRemoveMoedaError(
        usedCount === 1
          ? `Operação não permitida: o ano ${ano} não pode ser removido porque existe 1 despesa registrada neste ano.`
          : `Operação não permitida: o ano ${ano} não pode ser removido porque existem ${usedCount} despesas registradas neste ano.`
      );
      return;
    }
    setConfirmRemoveAno(ano);
  };

  const handleConfirmRemoveAno = (ano: number) => {
    const usedCount = getDespesasInYearCount(ano);
    if (usedCount > 0) {
      setConfirmRemoveAno(null);
      setRemoveMoedaError(
        usedCount === 1
          ? `Operação não permitida: o ano ${ano} não pode ser removido porque existe 1 despesa registrada neste ano.`
          : `Operação não permitida: o ano ${ano} não pode ser removido porque existem ${usedCount} despesas registradas neste ano.`
      );
      return;
    }
    if (onRemoveAno) {
      onRemoveAno(ano);
    }
    if (filterAno === ano.toString()) {
      setFilterAno("all");
    }
    setConfirmRemoveAno(null);
    setRemoveMoedaError(null);
  };

  const handleSubmitNewMoeda = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newMoedaCode.trim().toUpperCase();
    if (!cleaned) {
      setNewMoedaError("Informe o código da moeda (Ex: CHF, CAD, JPY).");
      return;
    }
    if (cleaned === "BRL") {
      setNewMoedaError("BRL é a moeda base e não precisa ser cadastrada.");
      return;
    }
    if (allCurrencyOptions.some((m) => m.toUpperCase() === cleaned)) {
      setNewMoedaError(`A moeda "${cleaned}" já está cadastrada.`);
      return;
    }
    if (onAddMoeda) {
      onAddMoeda(cleaned);
    }
    setIsOpenMoedaForm(false);
    setNewMoedaCode("");
    setNewMoedaError(null);
  };

  const isFormChanged = (): boolean => {
    return (
      formMoeda !== initialFormMoeda ||
      formAno !== initialFormAno ||
      formTaxa !== initialFormTaxa
    );
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    // Validate Taxa
    const numTaxa = parseFloat(formTaxa);
    if (isNaN(numTaxa) || numTaxa <= 0) {
      newErrors.Taxa = "Taxa de câmbio deve ser um número decimal positivo";
    }

    // Validate Ano
    const anoNum = parseInt(formAno, 10);
    if (isNaN(anoNum) || anoNum < 1900 || anoNum > 2100) {
      newErrors.ano = "Selecione um ano válido (Ex: 2026)";
    } else {
      // Check if there is another cotacao with the same Moeda and Ano
      const hasOverlap = cotacoes.some((item) => {
        if (item.Moeda !== formMoeda) return false;
        return item.Ano === anoNum;
      });

      if (hasOverlap) {
        newErrors.ano = "Já existe uma cotação cadastrada para esta moeda e ano";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const dataPayload = {
      Moeda: formMoeda,
      Ano: parseInt(formAno, 10),
      Taxa: parseFloat(formTaxa),
    };

    onAddCotacao(dataPayload);
    setIsOpenForm(false);
  };

  return (
    <div className="w-fit max-w-full mx-auto bg-white rounded-xl border border-slate-200/80 shadow-xs p-6" id="cotacoes-container">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5 mb-5" id="cotacoes-header">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Globe className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold tracking-tight text-slate-800">Cotações de Câmbio</h2>
          </div>
          <p className="text-xs text-slate-500">
            Gerencie taxas de conversão de moedas estrangeiras
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenNewMoeda}
            id="btn-new-moeda"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors rounded-lg shadow-xs cursor-pointer"
          >
            <Coins className="w-4 h-4" />
            Nova Moeda
          </button>
          <button
            onClick={handleOpenNew}
            id="btn-new-cotacao"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors rounded-lg shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Adicionar Cotação
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      {(cotacoes.length > 0 || customMoedas.length > 0) && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-slate-50 border border-slate-150 p-4 rounded-xl mb-5" id="cotacoes-filters-bar">
          <div className="flex flex-wrap items-center gap-4">
            {/* Filter by Currency */}
            <div className="flex items-center gap-2">
              <label htmlFor="filter-moeda" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Moeda:
              </label>
              <select
                id="filter-moeda"
                value={filterMoeda}
                onChange={(e) => setFilterMoeda(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-255 rounded-lg text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors cursor-pointer text-slate-705"
              >
                <option value="all">Todas as Moedas</option>
                {allCurrencyOptions.filter((opt) => opt !== "BRL").map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter by Year */}
            <div className="flex items-center gap-2">
              <label htmlFor="filter-ano" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Ano:
              </label>
              <select
                id="filter-ano"
                value={filterAno}
                onChange={(e) => setFilterAno(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-255 rounded-lg text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors cursor-pointer text-slate-705"
              >
                <option value="all">Todos os Anos</option>
                {distinctYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Reset Filters */}
          {(filterMoeda !== "all" || filterAno !== "all") && (
            <button
              onClick={() => {
                setFilterMoeda("all");
                setFilterAno("all");
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-indigo-150 text-xs font-bold text-indigo-600 hover:text-white hover:bg-indigo-600 rounded-lg transition-all cursor-pointer sm:ml-auto"
            >
              <X className="w-3.5 h-3.5" />
              Limpar Filtros
            </button>
          )}
        </div>
      )}

      {/* Currency Removal Validation Error */}
      {removeMoedaError && (
        <div
          id="cotacoes-remove-moeda-error"
          className="flex items-center justify-between gap-3 p-3.5 mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{removeMoedaError}</span>
          </div>
          <button
            type="button"
            onClick={() => setRemoveMoedaError(null)}
            className="text-red-400 hover:text-red-700 p-1 rounded hover:bg-red-100/70 transition-colors cursor-pointer"
            title="Fechar mensagem"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Table */}
      {cotacoes.length === 0 && customMoedas.length === 0 ? (
        <div className="text-center py-12 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50" id="cotacoes-empty">
          <Globe className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-700">Nenhuma cotação cadastrada</h3>
          <p className="text-xs text-slate-500 mt-1">Crie as cotações de câmbio necessárias para converter moedas.</p>
        </div>
      ) : matrixMoedas.length === 0 || (filteredCotacoes.length === 0 && !(filterMoeda === "all" ? customMoedas.length > 0 : customMoedas.includes(filterMoeda))) ? (
        <div className="text-center py-16 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/20" id="cotacoes-filtered-empty">
          <Globe className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-slate-700">Nenhum resultado</h3>
          <p className="text-xs text-slate-500 mt-1">Nenhuma cotação corresponde aos filtros ativos.</p>
          <button
            onClick={() => {
              setFilterMoeda("all");
              setFilterAno("all");
            }}
            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-805 transition-colors cursor-pointer"
          >
            redefinir filtros
          </button>
        </div>
      ) : (
        <div className="w-fit max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-white/50 backdrop-blur-xs shadow-xs hover:shadow-xs transition-all duration-300" id="cotacoes-table-wrapper">
          <table className="w-auto text-sm text-left border-collapse" id="cotacoes-table">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <th className="px-4 py-3 border-r border-slate-200 sticky left-0 bg-slate-50 z-10 whitespace-nowrap">
                  Ano
                </th>
                {matrixMoedas.map((moeda) => (
                  <th
                    key={moeda}
                    className="px-4 py-3 text-right border-r last:border-r-0 border-slate-200 whitespace-nowrap"
                    id={`cotacoes-th-${moeda}`}
                  >
                    {confirmRemoveMoeda === moeda ? (
                      <div className="inline-flex items-center justify-end gap-1" id={`remove-moeda-confirm-${moeda}`}>
                        <span className="font-mono text-[11px] font-bold text-slate-700 mr-1">
                          {moeda}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleConfirmRemoveMoeda(moeda)}
                          id={`btn-remove-moeda-yes-${moeda}`}
                          title={`Confirmar remoção da moeda ${moeda}`}
                          className="px-2 py-0.5 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 rounded transition-colors cursor-pointer"
                        >
                          Sim
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveMoeda(null)}
                          id={`btn-remove-moeda-no-${moeda}`}
                          title="Cancelar"
                          className="px-2 py-0.5 text-[10px] font-medium text-slate-600 bg-white hover:bg-slate-100 rounded border border-slate-200 transition-colors cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-xs font-bold">
                          {moeda}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleClickRemoveMoeda(moeda)}
                          id={`btn-remove-moeda-${moeda}`}
                          title={`Remover moeda ${moeda}`}
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrixYears.length === 0 ? (
                <tr>
                  <td
                    colSpan={1 + matrixMoedas.length}
                    className="px-5 py-6 text-center text-xs text-slate-400"
                  >
                    Nenhum ano com cotação cadastrada. Clique em <strong className="text-slate-600">Adicionar Cotação</strong> para registrar um ano.
                  </td>
                </tr>
              ) : (
                matrixYears.map((ano) => (
                  <tr
                    key={ano}
                    className="hover:bg-slate-50/50 transition-colors"
                    id={`cotacao-row-${ano}`}
                  >
                    <td className="px-4 py-2.5 text-slate-700 font-mono text-xs font-bold border-r border-slate-200 sticky left-0 bg-white z-10 whitespace-nowrap">
                      {confirmRemoveAno === ano ? (
                        <div className="inline-flex items-center gap-1" id={`remove-ano-confirm-${ano}`}>
                          <span className="mr-1">{ano}</span>
                          <button
                            type="button"
                            onClick={() => handleConfirmRemoveAno(ano)}
                            id={`btn-remove-ano-yes-${ano}`}
                            title={`Confirmar remoção do ano ${ano}`}
                            className="px-2 py-0.5 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 rounded transition-colors cursor-pointer"
                          >
                            Sim
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveAno(null)}
                            id={`btn-remove-ano-no-${ano}`}
                            title="Cancelar"
                            className="px-2 py-0.5 text-[10px] font-medium text-slate-600 bg-white hover:bg-slate-100 rounded border border-slate-200 transition-colors cursor-pointer"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <span>{ano}</span>
                          <button
                            type="button"
                            onClick={() => handleClickRemoveAno(ano)}
                            id={`btn-remove-ano-${ano}`}
                            title={`Remover linha do ano ${ano}`}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                    {matrixMoedas.map((moeda) => {
                      const item = cotacaoMap.get(`${ano}-${moeda}`);
                      const isEditing =
                        editingCell?.ano === ano && editingCell?.moeda === moeda;

                      if (isEditing) {
                        return (
                          <td
                            key={`${ano}-${moeda}`}
                            className="px-3 py-1.5 text-right border-r last:border-r-0 border-slate-100 bg-indigo-50/40 whitespace-nowrap"
                            id={`cotacao-cell-${ano}-${moeda}`}
                          >
                            <div className="inline-flex flex-col items-end">
                              <input
                                type="text"
                                inputMode="decimal"
                                autoFocus
                                value={editingValue}
                                onChange={(e) => {
                                  setEditingValue(e.target.value);
                                  if (inlineError) setInlineError(null);
                                }}
                                onFocus={(e) => e.target.select()}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleSaveInlineEdit();
                                  } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    setEditingCell(null);
                                    setInlineError(null);
                                  }
                                }}
                                onBlur={() => {
                                  setEditingCell(null);
                                  setInlineError(null);
                                }}
                                placeholder="0,00"
                                id={`input-cotacao-${ano}-${moeda}`}
                                className={`w-24 px-2 py-1 text-right bg-white rounded-md font-mono text-xs font-bold focus:outline-hidden focus:ring-2 transition-all ${
                                  inlineError
                                    ? "border border-red-500 text-red-700 focus:ring-red-200"
                                    : "border border-indigo-400 text-slate-900 focus:ring-indigo-200"
                                }`}
                              />
                              {inlineError && (
                                <span className="text-[10px] text-red-600 font-medium mt-0.5">
                                  {inlineError}
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={`${ano}-${moeda}`}
                          className="group px-4 py-2.5 text-right font-mono font-medium text-slate-900 border-r last:border-r-0 border-slate-100 hover:bg-indigo-50/30 transition-colors whitespace-nowrap"
                          id={`cotacao-cell-${ano}-${moeda}`}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {item ? (
                              <span>
                                R$ {item.Taxa.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                              </span>
                            ) : (
                              <span className="text-slate-300 select-none">-</span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleStartInlineEdit(ano, moeda, item)}
                              id={`btn-edit-cotacao-${ano}-${moeda}`}
                              title={item ? `Editar cotação ${moeda} (${ano})` : `Adicionar cotação ${moeda} (${ano})`}
                              className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Autonomous Dialog Component */}
      {isOpenForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4" id="modal-cotacao">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden transform transition-all">
            {/* Modal Title */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
              <h3 className="text-base font-bold text-slate-800">
                Cadastrar Nova Cotação
              </h3>
              <button
                onClick={() => setIsOpenForm(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errors.ano && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 text-red-700 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errors.ano}</span>
                </div>
              )}

              {/* Moeda Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Moeda Estrangeira
                </label>
                <select
                  value={formMoeda}
                  onChange={(e) => setFormMoeda(e.target.value as MoedaOption)}
                  id="form-cotacao-moeda"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                >
                  {allCurrencyOptions.filter((opt) => opt !== "BRL").map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-400 mt-1">Cotação é o valor desta moeda em Real (BRL).</p>
              </div>

              {/* Ano Input */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Ano
                </label>
                <input
                  type="number"
                  min="1900"
                  max="2100"
                  step="1"
                  value={formAno}
                  onChange={(e) => setFormAno(e.target.value)}
                  id="form-cotacao-ano"
                  placeholder="Ex: 2026"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-bold"
                />
              </div>

              {/* Taxa Value */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Taxa de Câmbio (R$ por 1 {formMoeda})
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-slate-400 text-xs">R$</span>
                  </div>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={formTaxa}
                    onChange={(e) => setFormTaxa(e.target.value)}
                    id="form-cotacao-taxa"
                    placeholder="5.4500"
                    className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                  />
                </div>
                {errors.Taxa && (
                  <p className="text-red-500 text-xs mt-1">{errors.Taxa}</p>
                )}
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
                  id="btn-cotacao-submit"
                  disabled={!isFormChanged()}
                  title={isFormChanged() ? "Salvar cotação" : "Nenhuma alteração detectada"}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    isFormChanged()
                      ? "text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs cursor-pointer"
                      : "bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none"
                  }`}
                >
                  <Save className="w-4 h-4" />
                  Salvar Cotação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Currency Modal */}
      {isOpenMoedaForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4" id="modal-nova-moeda">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full border border-slate-200 overflow-hidden transform transition-all">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
              <h3 className="text-base font-bold text-slate-800">
                Cadastrar Nova Moeda
              </h3>
              <button
                type="button"
                onClick={() => setIsOpenMoedaForm(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitNewMoeda} className="p-6 space-y-4">
              {newMoedaError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 text-red-700 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{newMoedaError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="form-nova-moeda-codigo"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  Código / Símbolo da Moeda
                </label>
                <input
                  type="text"
                  autoFocus
                  maxLength={10}
                  value={newMoedaCode}
                  onChange={(e) => {
                    setNewMoedaCode(e.target.value.toUpperCase());
                    if (newMoedaError) setNewMoedaError(null);
                  }}
                  id="form-nova-moeda-codigo"
                  placeholder="Ex: CHF, CAD, JPY"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-bold uppercase"
                />
                <p className="text-xs text-slate-400 mt-1">
                  A nova moeda ficará disponível no filtro e como coluna na tabela de cotações.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsOpenMoedaForm(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  id="btn-nova-moeda-submit"
                  disabled={newMoedaCode.trim() === ""}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    newMoedaCode.trim() !== ""
                      ? "text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs cursor-pointer"
                      : "bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none"
                  }`}
                >
                  <Save className="w-4 h-4" />
                  Salvar Moeda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
