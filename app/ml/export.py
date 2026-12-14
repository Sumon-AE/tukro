# Build deployable ONNX: backbone -> standardize -> logistic head (trained on ALL photos), softmax output.
import json,sys,numpy as np,torch,timm
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
torch.set_num_threads(2)
S=json.load(open("split.json")); CL=S["classes"]; items=S["items"]
y=np.array([CL.index(it["c"]) for it in items])
name,wf,res=sys.argv[1],sys.argv[2],int(sys.argv[3])
d=np.load(f"emb_{name}.npz"); X,G=d["X"],d["G"]
sc=StandardScaler().fit(X); clf=LogisticRegression(C=0.05,max_iter=4000,class_weight="balanced").fit(sc.transform(X),y[G])
m=timm.create_model(name,pretrained=False,num_classes=1000); m.load_state_dict(torch.load("w/"+wf,map_location="cpu")); m.reset_classifier(0); m.eval()
cfg=timm.data.resolve_data_config({},model=m)
W=clf.coef_/sc.scale_[None,:]; b=clf.intercept_-(clf.coef_*sc.mean_/sc.scale_).sum(1)
class Full(torch.nn.Module):
    def __init__(s):
        super().__init__(); s.m=m; s.fc=torch.nn.Linear(W.shape[1],12)
        s.fc.weight.data=torch.tensor(W,dtype=torch.float32); s.fc.bias.data=torch.tensor(b,dtype=torch.float32)
        s.register_buffer("mean",torch.tensor(cfg["mean"]).view(1,3,1,1)); s.register_buffer("std",torch.tensor(cfg["std"]).view(1,3,1,1))
    def forward(s,x):  # x: N,H,W,3 float 0..255 (raw RGB pixels)
        x=x.permute(0,3,1,2)/255.0; x=(x-s.mean)/s.std
        return torch.softmax(s.fc(s.m(x)),-1)
f=Full().eval()
torch.onnx.export(f,torch.rand(1,res,res,3)*255,f"{name}.onnx",input_names=["pixels"],output_names=["probs"],dynamic_axes={"pixels":{0:"n"},"probs":{0:"n"}},opset_version=17,dynamo=False)
json.dump(dict(name=name,res=res,classes=CL),open(f"{name}.meta.json","w"))
print("exported",name)
