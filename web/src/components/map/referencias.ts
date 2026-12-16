/** Referências geográficas do mapa-base próprio (sem dependência de biblioteca de mapa). */

/** Municípios do Território de Identidade do Recôncavo (SEI-BA), destacados no mapa. */
export const MUNICIPIOS_RECONCAVO = [
  'Cabaceiras do Paraguaçu', 'Cachoeira', 'Castro Alves', 'Conceição do Almeida', 'Cruz das Almas', 'Dom Macedo Costa',
  'Governador Mangabeira', 'Maragogipe', 'Muniz Ferreira', 'Muritiba', 'Nazaré', 'Santo Amaro', 'Santo Antônio de Jesus',
  'São Felipe', 'São Félix', 'São Francisco do Conde', 'São Sebastião do Passé', 'Sapeaçu', 'Saubara', 'Varzedo',
];

/** Águas e lugares de referência (posições conferidas: caem no mar/na ilha). */
export const REFERENCIAS: { nome: string; lng: number; lat: number; tipo: 'agua' | 'ilha' }[] = [
  { nome: 'Baía de Todos-os-Santos', lng: -38.63, lat: -12.82, tipo: 'agua' },
  { nome: 'Baía do Iguape', lng: -38.885, lat: -12.75, tipo: 'agua' },
  { nome: 'Oceano Atlântico', lng: -38.28, lat: -13.1, tipo: 'agua' },
  { nome: 'Ilha de Itaparica', lng: -38.645, lat: -12.95, tipo: 'ilha' },
];

