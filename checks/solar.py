"""Checks on the assumptions of the 125 kW DC solar study. Run: python3 checks/solar.py"""
import numpy as np
C0, E, P, ESC, R, OM, DEG = 225e3, 150e3, 0.20, 0.03, 0.05, 3000, 0.004
Y = np.arange(1, 26)

def npv(c0=C0, e=E, p=P, esc=ESC, r=R, om=OM, used=1.0, credit=0.0, inv=((13, 25e3),)):
    save = e * (1 - DEG) ** (Y - 1) * (used * p + (1 - used) * credit) * (1 + esc) ** (Y - 1)
    cf = save - om * 1.025 ** (Y - 1)
    for y, c in inv: cf[y - 1] -= c
    return (cf / (1 + r) ** Y).sum() - c0

def root(f, a, b):
    for _ in range(80):
        m = (a + b) / 2; a, b = (m, b) if f(a) * f(m) > 0 else (a, m)
    return m

def annuity(first, g): return first * (1 - ((1 + g) / (1 + R)) ** 25) / (R - g)

print("1 NPV, year by year", round(npv()))
g = (1 - DEG) * (1 + ESC) - 1
print("2 NPV, closed form", round(annuity(E * P, g) - annuity(OM, .025) - 25e3 / 1.05**13 - C0))
irr = root(lambda r: npv(r=r), .01, .4); print("3 internal rate of return %.1f%%" % (100 * irr))
cost = C0 + annuity(OM, .025) + 25e3 / 1.05**13; kwh = (E * (1 - DEG) ** (Y - 1) / 1.05**Y).sum()
print("  levelized cost %.3f CAD/kWh" % (cost / kwh))
print("NPV with loss-model output 148,246 kWh", round(npv(e=148246)))
print("NPV at NRCan-based yields 1155 and 1166 kWh/kW", round(npv(e=1155 * 125)), round(npv(e=1166 * 125)))
print("break-even first-year price %.3f" % root(lambda p: npv(p=p), .02, .3), " at zero escalation %.3f" % root(lambda p: npv(p=p, esc=0), .02, .4))
print("break-even output %.0f kWh" % root(lambda e: npv(e=e), 2e4, 3e5))
print("two inverter replacements", round(npv(inv=((13, 25e3), (22, 25e3)))))
print("combined adverse: 2.40/W, 1%% escalation, 0.15/kWh, 90%% used, 1155: %d" % npv(c0=3e5, esc=.01, p=.15, used=.9, e=1155 * 125))
print("study corner 2.40/W, 1%%: %d" % npv(c0=3e5, esc=.01))
print("price .15 only %d, .12 only %d" % (npv(p=.15), npv(p=.12)))

# Hourly self-consumption from sun geometry. Clear and cloudy hours are scaled to the study's monthly output.
dem = np.array([53.5, 49.0, 44.6, 36.9, 36.1, 40.8, 41.0, 42.4, 42.4, 42.9, 47.0, 55.9]) * 1e3
pv = np.array([6, 9, 12, 15, 16.5, 18, 19.5, 18, 13.5, 10.5, 7.5, 4.5]) * 1e3
days = np.array([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]); lat, tilt = np.radians(43.7), np.radians(20)
rng = np.random.default_rng(1)

def simulate(shape, ac=100.0):
    used = tot = peak = 0; doy = 0; hours = 0
    for m in range(12):
        prof = []
        for d in range(days[m]):
            dec = np.radians(23.45) * np.sin(2 * np.pi * (284 + doy + 1) / 365); doy += 1; h = np.radians(15 * (np.arange(24) + .5 - 12))
            sz = np.maximum(np.sin(lat) * np.sin(dec) + np.cos(lat) * np.cos(dec) * np.cos(h), 0)
            inc = np.maximum(np.sin(lat - tilt) * np.sin(dec) + np.cos(lat - tilt) * np.cos(dec) * np.cos(h), 0)
            dni = np.where(sz > .03, 950 * np.maximum(sz, .03) ** .25, 0); clear = dni * inc + .1 * dni * sz
            prof.append(clear * 125 * .85 / 1000)
        prof = np.array(prof); target = pv[m]
        k = rng.beta(.9, .9, size=(days[m], 1)); k = np.sort(k, axis=0)
        a = root(lambda q: (prof * k**q).sum() - target, .001, 12) if prof.sum() > target else 0   # sunny and dull days that add to the month
        out = np.minimum(prof * rng.permutation(k**a), ac)
        load = np.tile(shape / shape.sum(), (days[m], 1)) * dem[m] / days[m]
        used += np.minimum(out, load).sum(); tot += out.sum(); hours += (out > load).sum(); peak = max(peak, (out - load).max())
    return used / tot, peak, hours, tot
hr = np.arange(24)
for name, s in {"flat load": np.ones(24), "day load, 1.6 times night": np.where((hr > 7) & (hr < 20), 1.6, 1.0), "evening load, 1.6 times day": np.where((hr > 16) & (hr < 23), 1.6, 1.0)}.items():
    u, pk, h, t = simulate(s); print(f"{name}: used on site {100*u:.0f}%, export hours {h}, largest export {pk:.0f} kW, year {t/1e3:.0f} MWh | NPV if exports earn nothing {npv(used=u):.0f}")
print("mean summer load kW", (dem[4:8] / days[4:8] / 24).round(0), " load factor", round(dem.sum() / 8760 / 100.2, 2))
