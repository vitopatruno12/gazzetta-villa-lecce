/** Etichette UI per il campo articles.type */
export const TYPE_LABELS = {
  notizia: 'comunicato',
  evento: 'evento',
  avviso: 'avviso',
  sponsorizzato: 'sponsorizzato',
};

export function typeLabel(type) {
  return TYPE_LABELS[type] || type;
}
