import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.File;
import java.util.ArrayDeque;

/**
 * Cuts the hand out of each photo, aligns every pose to the reference (open hand),
 * crops all of them to the same box, and writes RGBA PNGs plus a preview sheet.
 * Usage: java tools/HandMask.java <outDir> <refIndex> <in1> <in2> ...
 */
public class HandMask {
    static final int W = 750, H = 1000;   // half of the 1500x2000 originals
    static float S_MIN = 0.38f, V_MIN = 0.42f;

    public static void main(String[] a) throws Exception {
        File out = new File(a[0]);
        out.mkdirs();
        int ref = Integer.parseInt(a[1]);
        int n = a.length - 2;
        BufferedImage[] img = new BufferedImage[n];
        boolean[][] mask = new boolean[n][];
        for (int i = 0; i < n; i++) {
            img[i] = scale(ImageIO.read(new File(a[i + 2])));
            mask[i] = segment(img[i]);
        }

        // align each pose to the reference using the palm + wrist (lower part), where poses agree
        int[] dx = new int[n], dy = new int[n];
        for (int i = 0; i < n; i++) {
            if (i == ref) continue;
            int[] best = align(mask[ref], mask[i]);
            dx[i] = best[0];
            dy[i] = best[1];
            System.out.println("pose " + (i + 1) + " shift " + dx[i] + "," + dy[i]);
        }

        // shift into the common frame, then find the union bounding box
        int[][] alpha = new int[n][], fing = new int[n][];
        BufferedImage[] shifted = new BufferedImage[n];
        int x0 = W, y0 = H, x1 = 0, y1 = 0;
        for (int i = 0; i < n; i++) {
            shifted[i] = new BufferedImage(W, H, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = shifted[i].createGraphics();
            g.drawImage(img[i], dx[i], dy[i], null);
            g.dispose();
            boolean[] m = new boolean[W * H];
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
                int sx = x - dx[i], sy = y - dy[i];
                if (sx >= 0 && sy >= 0 && sx < W && sy < H && mask[i][sy * W + sx]) {
                    m[y * W + x] = true;
                    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
                }
            }
            alpha[i] = feather(m);
            fing[i] = fingers(m, alpha[i]);
        }
        x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(W - 1, x1 + 4); y1 = Math.min(H - 1, y1 + 4);
        int cw = x1 - x0 + 1, ch = y1 - y0 + 1;
        System.out.println("crop " + x0 + "," + y0 + " " + cw + "x" + ch);

        BufferedImage sheet = new BufferedImage(cw * n / 2, ch / 2, BufferedImage.TYPE_INT_RGB);
        Graphics2D sg = sheet.createGraphics();
        for (int i = 0; i < n; i++) {
            BufferedImage o = new BufferedImage(cw, ch, BufferedImage.TYPE_INT_ARGB);
            BufferedImage colour = new BufferedImage(cw, ch, BufferedImage.TYPE_INT_RGB);
            BufferedImage maskImg = new BufferedImage(cw, ch, BufferedImage.TYPE_INT_ARGB);
            BufferedImage fingImg = new BufferedImage(cw, ch, BufferedImage.TYPE_INT_ARGB);
            for (int y = 0; y < ch; y++) for (int x = 0; x < cw; x++) {
                int p = (y + y0) * W + (x + x0);
                int rgb = shifted[i].getRGB(x + x0, y + y0) & 0xFFFFFF;
                o.setRGB(x, y, (alpha[i][p] << 24) | rgb);
                colour.setRGB(x, y, rgb);
                maskImg.setRGB(x, y, alpha[i][p] << 24);   // black, alpha = hand
                fingImg.setRGB(x, y, fing[i][p] << 24);
            }
            // small files for the web: a JPEG for colour + a PNG alpha mask (CSS mask-image)
            writeJpeg(colour, new File(out, "hand-" + (i + 1) + ".jpg"), 0.82f);
            ImageIO.write(maskImg, "png", new File(out, "hand-" + (i + 1) + "-mask.png"));
            ImageIO.write(fingImg, "png", new File(out, "hand-" + (i + 1) + "-fingers.png"));
            // preview on magenta so mask mistakes stand out
            BufferedImage pv = new BufferedImage(cw, ch, BufferedImage.TYPE_INT_RGB);
            Graphics2D pg = pv.createGraphics();
            pg.setColor(new Color(255, 0, 255));
            pg.fillRect(0, 0, cw, ch);
            pg.drawImage(o, 0, 0, null);
            pg.dispose();
            sg.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            sg.drawImage(pv, i * cw / 2, 0, cw / 2, ch / 2, null);
        }
        sg.dispose();
        ImageIO.write(sheet, "jpg", new File(out, "preview.jpg"));

        // alignment check: reference outline in red, each pose in green (yellow = overlap)
        BufferedImage ov = new BufferedImage(cw * n / 2, ch / 2, BufferedImage.TYPE_INT_RGB);
        for (int i = 0; i < n; i++) for (int y = 0; y < ch / 2; y++) for (int x = 0; x < cw / 2; x++) {
            int p = (y * 2 + y0) * W + (x * 2 + x0);
            int rr = alpha[ref][p] > 128 ? 255 : 0, gg = alpha[i][p] > 128 ? 255 : 0;
            ov.setRGB(i * cw / 2 + x, y, (rr << 16) | (gg << 8));
        }
        ImageIO.write(ov, "png", new File(out, "overlay.png"));
    }

