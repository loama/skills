#!/usr/bin/env python3
"""Track a flat quadrilateral face through a clip and write a per-frame corner track.

    quadtrack.py --video V --quad '[[x,y],[x,y],[x,y],[x,y]]' --out track.json
                 [--frame0 N] [--debug out.mp4] [--grow PX] [--smooth W]

Corners are TL, TR, BR, BL in input pixel centers on frame N (default 0). The output
is a JSON list with one quad per frame, the format src/pin.py reads.

Method, per frame t (both directions away from the anchor frame N):
  1. Predict: pyramidal LK on corner features from frame t-1 to t, forward-backward
     checked, RANSAC homography, chained onto the previous frame's estimate.
  2. Re-anchor: warp frame t back into the anchor frame with the prediction and run
     LK again between the anchor image and the warped frame (features fixed on the
     anchor). When the view has changed too much for that match (too few inliers),
     re-anchor to the latest well-registered keyframe instead. The residual homography corrects the prediction, so error does not
     accumulate along the chain. Both images are local-contrast normalised first so
     slow lighting changes (moving shadows) bias the match less.
  3. Smooth all corners with a centred Savitzky-Golay filter (no lag).
  4. Optional (--snap lrb...): move chosen edges onto the image edge (same polarity) they
     sat on in the anchor frame, offsets smoothed in time, corners re-intersected. Use it
     when the face has little texture or the footage is not perfectly rigid (AI video).
Features come from the anchor-frame quad, optionally grown by --grow pixels so
edges and fixtures just outside a label region also count.
"""

import argparse
import json
import os
import subprocess
import sys

import cv2 as cv
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import savgol_filter

MIN_INLIERS = 40
MIN_FRAC = 0.15  # of the reference's features that must survive as inliers
KF_GAP = 6  # promote a keyframe at least this often while off-anchor
KF_DECAY = 0.5  # ...or sooner, once the keyframe match keeps < this share of its features

LK = dict(
    winSize=(21, 21),
    maxLevel=3,
    criteria=(cv.TERM_CRITERIA_EPS | cv.TERM_CRITERIA_COUNT, 40, 0.01),
)


def read_frames(path):
    cap = cv.VideoCapture(str(path))
    frames = []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        frames.append(f)
    fps = cap.get(cv.CAP_PROP_FPS) or 24
    if not frames:
        sys.exit(f"no frames read from {path}")
    return frames, fps


def norm(gray):
    # Local contrast normalisation: removes slow shading, keeps texture and edges.
    g = gray.astype(np.float32)
    mu = cv.GaussianBlur(g, (0, 0), 12)
    sd = np.sqrt(cv.GaussianBlur((g - mu) ** 2, (0, 0), 12)) + 4.0
    return np.clip((g - mu) / sd * 40 + 128, 0, 255).astype(np.uint8)


def features(img, mask, n=1500):
    p = cv.goodFeaturesToTrack(img, n, 0.003, 5, mask=mask, blockSize=7)
    return p if p is not None else np.zeros((0, 1, 2), np.float32)


def lk_pairs(a, b, p, fb=0.5):
    if len(p) < 8:
        return None, None
    q, s1, _ = cv.calcOpticalFlowPyrLK(a, b, p, None, **LK)
    r, s2, _ = cv.calcOpticalFlowPyrLK(b, a, q, None, **LK)
    ok = (s1[:, 0] > 0) & (s2[:, 0] > 0) & (np.linalg.norm(p - r, axis=2)[:, 0] < fb)
    return p[ok].reshape(-1, 2), q[ok].reshape(-1, 2)


def homog(src, dst, thr):
    if src is None or len(src) < 8:
        return None, 0
    H, inl = cv.findHomography(src, dst, cv.RANSAC, thr, maxIters=4000, confidence=0.999)
    if H is None:
        return None, 0
    inl = inl[:, 0].astype(bool)
    # Least-squares polish on inliers only.
    H2, _ = cv.findHomography(src[inl], dst[inl], 0)
    return (H2 if H2 is not None else H), int(inl.sum())


