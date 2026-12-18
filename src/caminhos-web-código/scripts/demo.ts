/**
 * DADOS DE DEMONSTRAÇÃO — pessoas, falas e histórias FICTÍCIAS.
 * Comunidades e cidades são reais do Recôncavo; coordenadas aproximadas.
 * Viram public/dados/cartografia.xlsx (com "Dados de demonstração? = Sim").
 */
import type { Acervo, Lideranca, LugarVida, Foto, Entrevista, PontoGps } from '../src/types/domain';

const P = (
  id: string, nome: string, apelido: string, comunidade: string, municipio: string, papel: string, area: string,
  ano: number, lat: number, lng: number, foto: string, resumo: string, citacao: string, historia: string,
): Lideranca => ({
  id, nome, apelido, comunidade, municipio, papel, area, ano_nascimento: ano, latitude: lat, longitude: lng,
  precisao_casa: 'aproximada', foto, resumo, citacao, historia, publicar: true,
});

const liderancas: Lideranca[] = [
  P('L001', 'Maria das Dores Conceição', 'Dona Dora', 'Quilombo Kaonge', 'Cachoeira', 'Liderança quilombola', 'Quilombola', 1951, -12.6486, -38.8460,
    'mangue.svg', 'Coordena a Rota da Liberdade e o cultivo de ostras no Iguape.', 'O mangue me criou, e eu devolvo cuidando dele.',
    'Dona Dora nasceu numa casa de taipa à beira do rio, no Kaonge, onde a avó lhe ensinou a ler a maré antes das letras.\n\nAinda menina acompanhava a mãe no mangue da Baía do Iguape, tirando ostra e sururu para trocar na feira de Cachoeira, aonde chegavam de canoa.\n\nNos anos 1990 juntou as mulheres da ostra para exigir o reconhecimento do quilombo. Caminharam pela estrada do Dendê, bateram em porta de órgão público e aprenderam a escrever projeto. Hoje a sede da associação é casa, escola e ponto de encontro, e os jovens cuidam das mesas de cultivo de ostras que ela ajudou a montar.'),
  P('L002', 'Raimundo Pereira da Silva', 'Mestre Raimundo', 'Acupe', 'Santo Amaro', 'Mestre do Nego Fugido', 'Cultura popular', 1946, -12.651, -38.745,
    'roda.svg', 'Guardião das memórias do Nego Fugido em Acupe.', 'Quem sai na rua de Nego Fugido carrega os que vieram antes.',
    'Filho de pescador, Raimundo cresceu na Rua da Maré ouvindo os tambores que anunciavam julho. Aos dez anos o pai o levou pela mão para sair no Nego Fugido, a manifestação que encena a luta pela liberdade nas ruas de Acupe.\n\nCortou cana na usina, trabalhou em Santo Amaro, mas nunca deixou de voltar para a festa. Quando a usina fechou, voltou de vez para perto do mar e passou a ensinar os meninos a tocar e a contar a história por trás de cada personagem.'),
  P('L003', 'Josefa Ribeiro dos Santos', 'Zefa', 'São Francisco do Conde', 'São Francisco do Conde', 'Presidente da associação de marisqueiras', 'Pesca e mariscagem', 1963, -12.627, -38.682,
    'barco.svg', 'Organizou as marisqueiras de São Francisco do Conde e conquistou o freezer comunitário.', 'Marisqueira não é ajudante de pescador. É pescadora.',
    'Zefa aprendeu a mariscar com a mãe na coroa em frente a São Francisco do Conde, saindo cedo com a maré baixa e voltando com o balde cheio. Por anos o trabalho das mulheres não era reconhecido como pesca.\n\nEm 2004 ajudou a fundar a associação de marisqueiras e correu atrás dos documentos de pescadora, que garantiram o seguro defeso a dezenas de mulheres. Hoje luta contra a poluição do mangue e pela venda direta do marisco.'),
  P('L004', 'Eunice dos Santos Moreira', 'Mestra Eunice', 'Coqueiros', 'Maragogipe', 'Mestra louceira', 'Artesanato', 1958, -12.842, -38.919,
    'casario.svg', 'Faz louça de barro no torno de pé desde menina.', 'O barro tem memória: guarda a mão de quem fez.',
    'Em Coqueiros toda mulher sabia fazer louça. Eunice brincou de panelinha no quintal da mãe antes de aprender a ler, e aos sete anos já buscava barro com enxada no barreiro da beira do rio.\n\nPor mais de uma década levou louça de saveiro até a Rampa, em Salvador. Hoje vende na feira de Maragogipe e ensina as netas no ateliê de casa, para que a tradição das louceiras não acabe.'),
  P('L005', 'Augusto Firmino de Jesus', 'Mestre Augusto', 'São Félix', 'São Félix', 'Mestre de samba de roda', 'Cultura popular', 1940, -12.6105, -38.9705,
    'roda.svg', 'Toca viola machete e mantém viva a chula do Recôncavo.', 'Quem samba não esquece de onde veio.',
    'Nascido numa roça de fumo em Muritiba, Augusto chegou a São Félix aos dezesseis anos para carregar fardo nos armazéns. De dia trabalhava; de noite fazia a primeira viola, de lata.\n\nAtravessou a ponte D. Pedro II mil vezes para as rodas de Cachoeira. Cada quintal era palco: festa de santo, batizado, aniversário. Hoje guarda as violas em casa e recebe aprendizes que vêm de longe aprender a chula.'),
  P('L006', 'Lúcia Helena Barbosa', 'Dona Lúcia', 'Cachoeira', 'Cachoeira', 'Integrante de irmandade', 'Religiosidade', 1955, -12.6044, -38.9558,
    'igreja.svg', 'Acompanha as festas de agosto há mais de quarenta anos.', 'A fé da gente é feita de memória e de comida partilhada.',
    'Lúcia entrou para a irmandade por devoção e por herança: a madrinha era irmã e a levava às festas de agosto desde pequena.\n\nFoi professora em Cachoeira por trinta anos e organiza o almoço da festa, a procissão e o registro das histórias das irmãs mais velhas.'),
  P('L007', 'Carlos Eduardo Nascimento', 'Cadu', 'Bom Jesus dos Pobres', 'Saubara', 'Liderança jovem da pesca', 'Pesca e mariscagem', 1988, -12.758, -38.797,
    'barco.svg', 'Mobiliza jovens pescadores por uma cooperativa.', 'A gente quer mostrar que dá pra viver do mar.',
    'Cadu cresceu no porto de Bom Jesus dos Pobres vendo os amigos deixarem a pesca por falta de renda. Estudou em Salvador, voltou e criou um grupo de jovens pescadores.\n\nO sonho é uma cooperativa com barco a motor e venda direta do pescado, sem atravessador.'),
  P('L008', 'Rosilene Cardoso', 'Rosi', 'Quilombo Kaonge', 'Cachoeira', 'Agricultora e mestra da farinha', 'Agricultura', 1975, -12.6526, -38.8380,
    'cana.svg', 'Cuida da roça de mandioca e da casa de farinha comunitária.', 'Farinha boa é farinha feita junto.',
    'Rosi aprendeu com a avó o caminho da mandioca: arrancar, ralar, prensar no tipiti e torrar no forno de lenha. Hoje coordena a casa de farinha comunitária do Kaonge e o trabalho coletivo das famílias.'),
  P('L009', 'Pedro Paulo Sacramento', 'Seu Pedro', 'São Francisco do Paraguaçu', 'Cachoeira', 'Pescador e mestre de saveiro', 'Pesca e mariscagem', 1969, -12.7458, -38.8699,
    'rio.svg', 'Conhece cada curva do Paraguaçu e a história dos saveiros.', 'O rio era a nossa estrada.',
    'Seu Pedro cresceu quando tudo ia de saveiro: farinha, louça, fumo. Aprendeu a navegar com o pai e conhece cada curva do Paraguaçu.\n\nHoje pesca, conserta barcos e conta para os mais novos como era o tempo em que o rio ligava o Recôncavo inteiro.'),
];

