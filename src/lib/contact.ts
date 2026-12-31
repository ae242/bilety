/** Dane kontaktowe organizatora – jedno źródło dla stopki, strony /kontakt, llms.txt i schema.org. */
export const CONTACT = {
  name: "Fandango Polska",
  // siedziba
  street: "ul. Legnicka 65B",
  postalCode: "54-205",
  city: "Wrocław",
  country: "PL",
  email: "bilety@elfandango.pl",
} as const;

/** Adres do korespondencji (listy, odsyłanie płyt). */
export const MAILING = { street: "ul. Uraska 29/6", postalCode: "54-072", city: "Wrocław" } as const;
export const mailingAddress = `${MAILING.street}, ${MAILING.postalCode} ${MAILING.city}`;

export const contactAddress = `${CONTACT.street}, ${CONTACT.postalCode} ${CONTACT.city}`;
export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${contactAddress}, Polska`)}`;
