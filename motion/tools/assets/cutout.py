# model name, input, output: alpha matte of the main object
import sys
from PIL import Image
from rembg import new_session, remove
model, src, dst = sys.argv[1:4]
im = Image.open(src).convert('RGB')
m = remove(im, session=new_session(model), only_mask=True)
m.save(dst); print('ok', model, dst, m.size)
