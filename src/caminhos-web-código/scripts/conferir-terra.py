"""
Confere se coordenadas caem em TERRA no mapa-base (camada "water" do public/mapa/detalhe.pmtiles, zoom 14).
Uso: python3 scripts/conferir-terra.py public/mapa/detalhe.pmtiles  < linhas "rótulo;lat;lng"
"""
import sys, math, gzip
from pmtiles.reader import Reader, MmapSource
import mapbox_vector_tile
from shapely.geometry import shape, Point

Z = 14
arq = open(sys.argv[1], 'rb')
leitor = Reader(MmapSource(arq))
cache = {}

def tile_xy(lat, lng):
    n = 2 ** Z
    x = (lng + 180) / 360 * n
    r = math.radians(lat)
    y = (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n
    return x, y

def agua(x, y):
    k = (int(x), int(y))
    if k not in cache:
        dados = leitor.get(Z, k[0], k[1])
        if dados is None:
            cache[k] = None
        else:
            try: dados = gzip.decompress(dados)
            except OSError: pass
            t = mapbox_vector_tile.decode(dados, default_options={'y_coord_down': True})
            ext = t.get('water', {}).get('extent', 4096)
            polis = []
            for f in t.get('water', {}).get('features', []):
                if f['geometry']['type'] in ('Polygon', 'MultiPolygon'):
                    try: polis.append(shape(f['geometry']).buffer(0))
                    except Exception: pass
            cache[k] = (polis, ext)
    c = cache[k]
    if c is None: return None
    polis, ext = c
    p = Point((x - k[0]) * ext, (y - k[1]) * ext)
    return any(g.contains(p) for g in polis)

ruins = 0
for linha in sys.stdin:
    if not linha.strip(): continue
    rot, lat, lng = linha.rsplit(';', 2)
    a = agua(*tile_xy(float(lat), float(lng)))
    estado = 'fora do mapa detalhado' if a is None else ('ÁGUA' if a else 'terra')
    if a: ruins += 1
    print(f'{estado:24} {rot}')
print(f'\n{ruins} ponto(s) na água.')
sys.exit(1 if ruins else 0)
