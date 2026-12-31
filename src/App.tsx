import React, { useState, useEffect } from "react";
import { getParqueStyles } from "./utils/parqueColors";
import {
  Projeto,
  Esforco,
  Distribuicao,
  Despesa,
  Cotacao,
  Cenario,
  PacoteConfig,
  MOEDA_OPTIONS
} from "./types";
import {
  INITIAL_PROJETOS,
  INITIAL_ESFORCOS,
  INITIAL_DISTRIBUICOES,
  INITIAL_DESPESAS,
  INITIAL_COTACOES,
  INITIAL_PACOTES
} from "./seedData";

// Render components
import ProjetoList from "./components/ProjetoList";
import DespesasTab from "./components/DespesasTab";
import EsforcosTab from "./components/EsforcosTab";
import DistribuicoesTab from "./components/DistribuicoesTab";
import DetalheTab from "./components/DetalheTab";
import CotacoesView from "./components/CotacoesView";
import PacotesView from "./components/PacotesView";
import PainelDashboard from "./components/PainelDashboard";
import BackupView from "./components/BackupView";
import AnaliticoView from "./components/AnaliticoView";
import ManualView from "./components/ManualView";

// Icons
import {
  FolderKanban,
  Globe,
  Coins,
  FileText,
  DollarSign,
  TrendingUp,
  Activity,
  Layers,
  Sparkles,
  RefreshCw,
  FolderOpen,
  Sliders,
  Database,
  BookOpen,
  Package
} from "lucide-react";

