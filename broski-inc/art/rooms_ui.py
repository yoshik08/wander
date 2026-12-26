from cut import *
import sys
P=lambda s:Part(s)
W,H=1080,420
def amazon(v=0):
    p=P(200+v);dk="#0B4A40";w=["#13806A","#1B8F5E"][v%2];p.poly([(0,0),(W,0),(W,H),(0,H)],w)
    for i in range(9):   # giant leaves, tone on tone
        x=70+i*125+(v*47)%90;y=40+(i*83+v*60)%190;r=math.radians(-60+(i*47+v*33)%120);L=150
        t=lambda a,b:(x+a*math.cos(r)-b*math.sin(r),y+a*math.sin(r)+b*math.cos(r))
        p.shape([(*t(-L*.6,0),1),t(-L*.1,-34),(*t(L*.6,0),1),t(-L*.1,34)],["#1A9478","#0F6E5B"][i%2],ink=5,cuts=.8,flecks=0,line=dk).line([t(-L*.55,0),t(L*.5,0)],5,2,dk)
    cx=[560,470][v%2]
    p.shape(ell(cx,150,150,112,14,3),"mango",ink=9,cuts=0,flecks=0,line=dk).dot(cx+40,140,44,"guava")
    p.poly([(cx-140,186),(cx-60,176),(cx+60,186),(cx+142,176),(cx+118,216),(cx+60,246),(cx-20,256),(cx-90,238),(cx-126,212)],"#2447C9").line([(cx-90,204),(cx-20,200),(cx+20,206)],5,3,"paper").line([(cx+20,226),(cx+80,220)],5,3,"paper")
    p.line([(cx-150,150),(cx+150,146)],11,11,dk).line([(cx,40),(cx+3,262)],11,11,dk)
    for x,l in((300,120),(330,70),(880,150),(845,90)):p.line([(x,0),(x+12,l*.5),(x-4,l)],6,4,dk).shape([(x-4,l-10,1),(x+16,l+4),(x-2,l+26,1),(x-22,l+6)],"lime",ink=4,cuts=.4,flecks=0,line=dk)
    p.poly([(0,362),(W,356),(W,H),(0,H)],"#A65A33")
    for i in range(7):p.line([(i*170-20,362),(i*170-50,H)],6,6,"#6B3A2A")
    p.line([(0,360),(W,357)],10,10,dk);return p
def stadium():
    p=P(300);dk="#1A2358";p.poly([(0,0),(W,0),(W,H),(0,H)],"#3A55C8")
    for i,x in enumerate((130,950)):
        p.line([(x,200),(x,60)],12,12,dk).shape([(x-60,14,1),(x+62,10,1),(x+58,74,1),(x-56,78,1)],"paper",ink=7,cuts=0,flecks=0,line=dk)
        for a in range(3):
            for b in range(2):p.dot(x-36+a*36,32+b*28,10,"mango")
    p.poly([(0,120),(W*.5,150),(W,120),(W,350),(0,350)],"#26389A")
    r=random.Random(4)
    for row in range(5):
        for i in range(27):
            x=20+i*41+(row%2)*20+r.uniform(-5,5);y=158+row*40+r.uniform(-4,4)-abs(x-540)*.05
            c=r.choice(["#3F53C2","#4B5FD0","#3548B0","#6A4FA8","#5C6FC4","#3F72A8"]);p.dot(x,y+20,19,c,16).dot(x,y,11,r.choice(["#7D6C9C","#5F5284","#9A84AC","#54456F"]))
            if r.random()<.22:p.line([(x-12,y+12),(x-20,y-16)],6,5,c).line([(x+12,y+12),(x+20,y-16)],6,5,c)
    p.shape([(300,40,1),(780,34,1),(776,112,1),(306,116,1)],"ink",ink=6,cuts=0,flecks=0,line=dk)
    p.poly([(0,340),(W,336),(W,H),(0,H)],"#2FA35B").line([(0,340),(W,337)],10,10,dk).line([(0,388),(W,384)],7,7,"paper")
    for i in range(6):p.poly([(i*190,346),(i*190+90,346),(i*190+70,H),(i*190-20,H)],"#37B566")
    return p
def wood(w,h,c="tan",seed=1,cuts=1):return P(seed).shape(box(8,8,w,h,3),c,cuts=cuts,flecks=3)
def pin():return P(5).shape([(4,2,1),(22,0,1),(26,34),(20,66,1),(8,67,1),(2,34)],"tan",ink=5,cuts=.6,flecks=0).line([(14,8),(14,62)],4,3).line([(0,30),(28,28)],6,6,"stone")
def ticket(w,h,c,seed):
    p=P(seed).shape(box(8,8,w,h,4),c,cuts=.7,flecks=4);p.line([(22,24),(w-8,22)],4,4).line([(22,h-6),(w-8,h-8)],4,4);return p
def coin():return P(6).shape(ell(34,34,28,28,12),"gold",ink=6,cuts=.9,flecks=0).line([(45,23),(34,19),(24,25),(34,34),(45,42),(35,50),(23,45)],7,6).line([(34,13),(34,56)],5,5)
def icon_crate():
    p=P(7).shape([(14,40,1),(106,34,1),(110,108,1),(12,112,1)],"tan",cuts=1,flecks=1).shape([(6,24,1),(114,18,1),(116,46,1),(8,52,1)],"mango",cuts=.7,flecks=1).line([(38,54),(40,108)],7,7).line([(82,50),(84,106)],7,7)
    return p.shape([(48,40,1),(74,38,1),(76,70,1),(61,80),(47,70,1)],"guava",ink=6,cuts=0,flecks=0).dot(61,58,5)