    static void writeJpeg(BufferedImage im, File f, float quality) throws Exception {
        javax.imageio.ImageWriter w = ImageIO.getImageWritersByFormatName("jpg").next();
        javax.imageio.ImageWriteParam p = w.getDefaultWriteParam();
        p.setCompressionMode(javax.imageio.ImageWriteParam.MODE_EXPLICIT);
        p.setCompressionQuality(quality);
        try (javax.imageio.stream.ImageOutputStream os = ImageIO.createImageOutputStream(f)) {
            f.delete();
            w.setOutput(os);
            w.write(null, new javax.imageio.IIOImage(im, null, null), p);
        }
        w.dispose();
    }

    static BufferedImage scale(BufferedImage src) {
        BufferedImage d = new BufferedImage(W, H, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = d.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.drawImage(src, 0, 0, W, H, null);
        g.dispose();
        return d;
    }

    static boolean[] segment(BufferedImage im) {
        boolean[] m = new boolean[W * H];
        float[] hsv = new float[3];
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
            int c = im.getRGB(x, y);
            Color.RGBtoHSB((c >> 16) & 255, (c >> 8) & 255, c & 255, hsv);
            float h = hsv[0] * 360;
            boolean warm = h <= 45 || h >= 340;
            boolean skin = hsv[1] >= S_MIN && hsv[2] >= V_MIN;
            boolean highlight = hsv[1] >= 0.12f && hsv[2] >= 0.86f;   // shiny fingertips
            m[y * W + x] = warm && (skin || highlight);
        }
        m = erode(dilate(m, 5), 5);   // close nicks in fingertips, creases, highlights
        m = largest(m);
        m = growIntoShadow(im, m, 40);
        m = erode(dilate(m, 3), 3);
        m = fillHoles(m);
        fillForearm(m, (int) (H * 0.55), 150);
        m = dilate(erode(m, 4), 4);   // open: drop stray slivers on the edge
        m = largest(m);
        return m;
    }

