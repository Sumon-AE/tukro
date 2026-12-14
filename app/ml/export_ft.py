# Export a fine-tuned model (ft_<name>_full.pt) to ONNX: raw RGB pixels in, 12 probabilities out.
import sys,json,torch,timm
name,res=sys.argv[1],int(sys.argv[2]); tag=sys.argv[3] if len(sys.argv)>3 else "full"
m=timm.create_model(name,pretrained=False,num_classes=12); m.load_state_dict(torch.load(f"ft_{name}_{tag}.pt",map_location="cpu")); m.eval()
cfg=timm.data.resolve_data_config({},model=m)
class Full(torch.nn.Module):
    def __init__(s):
        super().__init__(); s.m=m
        s.register_buffer("mean",torch.tensor(cfg["mean"]).view(1,3,1,1)); s.register_buffer("std",torch.tensor(cfg["std"]).view(1,3,1,1))
    def forward(s,x):
        x=x.permute(0,3,1,2)/255.0; return torch.softmax(s.m((x-s.mean)/s.std),-1)
torch.onnx.export(Full().eval(),torch.rand(1,res,res,3)*255,f"{name}.onnx",input_names=["pixels"],output_names=["probs"],
  dynamic_axes={"pixels":{0:"n"},"probs":{0:"n"}},opset_version=17,dynamo=False)
print("exported",name)
