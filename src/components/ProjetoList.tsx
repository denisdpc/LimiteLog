import React, { useState } from "react";
import { Projeto, ParqueOption, PARQUE_OPTIONS } from "../types";
import { Search, Plus, SlidersHorizontal, ChevronRight, X, AlertCircle, Save, FolderOpen, GripVertical, LayoutDashboard, Menu, Minus } from "lucide-react";
import { getParqueStyles } from "../utils/parqueColors";

interface ProjetoListProps {
  projetos: Projeto[];
  selectedProjetoId: string | null;
  onSelectProjeto: (id: string) => void;
  onAddProjeto: (projeto: Omit<Projeto, 'id'>) => void;
  onReorderProjetos: (projetos: Projeto[]) => void;
  isSidebarCollapsed: boolean;
  onToggleCollapse: () => void;
  onAdjustWidth?: (delta: number) => void;
}

export default function ProjetoList({
  projetos,
  selectedProjetoId,
  onSelectProjeto,
  onAddProjeto,
  onReorderProjetos,
  isSidebarCollapsed,
  onToggleCollapse,
  onAdjustWidth,
}: ProjetoListProps) {
  // Search and Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [filterParque, setFilterParque] = useState<string>("TODOS");

  // Drag and Drop State
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [dragOverPosition, setDragOverPosition] = useState<"above" | "below" | null>(null);

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (draggedId === targetId) {
      setDragOverId(null);
      setDragOverPosition(null);
      return;
    }

    const targetElement = e.currentTarget as HTMLElement;
    const rect = targetElement.getBoundingClientRect();
    const relativeY = e.clientY - rect.top;
    const isAbove = relativeY < rect.height / 2;

    setDragOverId(targetId);
    setDragOverPosition(isAbove ? "above" : "below");
  };

  const handleDragLeave = () => {
    setDragOverId(null);
    setDragOverPosition(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
    setDragOverPosition(null);
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) {
      handleDragEnd();
      return;
    }

    const dragIndex = projetos.findIndex((p) => p.id === draggedId);
    const targetIndex = projetos.findIndex((p) => p.id === targetId);

    if (dragIndex === -1 || targetIndex === -1) {
      handleDragEnd();
      return;
    }

    const updated = [...projetos];
    const [draggedItem] = updated.splice(dragIndex, 1);

    let newIndex = updated.findIndex((p) => p.id === targetId);
    if (dragOverPosition === "below") {
      newIndex += 1;
    }

    updated.splice(newIndex, 0, draggedItem);
    onReorderProjetos(updated);

    handleDragEnd();
  };

  // New Project Form State
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [sigla, setSigla] = useState("");
  const [parque, setParque] = useState<ParqueOption>("PAMA-SP");
  const [siloms, setSiloms] = useState("");
  const [eatc, setEatc] = useState<number | string>(0);
  const [nomenclatura, setNomenclatura] = useState("");
  const [gerenteDirmab, setGerenteDirmab] = useState("");
  const [coordenadorParque, setCoordenadorParque] = useState("");
  const [gerenteCopac, setGerenteCopac] = useState("");
  const [motor, setMotor] = useState("");

  // Error States
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Reset fields on open
  const handleOpenModal = () => {
    setSigla("");
    setParque("PAMA-SP");
    setSiloms("");
    setEatc(0);
    setNomenclatura("");
    setGerenteDirmab("");
    setCoordenadorParque("");
    setGerenteCopac("");
    setMotor("");
    setErrors({});
    setIsNewModalOpen(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    if (!sigla.trim()) newErrors.sigla = "A sigla do projeto é obrigatória.";
    if (!siloms.trim()) newErrors.siloms = "O número SILOMS é obrigatório.";
    if (!nomenclatura.trim()) newErrors.nomenclatura = "A nomenclatura/descrição é obrigatória.";

    const parsedEatc = Math.max(0, Math.floor(Number(eatc) || 0));
    if (eatc !== "" && (isNaN(Number(eatc)) || Number(eatc) < 0)) {
      newErrors.eatc = "O valor de EATC deve ser maior ou igual a 0.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onAddProjeto({
      Sigla: sigla.trim(),
      Parque: parque,
      SILOMS: siloms.trim(),
      EATC: parsedEatc,
      Nomenclatura: nomenclatura.trim(),
      GerenteDirmab: gerenteDirmab.trim(),
      CoordenadorParque: coordenadorParque.trim(),
      GerenteCopac: gerenteCopac.trim(),
      Motor: motor.trim()
    });

    setIsNewModalOpen(false);
  };

  // Filter projects based on search query and selected parque
  const filteredProjetos = projetos.filter(p => {
    const matchesSearch =
      p.Sigla.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.SILOMS.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.Nomenclatura.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesParque = filterParque === "TODOS" || p.Parque === filterParque;

    return matchesSearch && matchesParque;
  });

  if (isSidebarCollapsed) {
    return (
      <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden items-center py-4 space-y-4 min-h-[300px]" id="projeto-list-panel-collapsed">
        {/* Hamburger Button to Expand */}
        <button
          onClick={onToggleCollapse}
          id="btn-sidebar-expand"
          title="Expandir Sidebar"
          className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="w-8 h-[1px] bg-slate-200" />

        {/* Compact PAINEL Item */}
        <button
          onClick={() => onSelectProjeto("painel")}
          id="btn-painel-item-collapsed"
          title="PAINEL: Métricas Consolidadas"
          className={`p-3 rounded-xl transition-all cursor-pointer ${
            selectedProjetoId === "painel" || selectedProjetoId === null
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
        </button>

        <div className="w-8 h-[1px] bg-slate-200" />

        {/* Compact Projects List */}
        <div className="flex-1 overflow-y-auto w-full px-2 space-y-2 flex flex-col items-center" id="project-items-collapsed-scroller">
          {filteredProjetos.map((proj) => {
            const isSelected = proj.id === selectedProjetoId;
            return (
              <button
                key={proj.id}
                onClick={() => onSelectProjeto(proj.id)}
                id={`project-card-collapsed-${proj.id}`}
                title={`${proj.Sigla} - ${proj.Nomenclatura}`}
                className={`w-10 h-10 rounded-xl font-bold flex items-center justify-center text-[10px] uppercase font-mono tracking-tighter transition-all cursor-pointer border ${
                  isSelected
                    ? "bg-indigo-600 text-white border-indigo-700 shadow-xs scale-105"
                    : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                {proj.Sigla.slice(0, 4)}
              </button>
            );
          })}
        </div>

        <div className="w-8 h-[1px] bg-slate-200" />

        {/* Add Project Button */}
        <button
          onClick={handleOpenModal}
          id="btn-new-project-collapsed"
          title="Novo Projeto"
          className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition-all cursor-pointer shadow-3xs"
        >
          <Plus className="w-5 h-5" />
        </button>

        {/* Render Create Modal if open */}
        {isNewModalOpen && (
          <div className="fixed inset-0 z-55 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4" id="modal-nuevo-projeto-collapsed">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden transform transition-all text-left">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
                <h3 className="text-base font-bold text-slate-800">
                  Criar Novo Projeto Aeronáutico
                </h3>
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleCreate} className="p-6 space-y-4">
                {/* Sigla */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 mt-0 text-left">
                    Sigla do Projeto *
                  </label>
                  <input
                    type="text"
                    value={sigla}
                    onChange={(e) => setSigla(e.target.value)}
                    placeholder="Ex: F-5M, A-29, C-130"
                    id="form-project-sigla-collapsed"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-semibold uppercase"
                  />
                  {errors.sigla && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {errors.sigla}
                    </p>
                  )}
                </div>

                {/* Parque Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 mt-0 text-left">
                      Parque Mantenedor *
                    </label>
                    <select
                      value={parque}
                      onChange={(e) => setParque(e.target.value as ParqueOption)}
                      id="form-project-parque-collapsed"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                    >
                      {PARQUE_OPTIONS.map((pq) => (
                        <option key={pq} value={pq}>
                          {pq}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 mt-0 text-left">
                      Motor
                    </label>
                    <input
                      type="text"
                      value={motor}
                      onChange={(e) => setMotor(e.target.value)}
                      placeholder="Motor"
                      id="form-project-motor-collapsed"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                    />
                  </div>
                </div>

                {/* SILOMS */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 mt-0 text-left">
                    ID SILOMS *
                  </label>
                  <input
                    type="text"
                    value={siloms}
                    onChange={(e) => setSiloms(e.target.value)}
                    placeholder="Ex: F9, HT, C8, C4, T2, T9"
                    id="form-project-siloms-collapsed"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                  />
                  {errors.siloms && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {errors.siloms}
                    </p>
                  )}
                </div>

                {/* Nomenclatura */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 mt-0 text-left">
                    Nomenclatura / Descrição Completa *
                  </label>
                  <textarea
                    value={nomenclatura}
                    onChange={(e) => setNomenclatura(e.target.value)}
                    rows={3}
                    placeholder="Descreva a finalidade e designação completa..."
                    id="form-project-nomenclatura-collapsed"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all leading-relaxed"
                  />
                  {errors.nomenclatura && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {errors.nomenclatura}
                    </p>
                  )}
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsNewModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    id="btn-project-submit-collapsed"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    Salvar Projeto
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden" id="projeto-list-panel">
      {/* Header and Add Button */}
      <div className="py-2.5 px-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70" id="projeto-list-header">
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleCollapse}
            id="btn-sidebar-collapse"
            title="Recolher Sidebar"
            className="p-1.5 text-slate-550 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all cursor-pointer mr-1"
          >
            <Menu className="w-4.5 h-4.5" />
          </button>
          <FolderOpen className="w-5 h-5 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-800 tracking-tight">Projetos</h2>
          <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-mono font-medium mr-1">
            {projetos.length}
          </span>
        </div>
        <button
          onClick={handleOpenModal}
          id="btn-new-project"
          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 bg-indigo-600 hover:bg-slate-800 text-white rounded-lg transition-colors shadow-2xs hover:shadow-xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          adicionar
        </button>
      </div>

      {/* Search and Filters */}
      <div className="p-3 border-b border-slate-150 bg-white space-y-3" id="filters-container">
        {/* Search Input */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="w-4 h-4 text-slate-400" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            id="input-search-project"
            placeholder="Sigla, SILOMS, Nomenclatura"
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-hidden focus:border-indigo-500 transition-all focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {/* Parque quick filter */}
        <div className="flex items-center gap-2" id="parque-filter-subcontainer">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            value={filterParque}
            onChange={(e) => setFilterParque(e.target.value)}
            id="select-filter-parque"
            className="w-full text-xs bg-transparent border-none text-slate-600 focus:outline-hidden cursor-pointer py-1 pr-8 font-medium hover:text-slate-900"
          >
            <option value="TODOS">Filtrar por Parque (Todos)</option>
            {PARQUE_OPTIONS.map((pq) => (
              <option key={pq} value={pq}>
                {pq}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Projects List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 bg-slate-50/30" id="project-items-scroller">
        {/* Fixed PAINEL Item */}
        <button
          onClick={() => onSelectProjeto("painel")}
          id="btn-painel-item"
          className={`w-full text-left p-4 transition-all flex items-center gap-3 border-b border-slate-100 select-none cursor-pointer ${
            selectedProjetoId === "painel" || selectedProjetoId === null
              ? "bg-indigo-50/80 hover:bg-indigo-50 border-l-4 border-indigo-600"
              : "bg-white hover:bg-slate-50 border-l-4 border-transparent"
          }`}
        >
          <div className="p-2 rounded-lg bg-indigo-100 text-indigo-700 shrink-0">
            <LayoutDashboard className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-extrabold text-slate-900 text-xs tracking-tight uppercase">
              PAINEL
            </h3>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              Métricas Consolidadas e Visão Geral de Custos
            </p>
          </div>
          <ChevronRight className={`w-3.5 h-3.5 transition-transform shrink-0 ${
            selectedProjetoId === "painel" || selectedProjetoId === null ? "text-indigo-600 translate-x-0.5" : "text-slate-300"
          }`} />
        </button>

        {filteredProjetos.length === 0 ? (
          <div className="text-center py-12 px-4" id="project-items-empty">
            <Search className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
            <h4 className="text-xs font-semibold text-slate-700">Nenhum projeto encontrado</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Tente mudar os filtros ou adicione um novo.</p>
          </div>
        ) : (
          filteredProjetos.map((proj) => {
            const isSelected = proj.id === selectedProjetoId;
            const isDragged = proj.id === draggedId;
            const isOver = proj.id === dragOverId;

            let dragClasses = "cursor-grab active:cursor-grabbing ";
            if (isDragged) {
              dragClasses += " opacity-35 bg-slate-100/80 border-dashed border-slate-300 scale-98 transition-all ";
            } else if (isOver) {
              if (dragOverPosition === "above") {
                dragClasses += " shadow-[inset_0_3px_0_0_#4f46e5,0_-3px_0_0_#4f46e5] bg-slate-50/80 ";
              } else if (dragOverPosition === "below") {
                dragClasses += " shadow-[inset_0_-3px_0_0_#4f46e5,0_3px_0_0_#4f46e5] bg-slate-50/80 ";
              }
            }

            return (
              <button
                key={proj.id}
                draggable={true}
                onDragStart={(e) => handleDragStart(e, proj.id)}
                onDragOver={(e) => handleDragOver(e, proj.id)}
                onDragLeave={handleDragLeave}
                onDragEnd={handleDragEnd}
                onDrop={(e) => handleDrop(e, proj.id)}
                onClick={() => onSelectProjeto(proj.id)}
                id={`project-card-${proj.id}`}
                className={`w-full text-left py-2.5 px-4 transition-all flex items-start gap-2.5 relative ${dragClasses} ${
                  isSelected
                    ? "bg-indigo-50/80 hover:bg-indigo-50 border-l-4 border-indigo-600"
                    : "hover:bg-slate-50 border-l-4 border-transparent"
                }`}
              >
                {/* Left Grip Handle */}
                <div className="text-slate-300 hover:text-indigo-600 transition-colors self-stretch flex items-center justify-center -ml-1 pr-1 select-none">
                  <GripVertical className="w-3.5 h-3.5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1 gap-1.5">
                    <span className="font-bold text-slate-900 text-sm tracking-tight truncate">
                      {proj.Sigla}
                    </span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold border rounded-full font-mono select-none transition-colors ${getParqueStyles(proj.Parque)}`}>
                      {proj.Parque}
                    </span>
                  </div>
                </div>

                <ChevronRight className={`w-4 h-4 mt-1 transition-transform shrink-0 ${
                  isSelected ? "text-indigo-600 translate-x-0.5" : "text-slate-300"
                }`} />
              </button>
            );
          })
        )}
      </div>

      {/* Create New Project Modal Form */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4" id="modal-nuevo-projeto">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden transform transition-all">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
              <h3 className="text-base font-bold text-slate-800">
                Criar Novo Projeto Aeronáutico
              </h3>
              <button
                onClick={() => setIsNewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {/* Sigla */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Sigla do Projeto *
                </label>
                <input
                  type="text"
                  value={sigla}
                  onChange={(e) => setSigla(e.target.value)}
                  placeholder="Ex: F-5M, A-29, C-130"
                  id="form-project-sigla"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-semibold uppercase"
                />
                {errors.sigla && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.sigla}
                  </p>
                )}
              </div>

              {/* Parque Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Parque Mantenedor *
                  </label>
                  <select
                    value={parque}
                    onChange={(e) => setParque(e.target.value as ParqueOption)}
                    id="form-project-parque"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                  >
                    {PARQUE_OPTIONS.map((pq) => (
                      <option key={pq} value={pq}>
                        {pq}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-400 mt-1">Órgão tecnológico militar responsável pela aeronave.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Motor
                  </label>
                  <input
                    type="text"
                    value={motor}
                    onChange={(e) => setMotor(e.target.value)}
                    placeholder="Motor"
                    id="form-project-motor"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                  />
                </div>
              </div>

              {/* SILOMS and EATC */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 sm:min-h-[32px] sm:flex sm:items-end">
                    ID SILOMS *
                  </label>
                  <input
                    type="text"
                    value={siloms}
                    onChange={(e) => setSiloms(e.target.value)}
                    placeholder="Ex: F9, HT, C8, C4, T2, T9"
                    id="form-project-siloms"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
                  />
                  {errors.siloms && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {errors.siloms}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 sm:min-h-[32px] sm:flex sm:items-end" htmlFor="form-project-eatc">
                    Esforço Anual Típico por Célula (EATC)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={eatc}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "") {
                        setEatc("");
                      } else {
                        const parsed = parseInt(val, 10);
                        setEatc(isNaN(parsed) ? 0 : Math.max(0, parsed));
                      }
                    }}
                    onBlur={() => {
                      if (eatc === "" || isNaN(Number(eatc))) {
                        setEatc(0);
                      } else {
                        setEatc(Math.max(0, Math.floor(Number(eatc))));
                      }
                    }}
                    id="form-project-eatc"
                    placeholder="0"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-medium"
                  />
                  {errors.eatc && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {errors.eatc}
                    </p>
                  )}
                </div>
              </div>

              {/* Nomenclatura */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Nomenclatura / Descrição Completa *
                </label>
                <textarea
                  value={nomenclatura}
                  onChange={(e) => setNomenclatura(e.target.value)}
                  rows={3}
                  placeholder="Descreva a finalidade e designação completa do projeto militar..."
                  id="form-project-nomenclatura"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all leading-relaxed"
                />
                {errors.nomenclatura && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.nomenclatura}
                  </p>
                )}
              </div>

              {/* Responsaveis */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Responsáveis pelo Projeto
                </h4>
                
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Gerente <span className="block text-slate-400 mt-0.5">DIRMAB</span>
                  </label>
                  <input
                    type="text"
                    value={gerenteDirmab}
                    onChange={(e) => setGerenteDirmab(e.target.value)}
                    placeholder="Nome do Gerente DIRMAB"
                    id="form-project-gerente-dirmab"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Coordenador <span className="block text-slate-400 mt-0.5">PARQUE CENTRAL</span>
                  </label>
                  <input
                    type="text"
                    value={coordenadorParque}
                    onChange={(e) => setCoordenadorParque(e.target.value)}
                    placeholder="Nome do Coordenador"
                    id="form-project-coordenador-parque"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Gerente <span className="block text-slate-400 mt-0.5">COPAC</span>
                  </label>
                  <input
                    type="text"
                    value={gerenteCopac}
                    onChange={(e) => setGerenteCopac(e.target.value)}
                    placeholder="Nome do Gerente COPAC"
                    id="form-project-gerente-copac"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  id="btn-project-submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Salvar Projeto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
