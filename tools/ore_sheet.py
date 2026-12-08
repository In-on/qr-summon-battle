# 描いた鉱石を一覧の画像にする（確認用）
import sys,os
from PIL import Image,ImageDraw
d=sys.argv[1];ks='copper amber agate emer lapis gold goldore quartz pearl rain iron lava obsid sulfur stard silv celes star crys ruby'.split()
W=220;sh=Image.new('RGB',(W*5,W*4),(40,40,48));g=ImageDraw.Draw(sh)
for i,k in enumerate(ks):
  f=os.path.join(d,k+'.png')
  if not os.path.exists(f):continue
  im=Image.open(f).convert('RGBA').resize((200,200),Image.LANCZOS);bg=Image.new('RGBA',im.size,(40,40,48,255));bg.alpha_composite(im)
  x,y=(i%5)*W,(i//5)*W;sh.paste(bg.convert('RGB'),(x+10,y));g.text((x+5,y+205),k,fill=(255,255,255))
sh.save(os.path.join(d,'sheet.png'))
