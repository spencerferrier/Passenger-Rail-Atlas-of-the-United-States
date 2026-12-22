"""Builds ride/data from: the atlas plates (track by era, past and proposed lines), Amtrak's GTFS feed, and NASA images.
Usage: python3 build_data.py PLATES_DIR GTFS_DIR IMG_DIR OUT_DIR
  PLATES_DIR  repo root holding passenger-rail-atlas-plate-*.html
  GTFS_DIR    unzipped https://content.amtrak.com/content/gtfs/GTFS.zip
  IMG_DIR     three-globe example/img (NASA Blue Marble, night lights, topography)
Map frame is the atlas frame: Albers equal area, 1000 x 628, 4,884.75 m per unit."""
import re,sys,csv,json,math,collections,random,datetime as D,zlib
import numpy as np,cv2
from pyproj import Transformer
from past_future import PAST,FUTURE,EXTRA
PL,GT,IM,OUT=sys.argv[1:5]
M=4884.754525638644;OX,OY=510.054562,667.053168
AEA='+proj=aea +lat_1=29.5 +lat_2=45.5 +lat_0=23 +lon_0=-96 +datum=NAD83 +units=m +no_defs'
F=Transformer.from_crs('EPSG:4269',AEA,always_xy=True);I=Transformer.from_crs(AEA,'EPSG:4269',always_xy=True)
def px(lon,lat): x,y=F.transform(lon,lat);return np.array([x/M+OX,OY-y/M]).T
def ll(x,y): return I.transform((np.asarray(x)-OX)*M,(OY-np.asarray(y))*M)
MI=M/1609.344
def plate(p): return open(f'{PL}/passenger-rail-atlas-plate-{p}.html',encoding='utf-8').read()
def mapsvg(b): i=b.find('class="map"');i=b.rfind('<svg',0,i);return b[i:b.find('<div class="ov',i)]
def polys(d): return [np.array([float(v) for v in re.findall(r'-?\d+\.?\d*',s)]).reshape(-1,2) for s in d.split('M')[1:]]
def attr(t,k): m=re.search(r'\b%s="([^"]*)"'%k,t);return m[1] if m else None
paths=lambda p:[(attr(t,'d'),attr(t,'stroke'),attr(t,'data-tip'),attr(t,'fill'),attr(t,'stroke-dasharray')) for t in re.findall(r'<path[^>]*>',mapsvg(plate(p)))]
def bytip(p,s):
    for d,k,t,_,_ in paths(p):
        if s[0]=='#' and k==s:return d
        if t and t.startswith(s) and d:return d
    raise KeyError((p,s))
rnd=random.Random(7)
# ---------- 1. track by era ----------
BINS=[(1830,1840),(1841,1850),(1851,1860),(1861,1869),(1870,1880),(1881,1890),(1891,1900),(1901,1916)]
P33=paths('3-3'); kept=[p[0] for p in P33 if p[1]=='#8f877c']; gone=[p[0] for p in P33 if p[1]=='#c4572e' and p[4]]
assert len(kept)==len(gone)==8
order=[0,1,2,3,4,5,6,7]
lines=[]  # kind, open, gone, pts
for (a,b),k,g in zip(BINS,kept,gone):
    for q in polys(k): lines.append((0,rnd.randint(a,b),0,q))
    for q in polys(g): lines.append((1,rnd.randint(a,b),rnd.randint(1920,2005),q))
for d,s,t,_,_ in paths('3-4'):
    if t and t.startswith('Interstate'):
        for q in polys(d): lines.append((2,rnd.randint(1957,1985),0,q))
for q in polys(bytip('3-6','Amtrak route, 2026')): lines.append((3,1971,0,q))
for q in polys(bytip('3-5','Day-one route (1971) gone')): lines.append((4,1971,1979,q))
n0=sum(len(l[3]) for l in lines)
with open(f'{OUT}/tracks.bin','wb') as f:
    f.write(np.array([len(lines)],'<u4').tobytes())
    for k,a,b,q in lines:
        f.write(np.array([k,a,b,len(q)],'<u2').tobytes());f.write(np.round(q*50).astype('<u2').tobytes())
