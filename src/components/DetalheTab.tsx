import React, { useState, useEffect } from "react";
import { Projeto, ParqueOption, PARQUE_OPTIONS } from "../types";
import { Save, Trash2, AlertTriangle, Info, ShieldAlert } from "lucide-react";

interface DetalheTabProps {
  projeto: Projeto;
  onUpdateProjeto: (id: string, updated: Omit<Projeto, 'id'>) => void;
  onDeleteProjeto: (id: string) => void;
}

export default function DetalheTab({
  projeto,
  onUpdateProjeto,
  onDeleteProjeto,
}: DetalheTabProps) {
  // Local form state
  const [sigla, setSigla] = useState(projeto.Sigla);
  const [parque, setParque] = useState<ParqueOption>(projeto.Parque);
  const [siloms, setSiloms] = useState(projeto.SILOMS);
  const [disponibilidade, setDisponibilidade] = useState<number | string>(projeto.Disponibilidade ?? 0);
  const [eatc, setEatc] = useState<number | string>(projeto.EATC ?? 0);
  const [nomenclatura, setNomenclatura] = useState(projeto.Nomenclatura);
  const [gerenteDirmab, setGerenteDirmab] = useState(projeto.GerenteDirmab || "");
  const [coordenadorParque, setCoordenadorParque] = useState(projeto.CoordenadorParque || "");
  const [gerenteCopac, setGerenteCopac] = useState(projeto.GerenteCopac || "");
  const [motor, setMotor] = useState(projeto.Motor || "");

  // Error and Notification states
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [showSuccessMsg, setShowSuccessMsg] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Sync state with selected project changes
  useEffect(() => {
    setSigla(projeto.Sigla);
    setParque(projeto.Parque);
    setSiloms(projeto.SILOMS);
    setDisponibilidade(projeto.Disponibilidade ?? 0);
    setEatc(projeto.EATC ?? 0);
    setNomenclatura(projeto.Nomenclatura);
    setGerenteDirmab(projeto.GerenteDirmab || "");
    setCoordenadorParque(projeto.CoordenadorParque || "");
    setGerenteCopac(projeto.GerenteCopac || "");
    setMotor(projeto.Motor || "");
    setErrors({});
    setShowSuccessMsg(false);
    setConfirmDelete(false);
  }, [projeto]);

  // Track whether any project attributes were modified compared to the current project
  const isChanged =
    sigla !== projeto.Sigla ||
    parque !== projeto.Parque ||
    siloms !== projeto.SILOMS ||
    String(disponibilidade) !== String(projeto.Disponibilidade ?? 0) ||
    String(eatc) !== String(projeto.EATC ?? 0) ||
    nomenclatura !== projeto.Nomenclatura ||
    gerenteDirmab !== (projeto.GerenteDirmab || "") ||
    coordenadorParque !== (projeto.CoordenadorParque || "") ||
    gerenteCopac !== (projeto.GerenteCopac || "") ||
    motor !== (projeto.Motor || "");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { [key: string]: string } = {};

    if (!sigla.trim()) errs.sigla = "Sigla do projeto é obrigatória.";
    if (!siloms.trim()) errs.siloms = "SILOMS id é obrigatório.";
    if (!nomenclatura.trim()) errs.nomenclatura = "Nomenclatura é obrigatória.";

    const rawDisp = disponibilidade === "" ? 0 : Number(disponibilidade);
    if (disponibilidade !== "" && (isNaN(rawDisp) || !Number.isInteger(rawDisp) || rawDisp < 0 || rawDisp > 100)) {
      errs.disponibilidade = "A Disponibilidade deve ser um número inteiro entre 0 e 100.";
    }
    const parsedDisponibilidade = Math.min(100, Math.max(0, Math.floor(rawDisp || 0)));

    const parsedEatc = Math.max(0, Math.floor(Number(eatc) || 0));
    if (eatc !== "" && (isNaN(Number(eatc)) || Number(eatc) < 0)) {
      errs.eatc = "O Esforço Anual Típico por Célula Disponível (EATCD) deve ser maior ou igual a 0.";
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    onUpdateProjeto(projeto.id, {
      Sigla: sigla.trim(),
      Parque: parque,
      SILOMS: siloms.trim(),
      Disponibilidade: parsedDisponibilidade,
      EATC: parsedEatc,
      Nomenclatura: nomenclatura.trim(),
      GerenteDirmab: gerenteDirmab.trim(),
      CoordenadorParque: coordenadorParque.trim(),
      GerenteCopac: gerenteCopac.trim(),
      Motor: motor.trim(),
    });

    setShowSuccessMsg(true);
    setTimeout(() => {
      setShowSuccessMsg(false);
    }, 4000);
  };

  const handleDelete = () => {
    const confirmation = confirm(
      `DANGER / ATENÇÃO:\nVocê tem certeza absoluta que deseja EXCLUIR o projeto "${projeto.Sigla}"?\n\nEsta operação é definitiva e apagará todos os esforços e despesas vinculados a ele.`
    );
    if (confirmation) {
      onDeleteProjeto(projeto.id);
    }
  };

  return (
    <div className="space-y-6" id="detalhes-tab-root">
      {/* Title */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3" id="detalhes-header">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Parâmetros Gerais do Projeto</h3>
          <p className="text-xs text-slate-500">
            Atualize dados administrativos, atribuições do Parque, SILOMS ou proceda com exclusões.
          </p>
        </div>
        <div className="text-xs text-slate-400 font-mono">
          ID interno: {projeto.id}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="detalhes-body-grid">
        {/* Left Side: Form */}
        <form onSubmit={handleSave} className="lg:col-span-2 space-y-4 bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs" id="detalhes-form">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2 mb-4">
            Dados de Identificação
          </h4>

          {showSuccessMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-medium flex items-center gap-2 transition-all">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>Alterações salvas com sucesso no banco local!</span>
            </div>
          )}

          {/* Sigla, SILOMS, Disponibilidade and EATC */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 sm:min-h-[32px] sm:flex sm:items-end">
                Sigla do Projeto *
              </label>
              <input
                type="text"
                value={sigla}
                onChange={(e) => setSigla(e.target.value)}
                id="edit-project-sigla"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-bold uppercase"
              />
              {errors.sigla && <p className="text-red-500 text-xs mt-1">{errors.sigla}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 sm:min-h-[32px] sm:flex sm:items-end">
                SILOMS *
              </label>
              <input
                type="text"
                value={siloms}
                onChange={(e) => setSiloms(e.target.value)}
                id="edit-project-siloms"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-medium"
              />
              {errors.siloms && <p className="text-red-500 text-xs mt-1">{errors.siloms}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 sm:min-h-[32px] sm:flex sm:items-end" htmlFor="edit-project-disponibilidade">
                Disponibilidade
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={disponibilidade}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "") {
                      setDisponibilidade("");
                    } else {
                      const parsed = parseInt(val, 10);
                      setDisponibilidade(isNaN(parsed) ? 0 : Math.min(100, Math.max(0, parsed)));
                    }
                  }}
                  onBlur={() => {
                    if (disponibilidade === "" || isNaN(Number(disponibilidade))) {
                      setDisponibilidade(0);
                    } else {
                      setDisponibilidade(Math.min(100, Math.max(0, Math.floor(Number(disponibilidade)))));
                    }
                  }}
                  id="edit-project-disponibilidade"
                  placeholder="0"
                  title="Percentual inteiro (ex: 10 corresponde a 0,1)"
                  className="w-full px-3 pr-7 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-medium"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-400">
                  %
                </span>
              </div>
              {errors.disponibilidade && <p className="text-red-500 text-xs mt-1">{errors.disponibilidade}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 sm:min-h-[32px] sm:flex sm:items-end" htmlFor="edit-project-eatc">
                Esforço Anual Típico por Célula Disponível (EATCD)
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
                id="edit-project-eatc"
                placeholder="0"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-mono font-medium"
              />
              {errors.eatc && <p className="text-red-500 text-xs mt-1">{errors.eatc}</p>}
            </div>
          </div>

          {/* Parque e Motor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Parque Central *
              </label>
              <select
                value={parque}
                onChange={(e) => setParque(e.target.value as ParqueOption)}
                id="edit-project-parque"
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
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5" htmlFor="edit-project-motor">
                Motor
              </label>
              <input
                type="text"
                value={motor}
                onChange={(e) => setMotor(e.target.value)}
                id="edit-project-motor"
                placeholder="Motor"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
              />
            </div>
          </div>

          {/* Nomenclatura */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Nomenclatura do Projeto (Descrição) *
            </label>
            <textarea
              value={nomenclatura}
              onChange={(e) => setNomenclatura(e.target.value)}
              rows={4}
              id="edit-project-nomenclatura"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all leading-relaxed"
            />
            {errors.nomenclatura && <p className="text-red-500 text-xs mt-1">{errors.nomenclatura}</p>}
          </div>

          {/* Gerentes e Coordenador */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5" htmlFor="edit-project-gerente-dirmab">
                Gerente <span className="block text-slate-400 mt-0.5">DIRMAB</span>
              </label>
              <input
                type="text"
                value={gerenteDirmab}
                onChange={(e) => setGerenteDirmab(e.target.value)}
                id="edit-project-gerente-dirmab"
                placeholder="Gerente DIRMAB"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5" htmlFor="edit-project-coordenador-parque">
                Coordenador <span className="block text-slate-400 mt-0.5">PARQUE</span>
              </label>
              <input
                type="text"
                value={coordenadorParque}
                onChange={(e) => setCoordenadorParque(e.target.value)}
                id="edit-project-coordenador-parque"
                placeholder="Coordenador"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5" htmlFor="edit-project-gerente-copac">
                Gerente <span className="block text-slate-400 mt-0.5">COPAC</span>
              </label>
              <input
                type="text"
                value={gerenteCopac}
                onChange={(e) => setGerenteCopac(e.target.value)}
                id="edit-project-gerente-copac"
                placeholder="Gerente COPAC"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 text-sm focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-150">
            <button
              type="submit"
              id="btn-edit-project-save"
              disabled={!isChanged}
              title={isChanged ? "Salvar alterações do projeto" : "Nenhuma alteração detectada"}
              className={`inline-flex items-center gap-1.5 px-4.5 py-2 text-sm font-semibold rounded-lg shadow-xs transition-all ${
                isChanged
                  ? "text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                  : "text-slate-400 bg-slate-200 border border-slate-300 opacity-60 cursor-not-allowed shadow-none"
              }`}
            >
              <Save className="w-4 h-4" />
              Salvar
            </button>
          </div>
        </form>

        {/* Right Side: Danger Zone & Info Cards */}
        <div className="space-y-4" id="detalhes-sidebar">
          {/* Admin Info Card */}
          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs" id="detalhes-info-card">
            <div className="flex items-start gap-2.5 text-slate-700">
              <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1">
                  Atribuição de Projeto
                </h5>
                <p className="text-xs text-slate-500 leading-relaxed text-justify">
                  A alteração da sigla ou SILOMS atualiza as referências do sistema de custos integrado em tempo real. Certifique-se de que correspondem exatamente aos dados no sistema oficial do Comando da Aeronáutica.
                </p>
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="bg-red-50/50 p-5 rounded-xl border border-red-200 shadow-xs space-y-3" id="danger-zone-card">
            <div className="flex items-start gap-2.5 text-red-800">
              <ShieldAlert className="w-5 h-5 text-red-650 shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-red-900 mb-1">
                  Zona de Perigo
                </h5>
                <p className="text-xs text-red-700 leading-relaxed text-justify">
                  Ao apagar este projeto, todos os registros relacionados (Cálculos de Esforço e Despesas) serão excluídos permanentemente para preservar a integridade estrutural do banco local.
                </p>
              </div>
            </div>

            {confirmDelete ? (
              <div className="bg-red-100 p-4 rounded-lg border border-red-300 space-y-3" id="inner-confirm-box">
                <p className="text-xs font-bold text-red-950">
                  ATENÇÃO EXTRA: Tem certeza absoluta que deseja excluir o projeto "{projeto.Sigla}"? Os registros vinculados serão apagados definitivamente.
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    id="btn-confirm-delete-project-no"
                    className="w-full py-1 px-3 text-xs font-medium text-slate-700 bg-slate-150 hover:bg-slate-200 rounded border border-slate-300 transition-all cursor-pointer text-center"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProjeto(projeto.id)}
                    id="btn-confirm-delete-project-yes"
                    className="w-full py-1.5 px-3 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded transition-all cursor-pointer text-center uppercase"
                  >
                    Sim, excluir permanentemente
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                id="btn-delete-full-project"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-red-650 hover:bg-red-700 transition-colors rounded-lg shadow-xs cursor-pointer uppercase tracking-wider"
              >
                <Trash2 className="w-4 h-4" />
                Excluir Projeto Definitivamente
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
