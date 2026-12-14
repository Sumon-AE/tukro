# End-to-end fine-tuning of one timm backbone. mode=eval: train on split 'train', report on 'test'. mode=full: train on everything.
import json,sys,time,numpy as np,torch,timm,random
from PIL import Image,ImageOps
import torchvision.transforms as T
torch.set_num_threads(2); torch.manual_seed(0); random.seed(0); np.random.seed(0)
name,wf,res,mode,EP=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4],int(sys.argv[5])
S=json.load(open("split.json")); CL=S["classes"]; items=S["items"]
tr=[it for it in items if mode=="full" or it["split"]=="train"]; te=[it for it in items if it["split"]=="test"]
def load(f):
    im=ImageOps.exif_transpose(Image.open(f)).convert("RGB"); im.thumbnail((400,400)); return im
Itr=[load(it["f"]) for it in tr]; Ytr=torch.tensor([CL.index(it["c"]) for it in tr])
Ite=[load(it["f"]) for it in te]; Yte=np.array([CL.index(it["c"]) for it in te])
m=timm.create_model(name,pretrained=False,num_classes=1000,drop_rate=0.3); m.load_state_dict(torch.load("w/"+wf,map_location="cpu")); m.reset_classifier(12)
cfg=timm.data.resolve_data_config({},model=m)
norm=T.Normalize(cfg["mean"],cfg["std"])
aug=T.Compose([T.RandomResizedCrop(res,scale=(0.2,1.0),ratio=(0.8,1.25)),T.RandomHorizontalFlip(),T.RandomVerticalFlip(),T.RandomApply([T.RandomRotation(90)],p=0.5),
  T.ColorJitter(0.35,0.3,0.3,0.03),T.ToTensor(),norm,T.RandomErasing(p=0.2)])
def views(im):
    w,h=im.size; s=min(w,h); x0=(w-s)/2; y0=(h-s)/2; z=s*0.65
    bx=[(x0,y0,s),(x0,y0,z),(x0+s-z,y0,z),(x0,y0+s-z,z),(x0+s-z,y0+s-z,z)]
    return torch.stack([norm(T.functional.to_tensor(im.crop((int(x),int(y),int(x+q),int(y+q))).resize((res,res),Image.BILINEAR))) for x,y,q in bx])
cnt=np.bincount(Ytr.numpy(),minlength=12); cw=torch.tensor(len(Ytr)/(12*cnt),dtype=torch.float32)
lossf=torch.nn.CrossEntropyLoss(weight=cw,label_smoothing=0.1)
head=[p for n,p in m.named_parameters() if "classifier" in n]; body=[p for n,p in m.named_parameters() if "classifier" not in n]
opt=torch.optim.AdamW([{"params":body,"lr":2e-4},{"params":head,"lr":2e-3}],weight_decay=0.02)
BS=32; steps=EP*((len(Itr)+BS-1)//BS); sched=torch.optim.lr_scheduler.OneCycleLR(opt,max_lr=[2e-4,2e-3],total_steps=steps,pct_start=0.15)
def evaluate():
    m.eval(); P=[]
    with torch.no_grad():
        for im in Ite: P.append(torch.softmax(m(views(im)),-1).mean(0).numpy())
    P=np.array(P); pr=P.argmax(1); cf=P.max(1); k=cf>=0.8
    return (pr==Yte).mean(),k.mean(),(pr[k]==Yte[k]).mean() if k.any() else 0,P
t=time.time()
for ep in range(EP):
    m.train(); idx=torch.randperm(len(Itr)); tl=0
    for i in range(0,len(idx),BS):
        b=idx[i:i+BS]; x=torch.stack([aug(Itr[j]) for j in b]); yb=Ytr[b]
        loss=lossf(m(x),yb); opt.zero_grad(); loss.backward(); opt.step(); sched.step(); tl+=loss.item()*len(b)
    msg=f"{name} ep{ep+1} loss {tl/len(Itr):.3f} t={int(time.time()-t)}s"
    if mode=="eval" and (ep%2==1 or ep==EP-1): a,c,ac,_=evaluate(); msg+=f" | test top1 {a:.3f} >=0.8 cover {c:.2f} acc {ac:.3f}"
    print(msg,flush=True)
if mode=="eval":
    a,c,ac,P=evaluate(); np.save(f"ftP_{name}.npy",P); print("FTEVAL",name,a)
torch.save(m.state_dict(),f"ft_{name}_{mode}.pt"); print("FTSAVED",name,mode)