export default function App() {
  // Clear old seed data if present in localStorage to start completely clean
  try {
    const savedProj = localStorage.getItem("gpc_projetos");
    if (savedProj) {
      const parsed = JSON.parse(savedProj);
      if (parsed.some((p: any) => p.id === "p1")) {
        localStorage.removeItem("gpc_projetos");
        localStorage.removeItem("gpc_esforcos");
        localStorage.removeItem("gpc_distribuicoes");
        localStorage.removeItem("gpc_despesas");
        localStorage.removeItem("gpc_cotacoes");
      }
    }
  } catch (e) {
    // ignore
  }

  // Navigation State
  const [activeSection, setActiveSection] = useState<"projetos" | "analitico" | "cotacoes" | "pacotes" | "manual" | "backup">("projetos");
  const [resetConfirming, setResetConfirming] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem("gpc_sidebar_collapsed");
    return saved === "true";
  });

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("gpc_sidebar_collapsed", next ? "true" : "false");
      return next;
    });
  };

  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem("gpc_sidebar_width");
    if (!saved) return 300; // default 300px
    const parsed = parseInt(saved, 10);
    if (parsed === 380) return 300; // reset old default to new smaller default
    return parsed;
  });

  const handleAdjustSidebarWidth = (delta: number) => {
    setSidebarWidth((prev) => {
      const next = Math.min(600, Math.max(265, prev + delta));
      localStorage.setItem("gpc_sidebar_width", String(next));
      return next;
    });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const newWidth = Math.min(600, Math.max(265, startWidth + deltaX));
      setSidebarWidth(newWidth);
      localStorage.setItem("gpc_sidebar_width", String(newWidth));
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  // Tab State in Right Panel
  const [activeTab, setActiveTab] = useState<"despesas" | "esforco" | "distribuicao" | "detalhe">("despesas");

  // State arrays persisted in localStorage
  const [projetos, setProjetos] = useState<Projeto[]>(() => {
    const saved = localStorage.getItem("gpc_projetos");
    if (!saved) return INITIAL_PROJETOS;
    try {
      const parsed = JSON.parse(saved);
      return parsed.map((p: any) => ({
        ...p,
        Disponibilidade: p.Disponibilidade !== undefined ? Math.min(100, Math.max(0, Math.floor(Number(p.Disponibilidade) || 0))) : 0,
        EATC: p.EATC !== undefined ? Math.max(0, Math.floor(Number(p.EATC) || 0)) : 0,
      }));
    } catch {
      return INITIAL_PROJETOS;
    }
  });

  const [esforcos, setEsforcos] = useState<Esforco[]>(() => {
    const saved = localStorage.getItem("gpc_esforcos");
    if (!saved) return INITIAL_ESFORCOS;
    try {
      const parsed = JSON.parse(saved);
      return parsed.map((item: any) => {
        if (item && item.Ano === undefined) {
          const yearNum = item.Inicio ? parseInt(item.Inicio.slice(0, 4), 10) : 2026;
          return {
            id: item.id,
            Projeto_ID: item.Projeto_ID,
            Ano: isNaN(yearNum) ? 2026 : yearNum,
            Valor: item.Valor ?? 0,
          };
        }
        return item;
      });
    } catch (e) {
      return INITIAL_ESFORCOS;
    }
  });

  const [savedEsforcos, setSavedEsforcos] = useState<Esforco[]>(() => {
    const saved = localStorage.getItem("gpc_esforcos");
    if (!saved) return INITIAL_ESFORCOS;
    try {
      const parsed = JSON.parse(saved);
      return parsed.map((item: any) => {
        if (item && item.Ano === undefined) {
          const yearNum = item.Inicio ? parseInt(item.Inicio.slice(0, 4), 10) : 2026;
          return {
            id: item.id,
            Projeto_ID: item.Projeto_ID,
            Ano: isNaN(yearNum) ? 2026 : yearNum,
            Valor: item.Valor ?? 0,
          };
        }
        return item;
      });
    } catch (e) {
      return INITIAL_ESFORCOS;
    }
  });

  const [distribuicoes, setDistribuicoes] = useState<Distribuicao[]>(() => {
    const saved = localStorage.getItem("gpc_distribuicoes");
    return saved ? JSON.parse(saved) : INITIAL_DISTRIBUICOES;
  });

  const [despesas, setDespesas] = useState<Despesa[]>(() => {
    const saved = localStorage.getItem("gpc_despesas");
    const raw = saved ? JSON.parse(saved) : INITIAL_DESPESAS;
    return raw.map((d: any) => ({
      ...d,
      Tipo: d.Tipo && String(d.Tipo).toUpperCase().startsWith("H") ? "H" : "M",
      Aplicacao: d.Aplicacao && String(d.Aplicacao).toUpperCase().startsWith("R") ? "R" : "P",
      Inducao: d.Inducao || "residual",
    }));
  });

  const [cotacoes, setCotacoes] = useState<Cotacao[]>(() => {
    const saved = localStorage.getItem("gpc_cotacoes");
    if (!saved) return INITIAL_COTACOES;
    try {
      const parsed = JSON.parse(saved);
      return parsed.map((item: any) => {
        if (item && item.Ano === undefined) {
          const yearNum = item.Inicio ? parseInt(item.Inicio.slice(0, 4), 10) : 2026;
          return {
            id: item.id,
            Moeda: item.Moeda,
            Ano: isNaN(yearNum) ? 2026 : yearNum,
            Taxa: item.Taxa ?? 1.0,
          };
        }
        return item;
      });
    } catch (e) {
      return INITIAL_COTACOES;
    }
  });

  const [pacotes, setPacotes] = useState<PacoteConfig[]>(() => {
    const saved = localStorage.getItem("gpc_pacotes");
    if (!saved) return INITIAL_PACOTES;
    try {
      return JSON.parse(saved);
    } catch (e) {
      return INITIAL_PACOTES;
    }
  });

  const [customMoedas, setCustomMoedas] = useState<string[]>(() => {
    const saved = localStorage.getItem("gpc_custom_moedas");
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.filter((m): m is string => typeof m === "string" && m.trim() !== "")
        : [];
    } catch {
      return [];
    }
  });

  const [removedDefaultMoedas, setRemovedDefaultMoedas] = useState<string[]>(() => {
    const saved = localStorage.getItem("gpc_removed_moedas");
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.filter((m): m is string => typeof m === "string" && m.trim() !== "")
        : [];
    } catch {
      return [];
    }
  });

  // Selected Project ID
  const [selectedProjetoId, setSelectedProjetoId] = useState<string | null>(() => {
    return "painel";
  });

  // Persist states automatically
  useEffect(() => {
    localStorage.setItem("gpc_projetos", JSON.stringify(projetos));
  }, [projetos]);

  useEffect(() => {
    localStorage.setItem("gpc_esforcos", JSON.stringify(savedEsforcos));
  }, [savedEsforcos]);

  // Revert and discard sandbox / temporary comparative efforts edits when leaving the comparison dashboard
  useEffect(() => {
    if (selectedProjetoId !== "painel" || activeSection !== "projetos") {
      setEsforcos(savedEsforcos);
    }
  }, [selectedProjetoId, activeSection, savedEsforcos]);

  useEffect(() => {
    localStorage.setItem("gpc_distribuicoes", JSON.stringify(distribuicoes));
  }, [distribuicoes]);

  useEffect(() => {
    localStorage.setItem("gpc_despesas", JSON.stringify(despesas));
  }, [despesas]);

  useEffect(() => {
    localStorage.setItem("gpc_cotacoes", JSON.stringify(cotacoes));
  }, [cotacoes]);

  useEffect(() => {
    localStorage.setItem("gpc_pacotes", JSON.stringify(pacotes));
  }, [pacotes]);

  useEffect(() => {
    localStorage.setItem("gpc_custom_moedas", JSON.stringify(customMoedas));
  }, [customMoedas]);

  useEffect(() => {
    localStorage.setItem("gpc_removed_moedas", JSON.stringify(removedDefaultMoedas));
  }, [removedDefaultMoedas]);

  // Selected Project lookup
  const selectedProjeto = projetos.find((p) => p.id === selectedProjetoId) || null;

  // Active calculations for project stats overview
  const projectDespesas = selectedProjetoId
    ? (despesas || []).filter((d) => d && d.Projeto_ID === selectedProjetoId)
    : [];
  const projectEsforcos = selectedProjetoId
    ? (esforcos || []).filter((e) => e && e.Projeto_ID === selectedProjetoId)
    : [];
  const projectDistribuicoes = selectedProjetoId
    ? (distribuicoes || []).filter((d) => d && d.Projeto_ID === selectedProjetoId)
    : [];

  // Helper to find exchange rate logic
  const getExchangeRate = (moeda: string, dataStr: string): number => {
    if (moeda === "BRL" || !moeda) return 1.0;
    const year = dataStr ? parseInt(dataStr.slice(0, 4), 10) : NaN;
    // Exact timeframe match
    if (!isNaN(year)) {
      const match = cotacoes.find(
        (c) =>
          c.Moeda === moeda &&
          c.Ano === year
      );
      if (match) return match.Taxa;
    }
    // Fallback to average rate
    const matches = cotacoes.filter((c) => c.Moeda === moeda);
    if (matches.length > 0) return matches[0].Taxa;

    // Hard static fallbacks
    const rates: { [key: string]: number } = { USD: 5.45, EUR: 5.92, GBP: 6.85, SEK: 0.51 };
    return rates[moeda] || 1.0;
  };

  // Sum total project costs converted to BRL
  const totalBRLCost = projectDespesas.reduce((acc, d) => {
    const rate = getExchangeRate(d.Moeda, d.Inicio);
    return acc + d.Valor * rate;
  }, 0);

  // Sum total operational effort
  const totalEsforcoValue = projectEsforcos.reduce((acc, e) => acc + e.Valor, 0);

  // General Reset helper to seeds (useful in debugging or resetting test state)
  const handleResetToFactoryData = () => {
    setProjetos(INITIAL_PROJETOS);
    setEsforcos(INITIAL_ESFORCOS);
    setSavedEsforcos(INITIAL_ESFORCOS);
    setDistribuicoes(INITIAL_DISTRIBUICOES);
    setDespesas(INITIAL_DESPESAS);
    setCotacoes(INITIAL_COTACOES);
    setPacotes(INITIAL_PACOTES);
    setCustomMoedas([]);
    setRemovedDefaultMoedas([]);
    setSelectedProjetoId(INITIAL_PROJETOS[0]?.id || null);
    setActiveSection("projetos");
    setActiveTab("despesas");
    setResetConfirming(false);
  };

  // Full app data wipe (Reset to blank state)
  const handleResetApp = () => {
    setProjetos([]);
    setEsforcos([]);
    setSavedEsforcos([]);
    setDistribuicoes([]);
    setDespesas([]);
    setCotacoes([]);
    setPacotes([]);
    setCustomMoedas([]);
    setRemovedDefaultMoedas([]);
    setSelectedProjetoId("painel");
    setActiveTab("despesas");
    setActiveSection("projetos");
    localStorage.removeItem("gpc_dashboard_meta_orcamentaria");
    localStorage.removeItem("gpc_pacotes");
    localStorage.removeItem("gpc_custom_moedas");
    localStorage.removeItem("gpc_removed_moedas");
    window.dispatchEvent(new CustomEvent("gpc_meta_orcamentaria_updated"));
  };

  // Import data appending logic
  const handleImportBackup = (data: {
    projetos: Projeto[];
    esforcos: Esforco[];
    distribuicoes: Distribuicao[];
    despesas: Despesa[];
    cotacoes: Cotacao[];
    pacotes?: PacoteConfig[];
    cenarios: Cenario[];
    metaOrcamentaria?: Record<number, number>;
  }) => {
    const idMap: Record<string, string> = {};
    const updatedProjetos = [...projetos];

    // 1. Process projects
    data.projetos.forEach((importedP) => {
      let newId = importedP.id;
      // If there's an ID conflict, change the ID of imported project
      if (projetos.some((p) => p.id === importedP.id)) {
        newId = "p_imp_" + Math.random().toString(36).substring(2, 7) + "_" + Date.now().toString(36);
      }
      idMap[importedP.id] = newId;

      const projectWithNewId: Projeto = {
        ...importedP,
        Disponibilidade: importedP.Disponibilidade !== undefined ? Math.min(100, Math.max(0, Math.floor(Number(importedP.Disponibilidade) || 0))) : 0,
        EATC: importedP.EATC !== undefined ? Math.max(0, Math.floor(Number(importedP.EATC) || 0)) : 0,
        id: newId
      };
      updatedProjetos.push(projectWithNewId);
    });

    // 2. Process efforts
    const updatedEsforcos = [...esforcos];
    data.esforcos.forEach((importedE) => {
      const mappedProjId = idMap[importedE.Projeto_ID];
      if (mappedProjId) {
        const nextId = "e_imp_" + Math.random().toString(36).substring(2, 7) + "_" + Date.now().toString(36);
        updatedEsforcos.push({
          ...importedE,
          id: nextId,
          Projeto_ID: mappedProjId
        });
      }
    });

    // 3. Process distributions
    const updatedDistribuicoes = [...distribuicoes];
    data.distribuicoes.forEach((importedD) => {
      const mappedProjId = idMap[importedD.Projeto_ID];
      if (mappedProjId) {
        const nextId = "dist_imp_" + Math.random().toString(36).substring(2, 7) + "_" + Date.now().toString(36);
        updatedDistribuicoes.push({
          ...importedD,
          id: nextId,
          Projeto_ID: mappedProjId
        });
      }
    });

    // 4. Process despesas
    const updatedDespesas = [...despesas];
    data.despesas.forEach((importedDesp) => {
      const mappedProjId = idMap[importedDesp.Projeto_ID];
      if (mappedProjId) {
        const nextId = "d_imp_" + Math.random().toString(36).substring(2, 7) + "_" + Date.now().toString(36);
        const t = importedDesp.Tipo;
        const a = importedDesp.Aplicacao;
        const ind = importedDesp.Inducao;
        updatedDespesas.push({
          ...importedDesp,
          id: nextId,
          Projeto_ID: mappedProjId,
          Tipo: t && String(t).toUpperCase().startsWith("H") ? "H" : "M",
          Aplicacao: a && String(a).toUpperCase().startsWith("R") ? "R" : "P",
          Inducao: ind === "backlog" || ind === "residual" ? ind : "residual"
        });
      }
    });

    // 5. Process cotacoes (only add non-existing combinations of Moeda + Ano)
    const updatedCotacoes = [...cotacoes];
    data.cotacoes.forEach((importedC) => {
      const alreadyExists = cotacoes.some(
        (c) => c.Moeda === importedC.Moeda && c.Ano === importedC.Ano
      );
      if (!alreadyExists) {
        const nextId = "c_imp_" + Math.random().toString(36).substring(2, 7) + "_" + Date.now().toString(36);
        updatedCotacoes.push({
          ...importedC,
          id: nextId
        });
      }
    });

    // 5.1 Process pacotes
    let updatedPacotes = [...pacotes];
    if (data.pacotes && Array.isArray(data.pacotes)) {
      data.pacotes.forEach((importedP) => {
        const existingIdx = updatedPacotes.findIndex((p) => p.Ano === importedP.Ano);
        if (existingIdx !== -1) {
          updatedPacotes[existingIdx] = {
            ...updatedPacotes[existingIdx],
            descricaoA: importedP.descricaoA || updatedPacotes[existingIdx].descricaoA,
            descricaoB: importedP.descricaoB || updatedPacotes[existingIdx].descricaoB,
            descricaoC: importedP.descricaoC || updatedPacotes[existingIdx].descricaoC,
            descricaoD: importedP.descricaoD || updatedPacotes[existingIdx].descricaoD,
          };
        } else {
          updatedPacotes.push({
            id: "pacote_imp_" + importedP.Ano + "_" + Date.now().toString(36),
            Ano: importedP.Ano,
            descricaoA: importedP.descricaoA || "",
            descricaoB: importedP.descricaoB || "",
            descricaoC: importedP.descricaoC || "",
            descricaoD: importedP.descricaoD || "",
          });
        }
      });
    }

    // 6. Process cenarios
    const importedCenarios: Cenario[] = [];
    if (Array.isArray(data.cenarios)) {
      data.cenarios.forEach((sc) => {
        const mappedProjectIds = sc.selectedProjectIds.map((id) => idMap[id] || id);
        const mappedHorasDeVoo: Record<string, number> = {};
        Object.entries(sc.horasDeVoo).forEach(([key, value]) => {
          const parts = key.split("_");
          const yearStr = parts[parts.length - 1];
          const year = parseInt(yearStr, 10);
          const oldProjId = parts.slice(0, parts.length - 1).join("_");
          const nextProjId = idMap[oldProjId] || oldProjId;
          if (nextProjId && !isNaN(year)) {
            mappedHorasDeVoo[`${nextProjId}_${year}`] = value;
          }
        });

        const nextId = "scen_imp_" + Math.random().toString(36).substring(2, 7) + "_" + Date.now().toString(36);
        importedCenarios.push({
          id: nextId,
          nome: sc.nome,
          initialYear: sc.initialYear,
          finalYear: sc.finalYear,
          selectedProjectIds: mappedProjectIds,
          horasDeVoo: mappedHorasDeVoo
        });
      });
    }

    if (importedCenarios.length > 0) {
      try {
        const savedStr = localStorage.getItem("gpc_dashboard_cenarios");
        let existing: Cenario[] = [];
        if (savedStr) {
          const parsed = JSON.parse(savedStr);
          if (Array.isArray(parsed)) existing = parsed;
        }
        const merged = [...existing, ...importedCenarios];
        localStorage.setItem("gpc_dashboard_cenarios", JSON.stringify(merged));
      } catch (e) {
        // ignore
      }
    }

    if (data.metaOrcamentaria && typeof data.metaOrcamentaria === "object" && !Array.isArray(data.metaOrcamentaria)) {
      try {
        const savedMetaStr = localStorage.getItem("gpc_dashboard_meta_orcamentaria");
        let existingMeta: Record<number, number> = {};
        if (savedMetaStr) {
          const parsedMeta = JSON.parse(savedMetaStr);
          if (typeof parsedMeta === "object" && parsedMeta !== null && !Array.isArray(parsedMeta)) {
            existingMeta = parsedMeta;
          }
        }
        const mergedMeta = { ...existingMeta, ...data.metaOrcamentaria };
        localStorage.setItem("gpc_dashboard_meta_orcamentaria", JSON.stringify(mergedMeta));
        window.dispatchEvent(new CustomEvent("gpc_meta_orcamentaria_updated"));
      } catch (e) {
        // ignore
      }
    }

    // Update state to append
    setProjetos(updatedProjetos);
    setEsforcos(updatedEsforcos);
    setSavedEsforcos(updatedEsforcos);
    setDistribuicoes(updatedDistribuicoes);
    setDespesas(updatedDespesas);
    setCotacoes(updatedCotacoes);
    setPacotes(updatedPacotes);
    
    // Auto shift view to projects panel so user sees imported data instantly
    setSelectedProjetoId("painel");
    setActiveSection("projetos");
  };

  // --- CRUD ACTION HANDLERS ---

  // -- Projeto CRUD --
  const handleReorderProjetos = (newProjetos: Projeto[]) => {
    setProjetos(newProjetos);
  };

  const handleAddProjeto = (newProj: Omit<Projeto, "id">) => {
    const id = "p_" + Date.now().toString(36);
    const created: Projeto = { id, ...newProj };
    setProjetos((prev) => [...prev, created]);
    setSelectedProjetoId(id); // focus on newly created
  };

  const handleUpdateProjeto = (id: string, updated: Omit<Projeto, "id">) => {
    setProjetos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updated } : p))
    );
  };

  const handleDeleteProjeto = (id: string) => {
    // Delete the project
    setProjetos((prev) => prev.filter((p) => p.id !== id));
    
    // Cascade delete associated esforcos
    setEsforcos((prev) => prev.filter((e) => e.Projeto_ID !== id));

    // Cascade delete associated distribuicoes
    setDistribuicoes((prev) => prev.filter((d) => d.Projeto_ID !== id));
    
    // Cascade delete associated despesas
    setDespesas((prev) => prev.filter((d) => d.Projeto_ID !== id));

    // Update selection highlight focus
    setSelectedProjetoId("painel");
  };

  // -- Esforco CRUD --
  const handleAddEsforco = (newEsf: Omit<Esforco, "id">) => {
    // Check if an effort for this project and year already exists
    const existing = savedEsforcos.find(
      (e) => e.Projeto_ID === newEsf.Projeto_ID && e.Ano === newEsf.Ano
    );
    if (existing) {
      handleUpdateEsforco(existing.id, newEsf);
      return;
    }
    const id = "e_" + Date.now().toString(36);
    const updated = [...savedEsforcos, { id, ...newEsf }];
    setSavedEsforcos(updated);
    setEsforcos(updated);
  };

  const handleUpdateEsforco = (id: string, updated: Omit<Esforco, "id">) => {
    const updatedList = savedEsforcos.map((e) => (e.id === id ? { ...e, ...updated } : e));
    setSavedEsforcos(updatedList);
    setEsforcos(updatedList);
  };

  const handleDeleteEsforco = (id: string) => {
    const updated = savedEsforcos.filter((e) => e.id !== id);
    setSavedEsforcos(updated);
    setEsforcos(updated);
  };

  const handleReorderEsforco = (newEsforcos: Esforco[]) => {
    const clean = (newEsforcos || []).filter(Boolean);
    setSavedEsforcos(clean);
    setEsforcos(clean);
  };

  // Sandbox handlers specifically for the Comparison Dashboard Grid
  const handleAddEsforcoSandbox = (newEsf: Omit<Esforco, "id">) => {
    const id = "e_sandbox_" + Date.now().toString(36);
    setEsforcos((prev) => [...prev, { id, ...newEsf }]);
  };

  const handleUpdateEsforcoSandbox = (id: string, updated: Omit<Esforco, "id">) => {
    setEsforcos((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...updated } : e))
    );
  };

  const handleUpdateMultipleEsforcosSandbox = (updates: { Projeto_ID: string; Ano: number; Valor: number }[]) => {
    setEsforcos((prev) => {
      const next = [...prev];
      updates.forEach((u) => {
        const existingIdx = next.findIndex(e => e.Projeto_ID === u.Projeto_ID && e.Ano === u.Ano);
        if (existingIdx !== -1) {
          next[existingIdx] = { ...next[existingIdx], Valor: u.Valor };
        } else {
          const id = "e_sandbox_" + Math.random().toString(36).slice(2, 9);
          next.push({ id, ...u });
        }
      });
      return next;
    });
  };

  const handleResetEsforcosSandbox = () => {
    setEsforcos(savedEsforcos);
  };

  const handleCommitEsforcosDefaults = (updates: { Projeto_ID: string; Ano: number; Valor: number }[]) => {
    if (!updates || updates.length === 0) return;

    const applyUpdates = (list: Esforco[]) => {
      const next = [...list];
      updates.forEach((u) => {
        const existingIdx = next.findIndex(
          (e) => e.Projeto_ID === u.Projeto_ID && e.Ano === u.Ano
        );
        if (existingIdx !== -1) {
          next[existingIdx] = { ...next[existingIdx], Valor: u.Valor };
        } else {
          const id = "e_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
          next.push({ id, ...u });
        }
      });
      return next;
    };

    setSavedEsforcos((prev) => applyUpdates(prev));
    setEsforcos((prev) => applyUpdates(prev));
  };

  // -- Distribuicao CRUD --
  const handleAddDistribuicao = (newDist: Omit<Distribuicao, "id">) => {
    const id = "dist_" + Date.now().toString(36);
    setDistribuicoes((prev) => [...prev, { id, ...newDist }]);
  };

  const handleUpdateDistribuicao = (id: string, updated: Omit<Distribuicao, "id">) => {
    setDistribuicoes((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updated } : d))
    );
  };

  const handleDeleteDistribuicao = (id: string) => {
    setDistribuicoes((prev) => prev.filter((d) => d.id !== id));
  };

  // -- Despesa CRUD --
  const handleAddDespesa = (newDesp: Omit<Despesa, "id">, insertAfterId?: string) => {
    const id = "d_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    setDespesas((prev) => {
      if (insertAfterId) {
        const idx = prev.findIndex((d) => d.id === insertAfterId);
        if (idx !== -1) {
          const next = [...prev];
          next.splice(idx + 1, 0, { id, ...newDesp });
          return next;
        }
      }
      return [...prev, { id, ...newDesp }];
    });
  };

  const handleUpdateDespesa = (id: string, updated: Omit<Despesa, "id">) => {
    setDespesas((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updated } : d))
    );
  };

  const handleDeleteDespesa = (id: string) => {
    setDespesas((prev) => prev.filter((d) => d.id !== id));
  };

  const handleReorderDespesas = (newDespesas: Despesa[]) => {
    setDespesas((newDespesas || []).filter(Boolean));
  };

  // -- Cotacao CRUD --
  const handleAddCotacao = (newCot: Omit<Cotacao, "id">) => {
    const id = "c_" + Date.now().toString(36);
    setCotacoes((prev) => [...prev, { id, ...newCot }]);
  };

  const handleAddMoeda = (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    setRemovedDefaultMoedas((prev) => prev.filter((m) => m !== normalized));
    setCustomMoedas((prev) => {
      if (MOEDA_OPTIONS.includes(normalized) || prev.includes(normalized)) {
        return prev;
      }
      return [...prev, normalized];
    });
  };

  const handleRemoveMoeda = (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    setCustomMoedas((prev) => prev.filter((m) => m !== normalized));
    if (MOEDA_OPTIONS.includes(normalized)) {
      setRemovedDefaultMoedas((prev) =>
        prev.includes(normalized) ? prev : [...prev, normalized]
      );
    }
    setCotacoes((prev) => prev.filter((c) => c.Moeda !== normalized));
  };

  const handleRemoveAnoCotacoes = (ano: number) => {
    setCotacoes((prev) => prev.filter((c) => c.Ano !== ano));
  };

  const handleUpdateCotacao = (id: string, updated: Omit<Cotacao, "id">) => {
    setCotacoes((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
    );
  };

  const handleDeleteCotacao = (id: string) => {
    setCotacoes((prev) => prev.filter((c) => c.id !== id));
  };

  const handleReorderCotacao = (reordered: Cotacao[]) => {
    setCotacoes(reordered);
  };

  // -- Pacote CRUD Handlers --
  const handleSavePacote = (ano: number, descA: string, descB: string, descC: string, descD: string) => {
    setPacotes((prev) => {
      const existingIdx = prev.findIndex((p) => p.Ano === ano);
      if (existingIdx !== -1) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          descricaoA: descA,
          descricaoB: descB,
          descricaoC: descC,
          descricaoD: descD,
        };
        return next;
      } else {
        const newPacote: PacoteConfig = {
          id: "pacote_" + ano + "_" + Date.now().toString(36),
          Ano: ano,
          descricaoA: descA,
          descricaoB: descB,
          descricaoC: descC,
          descricaoD: descD,
        };
        return [...prev, newPacote];
      }
    });
  };

  const handleDeletePacote = (id: string, ano?: number) => {
    setPacotes((prev) => prev.filter((p) => p.id !== id && (ano === undefined || p.Ano !== ano)));
  };

  const handleDuplicatePacote = (origemAno: number, destinoAno: number) => {
    setPacotes((prev) => {
      const source = prev.find((p) => p.Ano === origemAno);
      if (!source) return prev;
      const filtered = prev.filter((p) => p.Ano !== destinoAno);
      const duplicated: PacoteConfig = {
        id: "pacote_" + destinoAno + "_" + Date.now().toString(36),
        Ano: destinoAno,
        descricaoA: source.descricaoA,
        descricaoB: source.descricaoB,
        descricaoC: source.descricaoC,
        descricaoD: source.descricaoD,
      };
      return [...filtered, duplicated];
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-850" id="main-layout-root">
      
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white shadow-md border-b border-slate-800" id="top-navbar">
        <div className="max-w-none mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 flex items-center justify-between h-16">
          
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3">
            <img
              src="/favicon.png"
              alt="LimiteLog Icon"
              className="w-8 h-8 rounded-lg bg-slate-800 p-0.5 border border-slate-700/80 shadow-xs object-contain"
            />
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white uppercase">LimiteLog</h1>
              <p className="text-[10px] text-slate-400 font-medium">Calculadora Logística</p>
            </div>
          </div>

          {/* Section Selector */}
          <nav className="flex items-center gap-2">
            <button
              onClick={() => setActiveSection("projetos")}
              id="nav-section-projetos"
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeSection === "projetos"
                  ? "bg-slate-800 text-indigo-400 border border-slate-700/80 shadow-xs"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <FolderKanban className="w-4 h-4" />
              Projetos
            </button>

            <button
              onClick={() => setActiveSection("analitico")}
              id="nav-section-analitico"
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeSection === "analitico"
                  ? "bg-slate-800 text-indigo-400 border border-slate-700/80 shadow-xs"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Analítico
            </button>

            <button
              onClick={() => setActiveSection("cotacoes")}
              id="nav-section-cotacoes"
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeSection === "cotacoes"
                  ? "bg-slate-800 text-indigo-400 border border-slate-700/80 shadow-xs"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Globe className="w-4 h-4" />
              Cotações
              <span className="bg-slate-700 text-[9px] text-slate-300 font-mono px-1.5 py-0.5 rounded-full font-bold">
                {cotacoes.length}
              </span>
            </button>

            <button
              onClick={() => setActiveSection("pacotes")}
              id="nav-section-pacotes"
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeSection === "pacotes"
                  ? "bg-slate-800 text-indigo-400 border border-slate-700/80 shadow-xs"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Package className="w-4 h-4" />
              Pacotes
              <span className="bg-slate-700 text-[9px] text-slate-300 font-mono px-1.5 py-0.5 rounded-full font-bold">
                {pacotes.length}
              </span>
            </button>

            <button
              onClick={() => setActiveSection("manual")}
              id="nav-section-manual"
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeSection === "manual"
                  ? "bg-slate-800 text-indigo-400 border border-slate-700/80 shadow-xs"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Manual
            </button>

            <button
              onClick={() => setActiveSection("backup")}
              id="nav-section-backup"
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeSection === "backup"
                  ? "bg-slate-800 text-indigo-400 border border-slate-700/80 shadow-xs"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <Database className="w-4 h-4" />
              Backup
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-none w-full mx-auto p-3 sm:p-4 lg:p-5 xl:p-5 flex flex-col gap-5" id="main-viewports-container">
        {activeSection === "projetos" ? (
          /* Flex Split Pane Layout supporting resizable sidebar */
          <div className="flex flex-col lg:flex-row gap-6 items-stretch flex-1" id="projetos-split-pane-grid">
            
            {/* Left Panel: Searchable Project Sidebar List */}
            <section 
              className={`flex flex-col min-h-[300px] lg:min-h-0 shrink-0 ${isSidebarCollapsed ? "w-full lg:w-16" : "w-full lg:w-[var(--sidebar-width)]"}`} 
              style={!isSidebarCollapsed ? { "--sidebar-width": `${sidebarWidth}px` } as React.CSSProperties : {}}
              id="sidebar-left-panel"
            >
              <ProjetoList
                projetos={projetos}
                selectedProjetoId={selectedProjetoId}
                onSelectProjeto={(id) => {
                  setSelectedProjetoId(id);
                  // Ensure we reset to first tab on project shift to keep it consistent
                  setActiveTab("despesas");
                }}
                onAddProjeto={handleAddProjeto}
                onReorderProjetos={handleReorderProjetos}
                isSidebarCollapsed={isSidebarCollapsed}
                onToggleCollapse={handleToggleSidebar}
                onAdjustWidth={handleAdjustSidebarWidth}
              />
            </section>

            {/* Split Resizer handle - visible only when sidebar is expanded on desktop */}
            {!isSidebarCollapsed && (
              <div 
                className="hidden lg:block w-1 cursor-col-resize self-stretch transition-all hover:bg-indigo-400 active:bg-indigo-600 rounded-full z-10 -mx-3.5 bg-slate-200/50"
                onMouseDown={handleMouseDown}
                title="Arraste para redimensionar a barra lateral"
                id="sidebar-drag-resizer"
              />
            )}

            {/* Right Panel: Content tabs (Span 8 or Span 11 if collapsed) */}
            <section className={`transition-all duration-300 flex flex-col mt-4 lg:mt-0 ${isSidebarCollapsed ? "flex-1 lg:pl-1" : "flex-1 min-w-0"}`} id="content-right-panel">
              {selectedProjetoId === "painel" || !selectedProjeto ? (
                <PainelDashboard
                  projetos={projetos}
                  despesas={despesas}
                  esforcos={esforcos}
                  distribuicoes={distribuicoes}
                  cotacoes={cotacoes}
                  onSelectProjeto={(id) => {
                    setSelectedProjetoId(id);
                    setActiveTab("despesas");
                  }}
                  getExchangeRate={getExchangeRate}
                  onAddEsforco={handleAddEsforcoSandbox}
                  onUpdateEsforco={handleUpdateEsforcoSandbox}
                  onUpdateMultipleEsforcosSandbox={handleUpdateMultipleEsforcosSandbox}
                  onResetEsforcosSandbox={handleResetEsforcosSandbox}
                  onCommitEsforcosDefaults={handleCommitEsforcosDefaults}
                />
              ) : (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs flex flex-col h-full overflow-hidden" id="project-details-active-state">
                  
                  {/* Select Project Header with Metadata & Quick Stats Card */}
                  <div className="p-5 sm:p-6 border-b border-slate-100 bg-slate-50/40" id="selected-project-billboard">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
                      <div>
                        {/* Parque Badge + Title */}
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <span className={`px-2.5 py-0.5 text-[10px] font-bold tracking-wider border rounded-full font-mono uppercase select-none transition-colors ${getParqueStyles(selectedProjeto.Parque)}`}>
                            {selectedProjeto.Parque}
                          </span>
                          <span className="text-xs text-slate-400 font-mono font-medium">
                            SILOMS: {selectedProjeto.SILOMS}
                          </span>
                          {selectedProjeto.Motor && (
                            <span className="text-xs text-slate-400 font-mono font-medium before:content-['|'] before:mx-1.5 before:text-slate-200">
                              Motor: {selectedProjeto.Motor}
                            </span>
                          )}
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                          {selectedProjeto.Sigla}
                        </h2>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-xl">
                          {selectedProjeto.Nomenclatura}
                        </p>
                      </div>

                      {/* Display Project Managers Details */}
                      <div className="flex items-center gap-3 shrink-0" id="quick-indicators">
                        {/* Gerente (DIRMAB) */}
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5 shadow-2xs text-left" title="Gerência DIRMAB">
                          <span className="text-[10px] uppercase font-sans font-semibold tracking-wider text-slate-400 block mb-0.5">Gerente (DIRMAB)</span>
                          <span className="text-xs font-bold text-slate-800">
                            {selectedProjeto.GerenteDirmab || "Não definido"}
                          </span>
                        </div>

                        {/* Coordenador (PARQUE) */}
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5 shadow-2xs text-left" title="Coordenação do Parque/PAMA">
                          <span className="text-[10px] uppercase font-sans font-semibold tracking-wider text-slate-400 block mb-0.5">Coordenador (PARQUE)</span>
                          <span className="text-xs font-bold text-slate-800">
                            {selectedProjeto.CoordenadorParque || "Não definido"}
                          </span>
                        </div>

                        {/* Gerente (COPAC) */}
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5 shadow-2xs text-left" title="Gerência COPAC">
                          <span className="text-[10px] uppercase font-sans font-semibold tracking-wider text-slate-400 block mb-0.5">Gerente (COPAC)</span>
                          <span className="text-xs font-bold text-slate-800">
                            {selectedProjeto.GerenteCopac || "Não definido"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Navigation Tabs Selector */}
                    <div className="flex items-center gap-1 border-b border-slate-200 pt-1" id="project-tabbar">
                      <button
                        onClick={() => setActiveTab("despesas")}
                        id="tab-btn-despesas"
                        className={`px-4 py-2 text-xs font-bold transition-all relative top-[1px] cursor-pointer ${
                          activeTab === "despesas"
                            ? "text-indigo-600 border-b-2 border-indigo-600"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Coins className="w-3.5 h-3.5" />
                          Despesas ({projectDespesas.length})
                        </span>
                      </button>

                      <button
                        onClick={() => setActiveTab("esforco")}
                        id="tab-btn-esforco"
                        className={`px-4 py-2 text-xs font-bold transition-all relative top-[1px] cursor-pointer ${
                          activeTab === "esforco"
                            ? "text-indigo-600 border-b-2 border-indigo-600"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5" />
                          Esforço ({projectEsforcos.length})
                        </span>
                      </button>

                      <button
                        onClick={() => setActiveTab("distribuicao")}
                        id="tab-btn-distribuicao"
                        className={`px-4 py-2 text-xs font-bold transition-all relative top-[1px] cursor-pointer ${
                          activeTab === "distribuicao"
                            ? "text-indigo-600 border-b-2 border-indigo-600"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5" />
                          Distribuição ({projectDistribuicoes.length})
                        </span>
                      </button>

                      <button
                        onClick={() => setActiveTab("detalhe")}
                        id="tab-btn-detalhes"
                        className={`px-4 py-2 text-xs font-bold transition-all relative top-[1px] cursor-pointer relative ${
                          activeTab === "detalhe"
                            ? "text-indigo-600 border-b-2 border-indigo-600"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5" />
                          Configuração
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Render Conditional Content Tab Views */}
                  <div className="p-6 flex-1 bg-white" id="rendered-project-tab-view">
                    {activeTab === "despesas" && (
                      <DespesasTab
                        projetoId={selectedProjeto.id}
                        despesas={despesas}
                        cotacoes={cotacoes}
                        esforcos={esforcos}
                        onAddDespesa={handleAddDespesa}
                        onUpdateDespesa={handleUpdateDespesa}
                        onDeleteDespesa={handleDeleteDespesa}
                        onReorderDespesas={handleReorderDespesas}
                      />
                    )}

                    {activeTab === "esforco" && (
                      <EsforcosTab
                        projetoId={selectedProjeto.id}
                        esforcos={esforcos}
                        onAddEsforco={handleAddEsforco}
                        onUpdateEsforco={handleUpdateEsforco}
                        onDeleteEsforco={handleDeleteEsforco}
                        onReorderEsforco={handleReorderEsforco}
                      />
                    )}

                    {activeTab === "distribuicao" && (
                      <DistribuicoesTab
                        projetoId={selectedProjeto.id}
                        distribuicoes={distribuicoes}
                        onAddDistribuicao={handleAddDistribuicao}
                        onUpdateDistribuicao={handleUpdateDistribuicao}
                        onDeleteDistribuicao={handleDeleteDistribuicao}
                      />
                    )}

                    {activeTab === "detalhe" && (
                      <DetalheTab
                        projeto={selectedProjeto}
                        onUpdateProjeto={handleUpdateProjeto}
                        onDeleteProjeto={handleDeleteProjeto}
                      />
                    )}
                  </div>

                </div>
              )}
            </section>

          </div>
        ) : activeSection === "analitico" ? (
          /* Módulo Analítico Integrado View */
          <div className="flex-1" id="integrated-analitico-view-pane">
            <AnaliticoView
              projetos={projetos}
              esforcos={esforcos}
              distribuicoes={distribuicoes}
              despesas={despesas}
              cotacoes={cotacoes}
              getExchangeRate={getExchangeRate}
            />
          </div>
        ) : activeSection === "cotacoes" ? (
          /* Autonomous Currency Rate Management View */
          <div className="flex-1" id="autonomous-cotacoes-view">
            <CotacoesView
              cotacoes={cotacoes}
              despesas={despesas}
              customMoedas={customMoedas}
              removedDefaultMoedas={removedDefaultMoedas}
              onAddMoeda={handleAddMoeda}
              onRemoveMoeda={handleRemoveMoeda}
              onRemoveAno={handleRemoveAnoCotacoes}
              onAddCotacao={handleAddCotacao}
              onUpdateCotacao={handleUpdateCotacao}
              onDeleteCotacao={handleDeleteCotacao}
              onReorderCotacao={handleReorderCotacao}
            />
          </div>
        ) : activeSection === "pacotes" ? (
          /* Autonomous Priority Packages (A, B, C, D) Management View */
          <div className="flex-1" id="autonomous-pacotes-view">
            <PacotesView
              pacotes={pacotes}
              onSavePacote={handleSavePacote}
              onDeletePacote={handleDeletePacote}
              onDuplicatePacote={handleDuplicatePacote}
            />
          </div>
        ) : activeSection === "manual" ? (
          /* Interactive User Manual View */
          <div className="flex-1" id="manual-view-pane">
            <ManualView />
          </div>
        ) : (
          /* Backup and Import Management View */
          <div className="flex-1" id="backup-view-pane">
            <BackupView
              projetos={projetos}
              esforcos={esforcos}
              distribuicoes={distribuicoes}
              despesas={despesas}
              cotacoes={cotacoes}
              pacotes={pacotes}
              onImportBackup={handleImportBackup}
              onResetApp={handleResetApp}
              onRestoreOriginals={handleResetToFactoryData}
            />
          </div>
        )}
      </main>

      {/* Persistent Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 font-sans text-center text-xs text-slate-400 mt-auto" id="main-footer">
        <div className="max-w-none mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <p>© {new Date().getFullYear()} Gestão de Projetos e Custos. Desenvolvido para finalidades de planejamento militar.</p>
          <div className="flex items-center gap-3 text-[10px] uppercase font-semibold text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Offline-first LocalStorage Ativo" />
            <span className="text-emerald-700">Modo Offline Local Ativo</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
