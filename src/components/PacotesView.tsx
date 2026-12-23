import React, { useState, useMemo } from "react";
import { PacoteConfig } from "../types";
import {
  Package,
  Calendar,
  Plus,
  Save,
  Trash2,
  Copy,
  Check,
  Search,
  Filter,
  Layers,
  ArrowRight,
  AlertCircle,
  HelpCircle,
  Edit3,
  Sparkles,
  LayoutGrid,
  Table as TableIcon,
  RotateCcw
} from "lucide-react";

interface PacotesViewProps {
  pacotes: PacoteConfig[];
  onSavePacote: (ano: number, descA: string, descB: string, descC: string, descD: string) => void;
  onDeletePacote: (id: string, ano?: number) => void;
  onDuplicatePacote: (origemAno: number, destinoAno: number) => void;
}

export default function PacotesView({
  pacotes,
  onSavePacote,
  onDeletePacote,
  onDuplicatePacote,
}: PacotesViewProps) {
  // Sort pacotes by year ascending
  const sortedPacotes = useMemo(() => {
    return [...pacotes].sort((a, b) => a.Ano - b.Ano);
  }, [pacotes]);

  const availableYears = useMemo(() => {
    return sortedPacotes.map((p) => p.Ano);
  }, [sortedPacotes]);

  // Current selected year for the "Especificar por Ano" focus mode
  const currentYearDefault = availableYears.length > 0 ? availableYears[0] : new Date().getFullYear();
  const [selectedAno, setSelectedAno] = useState<number>(currentYearDefault);
  const [customAnoInput, setCustomAnoInput] = useState<string>("");

  // Mode: "especificar" (single year cards) or "geral" (multi-year comparative table)
  const [viewMode, setViewMode] = useState<"especificar" | "geral">("especificar");

  // Filter/Search state for table mode
  const [searchFilter, setSearchFilter] = useState<string>("");

  // In-app deletion confirmation states (replaces window.confirm for reliable iframe compatibility)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState<boolean>(false);
  const [tableDeleteConfirmId, setTableDeleteConfirmId] = useState<string | null>(null);

  // Notification state
  const [notification, setNotification] = useState<{ message: string; type: "success" | "info" | "error" } | null>(null);

  const showNotification = (message: string, type: "success" | "info" | "error" = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Find existing config for currently selected year
  const currentConfig = useMemo(() => {
    return pacotes.find((p) => p.Ano === selectedAno);
  }, [pacotes, selectedAno]);

  // Form states for the currently selected year
  const [descA, setDescA] = useState<string>(currentConfig?.descricaoA || "");
  const [descB, setDescB] = useState<string>(currentConfig?.descricaoB || "");
  const [descC, setDescC] = useState<string>(currentConfig?.descricaoC || "");
  const [descD, setDescD] = useState<string>(currentConfig?.descricaoD || "");

  // Update local form state when selected year changes or when pacotes list updates
  React.useEffect(() => {
    setIsConfirmingDelete(false);
    const config = pacotes.find((p) => p.Ano === selectedAno);
    if (config) {
      setDescA(config.descricaoA);
      setDescB(config.descricaoB);
      setDescC(config.descricaoC);
      setDescD(config.descricaoD);
    } else {
      setDescA("");
      setDescB("");
      setDescC("");
      setDescD("");
    }
  }, [selectedAno, pacotes]);

  // Execute deletion reliably without relying on window.confirm
  const handleExecuteDelete = (id: string, ano: number) => {
    onDeletePacote(id, ano);
    setIsConfirmingDelete(false);
    setTableDeleteConfirmId(null);

    // Clear local form states
    setDescA("");
    setDescB("");
    setDescC("");
    setDescD("");

    // Automatically switch to another available registered year if present
    const remainingYears = pacotes
      .filter((p) => p.id !== id && p.Ano !== ano)
      .map((p) => p.Ano)
      .sort((a, b) => a - b);

    if (remainingYears.length > 0) {
      setSelectedAno(remainingYears[0]);
    }

    showNotification(`Configurações dos pacotes para o ano ${ano} foram excluídas.`, "info");
  };

  // Handle saving the current year's packages
  const handleSaveCurrentYear = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedAno || isNaN(selectedAno) || selectedAno < 2000 || selectedAno > 2100) {
      showNotification("Por favor, informe um ano válido (entre 2000 e 2100).", "error");
      return;
    }

    onSavePacote(selectedAno, descA.trim(), descB.trim(), descC.trim(), descD.trim());
    showNotification(`Descrições dos Pacotes A, B, C e D para o ano ${selectedAno} salvas com sucesso!`, "success");
  };

  // Handle specifying a new or different year
  const handleApplyCustomAno = () => {
    const parsed = parseInt(customAnoInput, 10);
    if (isNaN(parsed) || parsed < 2000 || parsed > 2100) {
      showNotification("Informe um ano válido de 4 dígitos (ex: 2028).", "error");
      return;
    }
    setSelectedAno(parsed);
    setCustomAnoInput("");
    setViewMode("especificar");
    showNotification(`Ano ${parsed} selecionado para cadastro.`, "info");
  };

  // Modal or dialog for copying from another year
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [sourceYearForCopy, setSourceYearForCopy] = useState<number | "">(
    availableYears.length > 0 ? availableYears[0] : ""
  );

  const handleExecuteCopy = () => {
    if (!sourceYearForCopy || typeof sourceYearForCopy !== "number") {
      showNotification("Selecione um ano de origem.", "error");
      return;
    }
    const sourceConfig = pacotes.find((p) => p.Ano === sourceYearForCopy);
    if (!sourceConfig) {
      showNotification("Configuração de origem não encontrada.", "error");
      return;
    }

    setDescA(sourceConfig.descricaoA);
    setDescB(sourceConfig.descricaoB);
    setDescC(sourceConfig.descricaoC);
    setDescD(sourceConfig.descricaoD);
    setIsCopyModalOpen(false);
    showNotification(`Descrições do ano ${sourceYearForCopy} copiadas para o ano ${selectedAno}. Clique em Salvar para persistir.`, "info");
  };

  // Filtered list for table view
  const filteredPacotes = useMemo(() => {
    if (!searchFilter.trim()) return sortedPacotes;
    const q = searchFilter.toLowerCase();
    return sortedPacotes.filter(
      (p) =>
        p.Ano.toString().includes(q) ||
        p.descricaoA.toLowerCase().includes(q) ||
        p.descricaoB.toLowerCase().includes(q) ||
        p.descricaoC.toLowerCase().includes(q) ||
        p.descricaoD.toLowerCase().includes(q)
    );
  }, [sortedPacotes, searchFilter]);

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full pb-12" id="pacotes-view-container">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold animate-in fade-in slide-in-from-bottom-3 transition-all ${
            notification.type === "success"
              ? "bg-emerald-900 text-emerald-100 border-emerald-700"
              : notification.type === "error"
              ? "bg-rose-900 text-rose-100 border-rose-700"
              : "bg-slate-900 text-slate-100 border-slate-700"
          }`}
        >
          {notification.type === "success" ? (
            <Check className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-400" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Pacotes de Priorização</h2>
              <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Configuração Anual
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Cadastre e gerencie as descrições dos pacotes de prioridade (A, B, C e D) conforme o ano de interesse
            </p>
          </div>
        </div>

        {/* View Mode Toggle Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setViewMode("especificar")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                viewMode === "especificar"
                  ? "bg-white text-slate-900 shadow-xs font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
              title="Especificar e editar pacotes para um ano específico"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-indigo-500" />
              Especificar por Ano
            </button>
            <button
              onClick={() => setViewMode("geral")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                viewMode === "geral"
                  ? "bg-white text-slate-900 shadow-xs font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
              title="Visualizar matriz geral de todos os anos cadastrados"
            >
              <TableIcon className="w-3.5 h-3.5 text-indigo-500" />
              Visão Geral Plurianual ({sortedPacotes.length})
            </button>
          </div>
        </div>
      </div>

      {/* Mode 1: Especificar por Ano */}
      {viewMode === "especificar" && (
        <div className="flex flex-col gap-5">
          {/* Year Selector & Quick Navigation Bar */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-500" />
                Ano em Edição:
              </span>

              {/* Chips for existing registered years */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {availableYears.map((ano) => (
                  <button
                    key={ano}
                    onClick={() => setSelectedAno(ano)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                      selectedAno === ano
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {ano}
                  </button>
                ))}
              </div>
            </div>

            {/* Input to specify any custom year */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <input
                  type="number"
                  min={2000}
                  max={2100}
                  value={customAnoInput}
                  onChange={(e) => setCustomAnoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyCustomAno();
                    }
                  }}
                  placeholder="Novo ano"
                  className="w-36 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
              <button
                onClick={handleApplyCustomAno}
                id="btn-especificar-ano"
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar Ano
              </button>

              {availableYears.length > 0 && (
                <button
                  onClick={() => setIsCopyModalOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
                  title="Copiar descrições de outro ano cadastrado"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  Copiar de Outro Ano
                </button>
              )}
            </div>
          </div>

          {/* Form for Packages A, B, C, D */}
          <form onSubmit={handleSaveCurrentYear} className="flex flex-col gap-5">
            {/* Status indicator banner for the active year */}
            <div className="bg-slate-50/80 rounded-xl border border-slate-200/80 px-4 py-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span>
                  Cadastrando descrições dos pacotes para o exercício de{" "}
                  <strong className="text-indigo-600 font-bold text-sm">{selectedAno}</strong>:
                </span>
                {currentConfig ? (
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    Já cadastrado no sistema
                  </span>
                ) : (
                  <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    Novo exercício (não salvo)
                  </span>
                )}
              </div>

              {currentConfig && (
                isConfirmingDelete ? (
                  <div className="inline-flex items-center gap-2 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg animate-in fade-in">
                    <span className="text-xs font-semibold text-rose-800">
                      Excluir configurações de {selectedAno}?
                    </span>
                    <button
                      type="button"
                      id="btn-confirmar-exclusao-sim"
                      onClick={() => handleExecuteDelete(currentConfig.id, selectedAno)}
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded cursor-pointer transition-colors shadow-xs"
                    >
                      Sim, excluir
                    </button>
                    <button
                      type="button"
                      id="btn-confirmar-exclusao-cancelar"
                      onClick={() => setIsConfirmingDelete(false)}
                      className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-medium rounded cursor-pointer transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    id="btn-excluir-este-ano"
                    onClick={() => setIsConfirmingDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-semibold cursor-pointer border border-rose-200 transition-colors"
                    title={`Excluir configurações do ano ${selectedAno}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir este Ano
                  </button>
                )
              )}
            </div>

            {/* Grid of 4 Cards: Pacote A, B, C, D */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Pacote A - Blue */}
              <div className="bg-white rounded-xl border border-blue-200/80 shadow-xs p-5 flex flex-col gap-3 transition-shadow hover:shadow-sm">
                <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center font-bold text-blue-700 text-sm">
                      A
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">Pacote A</h3>
                  </div>
                  <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full font-semibold">
                    {descA.length} caracteres
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <textarea
                    id="pacote-desc-a"
                    aria-label={`Descrição do Pacote A para ${selectedAno}`}
                    rows={4}
                    value={descA}
                    onChange={(e) => setDescA(e.target.value)}
                    className="w-full p-3 text-xs text-slate-800 bg-blue-50/20 border border-blue-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all leading-relaxed"
                  />
                </div>
              </div>

              {/* Pacote B - Green */}
              <div className="bg-white rounded-xl border border-emerald-200/80 shadow-xs p-5 flex flex-col gap-3 transition-shadow hover:shadow-sm">
                <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center font-bold text-emerald-700 text-sm">
                      B
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">Pacote B</h3>
                  </div>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                    {descB.length} caracteres
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <textarea
                    id="pacote-desc-b"
                    aria-label={`Descrição do Pacote B para ${selectedAno}`}
                    rows={4}
                    value={descB}
                    onChange={(e) => setDescB(e.target.value)}
                    className="w-full p-3 text-xs text-slate-800 bg-emerald-50/20 border border-emerald-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 transition-all leading-relaxed"
                  />
                </div>
              </div>

              {/* Pacote C - Yellow (Amber) */}
              <div className="bg-white rounded-xl border border-amber-200/80 shadow-xs p-5 flex flex-col gap-3 transition-shadow hover:shadow-sm">
                <div className="flex items-center justify-between pb-2 border-b border-amber-100">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center font-bold text-amber-700 text-sm">
                      C
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">Pacote C</h3>
                  </div>
                  <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                    {descC.length} caracteres
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <textarea
                    id="pacote-desc-c"
                    aria-label={`Descrição do Pacote C para ${selectedAno}`}
                    rows={4}
                    value={descC}
                    onChange={(e) => setDescC(e.target.value)}
                    className="w-full p-3 text-xs text-slate-800 bg-amber-50/20 border border-amber-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 transition-all leading-relaxed"
                  />
                </div>
              </div>

              {/* Pacote D - Red (Rose) */}
              <div className="bg-white rounded-xl border border-rose-200/80 shadow-xs p-5 flex flex-col gap-3 transition-shadow hover:shadow-sm">
                <div className="flex items-center justify-between pb-2 border-b border-rose-100">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-rose-100 border border-rose-200 flex items-center justify-center font-bold text-rose-700 text-sm">
                      D
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">Pacote D</h3>
                  </div>
                  <span className="text-[10px] bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full font-semibold">
                    {descD.length} caracteres
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <textarea
                    id="pacote-desc-d"
                    aria-label={`Descrição do Pacote D para ${selectedAno}`}
                    rows={4}
                    value={descD}
                    onChange={(e) => setDescD(e.target.value)}
                    className="w-full p-3 text-xs text-slate-800 bg-rose-50/20 border border-rose-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400 transition-all leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Actions Bar */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-slate-400" />
                <span>As alterações são salvas para o ano <strong>{selectedAno}</strong> no armazenamento seguro do navegador.</span>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const config = pacotes.find((p) => p.Ano === selectedAno);
                    if (config) {
                      setDescA(config.descricaoA);
                      setDescB(config.descricaoB);
                      setDescC(config.descricaoC);
                      setDescD(config.descricaoD);
                      showNotification("Campos restaurados aos valores salvos.", "info");
                    } else {
                      setDescA("");
                      setDescB("");
                      setDescC("");
                      setDescD("");
                      showNotification("Campos limpos.", "info");
                    }
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                  Descartar Alterações
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  Salvar Pacotes de {selectedAno}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Mode 2: Visão Geral Plurianual (Tabela Comparativa) */}
      {viewMode === "geral" && (
        <div className="flex flex-col gap-5">
          {/* Filter Bar */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Pesquisar por ano ou texto descritivo..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
              {searchFilter && (
                <button
                  onClick={() => setSearchFilter("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] bg-slate-200 hover:bg-slate-300 text-slate-700 px-1.5 py-0.5 rounded font-semibold cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            <button
              onClick={() => {
                const nextYear = availableYears.length > 0 ? Math.max(...availableYears) + 1 : new Date().getFullYear();
                setSelectedAno(nextYear);
                setViewMode("especificar");
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Cadastrar Novo Ano
            </button>
          </div>

          {/* Plurianual Table */}
          {filteredPacotes.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-12 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                <Package className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800">Nenhum pacote encontrado</h4>
              <p className="text-xs text-slate-500 max-w-sm">
                {searchFilter
                  ? "Não há pacotes que correspondam ao filtro de busca informado."
                  : "Nenhum ano foi configurado ainda. Clique em 'Cadastrar Novo Ano' para iniciar o registro."}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-xs text-left">
                  <thead className="bg-slate-50 font-bold text-slate-700 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3.5 w-24">Ano</th>
                      <th className="px-4 py-3.5 w-1/4">
                        <span className="inline-flex items-center gap-1.5 text-blue-700">
                          <span className="w-2 h-2 rounded-full bg-blue-500" />
                          Pacote A
                        </span>
                      </th>
                      <th className="px-4 py-3.5 w-1/4">
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          Pacote B
                        </span>
                      </th>
                      <th className="px-4 py-3.5 w-1/4">
                        <span className="inline-flex items-center gap-1.5 text-amber-700">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          Pacote C
                        </span>
                      </th>
                      <th className="px-4 py-3.5 w-1/4">
                        <span className="inline-flex items-center gap-1.5 text-rose-700">
                          <span className="w-2 h-2 rounded-full bg-rose-500" />
                          Pacote D
                        </span>
                      </th>
                      <th className="px-4 py-3.5 text-right w-24">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {filteredPacotes.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/75 transition-colors group">
                        <td className="px-4 py-4 align-top">
                          <span className="inline-block px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold rounded-lg font-mono text-xs">
                            {item.Ano}
                          </span>
                        </td>
                        <td className="px-4 py-4 align-top leading-relaxed text-slate-700">
                          {item.descricaoA ? (
                            <p className="text-xs line-clamp-3 group-hover:line-clamp-none transition-all">
                              {item.descricaoA}
                            </p>
                          ) : (
                            <span className="text-slate-350 italic text-[11px]">Sem descrição cadastrada</span>
                          )}
                        </td>
                        <td className="px-4 py-4 align-top leading-relaxed text-slate-700">
                          {item.descricaoB ? (
                            <p className="text-xs line-clamp-3 group-hover:line-clamp-none transition-all">
                              {item.descricaoB}
                            </p>
                          ) : (
                            <span className="text-slate-350 italic text-[11px]">Sem descrição cadastrada</span>
                          )}
                        </td>
                        <td className="px-4 py-4 align-top leading-relaxed text-slate-700">
                          {item.descricaoC ? (
                            <p className="text-xs line-clamp-3 group-hover:line-clamp-none transition-all">
                              {item.descricaoC}
                            </p>
                          ) : (
                            <span className="text-slate-350 italic text-[11px]">Sem descrição cadastrada</span>
                          )}
                        </td>
                        <td className="px-4 py-4 align-top leading-relaxed text-slate-700">
                          {item.descricaoD ? (
                            <p className="text-xs line-clamp-3 group-hover:line-clamp-none transition-all">
                              {item.descricaoD}
                            </p>
                          ) : (
                            <span className="text-slate-350 italic text-[11px]">Sem descrição cadastrada</span>
                          )}
                        </td>
                        <td className="px-4 py-4 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedAno(item.Ano);
                                setViewMode("especificar");
                              }}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer"
                              title={`Editar descrições do ano ${item.Ano}`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {tableDeleteConfirmId === item.id ? (
                              <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2 py-1 rounded-md animate-in fade-in">
                                <span className="text-[11px] font-bold text-rose-700">Excluir {item.Ano}?</span>
                                <button
                                  type="button"
                                  onClick={() => handleExecuteDelete(item.id, item.Ano)}
                                  className="px-2 py-0.5 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer transition-colors shadow-xs"
                                >
                                  Sim
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTableDeleteConfirmId(null)}
                                  className="px-2 py-0.5 text-[11px] font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 rounded cursor-pointer transition-colors"
                                >
                                  Não
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setTableDeleteConfirmId(item.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                title={`Excluir ano ${item.Ano}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Copy From Another Year Modal */}
      {isCopyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <Copy className="w-4 h-4 text-indigo-600" />
                <span>Copiar Descrições de Outro Ano</span>
              </div>
              <button
                onClick={() => setIsCopyModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Copie o texto dos pacotes A, B, C e D de um ano existente para preencher o ano atual (<strong>{selectedAno}</strong>). Você poderá editar antes de salvar.
            </p>

            <div className="flex flex-col gap-2">
              <label htmlFor="source-year-select" className="text-xs font-semibold text-slate-700">
                Selecione o ano de origem:
              </label>
              <select
                id="source-year-select"
                value={sourceYearForCopy}
                onChange={(e) => setSourceYearForCopy(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                {availableYears.map((ano) => (
                  <option key={ano} value={ano}>
                    Ano {ano} {ano === selectedAno ? "(ano atual)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCopyModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleExecuteCopy}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
              >
                <Check className="w-3.5 h-3.5" />
                Copiar para {selectedAno}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
