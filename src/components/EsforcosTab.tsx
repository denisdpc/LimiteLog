import React, { useState } from "react";
import { Esforco, validateDateRange } from "../types";
import { Plus, Edit2, Trash2, Calendar, ShieldCheck, X, AlertCircle, Save, GripVertical } from "lucide-react";

interface EsforcosTabProps {
  projetoId: string;
  esforcos: Esforco[];
  onAddEsforco: (esforco: Omit<Esforco, 'id'>) => void;
  onUpdateEsforco: (id: string, esforco: Omit<Esforco, 'id'>) => void;
  onDeleteEsforco: (id: string) => void;
  onReorderEsforco?: (reordered: Esforco[]) => void;
}

export default function EsforcosTab({
  projetoId,
  esforcos,
  onAddEsforco,
  onUpdateEsforco,
  onDeleteEsforco,
  onReorderEsforco,
}: EsforcosTabProps) {
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form states
  const [formValor, setFormValor] = useState("");
  const [formAno, setFormAno] = useState("");
  const [initialFormValor, setInitialFormValor] = useState("");
  const [initialFormAno, setInitialFormAno] = useState("");

  // Error state
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const filteredEsforcos = esforcos.filter(e => e.Projeto_ID === projetoId);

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

    const draggedItem = filteredEsforcos[draggedIndex];
    const targetItem = filteredEsforcos[targetIndex];

    if (!draggedItem || !targetItem || draggedItem.id === targetItem.id) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const fullList = [...esforcos];
    const fromIndex = fullList.findIndex((e) => e && e.id === draggedItem.id);
    const toIndex = fullList.findIndex((e) => e && e.id === targetItem.id);

    if (fromIndex !== -1 && toIndex !== -1) {
      const [removed] = fullList.splice(fromIndex, 1);
      const newTargetIndex = fullList.findIndex((e) => e && e.id === targetItem.id);
      if (newTargetIndex !== -1) {
        const insertIndex = draggedIndex < targetIndex ? newTargetIndex + 1 : newTargetIndex;
        fullList.splice(insertIndex, 0, removed);
      } else {
        fullList.splice(toIndex, 0, removed);
      }

      if (onReorderEsforco) {
        onReorderEsforco(fullList.filter(Boolean));
      }
    }

    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleOpenNew = () => {
    setEditingId(null);
    setFormValor("");
    setInitialFormValor("");
    
    // Suggest the next available year that is not yet registered for this project
    const registeredYears = new Set(filteredEsforcos.map(e => e.Ano));
    let suggestedYear = 2026;
    if (filteredEsforcos.length > 0) {
      const maxYear = Math.max(...filteredEsforcos.map(e => e.Ano || 0));
      suggestedYear = maxYear >= 2026 ? maxYear + 1 : 2026;
    }
    while (registeredYears.has(suggestedYear)) {
      suggestedYear++;
    }
    
    const suggestedYearStr = suggestedYear.toString();
    setFormAno(suggestedYearStr);
    setInitialFormAno(suggestedYearStr);
    setErrors({});
    setIsOpenForm(true);
  };

  const handleOpenEdit = (item: Esforco) => {
    setEditingId(item.id);
    const itemValorStr = (item.Valor ?? 0).toString();
    const itemAnoStr = (item.Ano ?? 2026).toString();
    setFormValor(itemValorStr);
    setInitialFormValor(itemValorStr);
    setFormAno(itemAnoStr);
    setInitialFormAno(itemAnoStr);
    setErrors({});
    setIsOpenForm(true);
  };

  // Determine if any form field was changed compared to the opened state
  const isFormChanged = (): boolean => {
    if (editingId) {
      return (
        formValor.trim() !== initialFormValor.trim() ||
        formAno.trim() !== initialFormAno.trim()
      );
    }
    // In creation mode, enabled if effort value was entered or year changed
    return formValor.trim() !== "" || formAno.trim() !== initialFormAno.trim();
  };

  const handleValidate = (): boolean => {
    const errs: { [key: string]: string } = {};

    const valorNum = parseInt(formValor, 10);
    if (isNaN(valorNum) || valorNum < 0) {
      errs.Valor = "Valor de Esforço deve ser um número inteiro igual ou superior a zero.";
    }

    const anoNum = parseInt(formAno, 10);
    if (isNaN(anoNum) || anoNum < 1900 || anoNum > 2100) {
      errs.Ano = "Selecione um ano válido entre 1900 e 2100 (Ex: 2026)";
    } else {
      // Check if duplicate year in existing efforts of this project (excluding the one being updated)
      const hasDuplicate = filteredEsforcos.some(item => {
        if (editingId && item.id === editingId) return false;
        return item.Ano === anoNum;
      });

      if (hasDuplicate) {
        errs.Ano = `O ano ${anoNum} já está cadastrado para este projeto. O campo ANO deve ser único.`;
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handleValidate()) return;

    const payload = {
      Projeto_ID: projetoId,
      Valor: parseInt(formValor, 10),
      Ano: parseInt(formAno, 10),
    };

    if (editingId) {
      onUpdateEsforco(editingId, payload);
    } else {
      onAddEsforco(payload);
    }

    setIsOpenForm(false);
  };

  return (
    <div className="space-y-4" id="esforco-tab-root">
      {/* Header and Quick Tools */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-150" id="esforco-tools">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Registro de Esforço Operacional</h3>
          <p className="text-xs text-slate-500">
            Estimativa de esforço aéreo por período
          </p>
        </div>
        <button
          onClick={handleOpenNew}
          id="btn-add-esforco"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-slate-850 rounded-lg shadow-xs cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Registrar Esforço
        </button>
      </div>

      {/* Main Table */}
      {filteredEsforcos.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-xl border border-dashed border-slate-200 bg-white" id="esforco-empty">
          <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
          <h4 className="text-sm font-semibold text-slate-700">Nenhum esforço atribuído</h4>
          <p className="text-xs text-slate-500 mt-1">Crie registros de esforço operacional para estimar as necessidades de engenharia.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs" id="esforco-table-holder">
          <table className="w-full text-sm text-left border-collapse" id="table-esforco">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                <th className="w-10"></th>
                <th className="px-5 py-3">ANO</th>
                <th className="px-5 py-3 text-right">ESFORÇO ANUAL</th>
                <th className="px-5 py-3 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredEsforcos.map((item, index) => (
                <tr
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`transition-all text-xs border-l-2 select-none ${
                    draggedIndex === index
                      ? "opacity-30 bg-slate-100 border-l-transparent"
                      : dragOverIndex === index
                      ? "bg-indigo-50 border-l-indigo-600 shadow-sm"
                      : "hover:bg-slate-50/40 border-l-transparent"
                  }`}
                  id={`esforco-row-${item.id}`}
                >
                  {/* Drag Handle cell */}
                  <td className="w-10 px-2 py-3.5 text-center text-slate-400 hover:text-indigo-600 cursor-grab active:cursor-grabbing">
                    <div className="inline-flex items-center justify-center cursor-grab active:cursor-grabbing p-1 hover:bg-slate-100 rounded transition-colors">
                      <GripVertical className="w-3.5 h-3.5 pointer-events-none" />
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-slate-800 flex items-center gap-2 font-bold">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {item.Ano}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-bold text-slate-900 text-sm">
                    {item.Valor.toLocaleString("pt-BR")}
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    {deleteConfirmId === item.id ? (
                      <div className="inline-flex items-center justify-center gap-1" id={`delete-confirm-esforco-${item.id}`}>
                        <button
                          onClick={() => {
                            onDeleteEsforco(item.id);
                            setDeleteConfirmId(null);
                          }}
                          id={`btn-delete-esforco-yes-${item.id}`}
                          title="Confirmar"
                          className="px-2 py-0.5 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 rounded transition-colors cursor-pointer"
                        >
                          Sim
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(null)}
                          id={`btn-delete-esforco-no-${item.id}`}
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
                          id={`btn-edit-esforco-${item.id}`}
                          title="Editar Esforço"
                          className="p-1 text-slate-500 hover:text-indigo-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(item.id)}
                          id={`btn-delete-esforco-${item.id}`}
                          title="Deletar Esforço"
                          className="p-1 text-slate-500 hover:text-red-600 rounded hover:bg-slate-100 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="bg-slate-50 px-5 py-2.5 border-t border-slate-100 text-[10px] text-slate-400 text-right">
            Soma de Esforço Operacional:{" "}
            <span className="font-mono font-bold text-slate-700">
              {filteredEsforcos.reduce((acc, curr) => acc + curr.Valor, 0).toLocaleString("pt-BR")}
            </span>{" "}
            unidades
          </div>
        </div>
      )}

      {/* Effort Modal Dialog Component */}
      {isOpenForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4" id="modal-form-esforco">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden transform transition-all">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
              <h3 className="text-base font-bold text-slate-800">
                {editingId ? "Editar Esforço Técnico" : "Registrar Esforço Técnico de Apoio"}
              </h3>
              <button
                onClick={() => setIsOpenForm(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errors.Ano && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 text-red-700 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errors.Ano}</span>
                </div>
              )}

              {/* Valor d'Esforço */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  ESFORÇO *
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formValor}
                  onChange={(e) => setFormValor(e.target.value)}
                  placeholder="Ex: 500, 2400"
                  id="form-esforco-valor"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-bold"
                />
                {errors.Valor && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.Valor}
                  </p>
                )}
              </div>

              {/* Ano */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    ANO * <span className="text-[10px] text-slate-400 font-normal lowercase">(deve ser único)</span>
                  </label>
                  {filteredEsforcos.length > 0 && (
                    <span className="text-[10px] text-slate-400">
                      Cadastrados: {filteredEsforcos.map(e => e.Ano).sort((a, b) => a - b).join(", ")}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  min="1900"
                  max="2100"
                  step="1"
                  value={formAno}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormAno(val);
                    const parsed = parseInt(val, 10);
                    if (!isNaN(parsed)) {
                      const isDup = filteredEsforcos.some(item => (editingId ? item.id !== editingId : true) && item.Ano === parsed);
                      if (isDup) {
                        setErrors(prev => ({ ...prev, Ano: `O ano ${parsed} já está cadastrado neste projeto.` }));
                      } else {
                        setErrors(prev => {
                          const { Ano, ...rest } = prev;
                          return rest;
                        });
                      }
                    }
                  }}
                  placeholder="Ex: 2026"
                  id="form-esforco-ano"
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-hidden text-sm transition-all font-mono font-bold ${
                    errors.Ano 
                      ? "border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-100 bg-red-50/20 text-red-900" 
                      : "border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-slate-800"
                  }`}
                />
                {errors.Ano && (
                  <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errors.Ano}
                  </p>
                )}
              </div>

              {/* Buttons */}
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
                  id="btn-esforco-submit"
                  disabled={!isFormChanged()}
                  title={isFormChanged() ? "Salvar esforço" : "Nenhuma alteração detectada"}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg shadow-xs transition-all ${
                    isFormChanged()
                      ? "text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                      : "text-slate-400 bg-slate-200 border border-slate-300 opacity-60 cursor-not-allowed shadow-none"
                  }`}
                >
                  <Save className="w-4 h-4" />
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