def icon_pass():return P(8).shape([(20,14,1),(102,10,1),(104,92),(92,84),(80,96),(68,86),(56,98),(44,88),(32,98),(18,90)],"guava",cuts=1,flecks=1).poly([(61,24),(69,43),(90,44),(74,57),(80,77),(61,66),(43,78),(48,57),(32,45),(53,43)],"paper")
def icon_play():
    p=P(9).shape([(22,150,1),(26,40,1),(76,16,1),(126,38,1),(132,150,1)],"mango",cuts=1.2,flecks=2)
    for y in(56,88,120):
        for x in(44,74,104):p.shape(box(x-9,y-9,19,20,1),"cobalt"if(x+y)%4 else"paper",ink=5,cuts=0,flecks=0,plate=False)
    return p.line([(76,16),(76,-12)],6,6).shape([(77,-12,1),(110,-4),(78,6,1)],"guava",ink=5,cuts=0,flecks=0)
def icon_rebirth():
    p=P(10).shape([(18,70),(30,28),(60,8),(92,28),(104,70),(94,104),(61,116),(28,104)],"paper",cuts=1,flecks=0)
    return p.line([(18,66),(34,54),(46,70),(60,52),(74,70),(88,54),(104,66)],8,8).dot(48,86,6).dot(74,86,6).poly([(56,92),(68,92),(62,101)],"mango")
def icon_gear():
    q=[]
    for i in range(8):
        a=i*math.pi/4
        for d,r in((-.22,52),(.0,54),(.22,52),(.34,38),(.44,38)):q.append((60+r*math.cos(a+d),60+r*math.sin(a+d),1))
    return P(11).shape(q,"teal",cuts=.8,flecks=1).shape(ell(60,60,17,17,8),"paper",ink=6,cuts=0,flecks=0)
def boom():
    q=[]
    r=random.Random(3)
    for i in range(18):
        a=i*math.pi/9;R=[210,132][i%2]*r.uniform(.9,1.1);q.append((260+R*1.2*math.cos(a),210+R*.95*math.sin(a),1))
    return P(12).shape(q,"guava",ink=11,cuts=1,flecks=3)
def bubble():return P(13).shape([(30,20),(300,12),(560,22),(574,70),(556,124),(200,128,1),(150,168,1),(148,130,1),(34,124),(18,70)],"paper",ink=8,cuts=0,flecks=0)
def cracker():
    p=P(14)
    for i,c in enumerate(("guava","mango","guava")):
        x=20+i*36;p.shape([(x,36,1),(x+34,34,1),(x+36,130,1),(x+2,132,1)],c,ink=6,cuts=.9,flecks=0)
    return p.line([(14,70),(132,68)],10,10,"paper").line([(14,98),(132,96)],10,10,"paper").line([(74,36),(66,16),(50,14)],6,6)
def confetti(c,s):return P(s).shape([(2,4,1),(30,0,1),(32,11,1),(4,14,1)],c,ink=3,cuts=0,flecks=0,plate=False)
def hand():return P(15).shape([(36,8),(52,10),(56,62),(92,70),(104,96),(94,140),(50,146),(18,110),(8,80),(24,76),(36,88)],"paper",ink=8,cuts=.8,flecks=0)
def badge():
    q=[]
    for i in range(24):
        a=i*math.pi/12;r=[66,55][i%2];q.append((70+r*math.cos(a),70+r*math.sin(a),1))
    return P(16).shape(q,"cobalt",ink=6,cuts=.8,flecks=1)
def write(path,p,bb=None):
    (x,y,w,h),t=p.svg(bb);open(path,"w").write(t);return w,h
if __name__=="__main__":
    o=sys.argv[1]if len(sys.argv)>1 else"out/ui";os.makedirs(o,exist_ok=True)
    write(o+"/room_amazon0.svg",amazon(0),(0,0,W,H));write(o+"/room_amazon1.svg",amazon(1),(0,0,W,H));write(o+"/room_stadium.svg",stadium(),(0,0,W,H))
    for n,p in dict(slab=wood(1100,48,"tan",3,.8),fill=wood(1100,48,"mango",4,.8),top=wood(1016,176,"paper",21,.5),t0=ticket(318,176,"mango",31),t1=ticket(318,176,"sky",32),t2=ticket(318,176,"lime",33),
        panel=wood(196,150,"paper",41,.5),btn=wood(196,120,"lime",42,.9),btn_off=wood(196,120,"stone",43,.6),tab=wood(168,196,"paper",44,.6),tab_play=wood(222,250,"cobalt",45,.8),pin=pin(),coin=coin(),i_crate=icon_crate(),i_pass=icon_pass(),
        i_play=icon_play(),i_rebirth=icon_rebirth(),i_gear=icon_gear(),boom=boom(),bubble=bubble(),cracker=cracker(),hand=hand(),lock=wood(1010,90,"ink",46,0),
        c0=confetti("guava",1),c1=confetti("mango",2),c2=confetti("cobalt",3),c3=confetti("lime",4),c4=confetti("paper",5),badge=badge(),people=wood(150,120,"lilac",47,.8)).items():write(f"{o}/{n}.svg",p)
