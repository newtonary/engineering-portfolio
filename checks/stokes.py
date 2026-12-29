"""Numerical checks for the Slope to Stokes page. Run: python3 checks/stokes.py"""
import numpy as np
# Field v = (-y z, x + z^2, x y) on z = 1 - x^2/2 - y^2/3 + x y/5 over a disc of radius 0.9, upward normal.
z = lambda x, y: 1 - x*x/2 - y*y/3 + x*y/5
v = lambda x, y, k: np.array([-y*k, x + k*k, x*y])
curl = lambda x, y, k: np.array([x - 2*k, -2*y, 1 + k])       # by hand
R = .9; pt = lambda r, t: np.array([r*np.cos(t), r*np.sin(t), z(r*np.cos(t), r*np.sin(t))])
gl, w = np.polynomial.legendre.leggauss(60); t = np.pi*(gl+1); wt = np.pi*w
d = 1e-5; line = sum(wt[i] * v(*pt(R, t[i])) @ (pt(R, t[i]+d) - pt(R, t[i]-d)) / (2*d) for i in range(60)); print("boundary integral   %.6f" % line)
r = R*(gl+1)/2; wr = R*w/2; s = 0
for i in range(60):
    for j in range(60):
        x, y = r[i]*np.cos(t[j]), r[i]*np.sin(t[j]); n = np.array([x - y/5, 2*y/3 - x/5, 1]); s += wr[i]*wt[j]*r[i] * curl(x, y, z(x, y)) @ n
print("curl over surface   %.6f" % s)
def cells(nr, nt):
    P = [[pt(R*i/nr, 2*np.pi*j/nt) for j in range(nt+1)] for i in range(nr+1)]; e = lambda a, b: v(*((a+b)/2)) @ (b-a); tot = 0
    for i in range(nr):
        for j in range(nt): a, b, c, q = P[i][j], P[i+1][j], P[i+1][j+1], P[i][j+1]; tot += e(a,b)+e(b,c)+e(c,q)+e(q,a)
    return tot
for n in (8, 32, 128): print("sum of %d cells  %.6f" % (n*2*n, cells(n, 2*n)))
# Where smoothness fails: vortex field has zero curl away from the centre
th = np.linspace(0, 2*np.pi, 2001); x, y = np.cos(th), np.sin(th); print("vortex circulation %.4f, curl integral with the centre left out 0" % np.sum((-(y[1:]+y[:-1])/2*np.diff(x) + (x[1:]+x[:-1])/2*np.diff(y))))
# Heat balance: rod, fixed ends, source; finite volumes against the exact flux
n = 40; h = 1/n; q = lambda a, b: (np.cos(np.pi*a) - np.cos(np.pi*b))/np.pi; f = np.linspace(0, 1, n+1)
A = np.zeros((n, n)); b = np.array([q(f[i], f[i+1]) for i in range(n)])
for i in range(n):
    for j, dist in ((i-1, h), (i+1, h)):
        if 0 <= j < n: A[i, i] += 1/dist; A[i, j] -= 1/dist
        else: A[i, i] += 2/h
T = np.linalg.solve(A, b); out = 2*T[0]/h + 2*T[-1]/h; print("heat made %.6f, heat leaving %.6f, peak temperature %.5f exact %.5f" % (b.sum(), out, T.max(), 1/np.pi**2))
