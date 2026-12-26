"""cut.py - the woodcut knife. Turns rough point lists into cordel-print SVG parts.
Every drawing in the game goes through this file, so 60 broskis and 100 phones look like one artist cut them.
  shape(pts, fill)  closed shape: paper base, colour plate printed slightly off, uneven carved ink line, gouge marks
  line(pts, w0, w1) tapered ink stroke          dot(x, y, r) ink or colour dot
Points are (x, y) for smooth or (x, y, 1) for a sharp corner."""
import math, random, os, json
INK="#1D1420"; PAPER="#FFF1D6"
C=dict(ink=INK,paper=PAPER,guava="#FF4F6D",leaf="#1E8A4C",mango="#FFB21A",cobalt="#2447C9",sky="#7CCBE8",brick="#C9432B",clay="#A65A33",
       lime="#B7DB3B",lilac="#B48AE0",stone="#8E93A8",cocoa="#6B3A2A",peach="#F6B48F",brown="#9A5B3C",deep="#5B3324",tan="#D9935F",white="#FFFFFF",gold="#F5C518",teal="#1B9C9A")
PLATE=(5,4)
def _dense(pts,closed=True,step=5):
    n=len(pts);out=[]
    seg=range(n if closed else n-1)
    for i in seg:
        a=pts[i];b=pts[(i+1)%n];p=pts[(i-1)%n] if closed or i>0 else a;q=pts[(i+2)%n] if closed or i+2<n else b
        d=(b[0]-a[0],b[1]-a[1]);L=math.hypot(*d) or 1
        m1=d if len(a)>2 else ((b[0]-p[0])/2,(b[1]-p[1])/2)
        m2=d if len(b)>2 else ((q[0]-a[0])/2,(q[1]-a[1])/2)
        k=max(2,int(L/step))
        for j in range(k):
            t=j/k;t2=t*t;t3=t2*t
            out.append(tuple((2*t3-3*t2+1)*a[c]+(t3-2*t2+t)*m1[c]+(-2*t3+3*t2)*b[c]+(t3-t2)*m2[c] for c in(0,1)))
    if not closed:out.append(tuple(pts[-1][:2]))
    return out
def ell(cx,cy,rx,ry,n=12,rot=0):
    r=math.radians(rot);o=[]
    for i in range(n):
        a=2*math.pi*i/n;x=rx*math.cos(a);y=ry*math.sin(a)
        o.append((cx+x*math.cos(r)-y*math.sin(r),cy+x*math.sin(r)+y*math.cos(r)))
    return o
def box(x,y,w,h,s=0):  # s = skew wobble so nothing is ever a perfect rectangle
    return[(x+s,y,1),(x+w,y+s*.7,1),(x+w-s,y+h,1),(x-s*.4,y+h-s*.6,1)]