print('tracks',len(lines),'lines',n0,'points')
# segments per bin, for "first track through here"
def segs(d): 
    o=[np.hstack([q[:-1],q[1:]]) for q in polys(d) if len(q)>1];return np.vstack(o)
BS=[np.vstack([segs(k),segs(g)]) for k,g in zip(kept,gone)];GS=np.vstack([segs(g) for g in gone])
def dseg(S,p):
    a,b=S[:,:2],S[:,2:];v=b-a;t=np.clip(((p-a)*v).sum(1)/np.maximum((v*v).sum(1),1e-9),0,1);return np.hypot(*(a+v*t[:,None]-p).T)
def first(p):
    for (a,b),S in zip(BINS,BS):
        if dseg(S,p).min()<1.0:return b if a>1830 else 1840
    return 0
def lost(p):  # miles of vanished track within 25 miles
    r=25/MI;d=dseg(GS,p);L=np.hypot(*(GS[:,2:]-GS[:,:2]).T);return int(round(L[d<r].sum()*MI/10)*10)
# route miles, all railroads, from the plate 3.1 chart
RM=sorted({(int(a),int(b.replace(',',''))) for a,b in re.findall(r'All railroads, (\d{4}): ([\d,]+) route miles',plate('3-1')+plate('3-2'))})
print('route miles',RM)
# ---------- 2. ground, relief, night ----------
W,H=1000,628
def warp(img,w,h,pad=0):
    ys,xs=np.mgrid[0:h,0:w];lon,lat=ll((xs+.5)*W/w,(ys+.5)*H/h);ih,iw=img.shape[:2]
    return cv2.remap(img,((lon+180)/360*iw-.5).astype('f4'),((90-lat)/180*ih-.5).astype('f4'),cv2.INTER_CUBIC)
