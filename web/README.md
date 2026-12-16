# Caminhos do Recôncavo — site público + planilha

Site aberto ao público com a cartografia das lideranças do Recôncavo Baiano. Todo o
conteúdo vem de **uma planilha**, que a equipe preenche sem internet. O aplicativo mobile
(React Native/Expo) **não foi alterado**. O que depende do backend (Benjamim) está em
**[CONTRATOS.md](./CONTRATOS.md)**.

## Rodar

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # gera dist/ (site estático, qualquer hospedagem)
npm run planilhas    # regenera o modelo e a planilha de demonstração
npx tsx scripts/conferir-planilha.ts arquivo.xlsx   # confere uma planilha pelo terminal
```

## O site

| Parte | Onde | Para quem |
|---|---|---|
| Abertura com "como usar" em 3 passos | `/` | público |
| Mapa com todas as lideranças e seus caminhos de vida, com busca e filtros | `/` → Mapa | público |
| Galeria de lideranças | `/` → Lideranças | público |
| Números e gráficos + **baixar relatório em PDF** | `/` → Números | público |
| Sobre a pesquisa, equipe, parceiros, como ler os mapas | `/` → Sobre | público |
| **Perfil**: foto, frase, história, falas, fotos, linha do tempo e mapa da vida em **3D**, plano ou cartesiano, com "Percorrer a história" | `/lideranca/L001` | público |
| Área da equipe: baixar o modelo, enviar a planilha, conferir, pré-visualizar e gerar o arquivo para publicar | `/painel` (login) | equipe |

## A planilha (`public/modelo/planilha-cartografia.xlsx`)

Abas: **Comece aqui** (instruções), **Lideranças**, **Lugares de vida**, **Fotos**,
**Entrevistas**, **Equipe**, **Parceiros** e **Sobre a pesquisa**.

- Cabeçalho colorido = obrigatório. Cada cabeçalho tem uma nota de ajuda e cada célula mostra uma dica.
- Menus suspensos para área, tipo de lugar, direção, privacidade e Sim/Não.
- Os códigos das lideranças aparecem como lista nas outras abas.
- Lugar sem GPS: informe a **distância de casa (km)** e a **direção** (N, NE, L…).
- Linhas cujo código começa com `EXEMPLO` são ignoradas.
- **Consentimento:** só quem tem "Autoriza publicação? = Sim" aparece no site.
- **Privacidade:** a casa aparece "Aproximada" (~1 km) por padrão. Também dá para escolher "Exata" ou "Não mostrar".

A fonte única do formato é `src/planilha/esquema.ts`: o gerador (`gerar.ts`) e o leitor/validador
(`ler.ts`) usam o mesmo esquema. Se mudar uma coluna lá, o modelo e o leitor mudam juntos.
O leitor encontra as colunas pelo título (a ordem pode mudar) e aceita arquivos salvos pelo
Excel, LibreOffice e Google Planilhas.

## Fluxo de atualização

1. Preencher a planilha em campo (e/ou registrar no aplicativo de celular).
2. Em `/painel`, enviar o arquivo. O site aponta erros e avisos com a aba, a linha e a coluna.
   **Trazer do aplicativo:** junta as pessoas, entrevistas e pontos GPS do app de campo (Supabase) à planilha
   e baixa a planilha completa para a equipe. Pessoas novas entram sem autorização de publicação.
3. **Pré-visualizar:** o site passa a mostrar a planilha nova só naquele navegador.
4. **Gerar arquivo para publicar:** o arquivo sai já filtrado (só quem autorizou, casas protegidas).
   Depois é só trocar `dados/cartografia.xlsx` na hospedagem, ou usar o link de uma Google Planilha publicada (`VITE_PLANILHA_URL`).

Guarde a planilha **completa** com a equipe. A planilha publicada é pública, então só deve conter o que pode ser público.

## Configuração (`.env.local`, veja `.env.example`)

- `VITE_PLANILHA_URL`: de onde o site lê. O padrão é `dados/cartografia.xlsx`.
- `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`: o mesmo projeto do app de campo (`EXPO_PUBLIC_…` do app).
  Ligam o botão "Trazer do aplicativo" e o login da área da equipe. Use **somente** a chave publicável, nunca a secret/service_role.
- `VITE_MODO_DEMO=sim`: **só na prévia** (`.env.previa`, `npm run build:previa`), sem Supabase. Login de mentira,
  dados fictícios. Com Supabase configurado, isso é ignorado: só entra administrador de verdade.

## Segurança

Veja **`SEGURANCA.md`** (passo a passo para o Supabase e o app). Resumo:
- O site público só lê o arquivo publicado, que já sai filtrado. Ele não lê o banco.
- A Área da equipe, o PDF e a leitura do aplicativo exigem login de **administrador** (tabela `administradores`).
  Quem bloqueia de verdade é o banco (RLS em `supabase/seguranca.sql`); o site só esconde as telas.
- CSP e cabeçalhos de segurança são gerados no build (`dist/_headers` para Netlify/Cloudflare, `dist/vercel.json`).
- Sessão expira após 20 minutos sem uso; tentativas de senha erradas aumentam a espera.
- `npm run seguranca` ataca o banco com a chave pública (sem gravar nada) e lista o que ainda está aberto.
  `npm run publicar` só gera o site se esse teste passar.

## Estrutura

```
src/
  planilha/   esquema (fonte única), gerar, ler/validar, publico (consentimento + privacidade), importarApp
  services/   auth, appCampo (leitura das tabelas do app no Supabase)
  dados/      fonte (pré-visualização → planilha publicada), AcervoContext, indicadores, previa (IndexedDB)
  pages/      publico/ (site e perfil), painel/ (área da equipe), auth/
  components/ map/ (Leaflet, MapLibre 3D, cartesiano), charts/, media/, ui/
  utils/      geo, lugares, export (relatório PDF)
