"""foliage_mask.py VIDEO OUT.mp4 [PREVIEW.jpg]: white = print allowed, black = green foliage
(thresholds tuned on the tea box test clip; retune per clip: Lab a* <= 124, or HSV hue 26-100 with sat >= 20, OpenCV units), cleaned with morphology and feathered 1 px.
Encoded lossless (x264 qp 0, yuv444p) so src/pin.py --mask reads it frame-exact."""
import subprocess, sys
import cv2 as cv
import numpy as np

src, out = sys.argv[1], sys.argv[2]
cap = cv.VideoCapture(src)
w, h = int(cap.get(cv.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv.CAP_PROP_FRAME_HEIGHT))
fps = cap.get(cv.CAP_PROP_FPS) or 24
pipe = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{w}x{h}",
                         "-r", str(fps), "-i", "-", "-c:v", "libx264", "-qp", "0", "-pix_fmt", "yuv444p", out],
                        stdin=subprocess.PIPE)
k3 = cv.getStructuringElement(cv.MORPH_ELLIPSE, (3, 3)); k7 = cv.getStructuringElement(cv.MORPH_ELLIPSE, (7, 7))
prev = []
n = 0
while True:
    ok, f = cap.read()
    if not ok:
        break
    hsv = cv.cvtColor(cv.GaussianBlur(f, (3, 3), 0), cv.COLOR_BGR2HSV)
    lab = cv.cvtColor(cv.GaussianBlur(f, (5, 5), 0), cv.COLOR_BGR2LAB)
    green = lab[..., 1] <= 124  # cream box/wall/table sit at a* 126-134 on this clip
    leaf = ((green | ((hsv[..., 0] >= 26) & (hsv[..., 0] <= 100) & (hsv[..., 1] >= 20))) * 255).astype(np.uint8)
    leaf = cv.morphologyEx(leaf, cv.MORPH_OPEN, k3)
    leaf = cv.morphologyEx(leaf, cv.MORPH_CLOSE, k7)
    # drop specks: keep components >= 40 px
    num, lab, st, _ = cv.connectedComponentsWithStats(leaf, 8)
    keep = np.isin(lab, [i for i in range(1, num) if st[i, cv.CC_STAT_AREA] >= 40])
    leaf = (keep * 255).astype(np.uint8)
    leaf = cv.dilate(leaf, k3)
    m = 255 - cv.GaussianBlur(leaf, (0, 0), 0.8)
    pipe.stdin.write(m.tobytes())
    if n in (0, 40, 80, 119):
        prev.append(np.hstack([f, cv.cvtColor(m, cv.COLOR_GRAY2BGR)]))
    n += 1
pipe.stdin.close(); pipe.wait()
if len(sys.argv) > 3:
    cv.imwrite(sys.argv[3], cv.resize(np.vstack(prev), None, fx=0.5, fy=0.5, interpolation=cv.INTER_AREA))
print(n, "mask frames")
