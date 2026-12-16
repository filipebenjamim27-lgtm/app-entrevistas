"""
Gera public/mapa/quilombolas.geojson a partir das Localidades Quilombolas do Censo 2022 (IBGE):
https://geoftp.ibge.gov.br/organizacao_do_territorio/estrutura_territorial/localidades/localidades_quilombolas_2022/Arquivos_vetoriais/csv/BR/BR_LQs_CD2022.csv
Uso: python3 scripts/gerar-quilombolas.py BR_LQs_CD2022.csv public/mapa/quilombolas.geojson
"""
import csv, json, sys, re

MINUSCULAS = {'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'na', 'no', 'nas', 'nos', 'a', 'o', 'ao'}

def titulo(s):
    s = re.sub(r'\s+', ' ', (s or '').strip())
    palavras = s.lower().split(' ')
    out = []
    for i, p in enumerate(palavras):
        if i > 0 and p in MINUSCULAS:
            out.append(p)
        else:
            out.append('-'.join(x[:1].upper() + x[1:] for x in p.split('-')))
    return ' '.join(out)

def limpar_agrupamento(s):
    return titulo(re.sub(r'^AGRUPAMENTO QUILOMBOLA\s*', '', s or '', flags=re.I))

entrada, saida = sys.argv[1], sys.argv[2]
vistos, feicoes = set(), []
with open(entrada, encoding='utf-8-sig') as f:
    for r in csv.DictReader(f, delimiter=';'):
        try:
            lat, lng = round(float(r['Lat_d']), 5), round(float(r['Long_d']), 5)
        except (ValueError, KeyError):
            continue
        if not (-34 < lat < 6 and -75 < lng < -28):
            continue
        nome = titulo(r['NM_CQ'])
        chave = (nome, r['CD_MUNIC'], round(lat, 3), round(lng, 3))
        if chave in vistos:
            continue
        vistos.add(chave)
        p = {'n': nome, 'm': r['NM_MUNIC'].strip(), 'uf': r['SG_UF'].strip()}
        if r.get('P_FCP', '').strip():
            p['c'] = 1  # certificada pela Fundação Cultural Palmares
        ag = limpar_agrupamento(r.get('NM_AGLOM', ''))
        if ag and ag.lower() != nome.lower():
            p['a'] = ag
        tq = titulo(r.get('NM_TQ', ''))
        if tq:
            p['t'] = tq
        feicoes.append({'type': 'Feature', 'properties': p, 'geometry': {'type': 'Point', 'coordinates': [lng, lat]}})

json.dump({'type': 'FeatureCollection',
           'fonte': 'IBGE, Censo Demográfico 2022: Localidades Quilombolas',
           'features': feicoes}, open(saida, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(feicoes), 'localidades;', sum(1 for x in feicoes if x['properties'].get('c')), 'certificadas')
