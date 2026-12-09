"""Print the category and status color scales for app/globals.css.

Every Tailwind hue family the app uses is re-drawn on one OKLCH lightness
ladder (LAD) with a low chroma (CH, times a per-family factor), using hues
taken from the redesign canvas. Paste the output over the second @theme block
in app/globals.css. Run: python3 scripts/color-scales.py
"""
import math, json, sys
def srgb_to_lin(c): return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def lin_to_srgb(c): return 12.92*c if c<=0.0031308 else 1.055*c**(1/2.4)-0.055
def hex2rgb(h): h=h.lstrip('#'); return [int(h[i:i+2],16)/255 for i in (0,2,4)]
def rgb2hex(r): return '#'+''.join('%02x'%round(max(0,min(1,c))*255) for c in r)
def rgb2oklab(rgb):
    r,g,b=[srgb_to_lin(c) for c in rgb]
    l=0.4122214708*r+0.5363325363*g+0.0514459929*b; m=0.2119034982*r+0.6806995451*g+0.1073969566*b; s=0.0883024619*r+0.2817188376*g+0.6299787005*b
    l,m,s=[x**(1/3) for x in (l,m,s)]
    return (0.2104542553*l+0.7936177850*m-0.0040720468*s, 1.9779984951*l-2.4285922050*m+0.4505937099*s, 0.0259040371*l+0.7827717662*m-0.8086757660*s)
def oklab2rgb(L,a,b):
    l=(L+0.3963377774*a+0.2158037573*b)**3; m=(L-0.1055613458*a-0.0638541728*b)**3; s=(L-0.0894841775*a-1.2914855480*b)**3
    r=4.0767416621*l-3.3077115913*m+0.2309699292*s; g=-1.2684380046*l+2.6097574011*m-0.3413193965*s; bb=-0.0041960863*l-0.7034186147*m+1.7076147010*s
    return [lin_to_srgb(x) for x in (r,g,bb)]
def oklch(L,C,H):
    for _ in range(60):
        rgb=oklab2rgb(L,C*math.cos(math.radians(H)),C*math.sin(math.radians(H)))
        if all(-0.0005<=c<=1.0005 for c in rgb): return rgb2hex(rgb)
        C*=0.95
    return rgb2hex(rgb)
def hue(h): L,a,b=rgb2oklab(hex2rgb(h)); return math.degrees(math.atan2(b,a))%360
def lum(h): r,g,b=[srgb_to_lin(c) for c in hex2rgb(h)]; return 0.2126*r+0.7152*g+0.0722*b
def cr(a,b): la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+0.05)/(lb+0.05)
def mix(fg,bg,alpha): return rgb2hex([alpha*x+(1-alpha)*y for x,y in zip(hex2rgb(fg),hex2rgb(bg))])
STEPS=[50,100,200,300,400,500,600,700,800,900,950]
LAD=[0.975,0.935,0.875,0.80,0.72,0.63,0.52,0.455,0.39,0.33,0.25]
CH=[0.016,0.034,0.058,0.085,0.105,0.115,0.115,0.105,0.09,0.07,0.05]
# family: (hue source, chroma factor)
FAM={
 'red':(hue('#a23b3b'),1.35),'orange':(hue('#a9522a'),1.05),'amber':(hue('#b58410'),1.25),'yellow':(hue('#c9a227'),1.2),
 'lime':(hue('#6f8a2e'),0.9),'green':(hue('#3f7a52'),0.9),'emerald':(hue('#2f7466'),0.9),'teal':(hue('#2f6f73'),0.9),
 'cyan':(hue('#2f6a80'),0.9),'sky':(hue('#356a96'),0.9),'blue':(hue('#4b55a0')-6,0.95),'indigo':(hue('#4b55a0'),0.95),
 'violet':(hue('#6a4f9a'),0.95),'purple':(hue('#7a4e8c'),0.95),'fuchsia':(hue('#8c4a86'),0.95),'pink':(hue('#a3455f')-8,0.95),
 'rose':(hue('#a3455f'),0.95),'zinc':(250,0.12),
}
scales={f:{s:oklch(L,c*k,h) for s,L,c in zip(STEPS,LAD,CH)} for f,(h,k) in FAM.items()}
if __name__=='__main__':
    print('@theme {')
    for fam,sc in scales.items():
        print('  '+' '.join(f'--color-{fam}-{k}: {v};' for k,v in sc.items()))
    print('}')
