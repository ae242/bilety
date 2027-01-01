import type { Article } from "@/lib/news";
import { RESTEK_MBTM, RESTEK_INSTRUMENTY, RESTEK_HANDPAN } from "./restecki";
import { RESTEK_FINGERSTYLE, RESTEK_CHINY, RESTEK_SCENA, RESTEK_REKORD, RESTEK_MLECZARNIA, RESTEK_GITARA_HARFOWA } from "./restecki2";
import { COOK_ARLES, COOK_NIE_FLAMENCO } from "./jesse-cook";
import { COOK_NFM_2018, COOK_PANDEMIA, COOK_PLAYLISTA, COOK_WYWIADY, COOK_LICZBY } from "./jesse-cook2";
import { MUJERES_FLAMENCAS, INSTRUMENTY_FLAMENCO, PIERWSZY_RAZ } from "./flamenco";
import { PREZENT_KONCERTY } from "./inne";
import { PLYTA_FLAMENKO_BUENO, PLYTA_MEZALIANS } from "./plyty";
import { NFM_SALA_GLOWNA } from "./nfm";
import { FLAMENCO_START_WROCLAW } from "./lokalne";

/**
 * Artykuły do publikacji – czekają na zatwierdzenie w panelu (/admin/artykuly).
 * Kolejność (pole no) = proponowana kolejność publikacji. Data publikacji pochodzi z panelu.
 */
export type Draft = Omit<Article, "published"> & { /** numer w harmonogramie tematów */ no: number };

export const DRAFTS: Draft[] = [
  RESTEK_MBTM, COOK_ARLES, RESTEK_INSTRUMENTY, COOK_NIE_FLAMENCO, PREZENT_KONCERTY, RESTEK_HANDPAN,
  RESTEK_FINGERSTYLE, COOK_NFM_2018, RESTEK_CHINY, COOK_PANDEMIA, RESTEK_SCENA, COOK_PLAYLISTA,
  RESTEK_REKORD, MUJERES_FLAMENCAS, COOK_WYWIADY, RESTEK_MLECZARNIA, RESTEK_GITARA_HARFOWA, INSTRUMENTY_FLAMENCO, COOK_LICZBY, PLYTA_FLAMENKO_BUENO, PLYTA_MEZALIANS, NFM_SALA_GLOWNA, PIERWSZY_RAZ, FLAMENCO_START_WROCLAW,
].sort((a, b) => a.no - b.no);
