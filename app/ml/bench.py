import json,sys,numpy as np,torch,timm,random,time
from PIL import Image,ImageOps,ImageEnhance
torch.set_num_threads(2)
S=json.load(open("split.json")); CL=S["classes"]; items=S["items"]
name,wf,res=sys.argv[1],sys.argv[2],int(sys.argv[3])
m=timm.create_model(name,pretrained=False,num_classes=1000); m.load_state_dict(torch.load("w/"+wf,map_location="cpu")); m.reset_classifier(0); m.eval()
cfg=timm.data.resolve_data_config({},model=m); mean=np.array(cfg["mean"]);std=np.array(cfg["std"])
def load(f):
    im=ImageOps.exif_transpose(Image.open(f)).convert("RGB"); im.thumbnail((640,640)); return im
def center(im):
    w,h=im.size; s=min(w,h); return im.crop(((w-s)//2,(h-s)//2,(w-s)//2+s,(h-s)//2+s)).resize((res,res),Image.BICUBIC)
def aug(im,r):
    w,h=im.size; s=int(min(w,h)*r.uniform(0.45,1.0)); x=r.randint(0,w-s); y=r.randint(0,h-s)
    im=im.crop((x,y,x+s,y+s)).rotate(r.choice([0,90,180,270])).resize((res,res),Image.BICUBIC)
    if r.random()<.5: im=ImageOps.mirror(im)
    im=ImageEnhance.Brightness(im).enhance(r.uniform(.65,1.35)); im=ImageEnhance.Contrast(im).enhance(r.uniform(.75,1.25)); im=ImageEnhance.Color(im).enhance(r.uniform(.7,1.3))
    return im
def emb(ims):
    x=np.stack([(np.asarray(i,np.float32)/255-mean)/std for i in ims]).transpose(0,3,1,2)
    with torch.no_grad(): return m(torch.from_numpy(x.astype(np.float32))).numpy()
r=random.Random(1); X=[];G=[];V=[]; t=time.time()
for k,it in enumerate(items):
    im=load(it["f"]); views=[center(im)]+[aug(im,r) for _ in range(4)]
    for v,e in enumerate(emb(views)): X.append(e);G.append(k);V.append(v)
    if k%200==0: print(name,k,round(time.time()-t),flush=True)
np.savez(f"emb_{name}.npz",X=np.array(X,np.float32),G=np.array(G),V=np.array(V))
print("EMBDONE",name,round(time.time()-t))