def _p(pts,cl=True):return"M"+"L".join(f"{x:.1f} {y:.1f}"for x,y in pts)+("Z"if cl else"")
class Part:
    def __init__(s,seed=0):s.o=[];s.bb=[1e9,1e9,-1e9,-1e9];s.r=random.Random(seed)
    def _b(s,pts,m=0):
        for x,y in pts:s.bb=[min(s.bb[0],x-m),min(s.bb[1],y-m),max(s.bb[2],x+m),max(s.bb[3],y+m)]
    def _col(s,c):return C.get(c,c)
    def _noise(s):
        a=[(s.r.uniform(.02,.07),s.r.uniform(0,6.3),s.r.uniform(.4,1))for _ in range(4)]
        return lambda d:sum(k*math.sin(d*f+p)for f,p,k in a)/2.2
    def shape(s,pts,fill,ink=7,cuts=.6,flecks=2,plate=True,line="ink"):
        d=_dense(pts);n=len(d)
        area=sum(d[i][0]*d[(i+1)%n][1]-d[(i+1)%n][0]*d[i][1]for i in range(n))/2
        if area<0:d=d[::-1]
        f=s._col(fill);px,py=PLATE if plate else(0,0)
        s.o.append(f'<path d="{_p(d)}" fill="{PAPER}"/>');dp=[(x+px,y+py)for x,y in d]
        s.o.append(f'<path d="{_p(dp)}" fill="{f}"/>');s._b(dp,2)
        N=[]
        for i in range(n):
            a=d[i-2];b=d[(i+2)%n];tx,ty=b[0]-a[0],b[1]-a[1];L=math.hypot(tx,ty)or 1;N.append((ty/L,-tx/L))
        n1,n2=s._noise(),s._noise();out=[];inn=[];acc=0;nextc=s.r.uniform(6,20)
        xs=[q[0]for q in d];ys=[q[1]for q in d];size=min(max(xs)-min(xs),max(ys)-min(ys));gou=[]
        for i,(x,y)in enumerate(d):
            nx,ny=N[i];sh=nx*.55+ny*.83;w=ink*(.85+.55*max(0,sh)-.25*max(0,-sh))
            o=w*(.5+.22*n1(acc));k=w*(.55+.3*n2(acc));out.append((x+nx*o,y+ny*o));inn.append((x-nx*k,y-ny*k))
            acc+=math.hypot(d[(i+1)%n][0]-x,d[(i+1)%n][1]-y)
            if cuts and sh>.25 and acc>nextc:
                nextc=acc+s.r.uniform(9,17)/max(.2,cuts);le=min(size*.30,s.r.uniform(10,30))*(.5+sh*.6)
                an=math.atan2(-ny,-nx)+s.r.uniform(-.25,.25)+.35;hw=s.r.uniform(2.2,4)
                bx,by=x-nx*k*.6,y-ny*k*.6;tx,ty=-ny,nx
                gou.append([(bx+tx*hw,by+ty*hw),(bx+math.cos(an)*le,by+math.sin(an)*le),(bx-tx*hw,by-ty*hw)])
        if ink:
            s.o.append(f'<path fill-rule="evenodd" d="{_p(out)}{_p(inn[::-1])}" fill="{s._col(line)}"/>');s._b(out,2)
            for g in gou:s.o.append(f'<path d="{_p(g)}" fill="{s._col(line)}"/>')
        for _ in range(flecks):
            q=s.r.choice(d);cx,cy=sum(xs)/n,sum(ys)/n;t=s.r.uniform(.25,.6);x=q[0]+(cx-q[0])*t;y=q[1]+(cy-q[1])*t
            a=s.r.uniform(-.5,.3);l=s.r.uniform(6,14);h=s.r.uniform(1,1.8)
            s.o.append(f'<path d="{_p([(x-l*math.cos(a),y-l*math.sin(a)),(x+h*math.sin(a),y-h),(x+l*math.cos(a),y+l*math.sin(a)),(x-h*math.sin(a),y+h)])}" fill="{PAPER}" opacity=".8"/>')
        return s
    def line(s,pts,w0=7,w1=2,col="ink"):
        d=_dense(pts,False);n=len(d);A=[];B=[];nz=s._noise()
        for i,(x,y)in enumerate(d):
            a=d[max(0,i-1)];b=d[min(n-1,i+1)];tx,ty=b[0]-a[0],b[1]-a[1];L=math.hypot(tx,ty)or 1
            t=i/max(1,n-1);w=(w0+(w1-w0)*t)*(1+.18*nz(i*5))/2;A.append((x+ty/L*w,y-tx/L*w));B.append((x-ty/L*w,y+tx/L*w))
        s.o.append(f'<path d="{_p(A+B[::-1])}" fill="{s._col(col)}"/>');s._b(A+B,1);return s
    def dot(s,x,y,r,col="ink",ry=None):
        d=_dense(ell(x,y,r,ry or r,8),True,3);s.o.append(f'<path d="{_p(d)}" fill="{s._col(col)}"/>');s._b(d,1);return s
    def poly(s,pts,col="ink"):
        d=[p[:2]for p in pts];s.o.append(f'<path d="{_p(d)}" fill="{s._col(col)}"/>');s._b(d,1);return s
    def svg(s,bb=None):
        x0,y0,x1,y1=bb or[math.floor(s.bb[0])-2,math.floor(s.bb[1])-2,math.ceil(s.bb[2])+2,math.ceil(s.bb[3])+2]
        return(x0,y0,x1-x0,y1-y0),f'<svg xmlns="http://www.w3.org/2000/svg" width="{x1-x0}" height="{y1-y0}" viewBox="{x0} {y0} {x1-x0} {y1-y0}">'+"".join(s.o)+"</svg>"
def save_rig(folder,name,parts,meta=None):
    """parts: list of (id, Part, (pivot_x,pivot_y), parent_id or None), drawn back to front."""
    os.makedirs(f"{folder}/{name}",exist_ok=True);M=dict(name=name,parts=[],**(meta or{}))
    for pid,p,pv,par in parts:
        (x,y,w,h),t=p.svg();open(f"{folder}/{name}/{pid}.svg","w").write(t)
        M["parts"].append(dict(id=pid,x=x,y=y,w=w,h=h,px=pv[0],py=pv[1],parent=par))
    json.dump(M,open(f"{folder}/{name}/rig.json","w"));return M
def flat(parts,bb):  # one flat preview of a whole rig
    x0,y0,x1,y1=bb
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{x1-x0}" height="{y1-y0}" viewBox="{x0} {y0} {x1-x0} {y1-y0}"><rect x="{x0}" y="{y0}" width="100%" height="100%" fill="#F3D9A4"/>'+"".join("".join(p.o)for _,p,_,_ in parts)+"</svg>"
