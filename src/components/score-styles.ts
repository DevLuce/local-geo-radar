import type {
  DivergenceLevel,
  OpportunityGrade,
  PrescriptionPriority,
} from "@/lib/genrank/types";

export function getDivergenceStyle(level: DivergenceLevel): {
  badgeClass: string;
  barClass: string;
  pinFill: string;
  pinStroke: string;
  textClass: string;
} {
  switch (level) {
    case "high":
      return {
        badgeClass: "bg-red-50 text-red-700 border-red-200",
        barClass: "bg-red-600",
        pinFill: "#dc2626",
        pinStroke: "#991b1b",
        textClass: "text-red-700",
      };
    case "medium":
      return {
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
        barClass: "bg-amber-500",
        pinFill: "#d97706",
        pinStroke: "#92400e",
        textClass: "text-amber-700",
      };
    case "low":
      return {
        badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
        barClass: "bg-teal-600",
        pinFill: "#0d9488",
        pinStroke: "#115e59",
        textClass: "text-teal-700",
      };
  }
}

export function getOpportunityStyle(grade: OpportunityGrade): {
  badgeClass: string;
  barClass: string;
  pinFill: string;
  pinStroke: string;
  textClass: string;
} {
  switch (grade) {
    case "S":
      return {
        badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
        barClass: "bg-emerald-600",
        pinFill: "#059669",
        pinStroke: "#065f46",
        textClass: "text-emerald-700",
      };
    case "A":
      return {
        badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
        barClass: "bg-blue-600",
        pinFill: "#2563eb",
        pinStroke: "#1e40af",
        textClass: "text-blue-700",
      };
    case "B":
      return {
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
        barClass: "bg-amber-500",
        pinFill: "#d97706",
        pinStroke: "#92400e",
        textClass: "text-amber-700",
      };
    case "C":
      return {
        badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
        barClass: "bg-slate-500",
        pinFill: "#64748b",
        pinStroke: "#334155",
        textClass: "text-slate-700",
      };
  }
}

export function getPriorityStyle(priority: PrescriptionPriority): {
  badgeClass: string;
  borderClass: string;
} {
  switch (priority) {
    case "urgent":
      return {
        badgeClass: "bg-red-600 text-white",
        borderClass: "border-l-red-600",
      };
    case "opportunity":
      return {
        badgeClass: "bg-blue-700 text-white",
        borderClass: "border-l-blue-700",
      };
    case "expand":
      return {
        badgeClass: "bg-emerald-700 text-white",
        borderClass: "border-l-emerald-700",
      };
    case "defense":
      return {
        badgeClass: "bg-slate-700 text-white",
        borderClass: "border-l-slate-700",
      };
  }
}
