import React from "react";
import { 
  ShieldAlert, 
  CloudRain, 
  FileText, 
  Mountain, 
  Sparkles, 
  Compass, 
  Bus 
} from "lucide-react";

const CATEGORY_META = {
  safety: { label: "Safety & Weather", icon: ShieldAlert, colorClass: "tp-badge-safety" },
  weather: { label: "Safety & Weather", icon: CloudRain, colorClass: "tp-badge-weather" },
  visa: { label: "Visa & Entry", icon: FileText, colorClass: "tp-badge-visa" },
  transport: { label: "Transit", icon: Bus, colorClass: "tp-badge-transport" },
  tourism: { label: "Tourism", icon: Compass, colorClass: "tp-badge-tourism" },
  adventure: { label: "Tourism", icon: Mountain, colorClass: "tp-badge-tourism" },
  festival: { label: "Tourism", icon: Sparkles, colorClass: "tp-badge-tourism" }
};

export default function CategoryBadge({ category = "tourism" }) {
  const meta = CATEGORY_META[category.toLowerCase()] || CATEGORY_META.tourism;
  const IconComponent = meta.icon;

  return (
    <span className={`tp-category-badge ${meta.colorClass}`}>
      <IconComponent className="w-3.5 h-3.5" />
      <span>{meta.label}</span>
    </span>
  );
}
