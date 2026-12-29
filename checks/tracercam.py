"""Checks on the TracerCAM timing and traction assumptions. Run: python3 checks/tracercam.py"""
import numpy as np
r, it = 18.19, 8.0; L = 2 * np.pi * r * it
print("course per cam revolution %.1f mm" % L)
def parts(x, phase=2, place=3, slip=2.5, creep=.02, tread=.1, dia=.05): return np.array([phase * L / 360, place, slip, creep * x, tread / r * x, dia / r * x])
for x in (120, 370, 470, 570): p = parts(x); print(x, "RSS %.1f  straight sum %.1f" % (np.sqrt((p**2).sum()), p.sum()), p.round(1))
rng = np.random.default_rng(2); n = 400_000
p = parts(570); mc = (rng.normal(size=(n, 6)) * p).sum(1); print("Monte Carlo, independent, sd %.1f" % mc.std())
c = rng.normal(size=(n, 6)) * p; c[:, 3] = np.abs(c[:, 3]); print("Monte Carlo, creep always late: mean %.1f, 5 to 95%% %.0f to %.0f" % (c.sum(1).mean(), *np.percentile(c.sum(1), [5, 95])))
base = np.sqrt((p**2).sum()); print("share of variance from creep %.0f%%" % (100 * p[3]**2 / (p**2).sum()))
for cr in (0, .01, .02, .04): q = parts(570, creep=cr); print("creep %.0f%%: %.1f mm" % (100 * cr, np.sqrt((q**2).sum())))
# start-up slip: wheel at full speed at once, robot pulled up to it by friction
g, mu, f = 9.81, .36, .55
for v in (.061, .18): print("start slip at %.3f m/s: %.1f mm" % (v, 1000 * v * v / (2 * mu * f * g)))
q = parts(570, slip=8.5); print("RSS with 8.5 mm start slip %.1f" % np.sqrt((q**2).sum()))
# traction
W = .136 * g
for m, fd, rr, d in ((.36, .55, .02, .03), (.25, .55, .02, .15), (.25, .45, .03, .06)): print("slip margin mu %.2f drag %.2f N: %.1f" % (m, d, m * fd * W / (rr * W + d)))
belt = 4.5 * 1.0 * 8 * .85**1; print("belt can pass %.0f mN.m to the axle at 1 N tension; slip limit %.1f" % (belt, mu * f * W * r))
# motor line
t = np.array([0, .012, .025, .049, .070]); s = np.array([181.7, 135.3, 122.6, 77.1, 46.1]); b, a = np.polyfit(t, s, 1); R2 = 1 - ((s - a - b * t)**2).sum() / ((s - s.mean())**2).sum()
print("fit: stall %.3f N.m, no-load %.0f rpm, R2 %.3f" % (-a / b, a, R2), "| measured stall .118 | demand share", .18e-3 / .118, .18e-3 / (-a / b))
