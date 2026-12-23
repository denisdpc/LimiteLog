import React, { useState } from "react";
import { Distribuicao, validateDateRange } from "../types";
import { Plus, Edit2, Trash2, Calendar, ShieldCheck, X, AlertCircle, Save } from "lucide-react";

interface DistribuicoesTabProps {
  projetoId: string;
  distribuicoes: Distribuicao[];
  onAddDistribuicao: (distribuicao: Omit<Distribuicao, 'id'>) => void;
  onUpdateDistribuicao: (id: string, distribuicao: Omit<Distribuicao, 'id'>) => void;
  onDeleteDistribuicao: (id: string) => void;
}

export default function DistribuicoesTab({
  projetoId,
  distribuicoes,
  onAddDistribuicao,
  onUpdateDistribuicao,
  onDeleteDistribuicao,
}: DistribuicoesTabProps) {
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form states
  const [formValor, setFormValor] = useState("");
  const [formInicio, setFormInicio] = useState("");
  const [formFim, setFormFim] = useState("");
  const [initialFormValor, setInitialFormValor] = useState("");
  const [initialFormInicio, setInitialFormInicio] = useState("");
  const [initialFormFim, setInitialFormFim] = useState("");

  // Error state
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const filteredDistribuicoes = distribuicoes
    .filter(d => d.Projeto_ID === projetoId)
    .sort((a, b) => (a.Inicio || "").localeCompare(b.Inicio || "") || (a.Fim || "").localeCompare(b.Fim || ""));

  const handleOpenNew = () => {
    setEditingId(null);
    setFormValor("");
    setFormInicio("");
    setFormFim("");
    setInitialFormValor("");
    setInitialFormInicio("");
    setInitialFormFim("");
    setErrors({});
    setIsOpenForm(true);
  };

  const handleOpenEdit = (item: Distribuicao) => {
    setEditingId(item.id);
    const valStr = item.Valor.toString();
    setFormValor(valStr);
    setFormInicio(item.Inicio);
    setFormFim(item.Fim);
    setInitialFormValor(valStr);
    setInitialFormInicio(item.Inicio);
    setInitialFormFim(item.Fim);
    setErrors({});
    setIsOpenForm(true);
  };

  const isFormChanged = (): boolean => {
    if (editingId) {
      return (
        formValor !== initialFormValor ||
        formInicio !== initialFormInicio ||
        formFim !== initialFormFim
      );
    }
    return (
      formValor.trim() !== "" ||
      formInicio !== initialFormInicio ||
      formFim !== initialFormFim
    );
  };

  const handleValidate = (): boolean => {
    const errs: { [key: string]: string } = {};

    const valorNum = parseInt(formValor, 10);
    if (isNaN(valorNum) || valorNum < 0) {
      errs.Valor = "Valor de Distribuição deve ser um número inteiro igual ou superior a zero.";
    }

    const dateErr = validateDateRange(formInicio, formFim);
    if (dateErr) {
      errs.Periodo = dateErr;
    } else {
      // Check for period intersection with standard existing distributions of this project (excluding the one being updated)
      const hasIntersection = filteredDistribuicoes.some(item => {
        if (editingId && item.id === editingId) return false;
        return formInicio <= item.Fim && item.Inicio <= formFim;
      });

      if (hasIntersection) {
        errs.Periodo = "Escolha um período que não coincida com outro já cadastrado";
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
      Inicio: formInicio,
      Fim: formFim,
    };

    if (editingId) {
      onUpdateDistribuicao(editingId, payload);
    } else {
      onAddDistribuicao(payload);
    }

    setIsOpenForm(false);
  };

  return (
    <div className="space-y-4" id="distribuicao-tab-root">
      {/* Header and Quick Tools */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-150" id="distribuicao-tools">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Registro de Distribuição de Aeronaves</h3>
          <p className="text-xs text-slate-500">
            Acompanhamento numérico de alocação de aeronaves (TDA).
          </p>
        </div>
        <button
          onClick={handleOpenNew}
          id="btn-add-distribuicao"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-slate-850 rounded-lg shadow-xs cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Registrar Distribuição
        </button>
      </div>

      {/* Main Table */}
      {filteredDistribuicoes.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-xl border border-dashed border-slate-200 bg-white" id="distribuicao-empty">
          <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
          <h4 className="text-sm font-semibold text-slate-700">Nenhuma distribuição atribuída</h4>
          <p className="text-xs text-slate-500 mt-1">Crie registros de distribuição operacional para estimar as necessidades de engenharia.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs" id="distribuicao-table-holder">
          <table className="w-full text-sm text-left border-collapse" id="table-distribuicao">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                <th className="px-5 py-3">INÍCIO</th>
                <th className="px-5 py-3">FIM</th>
                <th className="px-5 py-3 text-right">DISTRIBUIÇÃO</th>
                <th className="px-5 py-3 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredDistribuicoes.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/40 transition-colors text-xs" id={`distribuicao-row-${item.id}`}>
                  <td className="px-5 py-3.5 font-mono text-slate-800 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {item.Inicio}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-slate-800">{item.Fim}</td>
                  <td className="px-5 py-3.5 text-right font-mono font-bold text-slate-900 text-sm">
                    {item.Valor.toLocaleString("pt-BR")}
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    {deleteConfirmId === item.id ? (
                      <div className="inline-flex items-center justify-center gap-1" id={`delete-confirm-distribuicao-${item.id}`}>
                        <button
                          onClick={() => {
                            onDeleteDistribuicao(item.id);
                            setDeleteConfirmId(null);
                          }}
                          id={`btn-delete-distribuicao-yes-${item.id}`}
                          title="Confirmar"
                          className="px-2 py-0.5 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 rounded transition-colors cursor-pointer"
                        >
                          Sim
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(null)}
                          id={`btn-delete-distribuicao-no-${item.id}`}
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
                          id={`btn-edit-distribuicao-${item.id}`}
                          title="Editar Distribuição"
                          className="p-1 text-slate-500 hover:text-indigo-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(item.id)}
                          id={`btn-delete-distribuicao-${item.id}`}
                          title="Deletar Distribuição"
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
            Soma de Distribuição Operacional:{" "}
            <span className="font-mono font-bold text-slate-700">
              {filteredDistribuicoes.reduce((acc, curr) => acc + curr.Valor, 0).toLocaleString("pt-BR")}
            </span>{" "}
            unidades
          </div>
        </div>
      )}

      {/* Distribution Modal Dialog Component */}
      {isOpenForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4" id="modal-form-distribuicao">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden transform transition-all">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
              <h3 className="text-base font-bold text-slate-800">
                {editingId ? "Editar Distribuição Técnica" : "Registrar Distribuição Técnica de Apoio"}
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
              {errors.Periodo && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 text-red-700 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errors.Periodo}</span>
                </div>
              )}

              {/* Valor de Distribuição */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  DISTRIBUIÇÃO *
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formValor}
                  onChange={(e) => setFormValor(e.target.value)}
                  placeholder="Ex: 4, 20, 40"
                  id="form-distribuicao-valor"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-bold"
                />
                {errors.Valor && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.Valor}
                  </p>
                )}
              </div>

              {/* Mês Início e Fim */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Mês Início (AAAA-MM) *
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
                    placeholder="YYYY-MM"
                    id="form-distribuicao-inicio"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Mês Fim (AAAA-MM) *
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
                    placeholder="YYYY-MM"
                    id="form-distribuicao-fim"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono text-center"
                  />
                </div>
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
                  id="btn-distribuicao-submit"
                  disabled={!isFormChanged()}
                  title={isFormChanged() ? "Salvar distribuição" : "Nenhuma alteração detectada"}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    isFormChanged()
                      ? "text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs cursor-pointer"
                      : "bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none"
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
