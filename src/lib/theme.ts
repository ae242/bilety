/** Motywy strony i test A/B wyglądu (wspólne dla serwera i przeglądarki). */
export const THEMES = ["light", "pantone", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_LABEL: Record<Theme, string> = { light: "Jasny", pantone: "Pantone 2027 – Aqua Splash", dark: "Ciemny" };
export const isTheme = (v: unknown): v is Theme => typeof v === "string" && (THEMES as readonly string[]).includes(v);

/** Test A/B: nowi odwiedzający bez własnego wyboru dostają losowo jeden z trzech wyglądów. Wyłączenie: THEME_AB_TEST=0. */
export const abEnabled = () => process.env.THEME_AB_TEST !== "0";

/** Skrypt w <head>: ustawia motyw przed pierwszym renderem (bez mignięcia) i losuje wariant testu. */
export function themeInitScript(ab: boolean): string {
  return `(function(){try{var d=document.documentElement,ls=localStorage,T=["light","pantone","dark"],t=ls.getItem("theme")||ls.getItem("fd-theme"),a=ls.getItem("theme-ab");
if(${ab ? "true" : "false"}&&!a&&location.pathname.indexOf("/admin")!==0&&!navigator.webdriver){a=T[Math.floor(Math.random()*3)];ls.setItem("theme-ab",a);}
if(a&&T.indexOf(a)>=0)d.dataset.ab=a;
if(T.indexOf(t)<0&&a&&T.indexOf(a)>=0&&location.pathname.indexOf("/admin")!==0)t=a;
if(T.indexOf(t)>=0)d.dataset.theme=t;}catch(e){}})();`;
}
