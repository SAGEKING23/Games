"""Bake seamless 2K cliff, ground cover and coastal sediment height channels."""
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
from PIL import Image
rng=np.random.default_rng(2031)
N=2048
y,x=np.indices((N,N),dtype=np.float32)/N
def noise(nx,ny=None,X=x,Y=y):
    ny=ny or nx
    return map_coordinates(rng.standard_normal((ny,nx),dtype=np.float32),[Y*ny,X*nx],mode='grid-wrap',order=1)
def pack(a):
    return np.clip(128+42*(a-a.mean())/a.std(),0,255).astype('uint8')
warp=noise(7)*.012+noise(29)*.003+noise(120)*.0009
grain=noise(N)
# Weathered rock fractures and stratification.
u=(x+warp)%1
v=(y+noise(5)*.023+warp*.46)%1
tree=cKDTree(rng.random((560,2)),boxsize=1.)
dist=np.empty_like(x)
for j in range(0,N,32):
    sl=slice(j,j+32)
    q=tree.query(np.stack([u[sl],v[sl]],axis=-1),k=2)[0]
    dist[sl]=q[:,:,1]-q[:,:,0]
rock=.68*np.tanh(dist*370)+.34*noise(34,143,u,v)+.21*noise(85,410,u,v)+.12*noise(420)+.099*grain
rock+=.32*noise(12,36,u,v)+.16*np.sin(v*52*np.pi)
# Small clumps, stalks and coarse gravel.
ground=.38*noise(20)+.4*noise(68)+.36*noise(177)+.4*noise(830,329,x+warp,y)+.24*grain
for i in [1.1,2.8,6]:
    bumps=gaussian_filter((rng.random(x.shape)<.002/i).astype('f'),i,mode='wrap')
    ground+=np.minimum(.88,bumps*i*i*6)
sand=.32*np.sin((y*76+x*15+warp*12+.24*noise(5))*np.pi*2)+.16*noise(67)+.27*noise(640)+.29*grain
Image.fromarray(np.stack(list(map(pack,[rock,ground,sand])),axis=-1)).save('dist/biomes.png')