scripts/      gerar-planilhas.ts, demo.ts (dados FICTÍCIOS), conferir-planilha.ts, testar-importacao.ts
```

## Mapas

Todo o mapa é servido pelo próprio site (não depende de Google, chave nem servidor de terceiros).
Só a imagem de **satélite** (Esri) vem de fora; sem internet, o mapa vetorial continua aparecendo por baixo.

| Arquivo em `public/mapa/` | O que é | De onde vem |
|---|---|---|
| `mundo.pmtiles` (~25 MB) | Mapa do mundo inteiro (zoom 0–5) e da Bahia (6–10): países, cidades, estradas, rios, nomes em português | OpenStreetMap via Protomaps (ODbL) |
| `detalhe.pmtiles` (~22 MB) | Recôncavo e Baía de Todos-os-Santos rua a rua (zoom 11–15): ruas, trilhas, mangues, povoados | OpenStreetMap via Protomaps (ODbL) |
| `relevo.pmtiles` (~10 MB) | Elevação para o sombreado e o 3D (zoom 6–11) | Terrain Tiles (Mapzen/AWS), por `scripts/gerar-relevo-pmtiles.py` |
| `quilombolas.geojson` | 8.439 localidades quilombolas do Brasil (3.845 certificadas pela Fundação Palmares) | IBGE, Censo 2022, por `scripts/gerar-quilombolas.py` |
| `reconcavo.geojson` | Limites e nomes dos municípios | IBGE |
| `fontes/`, `sprites/` | Letras e ícones do mapa | Noto Sans (OFL), protomaps/basemaps-assets |

**Regerar os mapas vetoriais** (com [go-pmtiles](https://github.com/protomaps/go-pmtiles) e
[tippecanoe](https://github.com/felt/tippecanoe)):

```bash
pmtiles extract https://build.protomaps.com/AAAAMMDD.pmtiles mundo-0-5.pmtiles --maxzoom=5
pmtiles extract https://build.protomaps.com/AAAAMMDD.pmtiles bahia.pmtiles --bbox=-46.7,-18.4,-37.3,-8.5 --minzoom=6 --maxzoom=10
tile-join -o public/mapa/mundo.pmtiles mundo-0-5.pmtiles bahia.pmtiles
pmtiles extract https://build.protomaps.com/AAAAMMDD.pmtiles public/mapa/detalhe.pmtiles --bbox=-39.9,-13.58,-37.97,-12.04 --minzoom=11 --maxzoom=15
```

(Troque AAAAMMDD pela data de uma build recente; o recorte da Bahia pode ser ajustado.)

`scripts/conferir-terra.py` confere se as coordenadas dos lugares caem em terra (útil ao cadastrar pontos).
Futuro: polígonos dos territórios quilombolas do INCRA (o servidor do INCRA estava fora do ar).

- **Mapa geral:** MapLibre GL. Do mundo inteiro (botão "Mundo") até a rua. Pinos agrupados, caminhos de vida,
  quilombos com ficha ao clicar e legenda que liga/desliga, fundo Mapa/Satélite, "Relevo 3D", tela cheia.
  Sem WebGL, cai para o Leaflet.
- **Perfil em 3D:** o mesmo mapa com relevo exagerado e o passeio que voa de lugar em lugar em ordem cronológica.
- **Mapa plano do perfil:** Leaflet (com a linha do tempo); também é o mapa usado quando não há WebGL.
- **Mapa da vida (cartesiano):** a casa fica na origem e o norte para cima. A escala "afetiva" (raiz da distância)
  mantém as direções exatas e dá espaço ao entorno de casa. Funciona sem internet.
