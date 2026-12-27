# Even light for the photos. The cutting mat is the same object in every photo, so it works like a grey card:
# it shows how the light falls off, how strong it is and what tint it has. Originals are only read.
import numpy as np, cv2
M=np.array([[.4124564,.3575761,.1804375],[.2126729,.7151522,.0721750],[.0193339,.1191920,.9503041]],np.float32); WP=M.sum(1); LUM=M[1]
lin=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4).astype(np.float32)
gam=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)
Ls=lambda Y: np.where(Y>.008856,116*np.cbrt(Y)-16,903.3*Y); Yl=lambda L: np.where(L>8,((L+16)/116)**3,L/903.3)
def lab(r):
    x=r@M.T/WP; f=np.where(x>.008856,np.cbrt(np.clip(x,1e-9,None)),7.787*x+16/116); return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
# what the mat should look like after the edit: lightness and linear colour ratios
REF={'hijau':dict(L=47.,ab=(-23.5,3.2)),'abu':dict(L=70.,ab=(-.3,.6))}      # ab: the mat as it looks when white paint next to it is neutral
def rgb_of(L,ab):
    fy=(L+16)/116; f=np.array([fy+ab[0]/500,fy,fy-ab[1]/200]); x=np.where(f**3>.008856,f**3,(f-16/116)/7.787)*WP; return np.linalg.inv(M)@x
def mat(r):                                   # which mat, and which pixels are clean mat
    T=lab(r); l,a,b=T[...,0],T[...,1],T[...,2]; C=np.hypot(a,b); h=np.degrees(np.arctan2(b,a))%360
    g=(h>135)&(h<225)&(C>6)&(C<34)&(l>10)&(l<62); n=(C<8)&(l>42)&(l<88); k='hijau' if g.mean()>n.mean() else 'abu'; m=g if k=='hijau' else n
    da=np.hypot(a-np.median(a[m]),b-np.median(b[m])); m&=da<(7 if k=='hijau' else 5); return k,cv2.erode(m.astype(np.uint8),np.ones((3,3)))>0
def falloff(logY,m,it=14):                    # smooth surface through the mat; shadows, scratches and grid lines are ignored
    h,w=logY.shape; y,x=np.mgrid[:h,:w].astype(np.float32); x=x/w-.5; y=y/h-.5; B=np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,y**3,x*x*y,x*y*y],-1); P=B[m]; v=logY[m]; W=np.ones(len(v),np.float32); R=np.diag([0,.0,.0,.004,.004,.004,.02,.02,.02,.02])*len(v)
    for _ in range(it):
        c=np.linalg.solve((P*W[:,None]).T@P+R,(P*W[:,None]).T@v); e=v-P@c; s=1.4826*np.median(np.abs(e))+.02; u=e/np.where(e<0,1.8*s,2.2*s); W=np.where(np.abs(u)<1,(1-u*u)**2,0).astype(np.float32)
    return B@c