let ordem = 0;
const L = (
  lid: string, nome: string, tipo: LugarVida['tipo'], ini: number | null, fim: number | null, relato: string,
  pos: { lat: number; lng: number } | { x: number; y: number },
): LugarVida => ({
  id: `g${++ordem}`, entrevistado_id: lid, nome, tipo, ano_inicio: ini, ano_fim: fim, relato,
  latitude: 'lat' in pos ? pos.lat : null, longitude: 'lng' in pos ? pos.lng : null,
  cart_x: 'x' in pos ? pos.x : null, cart_y: 'y' in pos ? pos.y : null, ordem,
});

const lugares: LugarVida[] = [
  L('L001', 'Casa de taipa da avó', 'nascimento', 1951, 1966, 'Nasci ali, no chão batido, ouvindo o rio.', { lat: -12.6461, lng: -38.8475 }),
  L('L001', 'Mangue da Baía do Iguape', 'pesca', 1958, null, 'Desde menina tirando ostra e sururu com minha mãe.', { lat: -12.6606, lng: -38.8260 }),
  L('L001', 'Feira de Cachoeira', 'feira', 1962, 1990, 'Ia de canoa vender marisco e voltava com querosene.', { lat: -12.6044, lng: -38.9558 }),
  L('L001', 'Casa de farinha velha', 'trabalho', 1967, 1985, 'Onde aprendi que trabalho junto pesa menos.', { x: 1.2, y: 0.9 }),
  L('L001', 'Terreiro da comunidade', 'fe', 1970, null, 'Meu chão sagrado.', { lat: -12.6511, lng: -38.8375 }),
  L('L001', 'Estrada do Dendê', 'luta', 1998, 2005, 'Caminhamos ali para exigir o reconhecimento do quilombo.', { lat: -12.6386, lng: -38.8560 }),
  L('L001', 'Sede da associação', 'moradia', 2006, null, 'Hoje é casa, escola e ponto de encontro.', { lat: -12.6486, lng: -38.8460 }),
  L('L001', 'Viveiro de ostras', 'trabalho', 2012, null, 'O futuro dos jovens cresce nessas mesas.', { lat: -12.6556, lng: -38.8340 }),

  L('L002', 'Casa dos pais, Rua da Maré', 'nascimento', 1946, 1970, 'De lá se ouvia o tambor quando chegava julho.', { lat: -12.6495, lng: -38.7472 }),
  L('L002', 'Praça de Acupe', 'festa', 1956, null, 'Onde o Nego Fugido toma a rua.', { lat: -12.651, lng: -38.745 }),
  L('L002', 'Canavial da usina', 'trabalho', 1960, 1978, 'Cortei cana de sol a sol; a usina não existe mais.', { x: -3.4, y: 2.1 }),
  L('L002', 'Santo Amaro', 'trabalho', 1979, 1995, 'Trabalhei na feira e na construção.', { lat: -12.547, lng: -38.7119 }),
  L('L002', 'Casa atual', 'moradia', 1996, null, 'Voltei para perto do mar e da festa.', { lat: -12.6528, lng: -38.7431 }),

  L('L003', 'Casa da mãe', 'nascimento', 1963, 1984, 'Casa cheia, balde de marisco na porta.', { lat: -12.6265, lng: -38.6815 }),
  L('L003', 'Coroa de mariscagem', 'pesca', 1970, null, 'A maré baixa é o nosso relógio.', { lat: -12.633, lng: -38.675 }),
  L('L003', 'Feira de Santo Amaro', 'feira', 1978, null, 'Vendo marisco catado toda sexta.', { lat: -12.5465, lng: -38.7125 }),
  L('L003', 'Sede da associação de marisqueiras', 'luta', 2004, null, 'Ali conquistamos o documento de pescadora.', { lat: -12.629, lng: -38.679 }),
  L('L003', 'Casa própria', 'moradia', 1985, null, 'Construí tijolo por tijolo com dinheiro do marisco.', { lat: -12.627, lng: -38.682 }),

  L('L004', 'Quintal da mãe, olaria', 'nascimento', 1958, 1980, 'Brinquei de fazer panelinha antes de saber ler.', { lat: -12.8412, lng: -38.9205 }),
  L('L004', 'Barreiro da beira do rio', 'trabalho', 1965, null, 'Onde a gente busca o barro bom.', { x: 0.8, y: -0.6 }),
  L('L004', 'Feira de Maragogipe', 'feira', 1972, null, 'Vendo louça toda semana.', { lat: -12.776, lng: -38.9175 }),
  L('L004', 'Cais de Salvador (Rampa)', 'passagem', 1975, 1988, 'Ia de saveiro levar louça para a capital.', { lat: -12.9714, lng: -38.5124 }),
  L('L004', 'Casa e ateliê', 'moradia', 1981, null, 'Hoje ensino minhas netas aqui.', { lat: -12.842, lng: -38.919 }),

  L('L005', 'Fazenda em Muritiba', 'nascimento', 1940, 1955, 'Nasci na roça de fumo.', { lat: -12.6253, lng: -39.0222 }),
  L('L005', 'Armazém de fumo em São Félix', 'trabalho', 1956, 1984, 'Carregava fardo e de noite tocava viola.', { lat: -12.6085, lng: -38.9715 }),
  L('L005', 'Quintais de samba', 'festa', 1956, null, 'Cada quintal era um palco.', { x: 0.4, y: 0.7 }),
  L('L005', 'Ponte D. Pedro II', 'passagem', 1956, null, 'Atravessei mil vezes indo para as rodas de Cachoeira.', { lat: -12.6075, lng: -38.9632 }),
  L('L005', 'Casa do mestre', 'moradia', 1985, null, 'Aqui guardo as violas e recebo os aprendizes.', { lat: -12.6105, lng: -38.9705 }),

  L('L006', 'Casa da madrinha', 'nascimento', 1955, 1975, 'Cresci entre rezas e panelas de festa.', { lat: -12.6032, lng: -38.9585 }),
  L('L006', 'Escola onde lecionou', 'trabalho', 1978, 2008, 'Trinta anos ensinando as crianças de Cachoeira.', { lat: -12.6015, lng: -38.9612 }),
  L('L006', 'Sede da irmandade', 'fe', 1976, null, 'Minha segunda casa.', { lat: -12.6044, lng: -38.9558 }),

  L('L007', 'Porto de Bom Jesus', 'pesca', 2000, null, 'Aprendi a pescar aqui com meu tio.', { lat: -12.758, lng: -38.797 }),
  L('L007', 'Salvador', 'passagem', 2006, 2011, 'Fui estudar e voltei com ideias.', { lat: -12.9777, lng: -38.5016 }),
  L('L007', 'Sede do grupo de jovens', 'luta', 2015, null, 'Onde a cooperativa está nascendo.', { x: -0.5, y: 0.3 }),

  L('L008', 'Roça da avó', 'roca', 1975, null, 'Mandioca, aipim e feijão de corda.', { x: -0.9, y: 0.6 }),
  L('L008', 'Casa de farinha comunitária', 'trabalho', 1995, null, 'O forno nunca apaga em dia de farinhada.', { lat: -12.6531, lng: -38.8378 }),
  L('L008', 'Casa', 'moradia', 1997, null, 'Perto da roça e da casa de farinha.', { lat: -12.6526, lng: -38.8380 }),

  L('L009', 'Beira do rio', 'nascimento', 1969, null, 'Nasci ouvindo o barulho do saveiro.', { lat: -12.7458, lng: -38.8699 }),
  L('L009', 'Rio Paraguaçu', 'pesca', 1980, null, 'Cada curva tem um nome e uma história.', { lat: -12.73, lng: -38.92 }),
  L('L009', 'Cais de Maragogipe', 'passagem', 1985, 2000, 'Levava farinha e louça para vender.', { lat: -12.7785, lng: -38.9155 }),
];

