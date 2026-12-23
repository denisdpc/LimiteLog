import React from "react";
import { Projeto } from "../types";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";
import { Camera, Loader2, Check, Activity, TrendingUp, BarChart2 } from "lucide-react";
import { toJpeg } from "html-to-image";

export type StackDimension = "uso" | "inducao" | "pacote" | "despesa" | "projeto" | "moeda";

export interface DimensionOptionInfo {
  key: string;
  hex: string;
  label: string;
  bg: string;
  text: string;
  border: string;
  lightBg: string;
}

export const PROJECT_COLOR_POOL: { bg: string; border: string; hex: string; lightBg: string; text: string }[] = [
  { bg: "bg-indigo-500", border: "border-indigo-600", hex: "#6366f1", lightBg: "bg-indigo-50", text: "text-indigo-700" },
  { bg: "bg-emerald-500", border: "border-emerald-600", hex: "#10b981", lightBg: "bg-emerald-50", text: "text-emerald-700" },
  { bg: "bg-amber-500", border: "border-amber-600", hex: "#f59e0b", lightBg: "bg-amber-50", text: "text-amber-700" },
  { bg: "bg-sky-500", border: "border-sky-600", hex: "#0ea5e9", lightBg: "bg-sky-50", text: "text-sky-700" },
  { bg: "bg-violet-500", border: "border-violet-600", hex: "#8b5cf6", lightBg: "bg-violet-50", text: "text-violet-700" },
  { bg: "bg-rose-500", border: "border-rose-600", hex: "#f43f5e", lightBg: "bg-rose-50", text: "text-rose-700" },
  { bg: "bg-teal-500", border: "border-teal-600", hex: "#14b8a6", lightBg: "bg-teal-50", text: "text-teal-700" },
  { bg: "bg-fuchsia-500", border: "border-fuchsia-600", hex: "#d946ef", lightBg: "bg-fuchsia-50", text: "text-fuchsia-700" },
  { bg: "bg-orange-500", border: "border-orange-600", hex: "#f97316", lightBg: "bg-orange-50", text: "text-orange-700" },
  { bg: "bg-cyan-500", border: "border-cyan-600", hex: "#06b6d4", lightBg: "bg-cyan-50", text: "text-cyan-700" },
];

export const USO_COLOR_CONFIG: Record<
  string,
  DimensionOptionInfo
> = {
  apoio: { key: "apoio", hex: "#3b82f6", label: "Apoio", bg: "bg-blue-500", text: "text-blue-700", border: "border-blue-500", lightBg: "bg-blue-50" },
  assento: { key: "assento", hex: "#f43f5e", label: "Assento", bg: "bg-rose-500", text: "text-rose-700", border: "border-rose-500", lightBg: "bg-rose-50" },
  bélico: { key: "bélico", hex: "#dc2626", label: "Bélico", bg: "bg-red-600", text: "text-red-700", border: "border-red-500", lightBg: "bg-red-50" },
  capacitação: { key: "capacitação", hex: "#a855f7", label: "Capacitação", bg: "bg-purple-500", text: "text-purple-700", border: "border-purple-500", lightBg: "bg-purple-50" },
  célula: { key: "célula", hex: "#10b981", label: "Célula", bg: "bg-emerald-500", text: "text-emerald-700", border: "border-emerald-500", lightBg: "bg-emerald-50" },
  engenharia: { key: "engenharia", hex: "#f97316", label: "Engenharia", bg: "bg-orange-500", text: "text-orange-700", border: "border-orange-500", lightBg: "bg-orange-50" },
  GPS: { key: "GPS", hex: "#0ea5e9", label: "GPS", bg: "bg-sky-500", text: "text-sky-700", border: "border-sky-500", lightBg: "bg-sky-50" },
  modernização: { key: "modernização", hex: "#6366f1", label: "Modernização", bg: "bg-indigo-500", text: "text-indigo-700", border: "border-indigo-500", lightBg: "bg-indigo-50" },
  motor: { key: "motor", hex: "#f59e0b", label: "Motor", bg: "bg-amber-500", text: "text-amber-700", border: "border-amber-500", lightBg: "bg-amber-50" },
  publicação: { key: "publicação", hex: "#eab308", label: "Publicação", bg: "bg-yellow-500", text: "text-yellow-800", border: "border-yellow-500", lightBg: "bg-yellow-50" },
  "total care": { key: "total care", hex: "#d946ef", label: "Total Care", bg: "bg-fuchsia-500", text: "text-fuchsia-700", border: "border-fuchsia-500", lightBg: "bg-fuchsia-50" },
  sensor: { key: "sensor", hex: "#14b8a6", label: "Sensor", bg: "bg-teal-500", text: "text-teal-700", border: "border-teal-500", lightBg: "bg-teal-50" },
  outros: { key: "outros", hex: "#64748b", label: "Outros", bg: "bg-slate-500", text: "text-slate-700", border: "border-slate-500", lightBg: "bg-slate-50" },
};