def track(frames, quad0, n0, grow):
    h, w = frames[0].shape[:2]
    grays = [norm(cv.cvtColor(f, cv.COLOR_BGR2GRAY)) for f in frames]
    anchor = grays[n0]
    mask = np.zeros((h, w), np.uint8)
    cv.fillConvexPoly(mask, np.rint(quad0).astype(np.int32), 255)
    if grow > 0:
        mask = cv.dilate(mask, cv.getStructuringElement(cv.MORPH_ELLIPSE, (2 * grow + 1,) * 2))
    elif grow < 0:
        mask = cv.erode(mask, cv.getStructuringElement(cv.MORPH_ELLIPSE, (-2 * grow + 1,) * 2))
    anchor_pts = features(anchor, mask)
    if len(anchor_pts) < 12:
        sys.exit(f"only {len(anchor_pts)} trackable features inside the quad; try --grow")

    Hs = [None] * len(frames)
    Hs[n0] = np.eye(3)
    stats = {}

    def refine(t, H, ref, ref_pts):
        """Correct H (anchor -> frame t) by matching frame t to reference frame ref.
        Returns (H, inliers); H unchanged if the match is not trustworthy."""
        Href = Hs[ref]
        G = H @ np.linalg.inv(Href)  # ref -> t
        best = 0
        for _ in range(2):
            back = cv.warpPerspective(
                grays[t], np.linalg.inv(G), (w, h), flags=cv.INTER_LINEAR | cv.WARP_FILL_OUTLIERS
            )
            a2, b2 = lk_pairs(grays[ref], back, ref_pts, fb=0.4)
            Hr, n = homog(a2, b2, 1.0)
            if Hr is None or n < max(MIN_INLIERS, MIN_FRAC * len(ref_pts)):
                break
            G = G @ Hr  # ref -> back (Hr), back -> t (G)
            best = n
        out = G @ Href
        return out / out[2, 2], best

    for step in (1, -1):
        idx = range(n0 + step, len(frames)) if step > 0 else range(n0 - 1, -1, -1)
        prev = n0
        kf, kf_pts = n0, anchor_pts  # latest well-registered keyframe
        for t in idx:
            Hp = Hs[prev]
            # 1. frame-to-frame prediction with features from the previous frame's face.
            mprev = cv.warpPerspective(mask, Hp, (w, h), flags=cv.INTER_NEAREST)
            p = features(grays[prev], mprev)
            a, b = lk_pairs(grays[prev], grays[t], p, fb=0.5)
            Hd, ninl = homog(a, b, 1.5)
            Hpred = Hd @ Hp if Hd is not None else Hp
            # 2. re-anchor to the anchor frame; if the view has changed too much for that,
            #    re-anchor to the latest keyframe instead (bounded drift per keyframe hop).
            Hcur, n_anchor = refine(t, Hpred, n0, anchor_pts)
            src = "anchor"
            if n_anchor == 0 and kf != n0:
                Hcur, n_anchor = refine(t, Hpred, kf, kf_pts)
                src = f"kf{kf}"
            if n_anchor == 0:
                src = "flow"
            Hs[t] = Hcur
            stats[t] = (ninl, n_anchor, src)
            # Promote t to keyframe once it has drifted a few frames from the current one,
            # provided it was registered (not flow-only).
            decayed = src.startswith("kf") and n_anchor < KF_DECAY * len(kf_pts)
            if src != "flow" and (abs(t - kf) >= KF_GAP or decayed):
                mk = cv.warpPerspective(mask, Hcur, (w, h), flags=cv.INTER_NEAREST)
                pts = features(grays[t], mk)
                if len(pts) >= 2 * MIN_INLIERS:
                    kf, kf_pts = t, pts
            prev = t
    quads = np.array(
        [cv.perspectiveTransform(np.float32(quad0)[None], H)[0] for H in Hs], np.float64
    )
    return quads, stats


