"""Rebuilds the reference curves used by tests/nir from published datasets. Prints JSON.
Not needed to run the tests: pip install pvlib refractiveindex colour-science prosail pyyaml numba"""
import sys,os,importlib,json,csv,re,numpy as np,yaml,warnings; warnings.filterwarnings('ignore')
lam=np.arange(400,1051,10); D={}
def pkg(n): return os.path.dirname(importlib.import_module(n).__file__)
def band(w,v,l,h=5): # mean over the 10 nm cell
    w=np.asarray(w,float);v=np.asarray(v,float);m=(w>=l-h)&(w<=l+h); return float(v[m].mean()) if m.sum()>1 else float(np.interp(l,w,v))
r=list(csv.reader(open(pkg('pvlib')+'/data/ASTMG173.csv')))[2:]; w,g=np.array([[float(a[0]),float(a[2])] for a in r]).T
D['sunIrradiance']=[band(w,g,l) for l in lam]
def nk(p):
    out=[]
    for d in yaml.safe_load(open(p))['DATA']:
        if d['type'].startswith('tabulated'): out+= [list(map(float,x.split())) for x in d['data'].strip().split('\n')]
    a=np.array(out); return a[:,0]*1000,a[:,-1]
B=pkg('refractiveindex')+'/database/data/main/'
w,k=nk(B+'Si/nk/Schinke.yml'); D['siliconDepthUm']=[1/(4*np.pi*np.interp(l,w,k)/(l/1000)) for l in lam]
for n in ['Segelstein','Hale']:
    w,k=nk(B+f'H2O/nk/{n}.yml'); D['water'+n]=[4*np.pi*np.exp(np.interp(l,w,np.log(k)))/(l*1e-7) for l in lam]
import colour,prosail
c=colour.MSDS_CMFS['CIE 1931 2 Degree Standard Observer']; D['cmf']=[[float(np.interp(l,c.wavelengths,c.values[:,i])) for i in range(3)] for l in lam]
s=np.loadtxt(pkg('prosail')+'/soil_reflectance.txt'); D['soilDry']=[float(np.interp(l,W,s[:,0])) for l in lam]; D['soilWet']=[float(np.interp(l,W,s[:,1])) for l in lam]
from colour.phenomena import rayleigh_optical_depth
D['rayleigh']=[float(x) for x in rayleigh_optical_depth(lam*1e-7)]
W=np.arange(400,2501); L=[]
for n in (1.3,1.5,1.9):
    for cab in (10,20,30,40,55,70,85):
        R=prosail.run_prospect(n,cab,cab/5,0,.01,.008,ant=0,prospect_version='D'); L.append(dict(n=n,cab=cab,fit=bool(cab in (10,30,55,85) and n!=1.9),R=[round(float(np.interp(l,W,R[1])),4) for l in lam]))
D['leaves']=L; json.dump(D,sys.stdout)
