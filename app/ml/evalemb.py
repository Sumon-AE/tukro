import json,sys,numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
S=json.load(open("split.json")); CL=S["classes"]; items=S["items"]
y_item=np.array([CL.index(it["c"]) for it in items]); src=np.array([it["src"] for it in items]); grp=np.array([it["g"] for it in items])
# 5-fold over shop groups (stratified-ish by class)
rng=np.random.RandomState(0); fold=np.full(len(items),-1)
for c in range(12):
    gs=np.unique(grp[(y_item==c)&(src=="shop")]); rng.shuffle(gs)
    for i,g in enumerate(gs): fold[grp==g]=i%5
fold[src=="web"]=-1
def run(names,C=0.5):
    allp=np.zeros((len(items),12)); 
    for name in names:
        d=np.load(f"emb_{name}.npz"); X,G,V=d["X"],d["G"],d["V"]
        for f in range(5):
            trm=np.isin(G,np.where(fold!=f)[0]); tem=np.isin(G,np.where(fold==f)[0])
            sc=StandardScaler().fit(X[trm]); clf=LogisticRegression(C=C,max_iter=3000,class_weight="balanced")
            clf.fit(sc.transform(X[trm]),y_item[G[trm]])
            P=clf.predict_proba(sc.transform(X[tem]))
            for gi in np.unique(G[tem]): allp[gi]+=P[G[tem]==gi].mean(0)/len(names)
    te=fold>=0; pr=allp[te].argmax(1); yt=y_item[te]; cf=allp[te].max(1)
    out=f"{'+'.join(names):60s} top1 {(pr==yt).mean():.3f}"
    for t in [0.6,0.8]:
        k=cf>=t; out+=f" | conf>={t}: cover {k.mean():.2f} acc {(pr[k]==yt[k]).mean():.3f}"
    print(out,flush=True); return allp
if __name__=="__main__":
    for C in [0.05,0.2,1.0]:
        print("C",C); run(sys.argv[1:],C)
