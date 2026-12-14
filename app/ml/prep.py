import glob,os,json,random,numpy as np
from PIL import Image, ImageOps
CL=["cotton","poplin","jersey","georgette","voile","gabardine","denim","check","silk","linen","fleece","net"]
items=[]
for src,root in [("shop","photos/shop"),("web","photos/web")]:
    for d in os.listdir(root):
        c={"pique_net":"net"}.get(d,d)
        for f in sorted(glob.glob(f"{root}/{d}/*")): items.append(dict(f=f,c=c,src=src))
def dh(f):
    im=ImageOps.exif_transpose(Image.open(f)).convert("L").resize((17,16))
    a=np.asarray(im,dtype=np.int16); return (a[:,1:]>a[:,:-1]).flatten()
H=np.array([dh(it["f"]) for it in items])
D=(H[:,None,:]!=H[None,:,:]).sum(-1)
n=len(items); parent=list(range(n))
def find(x):
    while parent[x]!=x: parent[x]=parent[parent[x]]; x=parent[x]
    return x
for i in range(n):
    for j in range(i+1,n):
        if D[i,j]<=25: parent[find(i)]=find(j)
groups={}
for i in range(n): groups.setdefault(find(i),[]).append(i)
drop=set(); cross=0
for g in groups.values():
    if len({items[i]["c"] for i in g})>1: drop|=set(g); cross+=1
for i,it in enumerate(items): it["g"]=find(i)
print("items",n,"groups",len(groups),"cross-class groups dropped",cross,"imgs",len(drop))
# within-shop dup stats
for c in CL:
    s=[i for i,it in enumerate(items) if it["c"]==c and it["src"]=="shop"]
    print(c,"shop",len(s),"unique-groups",len({items[i]['g'] for i in s}),"web",sum(1 for it in items if it['c']==c and it['src']=='web'))
items=[it for i,it in enumerate(items) if i not in drop]
# split: groups that contain shop images -> 25% test (per class), all others train
random.seed(7); split={}
for c in CL:
    gs=sorted({it["g"] for it in items if it["c"]==c and it["src"]=="shop"}); random.shuffle(gs)
    k=max(1,round(len(gs)*0.25))
    for g in gs[:k]: split[g]="test"
for it in items: it["split"]=split.get(it["g"],"train")
json.dump(dict(classes=CL,items=items),open("split.json","w"))
from collections import Counter
print(Counter((it["split"],it["src"]) for it in items))
