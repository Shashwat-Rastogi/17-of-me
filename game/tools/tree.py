import json,base64,sys,struct,subprocess
import numpy as np
D,out=sys.argv[1],sys.argv[2]
g=json.load(open(D+'/TwistedTree_2.gltf'));b=open(D+'/TwistedTree_2.bin','rb').read()
def acc(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];T={5126:'f4',5123:'u2',5125:'u4'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
    assert v.get('byteStride',0) in(0,n*np.dtype(T).itemsize);return np.frombuffer(b,T,a['count']*n,o)
e=lambda a:base64.b64encode(a.tobytes()).decode()
parts=[]
for m in g['meshes']:
    for p in m['primitives']:
        nm=g['materials'][p['material']]['name'];print(nm,g['accessors'][p['attributes']['POSITION']]['count'],g['accessors'][p['indices']]['count'],g['accessors'][p['attributes']['POSITION']]['max'])
        A=p['attributes'];parts.append(dict(m='leaf' if 'eav' in nm else 'bark',p=e(acc(A['POSITION'])),n=e(acc(A['NORMAL'])),u=e(acc(A['TEXCOORD_0'])),i=e(acc(p['indices']).astype('u2'))))
print(g['nodes'])
def img(f,w,ext,*a):
    subprocess.run(['ffmpeg','-v','error','-y','-i',D+'/'+f,'-vf',f'scale={w}:-1',*a,'/tmp/work/t.'+ext],check=True);return f'data:image/{"jpeg" if ext=="jpg" else ext};base64,'+base64.b64encode(open('/tmp/work/t.'+ext,'rb').read()).decode()
open(out,'w').write('window.__TREE__='+json.dumps(dict(parts=parts,leaf=img('Leaves_CherryBlossom.png',512,'png'),bark=img('Bark_TwistedTree.png',512,'jpg','-q:v','5'))))
