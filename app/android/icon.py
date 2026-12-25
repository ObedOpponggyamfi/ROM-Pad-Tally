from PIL import Image,ImageDraw
import os
S=1024;im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im);d.rounded_rectangle((40,40,984,984),210,fill='#c4481c')
for x in(290,430,570,710):d.rounded_rectangle((x,250,x+48,774),24,fill='white')
d.line((205,690,845,334),fill='white',width=50);[d.ellipse((x-25,y-25,x+25,y+25),fill='white') for x,y in((205,690),(845,334))]
for n,z in(('xhdpi',96),('xxxhdpi',192)):im.resize((z,z),Image.LANCZOS).save(f'android/res/mipmap-{n}/ic_launcher.png')