const fotos: Foto[] = [
  { lideranca_id: 'L001', arquivo: 'mangue.svg', legenda: 'Mangue do Iguape na maré baixa', credito: 'Ilustração de demonstração' },
  { lideranca_id: 'L001', arquivo: 'rio.svg', legenda: 'Pôr do sol no Paraguaçu', credito: 'Ilustração de demonstração' },
  { lideranca_id: 'L002', arquivo: 'roda.svg', legenda: 'Ensaio na praça de Acupe', credito: 'Ilustração de demonstração' },
  { lideranca_id: 'L003', arquivo: 'barco.svg', legenda: 'Canoas na coroa de São Francisco do Conde', credito: 'Ilustração de demonstração' },
  { lideranca_id: 'L004', arquivo: 'casario.svg', legenda: 'Rua da olaria em Coqueiros', credito: 'Ilustração de demonstração' },
  { lideranca_id: 'L004', arquivo: 'feira.svg', legenda: 'Banca de louça e farinha', credito: 'Ilustração de demonstração' },
  { lideranca_id: 'L005', arquivo: 'roda.svg', legenda: 'Roda no quintal do mestre', credito: 'Ilustração de demonstração' },
  { lideranca_id: 'L006', arquivo: 'igreja.svg', legenda: 'Igreja na festa de agosto', credito: 'Ilustração de demonstração' },
  { lideranca_id: 'L008', arquivo: 'cana.svg', legenda: 'Roça de mandioca e cana', credito: 'Ilustração de demonstração' },
  { lideranca_id: 'L009', arquivo: 'rio.svg', legenda: 'Saveiro ancorado', credito: 'Ilustração de demonstração' },
];

