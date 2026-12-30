/* Scenery of the 3D views: sky, volumetric clouds, sea, land, cities, storm, and the Earth seen from orbit.
   Everything is computed by the graphics chip from the viewing direction, so the scenery turns with the camera. */
import * as T from 'three';
const VERTEX_SHADER = 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}';
const FRAGMENT_SHADER = `precision highp float;varying vec2 v;uniform mat4 iP;uniform mat3 cR;uniform sampler2D N;uniform float t,cov,skyAmount,nightAmount,lin,flash,rainAmount,esp,steps,mist;uniform vec3 S,Lu,zen,hor,hso,lit,shadeColour,sol,flashAt;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/* stars: one per cell of the sphere, plus the Milky Way */
vec3 stars(vec3 d){vec3 c=vec3(0.);vec3 a=abs(d);vec2 u;float f;if(a.x>a.y&&a.x>a.z){u=d.yz/d.x;f=1.+step(0.,d.x);}else if(a.y>a.z){u=d.xz/d.y;f=3.+step(0.,d.y);}else{u=d.xy/d.z;f=5.+step(0.,d.z);}
 for(int k=0;k<2;k++){float s=k==0?46.:92.;vec2 g=floor(u*s),q=fract(u*s)-.5;float r=h2(g+f*17.);if(r>(k==0?.80:.72)){vec2 o=(vec2(h2(g+3.1),h2(g+7.7))-.5)*.7;float m=pow(h2(g+1.9),3.)*(k==0?1.:.45)+.12;float w=k==0?.055:.075;c+=mix(vec3(.72,.82,1.),vec3(1.,.86,.7),h2(g+5.))*m*smoothstep(w,0.,length(q-o))*(.8+.2*sin(t*2.+r*90.));}}
 float b=dot(d,normalize(vec3(.35,.45,-.82)));float n=texture2D(N,vec2(d.x+d.z*.7,d.y*1.2-d.z*.45)*.46).g*.6+texture2D(N,vec2(d.x-d.z*.6,d.y+d.z*.5)*1.4).b*.4;c+=vec3(.30,.34,.52)*exp(-b*b*16.)*(.12+.55*n*n)*(1.-step(1.5,esp)*.88);return c;}
/* relief of the clouds: height of the top above point p, negative = hole */
float heightAt(vec2 p,float x){return (textureLod(N,p*.085,max(0.,log2(max(x,1.)*.09))).r*1.02+textureLod(N,p*.031+.3,0.).g*.24-(1.10-cov))*1.9;}
/* billows: the noise slides with the height, so the sides puff up instead of streaking */
float dens(vec3 q,float y,float h,float x){float l=log2(max(x,1.)*.26);vec2 g=vec2(y*.21,-y*.17);float b=textureLod(N,q.xz*.30+g,max(0.,l)).b*.62+textureLod(N,q.zx*.71-g*1.9,max(0.,l+1.25)).b*.38;return h-y-(1.-b)*.62*(.35+y*.65);}
vec3 sunGlow(vec3 d){return mix(hor,hso,pow(max(0.,dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(S.x,0.,S.z)+1e-4)))*.5+.5,3.));}
vec3 skyAt(vec3 d){float y=max(d.y,0.);vec3 H=sunGlow(d);vec3 c=mix(H,zen,1.-exp(-y*5.2));float m=max(0.,dot(d,S));
 float vis=(1.-nightAmount)*(1.-skyAmount*.94);vec3 gs=hso*(pow(m,7.)*.14+pow(m,90.)*.30)+vec3(1.,.95,.82)*(pow(m,1500.)*.75+smoothstep(.99972,.99984,m));c=1.-(1.-min(c,1.))*(1.-min(gs*vis,1.));
 if(nightAmount>.02&&skyAmount<.9){c+=stars(d)*nightAmount*(1.-skyAmount)*smoothstep(-.02,.22,d.y);float k=dot(d,Lu);float disc=smoothstep(.99968,.99976,k);vec2 q=vec2(dot(d,normalize(cross(Lu,vec3(0.,1.,0.)))),d.y-Lu.y)*20.;c+=vec3(.55,.65,.95)*(pow(max(k,0.),420.)*.30+pow(max(k,0.),22.)*.12)*nightAmount*(1.-skyAmount*.7);c=mix(c,vec3(1.,.97,.88)*(.60+.42*texture2D(N,q*.6+.2).g),disc*nightAmount*(1.-skyAmount));}
 /* high veil, or ceiling when the weather is overcast */
 if(d.y>.005){vec2 p=d.xz/(d.y+.10);vec2 w=p*vec2(.055,.17)+vec2(t*.0012,0.);float n=texture2D(N,w).g*.65+texture2D(N,p*vec2(.12,.42)+.3).g*.35;float ci=smoothstep(.50,.95,n)*.62*smoothstep(0.,.16,d.y);c=mix(c,mix(lit,H,.25)+hso*pow(m,10.)*.2*vis,ci*(1.-skyAmount)*(1.-nightAmount*.75));
  if(skyAmount>.02){float a=texture2D(N,p*.11+vec2(t*.004,0.)).r,b=texture2D(N,p*.27+vec2(t*.006,.4)).b;float z=a*.7+b*.35;vec3 pl=mix(shadeColour,mix(zen,lit,.45),smoothstep(.15,.95,z));pl+=vec3(.62,.66,1.)*flash*pow(max(0.,dot(d,flashAt)),7.)*(.4+z)*1.5;c=mix(c,mix(H,pl,smoothstep(.0,.30,d.y)),skyAmount);}}
 return c;}
/* wall of cumulus far away, all around the horizon */
vec4 farClouds(vec3 d,float k,float hh){float a=atan(d.z,d.x)*.159155+.5;vec2 p=vec2(a*k+t*.0002*k,k*.21);float y=max(d.y,0.)/hh;float base=textureLod(N,p*vec2(1.,1.)+vec2(0.,.13),1.).g;vec2 w=vec2(a*k*2.+t*.0004*k,d.y*k*.42+k*.21);float r=textureLod(N,w,0.).r,u=textureLod(N,w*3.+.4,1.).b;float to=smoothstep(.30,.95,base)*(.35+.65*cov)+(r-.5)*.62+(u-.5)*.20;float al=smoothstep(.0,.10,to-y);float g=textureLod(N,w+vec2(.010*clamp(dot(d,vec3(-S.z,0.,S.x))*5.,-1.,1.),.022),1.).r;float l=clamp(.42+(r-g)*2.6+y*.75,0.,1.);return vec4(mix(shadeColour,lit,l),al);}
vec3 groundBelow(vec3 d,vec2 p,float dist){float g=texture2D(N,p*.013+.11).g,f=texture2D(N,p*.09).g;float land=smoothstep(.49,.515,g+.06*(f-.5));vec3 sea=sol;vec3 r=reflect(d,normalize(vec3((texture2D(N,p*2.6+t*.02).b-.5)*.07,1.,(texture2D(N,p*2.1-t*.017).b-.5)*.07)));float gl=pow(max(0.,dot(r,S)),130.);
 sea=mix(sea,sunGlow(d),pow(1.+d.y,5.)*.55)+hso*gl*1.1*(1.-nightAmount)*(1.-skyAmount);vec3 ch=mix(vec3(.30,.36,.22),vec3(.56,.50,.36),texture2D(N,p*.21).r)*(.62+.5*f+.12*texture2D(N,p*.9).b)*mix(vec3(1.),hso*1.15,.35);ch*=mix(1.,.10,nightAmount)*mix(1.,.6,skyAmount);vec3 c=mix(sea,ch,land);
 if(nightAmount>.02){float z=smoothstep(.52,.82,texture2D(N,p*.055+.6).r)*land;vec2 q=p*9.,i=floor(q),o=fract(q)-.5;float on=step(.42,h2(i))*smoothstep(.36,.02,length(o-(vec2(h2(i+2.),h2(i+4.))-.5)*.6));c+=mix(vec3(1.,.62,.25),vec3(1.,.88,.66),h2(i+9.))*smoothstep(.25,.7,texture2D(N,p*.31+.8).b)*(on*z*2.1+z*.20+on*land*.10)*nightAmount*smoothstep(16.,3.,dist);}
 return c;}
vec3 cloudsBelow(vec3 d,vec3 c){float iy=1./max(-d.y,.012),t0=.76*iy,t1=1.12*iy;vec2 o=vec2(t*.20,0.);vec3 H=sunGlow(d);float n=steps,ds=(t1-t0)/n,x=t0+ds*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 acc=vec3(0.);float A=0.;vec2 sl=normalize(mix(S.xz,Lu.xz,step(.5,nightAmount))+1e-4)*.42;
 for(int i=0;i<26;i++){if(float(i)>=n||A>.97)break;vec3 q=d*x;float y=(q.y+1.12)/.36;float h=heightAt(q.xz+o,x);if(h<y){x+=ds;continue;}vec3 w=vec3(q.x+o.x,q.y,q.z);float de=dens(w,y,h,x),k=clamp(de*5.,0.,1.);
  if(k>.01){float so=dens(w+vec3(sl.x,.0,sl.y)*.55,y+.16,heightAt(q.xz+o+sl*.55,x),x);float l=clamp(.60-so*.85+y*.42,0.,1.);vec3 cc=mix(shadeColour,lit,l*l*(3.-2.*l));cc+=hso*pow(max(0.,dot(d,S)),5.)*(1.-k)*.55*(1.-nightAmount)*(1.-skyAmount);cc+=vec3(.66,.66,1.)*flash*exp(-dot(q.xz-flashAt.xz*7.,q.xz-flashAt.xz*7.)*.09)*1.3;cc=mix(cc,H,1.-exp(-x*x*.0032*mist));float a=k*clamp(ds*7.,.30,1.);acc+=(1.-A)*a*cc;A+=(1.-A)*a;}x+=ds;}
 float dist=1.9*iy;vec3 g=vec3(0.);if(A<.97){vec2 p=d.xz*dist*1.6+o*1.3;g=groundBelow(d,p,iy);float s=heightAt(d.xz*t1+o+sl*1.5,t1);g*=1.-.45*clamp(s,0.,1.)*(1.-nightAmount);g=mix(g,H,1.-exp(-iy*iy*.0042*mist));}
 vec3 r=acc+(1.-A)*g;return mix(r,c,smoothstep(-.055,-.012,d.y));}
/* view from orbit: the Earth, its clouds, its thin layer of air */
/* nebulae and Milky Way: coloured gas, dark dust, golden core */
vec3 galaxy(vec3 d,float f){vec3 n=normalize(vec3(.30,.62,-.72));float b=dot(d,n);vec3 g1=normalize(cross(n,vec3(0.,1.,0.))),g2=cross(n,g1);/* galactic longitude and latitude: the pattern follows the band without stretching */vec2 q=vec2(atan(dot(d,g1),dot(d,g2))*.159155,b*.17);float a=textureLod(N,q*3.,0.).g,c=textureLod(N,q*7.+.3,0.).r,e=textureLod(N,q*16.+a*.10,0.).b;float bd=exp(-b*b*(9.-4.*a));vec3 col=mix(vec3(.16,.20,.52),vec3(.62,.22,.55),smoothstep(.35,.75,a));col=mix(col,vec3(.98,.68,.40),pow(max(0.,dot(d,normalize(vec3(-.72,.16,-.62)))),5.)*.85);
 float g=bd*(.18+a*c*1.5)*(.55+.6*e);float ou=smoothstep(.46,.74,c)*exp(-b*b*38.);vec3 r=col*g*(1.-ou*.72);r+=vec3(.08,.42,.50)*pow(smoothstep(.45,.95,textureLod(N,q*3.+.55,0.).g),2.)*.55*(.4+c);r+=vec3(.70,.12,.34)*pow(smoothstep(.55,.98,textureLod(N,q*4.+.17,0.).g),2.)*.55*(.4+e);return r*f;}
/* star dust: very fine points, closer together where the band is dense */
float dust(vec3 d,float s,float p){vec3 a=abs(d);vec2 u;float f;if(a.x>a.y&&a.x>a.z){u=d.yz/d.x;f=1.+step(0.,d.x);}else if(a.y>a.z){u=d.xz/d.y;f=3.+step(0.,d.y);}else{u=d.xy/d.z;f=5.+step(0.,d.z);}vec2 g=floor(u*s),q=fract(u*s)-.5-(vec2(h2(g+3.1+f),h2(g+7.7))-.5)*.6;float k=h2(g+f*13.);return step(1.-p,k)*smoothstep(.20,.0,length(q))*(.25+.75*pow(h2(g+1.7),4.));}
/* Milky Way: band around the sky, warm core, blue edges, lane of dark dust */
vec3 milkyWay(vec3 d){float b=dot(d,normalize(vec3(.24,1.,-.18)))+.055,l=atan(d.z,d.x)*.159155;float a=textureLod(N,vec2(l*2.,b*.6+.2),0.).g,e=textureLod(N,vec2(l*4.,b*1.3+.4),0.).g,g=textureLod(N,vec2(l*9.+a*.08,b*2.6),1.).r;float y=b+(a-.5)*.09,bu=pow(.5+.5*cos((l+.36)*6.2832),2.),bd=exp(-y*y*(120.-60.*bu)),co=exp(-y*y*(760.-420.*bu));
 float po=smoothstep(.40,.66,e*.60+g*.40)*exp(-pow(y+(e-.5)*.05,2.)*900.);vec3 k=mix(vec3(.26,.36,.74),vec3(1.,.76,.52),clamp(co*.60+bu*.35,0.,1.));vec3 r=k*(bd*.10*(.4+a)+co*(.17+.20*bu)*(.35+.9*g))*(1.-.90*po);r+=vec3(.85,.16,.34)*pow(smoothstep(.62,.95,textureLod(N,vec2(l*6.+.3,b*1.9),0.).g),2.)*co*.16;
 r+=mix(vec3(.75,.85,1.),vec3(1.,.88,.72),a)*(dust(d,120.,.04+.34*bd*(1.-po))*.80+dust(d,210.,.02+.60*co*(1.-po))*.55);return r;}
vec3 moonAt(vec3 d,vec3 c){vec3 L=normalize(vec3(-.40,.165,-.90));float k=dot(d,L);if(k<.9985)return c;vec3 u=normalize(cross(L,vec3(0.,1.,0.))),w=cross(u,L);vec2 q=vec2(dot(d,u),dot(d,w))/.040;float r=dot(q,q);if(r>1.)return c;vec3 n=normalize(u*q.x+w*q.y-L*sqrt(1.-r));float l=max(0.,dot(n,S))+.02;float t0=texture2D(N,q*.23+.4).g,t1=texture2D(N,q*.7).b;return mix(c,vec3(.95,.93,.88)*l*(.45+.55*t0+.25*t1),smoothstep(1.,.96,r));}
vec3 orbitView(vec3 d){float sunriseView=step(1.5,esp)*step(esp,2.5),nu3=step(2.5,esp)*step(esp,3.5),milkyView=step(3.5,esp);float shadow=max(sunriseView,max(nu3,milkyView));vec3 c=stars(d)*(1.2+milkyView*.5-sunriseView*.6)+galaxy(d,.34*(1.-shadow)+nu3*.05);if(milkyView>.5)c+=milkyWay(d);c=moonAt(d,c);float m=max(0.,dot(d,S));
 float R=1.,a=.030;vec3 o=vec3(0.,R+a,0.);float b=dot(o,d),q=b*b-(dot(o,o)-R*R);float per=length(o-b*d);if(b>0.)per=R+a;float air=max(0.,per-R);bool sol3=q>0.&&b<0.;
 /* Soleil : disque, halo et aigrettes d'objectif */
 vec3 u=normalize(cross(S,vec3(0.,1.,0.))),w=cross(u,S);vec2 z=vec2(dot(d,u),dot(d,w));float ai=(exp(-abs(z.y)*190.)*exp(-abs(z.x)*9.)+exp(-abs(z.x)*190.)*exp(-abs(z.y)*13.)+exp(-abs(z.x+z.y)*150.)*exp(-length(z)*20.)*.5+exp(-abs(z.x-z.y)*150.)*exp(-length(z)*20.)*.5)*step(0.,dot(d,S));vec3 so=vec3(1.,.97,.9)*(smoothstep(.9994,.9997,m)*2.+pow(m,260.)*.55+pow(m,mix(22.,90.,sunriseView))*.10+ai*.75);
 if(!sol3)c+=so*mix(vec3(1.),vec3(.80,.56,.36),sunriseView)*(1.-nu3*.9);
 if(sol3){float x=-b-sqrt(q);vec3 p=o+d*x,n=normalize(p);vec2 v2=p.xz+vec2(t*.0016,0.);float g=texture2D(N,v2*1.7+.2).g*.76+texture2D(N,v2*8.).g*.24;float land=smoothstep(.50,.525,g);float jr=smoothstep(-.10,.20,dot(n,S))*(1.-milkyView*.93)*(1.-nu3*.97);vec3 sea=vec3(.008,.055,.17)+vec3(1.,.93,.78)*pow(max(0.,dot(reflect(d,n),S)),46.)*.75*(1.-nu3);vec3 te=mix(vec3(.13,.24,.10),vec3(.55,.43,.27),smoothstep(.3,.75,texture2D(N,v2*5.+.4).g));vec3 s=mix(sea,te,land);
  float nu=smoothstep(.40,.80,texture2D(N,v2*3.1+.17).g*.55+texture2D(N,v2*vec2(9.,14.)).r*.38+texture2D(N,v2*34.).b*.14);float os=smoothstep(.40,.80,texture2D(N,v2*3.1+.17+S.xz*.012).g*.55+texture2D(N,(v2+S.xz*.004)*vec2(9.,14.)).r*.38);s*=1.-.45*os;s=mix(s,mix(vec3(1.,.62,.42),vec3(.96,.98,1.),smoothstep(.0,.5,dot(n,S)+.1)),nu*.94);s*=mix(.035,.012,shadow)+jr;s+=shadow*mix(mix(vec3(.004,.011,.030),vec3(.013,.017,.025),land),vec3(.060,.078,.120),nu*nu)*(1.+milkyView*.35);
  /* cities on the night side, and lightning in the clouds */
  float nt=1.-smoothstep(.0,.35,jr);/* cities: clusters along coasts and valleys, fine as seen from the Station */
  float am=textureLod(N,v2*15.+.6,0.).r*.72+textureLod(N,v2*61.,0.).b*.34,re=1.-abs(2.*textureLod(N,v2*13.+.15,0.).g-1.),co=exp(-pow((g-.535)*20.,2.));float vi=land*clamp(smoothstep(.62,1.,am)*.85+smoothstep(.86,.99,re)*.42*smoothstep(.35,.7,am)+co*smoothstep(.45,.8,am)*.55,0.,1.);float fi=smoothstep(.21,.12,x);vec2 k=v2*2600.,ii=floor(k),oo=fract(k)-.5-(vec2(h2(ii+2.),h2(ii+4.))-.5)*.5;float pt=step(1.-.62*vi*vi,h2(ii))*smoothstep(.42,.05,length(oo))*(.4+.6*h2(ii+6.));
  s+=mix(vec3(1.,.58,.22),vec3(1.,.86,.64),h2(ii+9.)*.7)*(pt*1.5*fi+vi*vi*(.05+.30*(1.-fi))+pow(vi,5.)*.22)*nt*(1.-nu*.8);
  float ec=step(.985,h2(floor(v2*9.)+floor(t*3.)))*nu*nt;s+=vec3(.62,.70,1.)*ec*smoothstep(.5,.0,length(fract(v2*9.)-.5))*.9;
  float f=pow(1.-max(0.,dot(n,-d)),4.);s=mix(s,vec3(.36,.62,1.)*(.10+jr),clamp(f*f*.85+.05,0.,1.)*(1.-shadow*.55));
  /* auroras seen from above: ribbons waving over the Earth */
  if(nu3>.5){float w=texture2D(N,v2*1.9+vec2(t*.0009,.31)).g-.5+(texture2D(N,v2*9.+t*.0015).b-.5)*.05;float z=smoothstep(.40,.72,texture2D(N,v2*1.1+.66).g);s+=(vec3(.10,1.,.50)*exp(-w*w*620.)*.26+vec3(.05,.45,.28)*exp(-w*w*130.)*.30)*z*(.55+.6*texture2D(N,v2*42.+t*.004).r);}c=s;}
 else c+=(vec3(.42,.72,1.)*exp(-air*260.)*1.1+vec3(.12,.30,.95)*exp(-air*95.)*.65)*(.14+.86*smoothstep(-.6,.5,S.y+.4*m)*(1.-sunriseView)*(1.-nu3*.80)*(1.-milkyView*.80))+(nu3+milkyView)*vec3(.34,.62,.26)*exp(-pow((air-.0068)/.0013,2.))*.30;/* green glow of the upper atmosphere, at night */
 /* sunrise: the atmosphere glows around the Sun */
 if(sunriseView>.5){float ca=max(0.,dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(S.x,0.,S.z)))),pr=pow(ca,9.),pl=pow(ca,60.);float so2=max(0.,-(d.y+.2394));if(sol3)c+=(vec3(1.,.36,.08)*exp(-so2*150.)*.55+vec3(.9,.25,.06)*exp(-so2*34.)*.10)*(pr+.03);
  else c+=vec3(1.,.90,.70)*exp(-air*900.)*(pr*1.1+pl*1.2)+vec3(1.,.40,.08)*exp(-air*330.)*(pr*1.15+.05)+vec3(.62,.20,.30)*exp(-air*170.)*pr*.35+vec3(.05,.26,.95)*exp(-air*115.)*(pr*.55+.10);c=1.-exp(-c*vec3(1.75,1.65,1.6));}
 /* aurores : rideaux verts au bord, frange rouge en altitude */
 if(nu3>.5&&!sol3){float az=atan(d.z,d.x)*.159155;for(int i=0;i<2;i++){float fi=float(i),h=d.y+.2394-fi*.010;float on=.004+.030*texture2D(N,vec2(az*3.+t*.0012+fi*.37,.3+fi*.2)).g+.006*texture2D(N,vec2(az*11.-t*.004,.6)).b;float ray=.62*texture2D(N,vec2(az*31.+t*.006,h*.5+fi*.4),1.).r+.38*texture2D(N,vec2(az*83.-t*.008,h*.3),1.).b;float k=h-on;float ha=.030+.055*texture2D(N,vec2(az*7.+fi*.5,.8)).g*(.45+ray);float ri=smoothstep(-.0035,.0025,k)*exp(-max(k,0.)/ha);float pa=smoothstep(.36,.80,texture2D(N,vec2(az*4.-t*.0008+fi*.5,.75)).g);
  c+=(vec3(.12,1.,.52)*ri*(.40+.95*ray)+vec3(.20,.95,.80)*ri*exp(-max(k,0.)*150.)*.35+vec3(.62,.12,.66)*smoothstep(.010,.055,k)*exp(-max(k,0.)*15.)*.34*(.4+ray))*pa*(1.-.45*fi);}}
 return c;}
void main(){vec4 q=iP*vec4(v,1.,1.);vec3 d=normalize(cR*(q.xyz/q.w));vec3 c;
 if(esp>.5)c=orbitView(d);else{c=skyAt(d);if(d.y<.34){vec4 a=farClouds(d,6.,.10);c=mix(c,mix(a.rgb,sunGlow(d),.58),a.a*.8*smoothstep(-.03,.0,d.y)*(1.-skyAmount*.35));a=farClouds(d,4.,.055);c=mix(c,mix(a.rgb,sunGlow(d),.30),a.a*.95*smoothstep(-.04,-.01,d.y));}
  if(flash>.01&&d.y>-.05&&d.y<.30){float az=atan(d.z,d.x)-atan(flashAt.z,flashAt.x);float z=(texture2D(N,vec2(d.y*1.7+flashAt.x,flashAt.z)).g-.5)*.16+(texture2D(N,vec2(d.y*7.,flashAt.z+.3)).g-.5)*.045;float w=abs(az-z);c+=vec3(.86,.86,1.)*flash*(smoothstep(.0045,.0,w)*2.2+exp(-w*38.)*.40)*smoothstep(-.05,-.01,d.y)*smoothstep(.30,.16,d.y);}
  if(d.y<-.010)c=cloudsBelow(d,c);c=mix(c,sunGlow(d),rainAmount*.22);}
 c+=(h2(gl_FragCoord.xy+.5)-.5)/255.;c=clamp(c,0.,4.);if(lin>.5)c=pow(c,vec3(2.2));gl_FragColor=vec4(c,1.);}`;
