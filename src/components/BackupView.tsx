import React, { useState } from "react";
import { Projeto, Esforco, Distribuicao, Despesa, Cotacao, Cenario, PacoteConfig } from "../types";
import { getParqueStyles } from "../utils/parqueColors";
import { 
  Database, 
  Download, 
  Upload, 
  Trash2, 
  AlertTriangle, 
  CheckCircle2, 
  FileJson, 
  Search, 
  Check, 
  ChevronRight, 
  RefreshCw 
} from "lucide-react";

interface BackupViewProps {
  projetos: Projeto[];
  esforcos: Esforco[];
  distribuicoes: Distribuicao[];
  despesas: Despesa[];
  cotacoes: Cotacao[];
  pacotes?: PacoteConfig[];
  onImportBackup: (data: {
    projetos: Projeto[];
    esforcos: Esforco[];
    distribuicoes: Distribuicao[];
    despesas: Despesa[];
    cotacoes: Cotacao[];
    pacotes?: PacoteConfig[];
    cenarios: Cenario[];
    metaOrcamentaria?: Record<number, number>;
  }) => void;
  onResetApp: () => void;
  onRestoreOriginals: () => void;
}

export default function BackupView({
  projetos,
  esforcos,
  distribuicoes,
  despesas,
  cotacoes,
  pacotes = [],
  onImportBackup,
  onResetApp,
  onRestoreOriginals
}: BackupViewProps) {
  // Export selection state: "all" or "chosen"
  const [exportType, setExportType] = useState<"all" | "chosen">("all");
  const [selectedProjectIds, setSelectedProjectIds] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState("");

  // Import states
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importStatus, setImportStatus] = useState<{
    type: "success" | "error" | "idle";
    message: string;
    details?: string;
  }>({ type: "idle", message: "" });

  // Reset confirmation state
  const [resetConfirmation, setResetConfirmation] = useState(false);
  const [showNotification, setShowNotification] = useState(false);

  const triggerNotification = () => {
    setShowNotification(true);
    setTimeout(() => {
      setShowNotification(false);
    }, 3000);
  };

  // Filter projects by search term
  const filteredProjects = projetos.filter(
    (p) =>
      p.Sigla.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.Nomenclatura.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.Parque.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Toggle selection for a project to export
  const toggleProjectSelection = (id: string) => {
    setSelectedProjectIds((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Select all or deselect all
  const selectAllFiltered = () => {
    const nextSelection = { ...selectedProjectIds };
    filteredProjects.forEach((p) => {
      nextSelection[p.id] = true;
    });
    setSelectedProjectIds(nextSelection);
  };

  const clearSelection = () => {
    setSelectedProjectIds({});
  };

  // Execute backup export
  const handleExport = () => {
    // 1. Determine which projects to export
    let projectsToExport: Projeto[] = [];
    if (exportType === "all") {
      projectsToExport = projetos;
    } else {
      projectsToExport = projetos.filter((p) => selectedProjectIds[p.id]);
    }

    if (projectsToExport.length === 0) {
      alert("Por favor, selecione pelo menos um projeto para exportar.");
      return;
    }

    // 2. Filter associated efforts, distributions, and expenses by project ID
    const projectIds = new Set(projectsToExport.map((p) => p.id));
    const effortsToExport = esforcos.filter((e) => projectIds.has(e.Projeto_ID));
    const distributionsToExport = distribuicoes.filter((d) => projectIds.has(d.Projeto_ID));
    const expensesToExport = despesas.filter((d) => projectIds.has(d.Projeto_ID));

    // Rates can be globally exported
    const ratesToExport = cotacoes;

    // Load and filter cenarios
    let cenariosToExport: Cenario[] = [];
    try {
      const savedStr = localStorage.getItem("gpc_dashboard_cenarios");
      if (savedStr) {
        const parsed = JSON.parse(savedStr);
        if (Array.isArray(parsed)) {
          if (exportType === "all") {
            cenariosToExport = parsed;
          } else {
            cenariosToExport = parsed.filter((sc: Cenario) =>
              sc.selectedProjectIds.some(id => projectIds.has(id))
            );
          }
        }
      }
    } catch (e) {
      // ignore
    }

    // Load meta_orcamentaria
    let metaOrcamentariaToExport: Record<number, number> = {};
    try {
      const savedMetaStr = localStorage.getItem("gpc_dashboard_meta_orcamentaria");
      if (savedMetaStr) {
        const parsedMeta = JSON.parse(savedMetaStr);
        if (typeof parsedMeta === "object" && parsedMeta !== null && !Array.isArray(parsedMeta)) {
          metaOrcamentariaToExport = parsedMeta;
        }
      }
    } catch (e) {
      // ignore
    }

    // Create export payload
    const backupData = {
      version: "1.1.0",
      exportedAt: new Date().toISOString(),
      projetos: projectsToExport,
      esforcos: effortsToExport,
      distribuicoes: distributionsToExport,
      despesas: expensesToExport,
      cotacoes: ratesToExport,
      pacotes: pacotes,
      cenarios: cenariosToExport,
      metaOrcamentaria: metaOrcamentariaToExport
    };

    // Serialize and trigger download
    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    
    const now = new Date();
    const YYYY = now.getFullYear();
    const MM = String(now.getMonth() + 1).padStart(2, "0");
    const DD = String(now.getDate()).padStart(2, "0");
    const HH = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const formattedDate = `${YYYY}${MM}${DD}${HH}${mm}`;

    const filename = exportType === "all"
      ? `projetos_todos_${formattedDate}.json`
      : `projetos_parcial_${formattedDate}.json`;
    link.download = filename;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerNotification();
  };

  // Handle file drop-down / upload selecting
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setImportFile(e.target.files[0]);
      setImportStatus({ type: "idle", message: "" });
    }
  };

  // Perform import
  const handleImport = () => {
    if (!importFile) {
      setImportStatus({
        type: "error",
        message: "Erro de Seleção",
        details: "Por favor, escolha um arquivo JSON válido clicando acima."
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        // Basic sanity validation
        if (
          !parsed || 
          (!Array.isArray(parsed.projetos) && !Array.isArray(parsed.despesas))
        ) {
          throw new Error("O arquivo não parece conter dados válidos de backup da plataforma GPC.");
        }

        const importedProjetos: Projeto[] = Array.isArray(parsed.projetos) ? parsed.projetos : [];
        const importedEsforcos: Esforco[] = Array.isArray(parsed.esforcos) ? parsed.esforcos : [];
        const importedDistribuicoes: Distribuicao[] = Array.isArray(parsed.distribuicoes) ? parsed.distribuicoes : [];
        const importedDespesas: Despesa[] = Array.isArray(parsed.despesas) ? parsed.despesas : [];
        const importedCotacoes: Cotacao[] = Array.isArray(parsed.cotacoes) ? parsed.cotacoes : [];
        const importedPacotes: PacoteConfig[] = Array.isArray(parsed.pacotes) ? parsed.pacotes : [];
        const importedCenarios: Cenario[] = Array.isArray(parsed.cenarios) ? parsed.cenarios : [];
        const importedMetaOrcamentaria: Record<number, number> =
          parsed.metaOrcamentaria && typeof parsed.metaOrcamentaria === "object" && !Array.isArray(parsed.metaOrcamentaria)
            ? parsed.metaOrcamentaria
            : {};

        onImportBackup({
          projetos: importedProjetos,
          esforcos: importedEsforcos,
          distribuicoes: importedDistribuicoes,
          despesas: importedDespesas,
          cotacoes: importedCotacoes,
          pacotes: importedPacotes,
          cenarios: importedCenarios,
          metaOrcamentaria: importedMetaOrcamentaria
        });

        setImportStatus({
          type: "success",
          message: "Backup Importado e Mesclado com Sucesso!",
          details: `Adicionados: ${importedProjetos.length} Projetos, ${importedDespesas.length} Despesas, ${importedEsforcos.length} Cronogramas de Esforço, ${importedDistribuicoes.length} Distribuições Operacionais, ${importedCotacoes.length} Cotações, ${importedPacotes.length} Anos de Pacotes, ${importedCenarios.length} Cenários.`
        });
        setImportFile(null);
      } catch (err: any) {
        setImportStatus({
          type: "error",
          message: "Falha de Leitura ou Arquivo Inválido",
          details: err.message || "A estrutura do JSON não condiz com o padrão aceito."
        });
      }
    };

    reader.onerror = () => {
      setImportStatus({
        type: "error",
        message: "Falha Física",
        details: "Não foi possível ler o arquivo selecionado."
      });
    };

    reader.readAsText(importFile);
  };

  return (
    <div className="space-y-8 animate-fade-in" id="backup-view-root">
      
      {/* View Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-5" id="backup-view-header">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-600" />
            Backup e Gestão de Dados
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Exporte projetos e prebiografias de custos locais ou importe dados salvos para mesclar ao repositório local.
          </p>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="backup-cards-grid">
        
        {/* Card 1: EXPORT SECTION */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col" id="export-card-container">
          <div className="p-5 border-b border-slate-100 bg-slate-50/60">
            <h3 className="text-sm font-semibold text-slate-800 inline-flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-600" />
              Exportar Projetos (JSON)
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Faça download de seus cenários de custos em um arquivo estruturado.
            </p>
          </div>

          <div className="p-5 flex-1 space-y-4">
            {/* Range selection */}
            <div>
              <span className="text-xs font-medium text-slate-500 block mb-2">Escopo da Exportação</span>
              <div className="flex gap-4">
                <label className="inline-flex items-center p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50/50 transition-colors flex-1">
                  <input
                    type="radio"
                    name="exportType"
                    checked={exportType === "all"}
                    onChange={() => setExportType("all")}
                    className="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                  />
                  <div className="ml-2.5 text-left">
                    <span className="text-xs font-bold text-slate-800 block">Todos os Projetos</span>
                    <span className="text-[10px] text-slate-500 block">Exporte ({projetos.length}) projetos salvos</span>
                  </div>
                </label>

                <label className="inline-flex items-center p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50/50 transition-colors flex-1">
                  <input
                    type="radio"
                    name="exportType"
                    checked={exportType === "chosen"}
                    onChange={() => setExportType("chosen")}
                    className="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                  />
                  <div className="ml-2.5 text-left">
                    <span className="text-xs font-bold text-slate-800 block">Projetos Escolhidos</span>
                    <span className="text-[10px] text-slate-500 block">Selecione projetos específicos</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Project Picker (if choosing specific projects) */}
            {exportType === "chosen" && (
              <div className="border border-slate-200 rounded-lg overflow-hidden space-y-2 p-3 bg-slate-50/50" id="project-picker-container">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-450 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Pesquisar projetos..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={selectAllFiltered}
                      className="px-2 py-1 text-indigo-600 hover:text-indigo-800 hover:bg-white rounded border border-slate-200 shadow-3xs cursor-pointer font-semibold transition-colors"
                    >
                      Selecionar Filtrados
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="px-2 py-1 text-slate-500 hover:text-slate-800 hover:bg-white rounded border border-slate-200 shadow-3xs cursor-pointer font-semibold transition-colors"
                    >
                      Limpar
                    </button>
                  </div>
                </div>

                {/* Checklist viewport */}
                <div className="max-h-[180px] overflow-y-auto divide-y divide-slate-150 space-y-1 pr-1" id="project-backup-list">
                  {filteredProjects.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400 font-medium">
                      Nenhum projeto encontrado.
                    </div>
                  ) : (
                    filteredProjects.map((p) => {
                      const isSelected = !!selectedProjectIds[p.id];
                      return (
                        <div
                          key={p.id}
                          onClick={() => toggleProjectSelection(p.id)}
                          className={`flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${
                            isSelected ? "bg-indigo-50/50 hover:bg-indigo-50" : "hover:bg-slate-100/50"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center">
                              <div className={`w-4 border rounded transition-colors flex items-center justify-center ${
                                isSelected ? "bg-indigo-600 border-indigo-600 text-white" : "border-slate-300 bg-white"
                              }`} style={{ height: '16px' }}>
                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                            </div>
                            <div className="text-left">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-800">{p.Sigla}</span>
                                <span className={`px-1.5 py-0.5 text-[8px] font-bold border rounded font-mono transition-colors ${getParqueStyles(p.Parque)}`}>
                                  {p.Parque}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-450 truncate block max-w-[200px]" title={p.Nomenclatura}>
                                {p.Nomenclatura}
                              </span>
                            </div>
                          </div>
                          
                          <ChevronRight className="w-3 h-3 text-slate-305" />
                        </div>
                      );
                    })
                  )}
                </div>
                
                {/* Stats */}
                <div className="text-[10px] text-slate-400 font-medium text-right pt-2 border-t border-slate-200/30">
                  {Object.values(selectedProjectIds).filter(Boolean).length} de {projetos.length} projetos selecionados para exportação.
                </div>
              </div>
            )}
          </div>

          <div className="p-5 bg-slate-50 border-t border-slate-100 flex justify-end">
            <button
              onClick={handleExport}
              id="btn-execute-export"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-slate-800 rounded-lg shadow-sm cursor-pointer transition-all"
            >
              <Download className="w-4 h-4" />
              Baixar Arquivo JSON de Backup
            </button>
          </div>
        </div>

        {/* Card 2: IMPORT SECTION */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col" id="import-card-container">
          <div className="p-5 border-b border-slate-100 bg-slate-50/60">
            <h3 className="text-sm font-semibold text-slate-800 inline-flex items-center gap-2">
              <Upload className="w-4 h-4 text-indigo-650" />
              Importar / Mesclar Backup (JSON)
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Selecione um arquivo de backup previamente exportado. Os dados serão acrescidos ao repositório local.
            </p>
          </div>

          <div className="p-5 flex-1 space-y-4">
            {/* Instructions */}
            <div className="p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-lg text-xs leading-relaxed text-slate-650" id="import-info-banner">
              <strong>Procedimento de Append Inteligente:</strong> Ao importar um arquivo, a plataforma verifica conflitos de ID. Projetos repetidos receberão novos identificadores exclusivos automaticamente, preservando suas dependências de orçamentos, esforços e cronogramas mensais intocados. Nenhum dado do seu estado atual será destruído.
            </div>

            {/* Custom file selector UI */}
            <div>
              <span className="text-xs font-medium text-slate-500 block mb-1.5">Escolher arquivo de backup (.json)</span>
              <div className="relative border-2 border-dashed border-slate-250 hover:border-indigo-400 rounded-xl p-6 bg-slate-50/30 transition-colors text-center cursor-pointer">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  id="backup-file-picker"
                />
                
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="p-2.5 bg-white shadow-2xs border border-slate-150 rounded-full text-slate-500">
                    <FileJson className="w-5 h-5 text-indigo-600" />
                  </div>
                  {importFile ? (
                    <div>
                      <span className="text-xs font-bold text-slate-850 block">{importFile.name}</span>
                      <span className="text-[10px] text-slate-450 block font-mono">
                        {(importFile.size / 1024).toFixed(1)} KB • Pronto para processamento
                      </span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-xs font-bold text-slate-700 block">Clique ou arraste um arquivo JSON</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">Apenas arquivos gerados por este aplicativo (.json)</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Feedback message */}
            {importStatus.type !== "idle" && (
              <div className={`p-4 rounded-lg flex items-start gap-3 border text-xs ${
                importStatus.type === "success" 
                  ? "bg-emerald-50 border-emerald-200 text-emerald-930" 
                  : "bg-rose-50 border-rose-250 text-rose-930"
              }`} id="import-notification-toast">
                {importStatus.type === "success" ? (
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4.5 h-4.5 text-rose-605 shrink-0 mt-0.5" />
                )
                }
                <div>
                  <h4 className="font-bold">{importStatus.message}</h4>
                  <p className="text-[11px] mt-0.5 leading-relaxed font-medium opacity-90">{importStatus.details}</p>
                </div>
              </div>
            )}
          </div>

          <div className="p-5 bg-slate-50 border-t border-slate-100 flex justify-end">
            <button
              onClick={handleImport}
              disabled={!importFile}
              id="btn-execute-import"
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white rounded-lg shadow-sm transition-all ${
                importFile 
                  ? "bg-slate-900 hover:bg-slate-800 cursor-pointer" 
                  : "bg-slate-300 cursor-not-allowed opacity-60"
              }`}
            >
              <Upload className="w-4 h-4" />
              Importar e Conciliar Dados
            </button>
          </div>
        </div>

      </div>

      {/* Warning Panel: RESET DADOS */}
      <div className="border border-red-200 bg-red-50/30 rounded-xl overflow-hidden shadow-2xs" id="reset-warning-panel">
        <div className="p-5 border-b border-red-200 bg-red-100/30 flex items-start sm:items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 text-red-700 rounded-lg">
              <AlertTriangle className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-red-900">Área de Exclusão e Restauração Física</h3>
              <p className="text-[11px] text-red-700 mt-0.5">
                Cuidado. Estas ações apagam ou modificam o banco de dados do seu navegador local.
              </p>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="max-w-2xl">
            {/* Total Reset Data */}
            <div className="p-5 border border-rose-200 rounded-lg bg-white space-y-3">
              <h4 className="text-xs font-bold text-rose-800 uppercase tracking-wider font-sans">Limpar Tudo (Reset Geral)</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Isto apagará permanentemente todos os projetos, esforços, distribuições e cotações da sua memória local. O aplicativo ficará complemente em branco, sem nenhuns registros.
              </p>
              <div className="pt-2">
                {resetConfirmation ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-rose-700 font-bold">Tem certeza absoluta de que quer apagar TUDO?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetApp();
                        setResetConfirmation(false);
                        alert("Todos os dados do aplicativo foram completamente limpos.");
                      }}
                      className="px-2.5 py-1.5 text-xs font-black text-red-600 bg-white border border-red-200 hover:bg-red-50 rounded shadow-3xs cursor-pointer"
                    >
                      SIM
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetConfirmation(false)}
                      className="px-2.5 py-1.5 text-[10px] font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded shadow-3xs cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setResetConfirmation(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-red-600 border border-rose-220 hover:bg-rose-50 hover:border-rose-350 rounded-md shadow-3xs cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Resetar Aplicativo (Limpar todos os dados)
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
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

    </div>
  );
}