export const INDUCAO_COLOR_CONFIG: Record<string, DimensionOptionInfo> = {
  residual: { key: "residual", hex: "#10b981", label: "Residual", bg: "bg-emerald-500", text: "text-emerald-700", border: "border-emerald-500", lightBg: "bg-emerald-50" },
  backlog: { key: "backlog", hex: "#3b82f6", label: "Backlog", bg: "bg-blue-500", text: "text-blue-700", border: "border-blue-500", lightBg: "bg-blue-50" },
};

export const PACOTE_COLOR_CONFIG: Record<string, DimensionOptionInfo> = {
  blue: { key: "blue", hex: "#3b82f6", label: "Pacote A", bg: "bg-blue-500", text: "text-blue-700", border: "border-blue-500", lightBg: "bg-blue-50" },
  green: { key: "green", hex: "#10b981", label: "Pacote B", bg: "bg-emerald-500", text: "text-emerald-700", border: "border-emerald-500", lightBg: "bg-emerald-50" },
  yellow: { key: "yellow", hex: "#f59e0b", label: "Pacote C", bg: "bg-amber-500", text: "text-amber-700", border: "border-amber-500", lightBg: "bg-amber-50" },
  red: { key: "red", hex: "#f43f5e", label: "Pacote D", bg: "bg-rose-500", text: "text-rose-700", border: "border-rose-500", lightBg: "bg-rose-50" },
};

export const TIPO_DESPESA_COLOR_CONFIG: Record<string, DimensionOptionInfo> = {
  "MENSAL + RECORRENTE": { key: "MENSAL + RECORRENTE", hex: "#6366f1", label: "MENSAL + RECORRENTE", bg: "bg-indigo-500", text: "text-indigo-700", border: "border-indigo-500", lightBg: "bg-indigo-50" },
  "MENSAL + PONTUAL": { key: "MENSAL + PONTUAL", hex: "#f59e0b", label: "MENSAL + PONTUAL", bg: "bg-amber-500", text: "text-amber-700", border: "border-amber-500", lightBg: "bg-amber-50" },
  "HORA + RECORRENTE": { key: "HORA + RECORRENTE", hex: "#10b981", label: "HORA + RECORRENTE", bg: "bg-emerald-500", text: "text-emerald-700", border: "border-emerald-500", lightBg: "bg-emerald-50" },
  "HORA + PONTUAL": { key: "HORA + PONTUAL", hex: "#f43f5e", label: "HORA + PONTUAL", bg: "bg-rose-500", text: "text-rose-700", border: "border-rose-500", lightBg: "bg-rose-50" },
};

export const MOEDA_COLOR_CONFIG: Record<string, DimensionOptionInfo> = {
  BRL: { key: "BRL", hex: "#10b981", label: "BRL", bg: "bg-emerald-500", text: "text-emerald-700", border: "border-emerald-500", lightBg: "bg-emerald-50" },
  USD: { key: "USD", hex: "#3b82f6", label: "USD", bg: "bg-blue-500", text: "text-blue-700", border: "border-blue-500", lightBg: "bg-blue-50" },
  GBP: { key: "GBP", hex: "#8b5cf6", label: "GBP", bg: "bg-violet-500", text: "text-violet-700", border: "border-violet-500", lightBg: "bg-violet-50" },
  EUR: { key: "EUR", hex: "#6366f1", label: "EUR", bg: "bg-indigo-500", text: "text-indigo-700", border: "border-indigo-500", lightBg: "bg-indigo-50" },
  SEK: { key: "SEK", hex: "#f59e0b", label: "SEK", bg: "bg-amber-500", text: "text-amber-700", border: "border-amber-500", lightBg: "bg-amber-50" },
};