const E = (lid: string, data: string, local: string, resumo: string, trecho: string): Entrevista =>
  ({ lideranca_id: lid, data, local, entrevistador: 'Equipe de campo', resumo, trecho });

const entrevistas: Entrevista[] = [
  E('L001', '2026-02-12', 'Varanda da associação', 'Infância no Kaonge e a vida no mangue.', 'A gente tirava ostra, sururu, e trocava na feira de Cachoeira. Ia de canoa.'),
  E('L001', '2026-07-09', 'Caminhada até a casa de farinha', 'Os lugares da luta pela terra.', 'As mulheres da ostra. Sempre foram elas na frente.'),
  E('L002', '2026-02-20', 'Praça de Acupe', 'O Nego Fugido contado por quem faz.', 'Conta a luta dos que fugiram e a liberdade que a gente conquistou na rua.'),
  E('L003', '2026-03-05', 'Coroa de mariscagem', 'O dia a dia das marisqueiras.', 'Sai cedo com a maré baixa, volta com o balde e ainda cata em casa.'),
  E('L004', '2026-03-24', 'Olaria no quintal', 'De onde vem o barro e quem ensinou.', 'Minha mãe e minha tia. Toda mulher daqui sabia fazer louça.'),
  E('L005', '2026-04-10', 'Casa do mestre', 'Como aprendeu a tocar e onde aconteciam as rodas.', 'Fiz minha primeira viola de lata.'),
  E('L006', '2026-05-14', 'Sede da irmandade', 'As festas de agosto.', 'Por devoção e por herança, minha madrinha era irmã.'),
  E('L007', '2026-06-22', 'Porto de Bom Jesus', 'Juventude e pesca.', 'Uma cooperativa e um barco com motor para a turma.'),
  E('L008', '2026-08-03', 'Casa de farinha comunitária', 'O processo da farinha.', 'Arranca a mandioca, rala, prensa no tipiti e torra no forno de lenha.'),
  E('L009', '2026-09-16', 'Beira do rio', 'Saveiros do Paraguaçu.', 'Tudo ia de saveiro: farinha, louça, fumo. O rio era a estrada.'),
];

