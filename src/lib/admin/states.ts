/** Stany miejsc w panelu: kolejność, nazwy i kolory (plan sali + paski na pulpicie). */
export const SEAT_STATES = [
  { key: "s", label: "Sprzedane online", color: "#1c7ed6" },
  { key: "g", label: "Grupy – bilety wystawione", color: "#2b8a3e" },
  { key: "go", label: "Grupy – rezerwacja wstępna", color: "#8ce99a" },
  { key: "ps", label: "Sprzedane przez bileterie", color: "#5f3dc4" },
  { key: "p", label: "Pule bileterii (niesprzedane)", color: "#cc5de8" },
  { key: "r", label: "Rezerwacje 24 h (czekają na płatność)", color: "#f76707" },
  { key: "h", label: "W koszykach / w trakcie płatności", color: "#fab005" },
  { key: "b", label: "Zablokowane", color: "#495057" },
  { key: "a", label: "Wolne online", color: "#d0d4d9" },
] as const;
export const STATE_COLOR: Record<string, string> = Object.fromEntries(SEAT_STATES.map((s) => [s.key, s.color]));
export const STATE_LABEL: Record<string, string> = Object.fromEntries(SEAT_STATES.map((s) => [s.key, s.label]));
