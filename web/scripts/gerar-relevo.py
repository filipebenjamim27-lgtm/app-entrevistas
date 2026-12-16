import math, os, sys, subprocess, json
import numpy as np
# Uso (uma vez): python3 scripts/gerar-relevo.py public/mapa  — baixa o relevo (AWS Terrain Tiles)
# e gera relevo.jpg (terra sombreada) e mar.png (baía e oceano), usados no mapa sem internet.
SAIDA=sys.argv[1] if len(sys.argv)>1 else 'public/mapa'
os.makedirs('dem',exist_ok=True)
from PIL import Image
Z=11; W,E,S,N=-39.75,-38.0,-13.45,-12.05
def tx(lon): return (lon+180)/360*2**Z
def ty(lat):
    r=math.radians(lat); return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**Z
x0,x1=int(tx(W)),int(tx(E)); y0,y1=int(ty(N)),int(ty(S))
dem=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),dtype=np.float32)
for x in range(x0,x1+1):
  for y in range(y0,y1+1):
    f=f'dem/{Z}_{x}_{y}.png'
    if not os.path.exists(f):
      subprocess.run(['curl','-sSf','-o',f,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png'],check=True)
    a=np.asarray(Image.open(f).convert('RGB'),dtype=np.float32)
    dem[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
# recorte exato
px=lambda v:int(round(v*256))
c0,c1=px(tx(W)-x0),px(tx(E)-x0); r0,r1=px(ty(N)-y0),px(ty(S)-y0)
dem=dem[r0:r1,c0:c1]
H,Wd=dem.shape
# hillshade
res=40075016*math.cos(math.radians(-12.75))/(256*2**Z)
gy,gx=np.gradient(dem,res)
az,alt=math.radians(315),math.radians(45)
slope=np.arctan(2.2*np.hypot(gx,gy)); aspect=np.arctan2(-gx,gy)
hs=np.clip(np.sin(alt)*np.cos(slope)+np.cos(alt)*np.sin(slope)*np.cos(az-aspect),0,1)
mar=dem<=0.5
# cores: terra por altitude (massapê -> barro -> serra), mar azul da baía
def lerp(a,b,t): return a+(b-a)*t[...,None]
c_baixo=np.array([214,200,160]); c_med=np.array([196,176,132]); c_alto=np.array([170,146,108])
t=np.clip(dem/250,0,1); t2=np.clip((dem-250)/600,0,1)
terra=np.where((dem<250)[...,None],lerp(c_baixo,c_med,t),lerp(c_med,c_alto,t2))
terra=terra*(0.74+0.36*hs[...,None])
rgb=np.clip(terra,0,255).astype(np.uint8)
Image.fromarray(rgb).save(SAIDA+'/relevo.jpg',quality=82,optimize=True,progressive=True)
# mar: camada própria (transparente na terra), desenhada por cima dos limites municipais
from PIL import ImageFilter
m=Image.fromarray((mar*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
seaimg=Image.new('RGBA',(Wd,H),(178,210,218,255)); seaimg.putalpha(m)
seaimg.save(SAIDA+'/mar.png',optimize=True)
def lon(xx): return xx/2**Z*360-180
def lat(yy): return math.degrees(math.atan(math.sinh(math.pi*(1-2*yy/2**Z))))
L,R=lon(x0+c0/256),lon(x0+c1/256); T,B=lat(y0+r0/256),lat(y0+r1/256)
print(json.dumps([[round(L,5),round(T,5)],[round(R,5),round(T,5)],[round(R,5),round(B,5)],[round(L,5),round(B,5)]]), Wd,H, mar.mean())
