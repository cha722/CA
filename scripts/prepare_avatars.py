from pathlib import Path
from PIL import Image

root=Path("web")
for name in ("main","welcome","achievement","fitness"):
    with Image.open(root/"assets"/(name+".png")) as opened:
        original=opened.convert("RGBA")
    alpha=original.getchannel("A")
    if alpha.getextrema() != (0,255):
        raise ValueError(f"{name}: transparent avatar required")
    bounds=alpha.getbbox()
    if original.size==(1024,1024) and bounds and min(bounds[0],bounds[1],1024-bounds[2],1024-bounds[3])>=32:
        canvas=original
    else:
        original.thumbnail((928,928),Image.Resampling.LANCZOS)
        canvas=Image.new("RGBA",(1024,1024))
        canvas.alpha_composite(original,((1024-original.width)//2,(1024-original.height)//2))
    canvas.save(root/"assets"/(name+".png"),optimize=True)
    canvas.save(root/"assets"/(name+".webp"),quality=84,method=6)
    for ext in ("png","webp"):
        with Image.open(root/"assets"/(name+"."+ext)) as result:
            assert result.size==(1024,1024) and result.mode=="RGBA"
            assert result.getchannel("A").getextrema()==(0,255)
    print(name,"PNG and WebP verified",flush=True)
html=root/"index.html"
content=html.read_text().replace('<html lang="en">','<html lang="en" data-avatars="webp">').replace('assets/main.png?v=8','assets/main.webp?v=8')
html.write_text(content)