// Dona Dora escolheu casa "Exata": os pontos GPS das entrevistas aparecem no perfil.
// (Sem "Nº no aplicativo": são de demonstração e não se misturam com os dados reais do app.)
liderancas[0] = { ...liderancas[0], precisao_casa: 'exata' };
const pontos: PontoGps[] = [
  [-12.6498, -38.8433, 6, 18, '2026-02-12T09:12:00Z', 1], [-12.6510, -38.8411, 5, 9, '2026-02-12T09:40:00Z', 1],
  [-12.6526, -38.8392, 7, 4, '2026-02-12T10:05:00Z', 1], [-12.6547, -38.8373, 8, 2, '2026-02-12T10:31:00Z', 1],
  [-12.6484, -38.8460, 5, 24, '2026-07-09T08:50:00Z', 2], [-12.6467, -38.8491, 6, 31, '2026-07-09T09:22:00Z', 2],
  [-12.6453, -38.8523, 9, 36, '2026-07-09T09:58:00Z', 2],
].map(([lat, lng, prec, alt, quando, ent]) => ({
  lideranca_id: 'L001', latitude: lat as number, longitude: lng as number, precisao: prec as number, altitude: alt as number,
  registrado_em: quando as string, entrevista_app: ent as number,
}));

export const acervoDemo: Acervo = {
  liderancas, lugares, fotos, entrevistas, pontos,
  sobre: {
    titulo: 'Caminhos do Recôncavo',
    subtitulo: 'Cartografia das lideranças: por onde viveram, andaram e lutaram',
    apresentacao: 'Este site reúne as trajetórias de lideranças comunitárias do Recôncavo Baiano. Cada pessoa tem um mapa com os lugares que marcaram sua vida — onde nasceu, morou, trabalhou, rezou, festejou e lutou — e a sua história contada com as próprias palavras.\n\n[DEMONSTRAÇÃO] Substitua este texto na aba "Sobre a pesquisa" da planilha.',
    objetivo: 'Registrar e tornar pública a memória das lideranças, valorizando seus territórios e saberes.',
    metodologia: 'Entrevistas de história de vida, caminhadas pelo território com registro de GPS e mapas desenhados junto com cada liderança. Os lugares sem coordenada foram marcados por distância e direção a partir da casa.',
    instituicao: '[Preencher na planilha: instituição responsável]',
    financiamento: '[Preencher na planilha]',
    periodo: '2026',
    contato: '[Preencher na planilha]',
    demonstracao: true,
  },
  equipe: [
    { nome: '[Coordenação — preencher]', funcao: 'Coordenação', instituicao: '' },
    { nome: '[Pesquisa de campo — preencher]', funcao: 'Entrevistas e mapas', instituicao: '' },
  ],
  parceiros: [{ nome: '[Parceiro — preencher]', tipo: 'Apoio', site: '' }],
};
