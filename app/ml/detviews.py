# Embeddings of the exact 5 views the browser uses (middle square + four 65% corner zooms), shop photos only.
import json,sys,numpy as np,torch,timm
from PIL import Image,ImageOps
torch.set_num_threads(2)
S=json.load(open("split.json")); items=S["items"]
name,wf,res=sys.argv[1],sys.argv[2],int(sys.argv[3])
m=timm.create_model(name,pretrained=False,num_classes=1000); m.load_state_dict(torch.load("w/"+wf,map_location="cpu")); m.reset_classifier(0); m.eval()
cfg=timm.data.resolve_data_config({},model=m); mean=np.array(cfg["mean"]);std=np.array(cfg["std"])
X=[];G=[]
for k,it in enumerate(items):
    if it["src"]!="shop": continue
    im=ImageOps.exif_transpose(Image.open(it["f"])).convert("RGB"); im.thumbnail((640,640))
    w,h=im.size; s=min(w,h); x0=(w-s)/2; y0=(h-s)/2; z=s*0.65
    boxes=[(x0,y0,s),(x0,y0,z),(x0+s-z,y0,z),(x0,y0+s-z,z),(x0+s-z,y0+s-z,z)]
    vs=[np.asarray(im.crop((int(x),int(y),int(x+q),int(y+q))).resize((res,res),Image.BILINEAR),np.float32) for x,y,q in boxes]
    x=((np.stack(vs)/255-mean)/std).transpose(0,3,1,2).astype(np.float32)
    with torch.no_grad(): e=m(torch.from_numpy(x)).numpy()
    X+=list(e); G+=[k]*5
np.savez(f"det_{name}.npz",X=np.array(X,np.float32),G=np.array(G)); print("DETDONE",name)
