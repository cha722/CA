from pathlib import Path
from PIL import Image

root=Path("web/assets")
for name in ("main","welcome","achievement","fitness"):
    path=root/(name+".webp")
    with Image.open(path) as original:
        original.load()
        avatar=original.convert("RGBA")
    alpha=avatar.getchannel("A")
    box=alpha.getbbox()
    assert avatar.width==avatar.height and avatar.width>=96, name
    assert alpha.getextrema()==(0,255) and box, name
    assert box[2]-box[0]>avatar.width*.5 and box[3]-box[1]>avatar.height*.5, name
    avatar.save(root/(name+".png"),optimize=True)
    print(name,avatar.size,path.stat().st_size,"bytes: full transparent artwork verified",flush=True)