let noise = null;
function tex() {
  return (
    noise ||
    (noise = new T.TextureLoader()
      .loadAsync('noise.webp')
      .then((t) => {
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.colorSpace = T.NoColorSpace;
        t.generateMipmaps = true;
        t.minFilter = T.LinearMipmapLinearFilter;
        return t;
      })
      .catch((e) => {
        noise = null;
        throw e;
      }))
  );
}
/* Sky colours by height of the Sun: [height, zenith, horizon, horizon on the sun side, lit cloud, shaded cloud, sea]. */
const SKY_COLORS = [
    [-9, '#040817', '#13204a', '#1a2a5a', '#8c9dcc', '#0b1230', '#050a18'],
    [-4, '#14224f', '#4d4a86', '#ec7349', '#b48db4', '#28274f', '#0b1630'],
    [2, '#2c5aa0', '#d79a98', '#ff9f45', '#ffc58c', '#6c5a8a', '#1d3a5e'],
    [9, '#2f74c0', '#e2cfc4', '#ffd08a', '#ffe7c4', '#8b8fb8', '#1c4a74'],
    [24, '#1a5fb8', '#b9daf1', '#e4f1fa', '#ffffff', '#8fafd2', '#0f4a7c'],
  ],
  DUSK_COLORS = ['#5189cc', '#f2bccb', '#ffcdb0', '#ffeade', '#8d9cc9', '#2f5d86'],
  GREY_COLORS = ['#74828f', '#bfc8ce', '#cfd6d9', '#e4e8ea', '#7f8d99', '#4c5c68'],
  RAIN_COLORS = ['#3a4653', '#7f8c96', '#8f9ba3', '#a5b0b8', '#3b4652', '#2c3843'],
  STORM_COLORS = ['#151b28', '#46525f', '#566170', '#76828f', '#171e2a', '#141c26'];
