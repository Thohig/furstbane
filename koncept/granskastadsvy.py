# python koncept/granskastadsvy.py: sätter ihop granskningsbilden av stadsvyn ur bilderna från arbete/stadsvy/prov
import cv2, numpy as np, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = R + '/arbete/stadsvy/bilder/'
def b(n, h=None, w=None):
    a = cv2.imread(B + n + '.png'); s = h / a.shape[0] if h else w / a.shape[1]; return cv2.resize(a, (w or round(a.shape[1] * s), h or round(a.shape[0] * s)), interpolation=cv2.INTER_AREA)
G = 16; vm = lambda *r: [np.full((r[0].shape[0], G, 3), 24, np.uint8) if i % 2 else r[i // 2] for i in range(2 * len(r) - 1)]; rad = lambda *r: np.hstack(vm(*r))
u = [rad(b('rike0-1440-sv', w=1440), b('rike1-1440-sv', w=1440)), rad(b('rike2-1440-sv', w=1440), b('rike3-1440-sv', w=1440))]
W = u[0].shape[1]
v = np.vstack([b('vakt-844-sv', w=590), np.full((G, 590, 3), 24, np.uint8), b('rike3-844-en', w=590), np.full((G, 590, 3), 24, np.uint8), b('rike1-844-sv', w=590)]); h = v.shape[0]
t = rad(b('varva-1440-sv', h), b('rike0-390-sv', h), b('varva-390-sv', h), v); t = cv2.resize(t, (W, round(t.shape[0] * W / t.shape[1])), interpolation=cv2.INTER_AREA); m = np.full((G, W, 3), 24, np.uint8)
cv2.imwrite(R + '/koncept/granska-stadsvy.jpg', np.vstack([u[0], m, u[1], m, t]), [cv2.IMWRITE_JPEG_QUALITY, 88])
