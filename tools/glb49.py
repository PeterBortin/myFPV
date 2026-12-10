# читання GLB у numpy: вузли з матрицями, сітки з атрибутами. Використання: from glb import Glb
import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16,'MAT3':9,'MAT2':4}
def quat_mat(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
class Glb:
    def __init__(s,path):
        b=open(path,'rb').read();magic,ver,ln=struct.unpack_from('<4sII',b,0);assert magic==b'glTF'
        o=12;s.js=None;s.bin=None
        while o<ln:
            cl,ct=struct.unpack_from('<I4s',b,o);o+=8
            if ct==b'JSON':s.js=json.loads(b[o:o+cl])
            elif ct[:3]==b'BIN':s.bin=b[o:o+cl]
            o+=cl
        s.nodes=s.js.get('nodes',[]);s.meshes=s.js.get('meshes',[]);s.mats=s.js.get('materials',[]);s.parent={}
        for i,n in enumerate(s.nodes):
            for c in n.get('children',[]):s.parent[c]=i
    def acc(s,i):
        a=s.js['accessors'][i];n=NC[a['type']];dt=CT[a['componentType']];cnt=a['count']
        if 'bufferView' not in a:arr=np.zeros((cnt,n),dt)
        else:
            bv=s.js['bufferViews'][a['bufferView']];off=bv.get('byteOffset',0)+a.get('byteOffset',0);st=bv.get('byteStride',0);isz=np.dtype(dt).itemsize*n
            if st and st!=isz:
                raw=np.frombuffer(s.bin,np.uint8,count=st*(cnt-1)+isz,offset=off);idx=(np.arange(cnt)[:,None]*st+np.arange(isz)[None,:]).reshape(-1)
                arr=np.frombuffer(raw[idx].tobytes(),dt).reshape(cnt,n)
            else:arr=np.frombuffer(s.bin,dt,count=cnt*n,offset=off).reshape(cnt,n)
        arr=arr.astype(np.float64) if dt==np.float32 else arr.copy()
        if a.get('normalized') and dt!=np.float32:
            mx={np.uint8:255.,np.uint16:65535.,np.int8:127.,np.int16:32767.}[dt];arr=arr.astype(np.float64)/mx
        if 'sparse' in a:raise Exception('sparse accessor')
        return arr
    def local(s,i):
        n=s.nodes[i];M=np.eye(4)
        if 'matrix' in n:return np.array(n['matrix'],float).reshape(4,4).T
        if 'scale' in n:M=np.diag(list(n['scale'])+[1.])@M
        if 'rotation' in n:
            R=np.eye(4);R[:3,:3]=quat_mat(n['rotation']);M=R@M
        if 'translation' in n:
            T=np.eye(4);T[:3,3]=n['translation'];M=T@M
        return M
    def world(s,i):
        M=s.local(i)
        while i in s.parent:
            i=s.parent[i];M=s.local(i)@M
        return M
    def name(s,i):return s.nodes[i].get('name') or ('#%d'%i)
    def path(s,i):
        p=[s.name(i)]
        while i in s.parent:
            i=s.parent[i];p.append(s.name(i))
        return '/'.join(reversed(p))
    def prims(s,mi):
        out=[]
        for pr in s.meshes[mi]['primitives']:
            at=pr['attributes'];d={'mat':pr.get('material'),'mode':pr.get('mode',4)}
            d['P']=s.acc(at['POSITION'])
            for k,key in (('N','NORMAL'),('U','TEXCOORD_0'),('C','COLOR_0'),('U1','TEXCOORD_1')):
                if key in at:d[k]=s.acc(at[key])
            d['I']=s.acc(pr['indices']).reshape(-1).astype(np.int64) if 'indices' in pr else np.arange(len(d['P']),dtype=np.int64)
            out.append(d)
        return out
    def instances(s,i):
        e=s.nodes[i].get('extensions',{}).get('EXT_mesh_gpu_instancing')
        if not e:return None
        a=e['attributes'];T=s.acc(a['TRANSLATION']) if 'TRANSLATION' in a else None;R=s.acc(a['ROTATION']) if 'ROTATION' in a else None;S=s.acc(a['SCALE']) if 'SCALE' in a else None
        n=len(T if T is not None else (R if R is not None else S));Ms=[]
        for k in range(n):
            M=np.eye(4)
            if S is not None:M=np.diag(list(S[k])+[1.])@M
            if R is not None:
                Rm=np.eye(4);Rm[:3,:3]=quat_mat(R[k]);M=Rm@M
            if T is not None:
                Tm=np.eye(4);Tm[:3,3]=T[k];M=Tm@M
            Ms.append(M)
        return Ms
