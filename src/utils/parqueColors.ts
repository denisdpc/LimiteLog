export function getParqueStyles(parque: string): string {
  const p = (parque || "").toUpperCase().trim();
  switch (p) {
    case "PAMA-SP":
      return "bg-yellow-50 text-yellow-850 border-yellow-200 hover:bg-yellow-100/50";
    case "PAMA-LS":
      return "bg-emerald-50 text-emerald-700 border-emerald-250 hover:bg-emerald-100/50";
    case "PAMA-GL":
      return "bg-sky-50 text-sky-700 border-sky-250 hover:bg-sky-100/50";
    case "PAMB-RJ":
      return "bg-amber-100/60 text-amber-800 border-amber-200/60 hover:bg-amber-100/80";
    default:
      return "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100/50";
  }
}