const C = (h) => {
  const n = parseInt(h.slice(1), 16);
  return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
function tints(light) {
  const e = light.el,
    n = SKY_COLORS.length;
  let i = 0;
  while (i < n - 2 && e > SKY_COLORS[i + 1][0]) i++;
  const a = SKY_COLORS[i],
    b = SKY_COLORS[i + 1],
    k = Math.max(0, Math.min(1, (e - a[0]) / (b[0] - a[0])));
  let o = a.slice(1).map((c, j) => C(c).lerp(C(b[j + 1]), k));
  const towards = (P, f) => {
    o = o.map((c, j) => c.lerp(C(P[j]), f));
  };
  const day = Math.max(0, Math.min(1, (e + 7) / 11));
  if (light.am && e > -3 && e < 14) towards(DUSK_COLORS, 0.85);
  const g = Math.max(0, Math.min(1, (light.cloud - 0.55) / 0.35));
  const f = 0.16 + 0.84 * day;
  const nu = (P) => P.map((h) => '#' + new T.Color(h).multiplyScalar(f * f).getHexString());
  if (g) towards(nu(GREY_COLORS), g * 0.95);
  if (light.storm) towards(nu(STORM_COLORS), 1);
  else if (light.rain) towards(nu(RAIN_COLORS), 1);
  return o;
}
export async function decor(light, sun, space) {
  var view = { light: light, sun: sun, space: space };

  view.N = await tex();
  view.colors = tints(view.light);
  view.night = view.space ? 0 : 1 - Math.max(0, Math.min(1, (view.light.el + 9) / 7));
  view.overcast = Math.max(0, Math.min(1, (view.light.cloud - 0.55) / 0.35));
  const uniforms = cloudUniforms(view);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const dome = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  dome.onBeforeRender = (r, s, cam) => {
    uniforms.iP.value.copy(cam.projectionMatrixInverse);
    uniforms.cR.value.setFromMatrix4(cam.matrixWorld);
  };
  let pro = 1.5,
    frames = 0,
    renderedAt = 0;
  return {
    m: dome,
    U: uniforms,
    /* The aircraft reflects the scenery it flies through. */ reflets(r) {
      const s = new T.Scene();
      s.add(dome);
      uniforms.lin.value = 1;
      const p = new T.PMREMGenerator(r),
        q = p.fromScene(s, 0, 0.1, 10);
      p.dispose();
      uniforms.lin.value = 0;
      s.remove(dome);
      return q;
    },
    progress(dt, fixed) {
      if (!fixed) uniforms.t.value += dt;
      if (view.light.storm && !fixed) {
        pro -= dt;
        if (pro < 0) {
          pro = 2.6 + Math.random() * 5;
          frames = 1;
          renderedAt = Math.random() < 0.6 ? 1 : 0;
          const a = Math.random() * 6.283;
          uniforms.flashAt.value.set(Math.cos(a), 0.16, Math.sin(a));
        }
        frames = Math.max(0, frames - dt * 3.4);
        if (renderedAt && frames < 0.35) {
          frames = 0.85;
          renderedAt = 0;
        }
        uniforms.lightning.value = frames * frames;
      }
      return uniforms.lightning.value;
    },
    fin() {
      geo.dispose();
      dome.material.dispose();
    },
  };
}

function cloudUniforms(view) {
  return {
    iP: { value: new T.Matrix4() },
    cR: { value: new T.Matrix3() },
    N: { value: view.N },
    t: { value: 40 + Math.random() * 400 },
    S: { value: view.sun.clone().normalize() },
    Lu: { value: new T.Vector3(-0.56, 0.115, -0.8).normalize() },
    zen: { value: view.colors[0] },
    hor: { value: view.colors[1] },
    hso: { value: view.colors[2] },
    lit: { value: view.colors[3] },
    shade: { value: view.colors[4] },
    sol: { value: view.colors[5] },
    cov: {
      value: view.light.storm
        ? 0.74
        : view.light.rain
          ? 0.7
          : Math.max(
              0.36,
              Math.min(
                0.72,
                0.4 + 0.34 * view.light.cloud + (view.light.am ? 0.16 : 0) - (view.night > 0.5 ? 0.05 : 0),
              ),
            ),
    },
    skyAmount: { value: view.light.rain ? 1 : view.overcast },
    nightAmount: { value: view.night },
    lin: { value: 0 },
    lightning: { value: 0 },
    flashAt: { value: new T.Vector3(1, 0.1, 0) },
    rainAmount: { value: view.light.rain ? 1 : 0 },
    esp: { value: view.space ? view.light.esp || 1 : 0 },
    steps: { value: 22 },
    mist: { value: view.light.rain ? 2.4 : view.light.am ? 1.9 : 1 + view.overcast * 0.5 },
  };
}