def edit(rgb,flat=.92,tint=.8,soft=.34,body=None):
    r=lin(rgb.astype(np.float32)/255); H,W=r.shape[:2]; s=cv2.resize(r,(W*400//max(H,W),H*400//max(H,W)),interpolation=cv2.INTER_AREA); k,m=mat(s); ref=REF[k]
    if body is not None:                              # with the bodies known, all of the mat counts, dark corners too
        q=cv2.resize(body,(s.shape[1],s.shape[0]),interpolation=cv2.INTER_AREA); free=cv2.erode((q<.12).astype(np.uint8),np.ones((9,9)))>0; T0=lab(s); C0=np.hypot(T0[...,1],T0[...,2]); h0=np.degrees(np.arctan2(T0[...,2],T0[...,1]))%360; like=((C0<5)|((h0>115)&(h0<250)&(C0<36))) if k=='hijau' else (C0<11); l0=T0[...,0].astype(np.float32); loc=cv2.medianBlur(np.clip(l0,0,100).astype(np.uint8),21).astype(np.float32); m2=free&like&(l0>5)&(l0<loc+5)&(l0>loc-9)
        if m2.mean()>.08: m=m2
    Y=np.clip(s@LUM,1e-4,None); f=falloff(np.log2(Y),m); base=np.median(f[m]); f=np.clip((f-base)*flat,-1.4,1.4)                     # 1. light falloff
    F=cv2.resize(f.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC); r=r*2**(-F)[...,None]; s2=s*2**(-f)[...,None]
    c=np.median(s2[m],0); t=rgb_of(ref['L'],ref['ab']); gm=(t/(t@LUM))/(c/(c@LUM))                                                    # 2. tint, read from the mat ...
    T=lab(s2/np.percentile(s2@LUM,99)*.85); C=np.hypot(T[...,1],T[...,2]); w=(T[...,0]>76)&(T[...,0]<99)&(C<11)&~cv2.dilate(m.astype(np.uint8),np.ones((5,5))).astype(bool); nw=float(w.mean())
    if nw>.004: cw=np.median(s2[w],0); gw=(1/(cw/(cw@LUM)))/(1/np.ones(3)); gw=gw*(np.ones(3)@LUM)                                      #    ... and from white paint, which has the last word
    else: gw=gm
    def parts(v): v=np.log(v); return (v[0]-v[2])/2,(v[0]+v[2])/2-v[1]
    (tm,mm),(tw,mw)=parts(gm),parts(gw); q=float(np.clip((nw-.003)/.006,0,1)); T1=float(np.clip(tw,-.2,.2))*.9*q+float(np.clip(tm,-.14,.14))*.45*(1-q); M1=float(np.clip(mw*.7,-.07,.07))*q+float(np.clip(mm,-.1,.1))*.2*(1-q); g=np.exp(np.array([T1+M1,0.,-T1+M1])); g=g/(g@LUM)
    full=np.clip((rgb.max(2).astype(np.float32)-205)/45,0,1)*np.clip((rgb.max(2).astype(np.float32)-rgb.min(2)-70)/60,0,1); r=r*(1+(g-1)*(1-.85*full[...,None])); s2=s2*g      # strong clean paint keeps its hue
    # 3. strength: white paint lands just under pure white, then a tone curve brings the mat to its reference
    y=s2@LUM; hi=np.percentile(y,99.3); e=float(np.clip(.86/hi,.8,1.7)); r=r*e; s2=s2*e; y=s2@LUM; L=Ls(y); lm=float(np.median(L[m]))
    p=np.log(ref['L']/100)/np.log(lm/100); p=float(np.clip(p,.62,1.25)); Yr=np.clip(r@LUM,1e-5,None); Lr=np.clip(Ls(Yr),0,None)
    L2=np.where(Lr<100,100*(np.clip(Lr,0,100)/100)**p,Lr); k0=6.; L2=np.where(Lr<k0,Lr*(100*(k0/100)**p)/k0,L2)
    # 4. deep cast shadows are opened a little; edges stay where they are
    if soft:
        q=cv2.resize(L2.astype(np.float32),(W//4,H//4),interpolation=cv2.INTER_AREA); d=int(max(H,W)/4*.09); mu=cv2.boxFilter(q,-1,(d,d)); va=cv2.boxFilter(q*q,-1,(d,d))-mu*mu; A=va/(va+60); bb=mu-A*mu; A=cv2.boxFilter(A,-1,(d,d)); bb=cv2.boxFilter(bb,-1,(d,d)); bl=cv2.resize(A,(W,H))*L2+cv2.resize(bb,(W,H)); piv=ref['L']; up=np.clip(piv-bl,0,None)*soft; keep=np.clip((L2-9)/16,0,1); L2=L2+up*keep
    k2=Yl(L2)/Yr; r=r*k2[...,None]
    # 5. roll off the brightest tones instead of clipping them
    mx=r.max(2,keepdims=True); kn=.82; nm=np.where(mx>kn,kn+(1-kn)*(1-np.exp(-(mx-kn)/(1-kn))),mx); r=r*(nm/np.clip(mx,1e-6,None))
    out=(np.clip(gam(r),0,1)*255+.5).astype(np.uint8); o=lab(lin(cv2.resize(out,(m.shape[1],m.shape[0]),interpolation=cv2.INTER_AREA).astype(np.float32)/255)); return out,dict(mat=k,cover=round(float(m.mean()),2),L=round(float(np.median(o[...,0][m])),1),sudut=[round(float(np.median(o[...,0][a][m[a]])),0) if m[a].sum()>30 else None for a in ((slice(0,130),slice(0,120)),(slice(0,130),slice(-120,None)),(slice(-130,None),slice(0,120)),(slice(-130,None),slice(-120,None)))],kurva=round(p,2),ev=round(float(np.log2(e)),2),wb=[round(float(v),2) for v in g],putih=round(nw*100,1),ab_putih=[round(float(np.median(o[...,j][(o[...,0]>86)&(np.hypot(o[...,1],o[...,2])<14)])),1) for j in (1,2)])
