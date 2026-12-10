import type { Article } from "@/lib/news";
import { RESTEK_MBTM, RESTEK_INSTRUMENTY, RESTEK_HANDPAN } from "./restecki";
import { COOK_ARLES, COOK_NIE_FLAMENCO } from "./jesse-cook";
import { PREZENT_KONCERTY } from "./inne";

/**
 * Artykuły do publikacji – czekają na zatwierdzenie w panelu (/admin/artykuly).
 * Kolejność = proponowana kolejność publikacji. Data publikacji pochodzi z panelu (pole published nie jest tu potrzebne).
 */
export type Draft = Omit<Article, "published"> & { /** numer w harmonogramie tematów */ no: number };

export const DRAFTS: Draft[] = [RESTEK_MBTM, COOK_ARLES, RESTEK_INSTRUMENTY, COOK_NIE_FLAMENCO, PREZENT_KONCERTY, RESTEK_HANDPAN];
