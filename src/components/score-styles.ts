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
        badgeClass: "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]",
        barClass: "bg-[#E11D48]",
        pinFill: "#E11D48",
        pinStroke: "#9F1239",
        textClass: "text-[#BE123C]",
      };
    case "medium":
      return {
        badgeClass: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
        barClass: "bg-[#D97706]",
        pinFill: "#D97706",
        pinStroke: "#92400E",
        textClass: "text-[#B45309]",
      };
    case "low":
      return {
        badgeClass: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
        barClass: "bg-[#059669]",
        pinFill: "#059669",
        pinStroke: "#065F46",
        textClass: "text-[#047857]",
      };
  }
}

/**
 * Refined graduated pin scale (soft coral/rose -> amber -> emerald) so scores
 * separate clearly on the cool-blue map without aggressive visual harshness.
 */
export function getGraduatedDivergencePin(score: number): {
  fill: string;
  stroke: string;
  radiusDelta: number;
} {
  if (score >= 95) {
    return { fill: "#BE123C", stroke: "#881337", radiusDelta: 0.6 };
  }
  if (score >= 82) {
    return { fill: "#E11D48", stroke: "#9F1239", radiusDelta: 0.2 };
  }
  if (score >= 70) {
    return { fill: "#F43F5E", stroke: "#BE123C", radiusDelta: 0 };
  }
  if (score >= 40) {
    return { fill: "#D97706", stroke: "#92400E", radiusDelta: 0 };
  }
  return { fill: "#059669", stroke: "#065F46", radiusDelta: 0 };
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
        badgeClass: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
        barClass: "bg-[#059669]",
        pinFill: "#059669",
        pinStroke: "#065F46",
        textClass: "text-[#047857]",
      };
    case "A":
      return {
        badgeClass: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
        barClass: "bg-[#2563EB]",
        pinFill: "#2563EB",
        pinStroke: "#1E40AF",
        textClass: "text-[#1D4ED8]",
      };
    case "B":
      return {
        badgeClass: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
        barClass: "bg-[#D97706]",
        pinFill: "#D97706",
        pinStroke: "#92400E",
        textClass: "text-[#B45309]",
      };
    case "C":
      return {
        badgeClass: "bg-[#F2F4F7] text-[#4E5968] border-[#E5E8EB]",
        barClass: "bg-[#6B7684]",
        pinFill: "#6B7684",
        pinStroke: "#4E5968",
        textClass: "text-[#4E5968]",
      };
  }
}

export function getPriorityStyle(priority: PrescriptionPriority): {
  badgeClass: string;
  cardClass: string;
  indexClass: string;
} {
  switch (priority) {
    case "urgent":
      return {
        badgeClass: "bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]",
        cardClass: "border-[#E5E8EB] bg-white",
        indexClass: "text-[#BE123C] bg-[#FFF1F2] border-[#FECDD3]",
      };
    case "opportunity":
      return {
        badgeClass: "bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]",
        cardClass: "border-[#E5E8EB] bg-white",
        indexClass: "text-[#1D4ED8] bg-[#EFF6FF] border-[#BFDBFE]",
      };
    case "expand":
      return {
        badgeClass: "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]",
        cardClass: "border-[#E5E8EB] bg-white",
        indexClass: "text-[#047857] bg-[#ECFDF5] border-[#A7F3D0]",
      };
    case "defense":
      return {
        badgeClass: "bg-[#F2F4F7] text-[#333D4B] border border-[#E5E8EB]",
        cardClass: "border-[#E5E8EB] bg-white",
        indexClass: "text-[#333D4B] bg-[#F2F4F7] border-[#E5E8EB]",
      };
  }
}
