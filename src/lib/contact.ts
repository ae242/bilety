/** Dane kontaktowe organizatora – jedno źródło dla stopki, strony /kontakt, llms.txt i schema.org. */
export const CONTACT = {
  name: "Stowarzyszenie FANDANGO POLSKA",
  street: "ul. Białoskórnicza 26/27 lok. U1A",
  postalCode: "50-134",
  city: "Wrocław",
  country: "PL",
  phone: "+48 793 355 877",
  phoneHref: "tel:+48793355877",
  email: "bilety@elfandango.pl",
} as const;

export const contactAddress = `${CONTACT.street}, ${CONTACT.postalCode} ${CONTACT.city}`;
export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${contactAddress}, Polska`)}`;