export const getMoedaColorInfo = (moeda: string): DimensionOptionInfo => {
  const key = (moeda || "BRL").trim();
  if (MOEDA_COLOR_CONFIG[key]) {
    return MOEDA_COLOR_CONFIG[key];
  }
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = PROJECT_COLOR_POOL[Math.abs(hash) % PROJECT_COLOR_POOL.length];
  return {
    key,
    hex: c.hex,
    label: key,
    bg: c.bg,
    text: c.text,
    border: c.border,
    lightBg: c.lightBg,
  };
};

export const getUsoColorInfo = (uso: string) => {
  if (USO_COLOR_CONFIG[uso]) {
    return USO_COLOR_CONFIG[uso];
  }
  let hash = 0;
  for (let i = 0; i < (uso || "").length; i++) {
    hash = uso.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return {
    key: uso,
    hex: `hsl(${hue}, 70%, 50%)`,
    label: (uso || "").charAt(0).toUpperCase() + (uso || "").slice(1),
    bg: "bg-slate-500",
    text: "text-slate-700",
    border: "border-slate-400",
    lightBg: "bg-slate-50",
  };
};

export const getDimensionColorInfo = (
  dim: StackDimension,
  key: string,
  projetos?: Projeto[]
): DimensionOptionInfo => {
  if (dim === "projeto") {
    const prj = projetos?.find((p) => p.id === key || p.Sigla === key);
    const label = prj ? prj.Sigla : key;

    let colorIdx = -1;
    if (projetos && projetos.length > 0) {
      colorIdx = projetos.findIndex((p) => p.id === key || p.Sigla === key);
    }
    if (colorIdx === -1) {
      let hash = 0;
      for (let i = 0; i < (key || "").length; i++) {
        hash = key.charCodeAt(i) + ((hash << 5) - hash);
      }
      colorIdx = Math.abs(hash) % PROJECT_COLOR_POOL.length;
    } else {
      colorIdx = colorIdx % PROJECT_COLOR_POOL.length;
    }

    const c = PROJECT_COLOR_POOL[colorIdx];
    return {
      key,
      hex: c.hex,
      label,
      bg: c.bg,
      text: c.text,
      border: c.border,
      lightBg: c.lightBg,
    };
  }
  if (dim === "inducao") {
    return INDUCAO_COLOR_CONFIG[key] || {
      key,
      hex: "#64748b",
      label: key === "backlog" ? "Backlog" : "Residual",
      bg: "bg-slate-500",
      text: "text-slate-700",
      border: "border-slate-400",
      lightBg: "bg-slate-50",
    };
  }
  if (dim === "pacote") {
    return PACOTE_COLOR_CONFIG[key] || {
      key,
      hex: "#64748b",
      label: `Pacote ${key.toUpperCase()}`,
      bg: "bg-slate-500",
      text: "text-slate-700",
      border: "border-slate-400",
      lightBg: "bg-slate-50",
    };
  }
  if (dim === "despesa") {
    return TIPO_DESPESA_COLOR_CONFIG[key] || {
      key,
      hex: "#64748b",
      label: key,
      bg: "bg-slate-500",
      text: "text-slate-700",
      border: "border-slate-400",
      lightBg: "bg-slate-50",
    };
  }
  if (dim === "moeda") {
    return getMoedaColorInfo(key);
  }
  return getUsoColorInfo(key);
};

export interface UsoChartDataEntry {
  year: number;
  yearLabel: string;
  total: number;
  esforco?: number;
  tda?: number;
  [categoryKey: string]: number | string | undefined;
}

interface UsoChartProps {
  usoChartData: UsoChartDataEntry[];
  activeCategories: string[];
  stackDimension?: StackDimension;
  clickedSegment: { year: number; groupByKey?: string; tab: string; stackDimension?: string } | null;
  setClickedSegment: (val: { year: number; groupByKey?: string; tab: string; stackDimension?: string } | null) => void;
  hoveredUso: { year: number; total: number; breakdown: Record<string, number>; esforco?: number; tda?: number } | null;
  setHoveredUso: (val: { year: number; total: number; breakdown: Record<string, number>; esforco?: number; tda?: number } | null) => void;
  projetos: Projeto[];
  selectedProjectIds: string[];
  isExporting?: boolean;
  grandTotal?: number;
  exportRef?: React.Ref<HTMLDivElement>;
  onExportJpg?: () => void;
  exportSuccess?: boolean;
}

export default function UsoChart({
  usoChartData,
  activeCategories,
  stackDimension = "uso",
  clickedSegment,
  setClickedSegment,
  hoveredUso,
  setHoveredUso,
  projetos = [],
  selectedProjectIds = [],
  isExporting = false,
  grandTotal,
  exportRef,
  onExportJpg,
  exportSuccess = false,
}: UsoChartProps) {
  const dimensionTitle =
    stackDimension === "inducao"
      ? "Tipo de Indução"
      : stackDimension === "pacote"
      ? "Pacote"
      : stackDimension === "despesa"
      ? "Tipo de Despesa"
      : stackDimension === "projeto"
      ? "Projetos"
      : stackDimension === "moeda"
      ? "Moeda"
      : "Categoria de Uso";

  const computedGrandTotal =
    grandTotal !== undefined
      ? grandTotal
      : usoChartData.reduce((acc, d) => acc + (Number(d.total) || 0), 0);

  // Toggle state for displaying bars and secondary right scales/lines
  const [showBars, setShowBars] = React.useState(true);
  const [showTda, setShowTda] = React.useState(false);
  const [showEsforco, setShowEsforco] = React.useState(false);

  // Keep hovered data in sync with current dataset & dimension for the retained year
  React.useEffect(() => {
    if (hoveredUso) {
      const found = usoChartData.find((d) => d.year === hoveredUso.year);
      if (found) {
        const breakdown: Record<string, number> = {};
        activeCategories.forEach((catKey) => {
          const val = Number(found[catKey] || 0);
          if (val > 0) {
            breakdown[catKey] = val;
          }
        });
        const currentEffort = Number(found.esforco) || 0;
        const currentTda = Number(found.tda) || 0;
        if (
          found.total !== hoveredUso.total ||
          currentEffort !== (hoveredUso.esforco ?? 0) ||
          currentTda !== (hoveredUso.tda ?? 0) ||
          JSON.stringify(breakdown) !== JSON.stringify(hoveredUso.breakdown)
        ) {
          setHoveredUso({
            year: found.year,
            total: found.total,
            esforco: currentEffort,
            tda: currentTda,
            breakdown,
          });
        }
      }
    }
  }, [usoChartData, activeCategories, stackDimension, hoveredUso, setHoveredUso]);

  const numBars = Math.max(1, usoChartData.length);
  const isEsforcoLeft = !showBars && showEsforco;
  const isTdaLeft = !showBars && !showEsforco && showTda;
  const hasRightTda = showTda && !isTdaLeft;
  const hasRightEsforco = showEsforco && !isEsforcoLeft;
  const hasBothRightAxes = hasRightTda && hasRightEsforco;
  const hasRightAxis = hasRightTda || hasRightEsforco;
  const esforcoAxisId = isEsforcoLeft ? "leftEsforco" : "rightEsforco";
  const tdaAxisId = isTdaLeft ? "leftTda" : "rightTda";
  // Calculate proportional chart width so bars sit close together rather than spread across empty space
  // Expands slightly when secondary right Y-axes are enabled, increased by around 30% as requested
  const baseChartWidth = Math.max(
    hasBothRightAxes ? 430 : hasRightAxis ? 390 : 340,
    Math.min(800, (hasBothRightAxes ? 220 : hasRightAxis ? 180 : 140) + numBars * 72)
  );
  const chartWidth = Math.round(baseChartWidth * 1.3);
  const dynamicBarSize = Math.round(
    (numBars <= 2 ? 48 : numBars <= 5 ? 46 : numBars <= 8 ? 38 : 32) * 1.25
  );

  // Dynamic legend height calculation to prevent legend items from overlapping with the bars/chart area
  const itemsPerRow = Math.max(4, Math.floor((chartWidth - 90) / 70));
  const legendRows = showBars ? Math.max(1, Math.ceil(activeCategories.length / itemsPerRow)) : 0;
  const dynamicLegendHeight = showBars ? Math.max(52, legendRows * 24 + 32) : 10;
  const dynamicChartHeight = Math.max(340, 290 + dynamicLegendHeight);

  // Export HOVER detail card as JPG
  const [isExportingHover, setIsExportingHover] = React.useState(false);
  const [hoverExportSuccess, setHoverExportSuccess] = React.useState(false);
  const hoverExportRef = React.useRef<HTMLDivElement>(null);

  const handleExportHoverJpg = async () => {
    const element =
      hoverExportRef.current ||
      document.getElementById("uso-hover-export-area") ||
      document.getElementById("uso-hover-breakdown-list");
    if (!element || isExportingHover || !hoveredUso) return;

    setIsExportingHover(true);
    setHoverExportSuccess(false);

    try {
      await new Promise((resolve) => setTimeout(resolve, 150));

      const fullWidth = Math.max(element.scrollWidth, element.offsetWidth, element.clientWidth);
      const fullHeight = Math.max(element.scrollHeight, element.offsetHeight, element.clientHeight);

      const dataUrl = await toJpeg(element, {
        quality: 0.95,
        backgroundColor: "#ffffff",
        pixelRatio: 2,
        width: fullWidth,
        height: fullHeight,
        style: {
          height: `${fullHeight}px`,
          maxHeight: "none",
          overflow: "visible",
          backgroundColor: "#ffffff",
        },
        filter: (node: Node) => {
          if (node instanceof HTMLElement && node.classList.contains("no-export")) {
            return false;
          }
          return true;
        },
      });

      const link = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      link.download = `detalhamento-ano-${hoveredUso.year}-${stackDimension}-${dateStr}.jpg`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setHoverExportSuccess(true);
      setTimeout(() => setHoverExportSuccess(false), 2500);
    } catch (err) {
      console.error("Erro ao gerar imagem JPG do detalhamento:", err);
    } finally {
      setIsExportingHover(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start justify-center pt-4 w-full">
      {/* Chart container + Total Acumulado below it for export and visual grouping */}
      <div
        ref={exportRef}
        id="uso-chart-export-area"
        className="flex flex-col items-center bg-white p-3 sm:p-4 rounded-xl border border-slate-150/80 shrink-0"
        style={{
          width: `${chartWidth}px`,
          maxWidth: "100%",
        }}
      >
        {/* Toggle toolbar directly above the chart legend */}
        <div
          id="uso-chart-legend-top-bar"
          className="w-full flex items-center justify-between pb-1.5 px-2 no-export"
        >
          <span className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">
            {showBars
              ? showEsforco && showTda
                ? "Custo (BRL), Esforço (HV) & TDA (un.)"
                : showEsforco
                ? "Custo (BRL) & Esforço (HV)"
                : showTda
                ? "Custo (BRL) & TDA (un.)"
                : "Custo (BRL)"
              : showEsforco && showTda
              ? "Esforço (HV) & TDA (un.)"
              : showEsforco
              ? "Esforço (HV)"
              : showTda
              ? "TDA (un.)"
              : "Nenhuma série ativa"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              id="btn-toggle-barra-chart"
              onClick={() => setShowBars((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold font-mono transition-all cursor-pointer border shadow-3xs active:scale-[0.97] ${
                showBars
                  ? "bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700 shadow-xs ring-2 ring-indigo-400/20"
                  : "bg-slate-100 text-slate-650 border-slate-250 hover:bg-slate-200 hover:text-slate-900"
              }`}
              title={
                showBars
                  ? "Ocultar gráfico de barras empilhadas"
                  : "Exibir gráfico de barras empilhadas"
              }
            >
              <BarChart2 className={`w-3.5 h-3.5 ${showBars ? "text-indigo-100" : "text-indigo-600"}`} />
              <span>BARRA</span>
              <span
                className={`w-2 h-2 rounded-full transition-colors ${
                  showBars ? "bg-white ring-2 ring-indigo-300" : "bg-slate-300"
                }`}
              />
            </button>
            <button
              type="button"
              id="btn-toggle-esforco-chart"
              onClick={() => setShowEsforco((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold font-mono transition-all cursor-pointer border shadow-3xs active:scale-[0.97] ${
                showEsforco
                  ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-xs ring-2 ring-emerald-400/20"
                  : "bg-slate-100 text-slate-650 border-slate-250 hover:bg-slate-200 hover:text-slate-900"
              }`}
              title={
                showEsforco
                  ? isEsforcoLeft
                    ? "Ocultar escala à esquerda e linha contínua de Esforço"
                    : "Ocultar escala à direita e linha contínua de Esforço"
                  : "Exibir escala e linha contínua de Esforço acumulado por ano (HV)"
              }
            >
              <Activity className={`w-3.5 h-3.5 ${showEsforco ? "text-emerald-100" : "text-emerald-600"}`} />
              <span>ESFORÇO</span>
              <span
                className={`w-2 h-2 rounded-full transition-colors ${
                  showEsforco ? "bg-white ring-2 ring-emerald-300" : "bg-slate-300"
                }`}
              />
            </button>
            <button
              type="button"
              id="btn-toggle-tda-chart"
              onClick={() => setShowTda((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold font-mono transition-all cursor-pointer border shadow-3xs active:scale-[0.97] ${
                showTda
                  ? "bg-sky-600 text-white border-sky-600 hover:bg-sky-700 shadow-xs ring-2 ring-sky-400/20"
                  : "bg-slate-100 text-slate-650 border-slate-250 hover:bg-slate-200 hover:text-slate-900"
              }`}
              title={
                showTda
                  ? isTdaLeft
                    ? "Ocultar escala à esquerda e linha de TDA"
                    : "Ocultar escala à direita e linha de TDA"
                  : "Exibir escala e linha contínua de Alocação TDA acumulada por ano (un.)"
              }
            >
              <TrendingUp className={`w-3.5 h-3.5 ${showTda ? "text-sky-100" : "text-sky-600"}`} />
              <span>TDA</span>
              <span
                className={`w-2 h-2 rounded-full transition-colors ${
                  showTda ? "bg-white ring-2 ring-sky-300" : "bg-slate-300"
                }`}
              />
            </button>
          </div>
        </div>

        <div
          className="w-full self-start shrink-0"
          style={{
            height: `${dynamicChartHeight}px`,
            minHeight: `${dynamicChartHeight}px`,
          }}
          id="uso-recharts-box"
        >
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
          <ComposedChart
            data={usoChartData}
            barCategoryGap="12%"
            margin={{
              top: showBars ? 24 : 16,
              right: hasBothRightAxes ? 65 : hasRightAxis ? 32 : 15,
              left: 15,
              bottom: 5,
            }}
            onMouseMove={(state: any) => {
              // Only update when moving over a bar with a valid yearLabel
              if (state && state.activeLabel) {
                const found = usoChartData.find((d) => d.yearLabel === String(state.activeLabel));
                if (found) {
                  const breakdown: Record<string, number> = {};
                  activeCategories.forEach((catKey) => {
                    const val = Number(found[catKey] || 0);
                    if (val > 0) {
                      breakdown[catKey] = val;
                    }
                  });
                  setHoveredUso({
                    year: found.year,
                    total: found.total,
                    esforco: Number(found.esforco) || 0,
                    tda: Number(found.tda) || 0,
                    breakdown,
                  });
                }
              }
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="yearLabel"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#64748b", fontSize: 11, fontWeight: "600" }}
            />
            <YAxis
              yAxisId="left"
              width={!showBars ? 0 : 60}
              hide={!showBars}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val) => {
                if (val >= 1000000000) return `${(val / 1000000000).toFixed(1)}B`;
                if (val >= 1000000) return `${(val / 1000000).toFixed(0)}M`;
                if (val >= 1000) return `${(val / 1000).toFixed(0)}k`;
                return `${val}`;
              }}
              tick={{ fill: "#64748b", fontSize: 12, fontWeight: "500" }}
            />
            {showTda && (
              <YAxis
                yAxisId={tdaAxisId}
                orientation={isTdaLeft ? "left" : "right"}
                width={55}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#0284c7", fontSize: 12, fontWeight: "600" }}
                tickFormatter={(val) => `${Math.round(val).toLocaleString("pt-BR")}`}
              />
            )}
            {showEsforco && (
              <YAxis
                yAxisId={esforcoAxisId}
                orientation={isEsforcoLeft ? "left" : "right"}
                width={55}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#10b981", fontSize: 12, fontWeight: "600" }}
                tickFormatter={(val) => `${Math.round(val).toLocaleString("pt-BR")}`}
              />
            )}
            {/* Do not show floating tooltip over the chart; hover information is presented in the DETALHAMENTO panel */}
            <Tooltip
              content={() => null}
              cursor={{ fill: "#f1f5f9", opacity: 0.5 }}
              wrapperStyle={{ display: "none" }}
            />
            {showBars && (
              <Legend
                verticalAlign="top"
                align="center"
                height={dynamicLegendHeight}
                iconType="circle"
                iconSize={8}
                wrapperStyle={{
                  fontSize: "11px",
                  lineHeight: "22px",
                  color: "#475569",
                  paddingBottom: "24px",
                  paddingLeft: "60px",
                  paddingRight: hasBothRightAxes ? "110px" : showEsforco ? "55px" : showTda ? "55px" : "0px",
                }}
                formatter={(value) => {
                  const info = getDimensionColorInfo(stackDimension, String(value), projetos);
                  return info.label;
                }}
              />
            )}

            {showBars &&
              activeCategories.map((catKey, idx) => {
                const info = getDimensionColorInfo(stackDimension, catKey, projetos);
                const isTop = idx === activeCategories.length - 1;
                return (
                  <Bar
                    key={catKey}
                    yAxisId="left"
                    dataKey={catKey}
                    stackId="dynamic_uso_stack"
                    name={catKey}
                    fill={info.hex}
                    radius={isTop ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    barSize={dynamicBarSize}
                    maxBarSize={52}
                    isAnimationActive={false}
                    className="cursor-pointer"
                    onClick={(data: any) => {
                      if (data && data.year) {
                        setClickedSegment({
                          year: data.year,
                          groupByKey: catKey,
                          tab: "uso",
                          stackDimension,
                        });
                      }
                    }}
                  >
                    {usoChartData.map((entry, index) => {
                      const isSelected =
                        clickedSegment &&
                        clickedSegment.tab === "uso" &&
                        clickedSegment.year === entry.year &&
                        clickedSegment.groupByKey === catKey;
                      const isAnySelected = clickedSegment && clickedSegment.tab === "uso";
                      return (
                        <Cell
                          key={`cell-dim-${catKey}-${index}`}
                          fill={info.hex}
                          opacity={isAnySelected && !isSelected ? 0.3 : 1}
                        />
                      );
                    })}
                  </Bar>
                );
              })}

            {showTda && (
              <Line
                yAxisId={tdaAxisId}
                type="monotone"
                dataKey="tda"
                name="tda"
                legendType="none"
                stroke="#0284c7"
                strokeWidth={3}
                dot={{ r: 4, stroke: "#0284c7", strokeWidth: 2, fill: "#fff" }}
                activeDot={{ r: 6, stroke: "#0284c7", strokeWidth: 2, fill: "#0284c7" }}
                isAnimationActive={false}
              />
            )}

            {showEsforco && (
              <Line
                yAxisId={esforcoAxisId}
                type="monotone"
                dataKey="esforco"
                name="esforco"
                legendType="none"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ r: 4, stroke: "#10b981", strokeWidth: 2, fill: "#fff" }}
                activeDot={{ r: 6, stroke: "#10b981", strokeWidth: 2, fill: "#10b981" }}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Total Acumulado badge positioned cleanly below the bar chart */}
      <div
        className="mt-3.5 pt-1 flex items-center justify-center gap-2 w-full"
        id="uso-chart-total-acumulado"
      >
        {onExportJpg && (
          <button
            id="btn-export-chart-jpg"
            onClick={onExportJpg}
            disabled={isExporting}
            className={`no-export inline-flex items-center justify-center p-2 text-xs font-semibold rounded-lg transition-all cursor-pointer border shadow-2xs active:scale-[0.96] ${
              exportSuccess
                ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
            }`}
            title="Gerar e baixar imagem JPG do gráfico"
            aria-label="Gerar e baixar imagem JPG do gráfico"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-300" />
            ) : exportSuccess ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Camera className="w-3.5 h-3.5 text-indigo-200 hover:text-white" />
            )}
          </button>
        )}
        <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-1.5 shadow-2xs flex items-center gap-2">
          <span className="text-xs font-mono text-slate-600">
            Total Acumulado:{" "}
            <strong className="text-slate-900 font-bold">
              R$ {Math.round(computedGrandTotal).toLocaleString("pt-BR")}
            </strong>
          </span>
        </div>
      </div>
    </div>

      {/* Informative Context card side panel */}
      <div
        className={`w-full lg:w-fit shrink-0 ${
          isExporting ? "h-auto" : ""
        }`}
        id="uso-context-tooltip-pane"
      >
        {hoveredUso ? (
          (() => {
            const sortedEntries = Object.entries(hoveredUso.breakdown).sort(([, a], [, b]) => b - a);
            const columns: (typeof sortedEntries)[] = [];
            for (let i = 0; i < sortedEntries.length; i += 9) {
              columns.push(sortedEntries.slice(i, i + 9));
            }

            return (
              <div
                id="uso-hover-export-area"
                ref={hoverExportRef}
                className="space-y-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs w-full lg:w-auto"
              >
                <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                  <span className="text-[10px] font-mono font-bold uppercase py-0.5 px-2 rounded-md bg-indigo-100 text-indigo-800 border border-indigo-200 shadow-3xs">
                    Ano {hoveredUso.year}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {sortedEntries.length} {stackDimension === "projeto" ? "projetos" : stackDimension === "moeda" ? "moedas" : "categorias"}
                  </span>
                </div>

                <div
                  id="uso-hover-breakdown-list"
                  className="flex flex-row flex-wrap sm:flex-nowrap gap-6 sm:gap-8 items-start transition-all w-full h-auto overflow-visible"
                >
                  {columns.map((colEntries, colIdx) => (
                    <div
                      key={colIdx}
                      className="min-w-[210px] sm:min-w-[230px] flex-1 space-y-2"
                    >
                      {colEntries.map(([catKey, val]) => {
                        const info = getDimensionColorInfo(stackDimension, catKey, projetos);
                        const percent = hoveredUso.total > 0 ? (val / hoveredUso.total) * 100 : 0;
                        return (
                          <div
                            key={catKey}
                            className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5 last:border-b-0 last:pb-0"
                          >
                            {/* First column: Projetos & valor */}
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-[10px] uppercase font-bold text-slate-500 font-mono flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: info.hex }} />
                                <span className="truncate" title={info.label}>{info.label}</span>
                              </div>
                              <div className="text-xs font-bold text-slate-900 font-sans pl-3.5">
                                R$ {Math.round(val).toLocaleString("pt-BR")}
                              </div>
                            </div>

                            {/* Second column: percentual */}
                            <div className="text-[12px] text-slate-500 font-bold shrink-0 text-right">
                              {percent.toFixed(1)}%
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                <div className="pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2" id="uso-hover-total-row">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      id="btn-export-hover-jpg"
                      onClick={handleExportHoverJpg}
                      disabled={isExportingHover}
                      className={`no-export inline-flex items-center justify-center p-2 text-xs font-semibold rounded-lg transition-all cursor-pointer border shadow-2xs active:scale-[0.96] shrink-0 ${
                        hoverExportSuccess
                          ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                          : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
                      }`}
                      title="Gerar e baixar imagem JPG do detalhamento"
                      aria-label="Gerar e baixar imagem JPG do detalhamento"
                    >
                      {isExportingHover ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-300" />
                      ) : hoverExportSuccess ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Camera className="w-3.5 h-3.5 text-indigo-200 hover:text-white" />
                      )}
                    </button>
                    <div className="space-y-0.5">
                      <div className="text-[10px] uppercase font-bold text-slate-400 font-mono whitespace-nowrap">
                        Total no Ano
                      </div>
                      <div className="text-xs font-black text-indigo-700 font-sans whitespace-nowrap">
                        R$ {Math.round(hoveredUso.total).toLocaleString("pt-BR")}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {showEsforco && hoveredUso.esforco !== undefined && (
                      <div className="space-y-0.5 pl-2 border-l border-slate-200 text-right">
                        <div className="text-[10px] uppercase font-bold text-emerald-600 font-mono flex items-center justify-end gap-1 whitespace-nowrap">
                          <Activity className="w-3 h-3" />
                          Esforço
                        </div>
                        <div className="text-xs font-black text-emerald-700 font-sans whitespace-nowrap">
                          {Math.round(hoveredUso.esforco).toLocaleString("pt-BR")} HV
                        </div>
                      </div>
                    )}

                    {showTda && hoveredUso.tda !== undefined && (
                      <div className="space-y-0.5 pl-2 border-l border-slate-200 text-right">
                        <div className="text-[10px] uppercase font-bold text-sky-600 font-mono flex items-center justify-end gap-1 whitespace-nowrap">
                          <TrendingUp className="w-3 h-3" />
                          TDA
                        </div>
                        <div className="text-xs font-black text-sky-700 font-sans whitespace-nowrap">
                          {Math.round(hoveredUso.tda).toLocaleString("pt-BR")} un.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()
        ) : (
          <div className="w-full lg:w-[280px] bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
            <p className="text-[11px] text-slate-400 italic leading-relaxed">
              Passe o cursor sobre os segmentos de barra do gráfico para visualizar os valores
              acumulados e participações orçamentárias de cada {dimensionTitle.toLowerCase()}.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

