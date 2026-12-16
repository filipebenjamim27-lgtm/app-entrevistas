# Junta azulejos terrarium (pasta z/x/y.png, baixados do AWS Terrain Tiles:
# https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png) em public/mapa/relevo.pmtiles.
# Uso: python3 scripts/gerar-relevo-pmtiles.py pasta-dos-azulejos public/mapa/relevo.pmtiles
import sys, os
from pmtiles.writer import Writer
from pmtiles.tile import zxy_to_tileid, TileType, Compression
src, dst = sys.argv[1], sys.argv[2]
tiles = []
for z in os.listdir(src):
    for x in os.listdir(f'{src}/{z}'):
        for f in os.listdir(f'{src}/{z}/{x}'):
            y = int(f.split('.')[0]); tiles.append((zxy_to_tileid(int(z), int(x), y), f'{src}/{z}/{x}/{f}'))
tiles.sort()
with open(dst, 'wb') as out:
    w = Writer(out)
    for tid, p in tiles: w.write_tile(tid, open(p, 'rb').read())
    w.finalize({'tile_type': TileType.PNG, 'tile_compression': Compression.NONE, 'min_zoom': 6, 'max_zoom': 11,
        'min_lon_e7': int(-39.9e7), 'min_lat_e7': int(-13.6e7), 'max_lon_e7': int(-37.9e7), 'max_lat_e7': int(-11.9e7),
        'center_zoom': 9, 'center_lon_e7': int(-38.9e7), 'center_lat_e7': int(-12.7e7)}, {'attribution': 'Mapzen/AWS Terrain Tiles'})
print(len(tiles))