    // Skin in deep shadow (the right side of the hand) is dark but still strongly
    // saturated, unlike the dull wall behind it. Grow the mask into such pixels,
    // at most `maxDist` px away from the confidently detected hand.
    static boolean[] growIntoShadow(BufferedImage im, boolean[] m, int maxDist) {
        boolean[] o = m.clone();
        int[] dist = new int[W * H];
        java.util.Arrays.fill(dist, -1);
        ArrayDeque<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < m.length; i++) if (m[i]) { dist[i] = 0; q.add(i); }
        float[] hsv = new float[3];
        while (!q.isEmpty()) {
            int p = q.poll();
            if (dist[p] >= maxDist) continue;
            int x = p % W, y = p / W;
            int[] nb = {x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1};
            for (int k : nb) {
                if (k < 0 || dist[k] >= 0) continue;
                if (k % W < W * 0.55f || k / W < H * 0.35f) continue;   // only the shaded right side
                int c = im.getRGB(k % W, k / W);
                Color.RGBtoHSB((c >> 16) & 255, (c >> 8) & 255, c & 255, hsv);
                float h = hsv[0] * 360;
                boolean shadowSkin = (h <= 40 || h >= 345) && hsv[1] >= 0.65f && hsv[2] >= 0.14f;
                if (!shadowSkin) continue;
                dist[k] = dist[p] + 1;
                o[k] = true;
                q.add(k);
            }
        }
        return o;
    }

    // Fingers only (hand minus palm/wrist), faded in from the knuckles. Used for a copy of
    // the hand drawn in front of the sphere, so the fingers wrap over it.
    static int[] fingers(boolean[] m, int[] handAlpha) {
        boolean[] palm = dilate(erode(m, 34), 34);   // too thick to be a finger
        int[] dist = new int[W * H];
        java.util.Arrays.fill(dist, -1);
        ArrayDeque<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < palm.length; i++) if (palm[i]) { dist[i] = 0; q.add(i); }
        while (!q.isEmpty()) {
            int p = q.poll();
            if (dist[p] >= 60) continue;
            int x = p % W, y = p / W;
            int[] nb = {x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1};
            for (int k : nb) if (k >= 0 && dist[k] < 0) { dist[k] = dist[p] + 1; q.add(k); }
        }
        int[] o = new int[W * H];
        for (int i = 0; i < o.length; i++) {
            int d = dist[i] < 0 ? 60 : dist[i];
            float t = Math.min(1f, Math.max(0f, (d - 8) / 30f));  // fade in over the knuckle
            o[i] = Math.round(handAlpha[i] * t * t * (3 - 2 * t));
        }
        return o;
    }

    // The shadowed side of the wrist/forearm is too dark to detect, which leaves a dent
    // in the outline. Close dents in the left/right edge (shorter than `span` rows).
    static void fillForearm(boolean[] m, int yStart, int span) {
        int[] L = new int[H], R = new int[H];
        for (int y = 0; y < H; y++) {
            L[y] = -1; R[y] = -1;
            for (int x = 0; x < W; x++) if (m[y * W + x]) { if (L[y] < 0) L[y] = x; R[y] = x; }
        }
        for (int y = yStart; y < H; y++) {
            if (L[y] < 0) continue;
            int maxUp = R[y], maxDown = R[y], minUp = L[y], minDown = L[y];
            for (int k = 1; k <= span; k++) {
                int u = y - k, d = y + k;
                if (u >= yStart && R[u] >= 0) { maxUp = Math.max(maxUp, R[u]); minUp = Math.min(minUp, L[u]); }
                if (d < H && R[d] >= 0) { maxDown = Math.max(maxDown, R[d]); minDown = Math.min(minDown, L[d]); }
            }
            int r = Math.max(R[y], Math.min(maxUp, maxDown));
            int l = Math.min(L[y], Math.max(minUp, minDown));
            for (int x = l; x <= r; x++) m[y * W + x] = true;
        }
    }

    static boolean[] dilate(boolean[] m, int r) {
        boolean[] t = new boolean[W * H], o = new boolean[W * H];
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
            boolean v = false;
            for (int k = -r; k <= r && !v; k++) { int xx = x + k; if (xx >= 0 && xx < W && m[y * W + xx]) v = true; }
            t[y * W + x] = v;
        }
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
            boolean v = false;
            for (int k = -r; k <= r && !v; k++) { int yy = y + k; if (yy >= 0 && yy < H && t[yy * W + x]) v = true; }
            o[y * W + x] = v;
        }
        return o;
    }

    static boolean[] erode(boolean[] m, int r) {
        boolean[] inv = new boolean[W * H];
        for (int i = 0; i < inv.length; i++) inv[i] = !m[i];
        boolean[] d = dilate(inv, r);
        for (int i = 0; i < d.length; i++) d[i] = !d[i];
        return d;
    }

    static boolean[] largest(boolean[] m) {
        int[] lab = new int[W * H];
        int best = 0, bestSize = 0, cur = 0;
        ArrayDeque<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < m.length; i++) {
            if (!m[i] || lab[i] != 0) continue;
            cur++;
            int size = 0;
            lab[i] = cur;
            q.add(i);
            while (!q.isEmpty()) {
                int p = q.poll();
                size++;
                int x = p % W, y = p / W;
                int[] nb = {x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1};
                for (int k : nb) if (k >= 0 && m[k] && lab[k] == 0) { lab[k] = cur; q.add(k); }
            }
            if (size > bestSize) { bestSize = size; best = cur; }
        }
        boolean[] o = new boolean[W * H];
        for (int i = 0; i < o.length; i++) o[i] = lab[i] == best;
        return o;
    }

    static boolean[] fillHoles(boolean[] m) {
        boolean[] outside = new boolean[W * H];
        ArrayDeque<Integer> q = new ArrayDeque<>();
        for (int x = 0; x < W; x++) { seed(m, outside, q, x); seed(m, outside, q, (H - 1) * W + x); }
        for (int y = 0; y < H; y++) { seed(m, outside, q, y * W); seed(m, outside, q, y * W + W - 1); }
        while (!q.isEmpty()) {
            int p = q.poll();
            int x = p % W, y = p / W;
            if (x > 0) seed(m, outside, q, p - 1);
            if (x < W - 1) seed(m, outside, q, p + 1);
            if (y > 0) seed(m, outside, q, p - W);
            if (y < H - 1) seed(m, outside, q, p + W);
        }
        boolean[] o = new boolean[W * H];
        for (int i = 0; i < o.length; i++) o[i] = !outside[i];
        return o;
    }

    static void seed(boolean[] m, boolean[] outside, ArrayDeque<Integer> q, int p) {
        if (!m[p] && !outside[p]) { outside[p] = true; q.add(p); }
    }

    static int[] align(boolean[] ref, boolean[] mov) {
        int bestScore = Integer.MIN_VALUE, bx = 0, by = 0;
        // the palm and wrist (not the forearm, whose angle changes between photos)
        int yStart = (int) (H * ALIGN_FROM), yEnd = (int) (H * ALIGN_TO);
        for (int dy = -90; dy <= 90; dy += 2) for (int dx = -90; dx <= 90; dx += 2) {
            int score = score(ref, mov, dx, dy, yStart, yEnd, 3);
            if (score > bestScore) { bestScore = score; bx = dx; by = dy; }
        }
        int cx = bx, cy = by;
        for (int dy = cy - 2; dy <= cy + 2; dy++) for (int dx = cx - 2; dx <= cx + 2; dx++) {
            int score = score(ref, mov, dx, dy, yStart, yEnd, 1);
            if (score > bestScore) { bestScore = score; bx = dx; by = dy; }
        }
        return new int[]{bx, by};
    }

    static float ALIGN_FROM = 0.38f, ALIGN_TO = 0.7f;

    // agreement minus disagreement between ref and shifted mov, over a band of rows
    static int score(boolean[] ref, boolean[] mov, int dx, int dy, int yStart, int yEnd, int step) {
        int s = 0;
        for (int y = yStart; y < yEnd; y += step) for (int x = 0; x < W; x += step) {
            int sx = x - dx, sy = y - dy;
            boolean b = sx >= 0 && sy >= 0 && sx < W && sy < H && mov[sy * W + sx];
            boolean r = ref[y * W + x];
            if (r && b) s++;
            else if (r != b) s--;
        }
        return s;
    }

    static int[] feather(boolean[] m) {
        float[] a = new float[W * H];
        for (int i = 0; i < a.length; i++) a[i] = m[i] ? 1f : 0f;
        for (int pass = 0; pass < 2; pass++) a = blur(a);
        int[] o = new int[W * H];
        for (int i = 0; i < o.length; i++) {
            float v = Math.min(1f, Math.max(0f, (a[i] - 0.15f) / 0.7f));
            // fade the forearm out toward the bottom so it melts into the dark stage
            float t = Math.min(1f, Math.max(0f, ((i / W) - H * 0.7f) / (H * 0.28f)));
            v *= 1f - t * t * (3 - 2 * t);
            // ...and toward the right edge, where the photo cuts the arm off
            if (i / W > H * 0.5f) {
                float e = Math.min(1f, Math.max(0f, ((i % W) - W * 0.9f) / (W * 0.1f)));
                v *= 1f - e * e * (3 - 2 * e);
            }
            o[i] = Math.round(v * 255);
        }
        return o;
    }

    static float[] blur(float[] a) {
        float[] o = new float[W * H];
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
            float s = 0; int c = 0;
            for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
                int xx = x + i, yy = y + j;
                if (xx >= 0 && yy >= 0 && xx < W && yy < H) { s += a[yy * W + xx]; c++; }
            }
            o[y * W + x] = s / c;
        }
        return o;
    }
}
