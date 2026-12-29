"""Checks on the level-flight example of the Northstar page. Run: python3 checks/level_flight.py"""
import numpy as np
g, Rg, W, S, CL = 9.80665, 287.053, 65000*9.81, 125, 1.4
page = lambda h: 1.225*(1-2.25577e-5*h)**4.2559 if h < 11000 else .36392*np.exp(-(h-11000)/6341.6)
def march(h, n=20000):
    p = 101325.; dz = h/n
    for i in range(n): p *= np.exp(-g*dz/(Rg*max(288.15-.0065*(i+.5)*dz, 216.65)))
    return p/(Rg*max(288.15-.0065*h, 216.65))
for ft in (0, 10000, 30000, 39000): h = ft*.3048; print(ft, "ft: formula %.4f, hydrostatic march %.4f" % (page(h), march(h) if h else 1.225), "stall %.0f kt true" % (np.sqrt(2*W/(page(h)*S*CL))/.514444))
for kt, ft in ((250, 10000), (290, 10000), (450, 35000), (480, 39000)):
    h = ft*.3048; a = np.sqrt(1.4*Rg*max(288.15-.0065*h, 216.65)); M = kt*.514444/a; cl = 2*W/(page(h)*(kt*.514444)**2*S)
    print(kt, ft, "Mach %.2f, CL %.2f, lift slope higher by %.0f%%, angle %.1f -> %.1f deg" % (M, cl, 100*(1/np.sqrt(1-M*M)-1), np.degrees(cl/5.5), np.degrees(cl/5.5*np.sqrt(1-M*M))))
for b in (15, 30): print("bank", b, "load factor %.2f, stall speed up %.0f%%" % (1/np.cos(np.radians(b)), 100*(np.cos(np.radians(b))**-.5-1)))
for gam in (3, 8): print("climb", gam, "deg: lift is %.1f%% of weight" % (100*np.cos(np.radians(gam))))