topo=cv2.imread(f'{IM}/earth-topology.png',0).astype('f4');topo=cv2.GaussianBlur(topo,(0,0),.6)
GW,GH=1000,628
z=np.clip(warp(topo,GW,GH),0,None)
def at(a,lon,lat): x,y=px(lon,lat);return float(cv2.getRectSubPix(a,(1,1),(float(x*a.shape[1]/W),float(y*a.shape[0]/H)))[0,0])
ref=[('Denver',-104.99,39.75,1609),('Flagstaff',-111.65,35.2,2106),('Cheyenne',-104.8,41.14,1848),('Albuquerque',-106.65,35.08,1510),('Bozeman',-111.04,45.68,1467),('Amarillo',-101.8,35.2,1099),('Reno',-119.8,39.5,1373),('Kansas City',-94.6,39.1,277),('Leadville',-106.3,39.25,3094)]
sc=np.median([h/max(at(z,a,b),1) for _,a,b,h in ref]);print('m per level',sc,[(n,h,round(at(z,a,b)*sc)) for n,a,b,h in ref])
z=(z*sc).astype('f4')
# water mask from the atlas base map
ps=paths('1-0');K=4;m=np.zeros((H*K,W*K),'u1')
def fill(d,v): cv2.fillPoly(m,[np.round(q*K*16).astype('i4') for q in polys(d.replace('Z',' ')) if len(q)>2],v,cv2.LINE_AA,4)
nb,us,lk=[p[0] for p in ps[:3]]
fill(nb,255);fill(us,255);fill(lk,0)
land=cv2.resize(m,(2000,1256),interpolation=cv2.INTER_AREA)
# fine relief: ridged noise scaled by local relief, illustrative only
def noise(w,h,s,seed):
    r=np.random.default_rng(seed);return cv2.resize(r.random((max(2,h//s+2),max(2,w//s+2))).astype('f4'),(w,h),interpolation=cv2.INTER_CUBIC)
rel=cv2.GaussianBlur(np.abs(z-cv2.GaussianBlur(z,(0,0),7)),(0,0),6)+cv2.GaussianBlur(np.hypot(cv2.Sobel(z,cv2.CV_32F,1,0),cv2.Sobel(z,cv2.CV_32F,0,1))/8,(0,0),4)
rg=sum((1-np.abs(2*noise(GW,GH,s,i)-1))*w for i,(s,w) in enumerate(((9,1),(5,.6),(3,.35))))/1.95-.62
z=np.clip(z+rg*np.minimum(rel,420)*2.6,0,None).astype('f4')
lm=cv2.resize(land,(GW,GH),interpolation=cv2.INTER_AREA).astype('f4')/255
z=z*np.clip(lm*1.6-.3,0,1)
np.clip(np.round(z),0,65535).astype('<u2').tofile(f'{OUT}/height.bin')
bm=warp(cv2.imread(f'{IM}/earth-blue-marble.jpg'),2000,1256).astype('f4')
bm=255*(np.clip(bm,0,255)/255)**.62
g=bm.mean(2,keepdims=True);bm=g+(bm-g)*.92
lf=(land/255.)[...,None].astype('f4')
cv2.imwrite(f'{OUT}/ground.jpg',np.clip(bm*lf+np.array([118,84,52],'f4')*(1-lf),0,255).astype('u1'),[cv2.IMWRITE_JPEG_QUALITY,82])
nt=warp(cv2.imread(f'{IM}/earth-night.jpg'),2000,1256).astype('f4');n=np.clip((nt[...,2]-.45*nt[...,0]-4)*4.5,0,255)*lf[...,0]
cv2.imwrite(f'{OUT}/night.jpg',n.astype('u1'),[cv2.IMWRITE_JPEG_QUALITY,78]);cv2.imwrite(f'{OUT}/water.png',cv2.resize(255-land,(1000,628),interpolation=cv2.INTER_AREA))
# ---------- 3. rides from the Amtrak timetable ----------
rd=lambda n:list(csv.DictReader(open(f'{GT}/{n}.txt',encoding='utf-8-sig')))
AG={r['agency_id']:r['agency_timezone'] for r in rd('agency')};R={r['route_id']:r for r in rd('routes')};S={r['stop_id']:r for r in rd('stops')};C={r['service_id']:r for r in rd('calendar')}
OFF={'New_York':-5,'Chicago':-6,'Denver':-7,'Phoenix':-7,'Los_Angeles':-8,'Detroit':-5,'Indianapolis':-5,'Boise':-7,'Toronto':-5,'Vancouver':-8,'Montreal':-5,'Louisville':-5}
off=lambda tz:OFF.get(tz.split('/')[-1]) if tz.split('/')[-1] in OFF else OFF[{'Indiana':'Indianapolis','Kentucky':'Louisville'}[tz.split('/')[1]]]
REF=D.date(2027,1,13)
def runs(sid,d):
    c=C[sid];s=d.strftime('%Y%m%d');return c['start_date']<=s<=c['end_date'] and c[d.strftime('%A').lower()]=='1'
ST=collections.defaultdict(list)
for r in rd('stop_times'):ST[r['trip_id']].append(r)
for v in ST.values():v.sort(key=lambda r:int(r['stop_sequence']))
SH=collections.defaultdict(list)
for r in rd('shapes'):SH[r['shape_id']].append((int(r['shape_pt_sequence']),float(r['shape_pt_lon']),float(r['shape_pt_lat'])))
hm=lambda s:sum(int(a)*b for a,b in zip(s.split(':'),(60,1,1/60)))
SKIP=('Thruway','Commuter','Temporary','Winter Park')
tips={m[2]:(m[1].strip(),m[3]) for m in re.finditer(r'data-tip="([^"]*)\((\w{3})\): ([^"]*)"',plate('1-0'))}
PREF={'Empire Builder':'SEA','Lake Shore Limited':'NYP','Texas Eagle':'SAS','Cardinal':'NYP'}
trips=rd('trips');best={};daily=collections.Counter();freq=collections.Counter()
seen=set()
for t in trips:
    r=R[t['route_id']];n=r['route_long_name']
    if any(k in n for k in SKIP) or r.get('route_type') not in('2','',None):continue
    day=next((REF+D.timedelta(i) for i in range(7) if runs(t['service_id'],REF+D.timedelta(i))),None)
    if not day:continue
    st=ST[t['trip_id']]
    if len(st)<2:continue
    if day==REF:
        for x in st:
            k=(x['stop_id'],hm(x['departure_time'])%1440,t['route_id'],t.get('direction_id'))  # sections that run joined count once
            if k not in seen:seen.add(k);daily[x['stop_id']]+=1
    n={'Lincoln Service Missouri River Runner':'Lincoln Service / Missouri River Runner','Amtrak Cascades':'Cascades','Amtrak Hartford Line':'Hartford Line','Amtrak Mardi Gras Service':'Mardi Gras Service'}.get(n,n)
    dl=(float(S[st[-1]['stop_id']]['stop_lon'])-float(S[st[0]['stop_id']]['stop_lon']),float(S[st[-1]['stop_id']]['stop_lat'])-float(S[st[0]['stop_id']]['stop_lat']))
    dr='a' if (abs(dl[0])>abs(dl[1]) and dl[0]<0) or (abs(dl[0])<=abs(dl[1]) and dl[1]<0) else 'b'
    days=sum(runs(t['service_id'],REF+D.timedelta(i)) for i in range(7));freq[(n,dr)]+=days
    A=np.array([[float(S[s['stop_id']]['stop_lon']),float(S[s['stop_id']]['stop_lat'])] for s in (st[0],st[-1])])
    dur=hm(st[-1]['arrival_time'])-hm(st[0]['departure_time']);ends={st[0]['stop_id'],st[-1]['stop_id']};sc=(5000 if PREF.get(n) in ends else 0)+math.dist(*A)*100+len(st)+days*.1-dur*.001
    if (n,dr) not in best or sc>best[(n,dr)][0]:best[(n,dr)]=(sc,t,st,AG[r['agency_id']],day,days)
def simp(q,tol=.05): return cv2.approxPolyDP(np.asarray(q,'f4').reshape(-1,1,2),tol,False).reshape(-1,2).astype(float)
def cum(q): return np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
def along(q,pts):
    """distance along q for each stop, kept in order"""
    c=cum(q);out=[];lo=0
    a,b=q[:-1],q[1:];v=b-a;vv=np.maximum((v*v).sum(1),1e-12);sl=np.sqrt(vv)
    C=[]
    for p in pts:
        t=np.clip(((p-a)*v).sum(1)/vv,0,1);d=np.hypot(*(a+v*t[:,None]-p).T);s=c[:-1]+t*sl;C.append((d,s))
    # dynamic programme over near candidates keeps the order right where a train doubles back
    cand=[]
    for d,s in C:
        k=np.where(d<d.min()+.8)[0];u={}
        for i in k:
            key=round(s[i]*4)
            if key not in u or d[i]<u[key][0]:u[key]=(d[i],s[i])
        cand.append(sorted(u.values(),key=lambda e:e[1]))
    cost=[[e[0] for e in cand[0]]];back=[[0]*len(cand[0])]
    for i in range(1,len(cand)):
        row=[];bk=[]
        for d,s in cand[i]:
            o=[(cost[-1][j]+(0 if cand[i-1][j][1]<s+1e-6 else 50)+.002*max(0,s-cand[i-1][j][1]),j) for j in range(len(cand[i-1]))];m=min(o);row.append(m[0]+d);bk.append(m[1])
        cost.append(row);back.append(bk)
    j=int(np.argmin(cost[-1]));res=[]
    for i in range(len(cand)-1,-1,-1):res.append(cand[i][j]);j=back[i][j]
    res=res[::-1];return [float(r[1]) for r in res],[float(r[0]) for r in res]
slug=lambda s:re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
# hour slips in the feed, checked against running time between neighbors
HOUR={k:60 for k in('VAN','BAS','GUF','BIX','PAG','MOE')}  # the Gulf stops are also filed under the wrong time zone
ZONE={k:-6 for k in('BAS','GUF','BIX','PAG','MOE')}
idx=[];used=set()
def save(i,o,meta):
    q=np.array(o.pop('q'));o['pts']=np.round(q*100).astype(int).ravel().tolist();o['len']=round(float(cum(q)[-1]),3)
    json.dump({**meta,**o},open(f'{OUT}/rides/{i}.json','w'),separators=(',',':'));idx.append(meta)
nm=lambda c:(tips[c][0] if c in tips else S[c]['stop_name'].replace(' Amtrak Station',''))
CANADA={'MTR':'Montreal, QC','SLQ':'St-Lambert, QC','TWO':'Toronto, ON','NFS':'Niagara Falls, ON','VAC':'Vancouver, BC'}
for (n,dr),(sc_,t,st,tz,day,days) in sorted(best.items()):
    if t['shape_id'] not in SH and n=='Illinois Zephyr':t=best[('Carl Sandburg',dr)][1]  # same line, Chicago to Quincy
    q=np.array([px(a,b) for _,a,b in sorted(SH[t['shape_id']])])
    P=[px(float(S[s['stop_id']]['stop_lon']),float(S[s['stop_id']]['stop_lat'])) for s in st]
    if len(q)<2:print('no shape',n);continue
    q=simp(q);d,e=along(q,P)
    if d[-1]<d[0]:q=q[::-1];d,e=along(q,P)
    if max(e)>3 or any(b<a-1e-6 for a,b in zip(d,d[1:])):print('CHECK',n,dr,t['trip_short_name'],[(s['stop_id'],round(x,1)) for s,x in zip(st,d)],round(max(e),2),[ (s['stop_id'],round(x,1)) for s,x in zip(st,e) if x>1.5],any(b<a for a,b in zip(d,d[1:])))
    q0,c=q,cum(q)
    # trim to first and last stop
    a0,a1=d[0],d[-1];inn=[i for i in range(len(q)) if a0<c[i]<a1];ip=lambda s:[np.interp(s,c,q[:,0]),np.interp(s,c,q[:,1])]
    q=np.array([ip(a0)]+[q0[i] for i in inn]+[ip(a1)]);k=cum(q)[-1]/max(a1-a0,1e-9);d=[(x-a0)*k for x in d]
    # the feed adds a stray day at some stops (Cascades, Coast Starlight, Empire Builder): no real gap between stops is over 20 hours
    fix,last,T_=0,None,[]
    for x in st:
        a_,b_=hm(x['arrival_time'])-fix+HOUR.get(x['stop_id'],0),hm(x['departure_time'])-fix+HOUR.get(x['stop_id'],0)
        if last is not None and a_-last>1200:fix+=1440;a_-=1440;b_-=1440
        T_.append((a_,b_));last=b_
    t0=hm(st[0]['departure_time']);base=t0-off(tz)*60  # UTC minutes of day at departure
    stops=[]
    for s,x,(ta,td) in zip(st,d,T_):
        c_=s['stop_id'];used.add(c_);stops.append([c_,round(x,2),round(ta-t0),round(td-t0),ZONE.get(c_,off(S[c_]['stop_timezone']))])
    A,B=stops[0][0],stops[-1][0]
    meta=dict(id=slug(n)+'-'+dr,name=n,era='now',year=2026,num=best[(n,dr)][1]['trip_short_name'],a=CANADA.get(A,nm(A)),b=CANADA.get(B,nm(B)),mins=stops[-1][2],days=days,utc=round(base%1440),stops=len(stops),miles=round(cum(q)[-1]*MI))
    save(meta['id'],dict(q=q,st=stops),meta)
# ---------- 4. past, proposed, and trains outside the Amtrak feed ----------
extra={}
def chain(parts):
    """join plate polylines end to end by nearest ends"""
    parts=[p for p in parts if len(p)>1];return parts
def graph_route(d,way):
    import heapq
    pts=[];ed=collections.defaultdict(list);key={}
    def node(p):
        k=(round(p[0],1),round(p[1],1))
        if k not in key:key[k]=len(pts);pts.append(p)
        return key[k]
    for q in polys(d):
        for a,b in zip(q,q[1:]):
            i,j=node(a),node(b);w=math.dist(a,b);ed[i].append((j,w));ed[j].append((i,w))
    A=np.array(pts)
    for i in range(len(A)):
        dd=np.hypot(*(A-A[i]).T)
        for j in np.where((dd<45)&(dd>0))[0]:ed[i].append((int(j),dd[j]*(2.5 if dd[j]<6 else 8)+.3))
    out=[]
    for a,b in zip(way,way[1:]):
        s,g=[int(np.argmin(np.hypot(*(A-np.array(w)).T))) for w in (a,b)];Q=[(0,s)];D_={s:0};pr={}
        while Q:
            w,u=heapq.heappop(Q)
            if u==g:break
            if w>D_[u]:continue
            for v,x in ed[u]:
                if w+x<D_.get(v,1e9):D_[v]=w+x;pr[v]=u;heapq.heappush(Q,(w+x,v))
        p=[g]
        while p[-1]!=s:p.append(pr[p[-1]])
        out+=[A[i] for i in p[::-1]]
    return np.array([p for i,p in enumerate(out) if i==0 or math.dist(p,out[i-1])>1e-6])
bent=lambda r:[p for s in r['stops'] for p in [(s[2],s[3])]+list(r.get('via',{}).get(s[0],[]))]  # stops plus the bends between them
for r in PAST+FUTURE+EXTRA:
    W_=[px(s[3],s[2]) for s in r['stops']]
    if r.get('src'):q=graph_route(' '.join(bytip(*x) for x in r['src']),[w for w,s in zip(W_,r['stops'])])
    else:q=np.array([px(b,a) for a,b in bent(r)])
    q=simp(q,.03);d,e=along(q,W_)
    if d[-1]<d[0]:q=q[::-1];d,e=along(q,W_)
    c=cum(q);d[0]=0;d[-1]=c[-1]
    if max(e)>2.5 or any(b<=a for a,b in zip(d,d[1:])):print('CHECK',r['id'],[(s[0],round(x,1),round(y,1)) for s,x,y in zip(r['stops'],e,d)])
    T=r['mins'];known={i:s[4] for i,s in enumerate(r['stops']) if len(s)>4 and s[4] is not None};known[0]=0;known[len(d)-1]=T
    ks=sorted(known);tm=[known[i] if i in known else float(np.interp(d[i],[d[k] for k in ks],[known[k] for k in ks])) for i in range(len(d))]
    dw=r.get('dwell',2);stops=[]
    for i,(s,x) in enumerate(zip(r['stops'],d)):
        extra[s[0]]=dict(n=s[1],p=W_[i]);stops.append([s[0],round(x,2),round(tm[i],1),round(tm[i]+(s[6] if len(s)>6 else dw if 0<i<len(d)-1 else 0),1),s[5]])
    miles=r.get('miles') or round(c[-1]*MI)
    meta=dict(id=r['id'],name=r['name'],era=r['era'],year=r['year'],num='',a=r['stops'][0][1],b=r['stops'][-1][1],mins=T,days=r.get('days',7),utc=r['utc']%1440,stops=len(stops),miles=miles,est=r['est'],sub=r.get('sub',''),status=r.get('status',''))
    save(r['id'],dict(q=q,st=stops),meta)
# ---------- 5. stations ----------
SO={}
for c in used:
    p=px(float(S[c]['stop_lon']),float(S[c]['stop_lat']));o=dict(n=CANADA.get(c,nm(c)),p=[round(float(v),2) for v in p],t=daily[c])
    m=re.match(r'([\d,]+)',tips[c][1]) if c in tips else None
    if m:o['r']=int(m[1].replace(',',''))
    f=first(p)
    if f and c not in CANADA:o['f']=f;o['l']=lost(p)
    SO[c]=o
for c,v in extra.items():
    if c in SO:continue
    f=first(v['p']);SO[c]=dict(n=v['n'],p=[round(float(x),2) for x in v['p']]);
    if f:SO[c].update(f=f,l=lost(v['p']))
json.dump(SO,open(f'{OUT}/stations.json','w'),separators=(',',':'),ensure_ascii=False)
props=[dict(id=r['id'],name=r['name'],pts=[round(float(x),2) for a,b in bent(r) for x in px(b,a)],est=1) for r in FUTURE]
fv=rd('feed_info')[0]['feed_version']
json.dump(dict(feed=fv,rides=idx,miles=RM,proposed=props),open(f'{OUT}/index.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(idx),'rides',len(SO),'stations; feed',fv)

for m in idx:
    r=json.load(open(f"{OUT}/rides/{m['id']}.json"));v=[]
    for a,b in zip(r['st'],r['st'][1:]):
        dt=b[2]-a[3];sp=(b[1]-a[1])*MI/max(dt,1)*60*(m['miles']/(r['len']*MI));v.append((round(sp),a[0],b[0]))
    if max(v)[0]>(260 if m['era']=='next' else 135) or min(v)[0]<8:print('speed?',m['id'],m['mins'],max(v),min(v))