EDGE_NAMES = "trbl"  # top, right, bottom, left = corners (0,1), (1,2), (2,3), (3,0)


def edge_profile_offsets(gray, q, win, polarity=None):
    """For each quad edge: median signed offset (outward +) to the strongest step within +-win
    along the edge normal, sampled on 10..90% of its length. With polarity (from the anchor
    frame) only steps of the same sign count, so the edge cannot jump to a different crease."""
    c = q.mean(0)
    offs = np.arange(-win, win + 0.01, 0.25)
    res, pol = np.full(4, np.nan), np.zeros(4)
    for k in range(4):
        a, b = q[k], q[(k + 1) % 4]
        d = (b - a) / np.linalg.norm(b - a)
        n = np.array([d[1], -d[0]])
        if np.dot(n, (a + b) / 2 - c) < 0:
            n = -n
        vals, signs = [], []
        for s in np.linspace(0.1, 0.9, 41):
            pts = (a + s * (b - a))[None] + offs[:, None] * n[None]
            prof = map_coordinates(gray, [pts[:, 1], pts[:, 0]], order=1, mode="nearest")
            gr = np.gradient(prof)
            if polarity is not None:
                gr = gr * polarity[k]
                j = np.argmax(gr[1:-1]) + 1
                if gr[j] < 2.0:  # no same-polarity step here (occluded / out of frame)
                    continue
            else:
                j = np.argmax(np.abs(gr[1:-1])) + 1
            vals.append(offs[j])
            signs.append(np.sign(gr[j]))
        if len(vals) >= 12:
            res[k] = np.median(vals)
            pol[k] = np.sign(np.sum(signs)) or 1
    return res, pol


def line_through(a, b):
    l = np.cross([*a, 1.0], [*b, 1.0])
    return l / np.linalg.norm(l[:2])


