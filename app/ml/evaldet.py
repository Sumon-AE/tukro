import json,numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
import evalemb as E
items=E.items; y=E.y_item; fold=E.fold
names=["mobilenetv3_large_100","efficientnet_b0"]
allp=np.zeros((len(items),12))
for n in names:
    d=np.load(f"emb_{n}.npz"); X,G=d["X"],d["G"]; t=np.load(f"det_{n}.npz"); Xt,Gt=t["X"],t["G"]
    for f in range(5):
        trm=np.isin(G,np.where(fold!=f)[0]); sc=StandardScaler().fit(X[trm])
        clf=LogisticRegression(C=0.05,max_iter=3000,class_weight="balanced").fit(sc.transform(X[trm]),y[G[trm]])
        tem=np.isin(Gt,np.where(fold==f)[0]); P=clf.predict_proba(sc.transform(Xt[tem]))
        for gi in np.unique(Gt[tem]): allp[gi]+=P[Gt[tem]==gi].mean(0)/len(names)
te=fold>=0; pr=allp[te].argmax(1); yt=y[te]; cf=allp[te].max(1)
print(f"BROWSER-VIEWS ensemble on {te.sum()} shop photos (5-fold): top1 {(pr==yt).mean():.3f}")
for t in [0.5,0.6,0.7,0.8,0.9]:
    k=cf>=t; print(f"  conf>={t}: covers {k.mean():.2f}, correct {(pr[k]==yt[k]).mean():.3f}")
# simulate app rule without Gemini: auto if >=0.8, else seller picks from top-3 (count 'right answer in choices')
top3=np.argsort(-allp[te],1)[:,:3]; inc=np.array([yt[i] in top3[i][allp[te][i,top3[i]]>=0.1] for i in range(len(yt))])
auto=cf>=0.8
print(f"  app rule: auto-filled {auto.mean():.2f} (correct {(pr[auto]==yt[auto]).mean():.3f}); asked {(~auto).mean():.2f}, right fabric among the shown choices {inc[~auto].mean():.3f}")
CL=E.CL
for i,c in enumerate(CL):
    s=yt==i; print(f"  {c:10s} {(pr[s]==i).mean():.2f}  (n={s.sum()})")
np.save("allp_det.npy",allp)
