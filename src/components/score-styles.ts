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
        badgeClass: "bg-[#FDF2F1] text-[#A82721] border-[#F2C3BF]",
        barClass: "bg-[#C4342D]",
        pinFill: "#C4342D",
        pinStroke: "#8C1E19",
        textClass: "text-[#A82721]",
      };
    case "medium":
      return {
        badgeClass: "bg-[#FDF6EC] text-[#9A5B0E] border-[#EED3AC]",
        barClass: "bg-[#C77B18]",
        pinFill: "#C77B18",
        pinStroke: "#8B520A",
        textClass: "text-[#9A5B0E]",
      };
    case "low":
      return {
        badgeClass: "bg-[#EEF7F6] text-[#0D5B54] border-[#B8DDD8]",
        barClass: "bg-[#0F6E66]",
        pinFill: "#0F6E66",
        pinStroke: "#0A4A44",
        textClass: "text-[#0D5B54]",
      };
  }
}

/**
 * Graduated pin color encoding so high-severity scores (75 vs 85 vs 97 vs 100)
 * visually separate on the Korea map rather than collapsing into one flat red.
 */
export function getGraduatedDivergencePin(score: number): {
  fill: string;
  stroke: string;
  radiusDelta: number;
} {
  if (score >= 95) {
    return { fill: "#8F1D18", stroke: "#5C110E", radiusDelta: 0.7 };
  }
  if (score >= 82) {
    return { fill: "#C4342D", stroke: "#8A201B", radiusDelta: 0.2 };
  }
  if (score >= 70) {
    return { fill: "#DC6346", stroke: "#9F3E28", radiusDelta: 0 };
  }
  if (score >= 40) {
    return { fill: "#C77B18", stroke: "#8A520B", radiusDelta: 0 };
  }
  return { fill: "#0F6E66", stroke: "#0A4943", radiusDelta: 0 };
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
        badgeClass: "bg-[#EEF7F6] text-[#0D5B54] border-[#B8DDD8]",
        barClass: "bg-[#0F6E66]",
        pinFill: "#0F6E66",
        pinStroke: "#0A4A44",
        textClass: "text-[#0D5B54]",
      };
    case "A":
      return {
        badgeClass: "bg-[#F0F5FA] text-[#1E3F62] border-[#C2D4E6]",
        barClass: "bg-[#244A70]",
        pinFill: "#244A70",
        pinStroke: "#17314B",
        textClass: "text-[#1E3F62]",
      };
    case "B":
      return {
        badgeClass: "bg-[#FDF6EC] text-[#9A5B0E] border-[#EED3AC]",
        barClass: "bg-[#C77B18]",
        pinFill: "#C77B18",
        pinStroke: "#8A520B",
        textClass: "text-[#9A5B0E]",
      };
    case "C":
      return {
        badgeClass: "bg-[#F1EFE9] text-[#4A505A] border-[#D8D3C8]",
        barClass: "bg-[#6C727E]",
        pinFill: "#6C727E",
        pinStroke: "#464B54",
        textClass: "text-[#4A505A]",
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
        badgeClass: "bg-[#C4342D] text-white",
        cardClass: "border-[#EAC2BF] bg-[#FFFCFB]",
        indexClass: "text-[#A82721] bg-[#FDF2F1] border-[#F2C3BF]",
      };
    case "opportunity":
      return {
        badgeClass: "bg-[#244A70] text-white",
        cardClass: "border-[#C7D7E6] bg-[#FCFDFE]",
        indexClass: "text-[#1E3F62] bg-[#F0F5FA] border-[#C2D4E6]",
      };
    case "expand":
      return {
        badgeClass: "bg-[#0F6E66] text-white",
        cardClass: "border-[#BEDCD7] bg-[#FBFDFD]",
        indexClass: "text-[#0D5B54] bg-[#EEF7F6] border-[#B8DDD8]",
      };
    case "defense":
      return {
        badgeClass: "bg-[#343A44] text-white",
        cardClass: "border-[#D8D3C8] bg-[#FFFFFF]",
        indexClass: "text-[#343A44] bg-[#F1EFE9] border-[#D8D3C8]",
      };
  }
}