def snap_edges(frames, quads, n0, edges, win, smooth_win):
    """Move the chosen edges by the measured image-edge offset relative to the anchor frame
    (the anchor quad is the user's definition), smoothed in time, then re-intersect."""
    grays = [cv.GaussianBlur(cv.cvtColor(f, cv.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.2) for f in frames]
    base, pol = edge_profile_offsets(grays[n0], quads[n0], win)
    off = np.array([edge_profile_offsets(g, q, win, pol)[0] for g, q in zip(grays, quads)])
    delta = off - base
    for k in range(4):
        col = delta[:, k]
        ok = ~np.isnan(col)
        col = np.interp(np.arange(len(col)), np.flatnonzero(ok), col[ok]) if ok.any() else np.zeros_like(col)
        if smooth_win >= 5 and len(col) > smooth_win:
            col = savgol_filter(col, smooth_win | 1, 2, mode="interp")
        delta[:, k] = col if EDGE_NAMES[k] in edges else 0.0
    delta[n0] = 0.0
    out = []
    for q, dk in zip(quads, delta):
        c = q.mean(0)
        lines = []
        for k in range(4):
            a, b = q[k], q[(k + 1) % 4]
            d = (b - a) / np.linalg.norm(b - a)
            n = np.array([d[1], -d[0]])
            if np.dot(n, (a + b) / 2 - c) < 0:
                n = -n
            lines.append(line_through(a + dk[k] * n, b + dk[k] * n))
        new = []
        for k in range(4):  # corner k is the meet of edge k-1 and edge k
            p = np.cross(lines[(k - 1) % 4], lines[k])
            new.append(p[:2] / p[2])
        out.append(new)
    return np.array(out), delta


def smooth(quads, win):
    if win < 5 or len(quads) < win:
        return quads
    win = win | 1
    return savgol_filter(quads, win, 3, axis=0, mode="interp")


def debug_video(frames, quads, path, fps):
    h, w = frames[0].shape[:2]
    cmd = [
        "ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24",
        "-s", f"{w}x{h}", "-r", str(fps), "-i", "-",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", str(path),
    ]
    pipe = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i, (f, q) in enumerate(zip(frames, quads)):
        im = f.copy()
        pts = np.rint(q * 4).astype(np.int32)
        cv.polylines(im, [pts], True, (0, 255, 0), 1, cv.LINE_AA, shift=2)
        for k, (c, col) in enumerate(zip(pts, [(0, 0, 255), (0, 255, 255), (255, 0, 0), (255, 0, 255)])):
            cv.circle(im, tuple(c), 4 * 4, col, 1, cv.LINE_AA, shift=2)
        cv.putText(im, f"{i}", (10, 30), cv.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2, cv.LINE_AA)
        pipe.stdin.write(im.tobytes())
    pipe.stdin.close()
    if pipe.wait():
        sys.exit("ffmpeg failed writing debug video")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--video", required=True)
    ap.add_argument("--quad", required=True, help="JSON [[x,y]x4] TL,TR,BR,BL on the anchor frame")
    ap.add_argument("--frame0", type=int, default=0, help="frame the quad is given on")
    ap.add_argument("--out", required=True)
    ap.add_argument("--debug", help="write an mp4 with the tracked quad drawn")
    ap.add_argument("--grow", type=int, default=6, help="px to grow (neg: shrink) the feature mask")
    ap.add_argument("--smooth", type=int, default=9, help="Savitzky-Golay window, 0 to disable")
    ap.add_argument(
        "--snap",
        default="",
        help="edges to snap to the image edge they sit on in the anchor frame, any of t,r,b,l "
        "(e.g. 'lrb'); for low-texture faces whose silhouette or folds are reliable",
    )
    ap.add_argument("--snap-win", type=float, default=6.0, help="px searched each side of an edge")
    args = ap.parse_args()

    quad0 = np.array(json.loads(args.quad), np.float64)
    if quad0.shape != (4, 2):
        sys.exit("--quad needs four [x, y] corners")
    cv.setNumThreads(4)
    frames, fps = read_frames(args.video)
    if not 0 <= args.frame0 < len(frames):
        sys.exit(f"--frame0 out of range (clip has {len(frames)} frames)")
    quads, stats = track(frames, quad0, args.frame0, args.grow)
    quads = smooth(quads, args.smooth)
    if args.snap:
        quads, delta = snap_edges(frames, quads, args.frame0, args.snap.lower(), args.snap_win, 15)
        print(
            "snap: max |edge shift| px (t,r,b,l) " + " ".join(f"{v:.2f}" for v in np.abs(delta).max(0)),
            file=sys.stderr,
        )
    quads[args.frame0] = quad0 if args.smooth < 5 else quads[args.frame0]
    with open(args.out, "w") as fh:
        json.dump(np.round(quads, 5).tolist(), fh)
    if os.environ.get("QT_STATS"):
        print({t: stats[t] for t in sorted(stats)}, file=sys.stderr)
    flow = [v[0] for v in stats.values()]
    na = [v[1] for v in stats.values()]
    via_kf = [t for t, v in stats.items() if v[2].startswith("kf")]
    flow_only = sorted(t for t, v in stats.items() if v[2] == "flow")
    print(
        f"{len(frames)} frames; frame-to-frame inliers min/median {min(flow)}/{int(np.median(flow))}; "
        f"re-anchor inliers min/median {min(na)}/{int(np.median(na))}; "
        f"{len(stats) - len(via_kf) - len(flow_only)} frames registered to the anchor, "
        f"{len(via_kf)} to a later keyframe"
        + (f" (from frame {min(via_kf)})" if via_kf else "")
        + (f"; WARNING flow-only (unregistered) frames: {flow_only}" if flow_only else ""),
        file=sys.stderr,
    )
    if args.debug:
        debug_video(frames, quads, args.debug, fps)


if __name__ == "__main__":
    main()
