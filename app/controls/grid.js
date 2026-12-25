// Draw a 0-1000 coordinate grid with edge labels on screenshots sent to a
// model, so it can read positions instead of estimating them from pixels.
const glyphs = {
  0: ["111", "101", "101", "101", "111"],
  1: ["010", "110", "010", "010", "111"],
  2: ["111", "001", "111", "100", "111"],
  3: ["111", "001", "111", "001", "111"],
  4: ["101", "101", "111", "001", "001"],
  5: ["111", "100", "111", "001", "111"],
  6: ["111", "100", "111", "101", "111"],
  7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"],
  9: ["111", "101", "111", "001", "111"],
};

function drawGrid(buf, width, height) {
  const stride = width * 4;
  const setPixel = (x, y, value, alpha) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * stride + x * 4;
    buf[i] = Math.round(buf[i] * (1 - alpha) + value * alpha);
    buf[i + 1] = Math.round(buf[i + 1] * (1 - alpha) + value * alpha);
    buf[i + 2] = Math.round(buf[i + 2] * (1 - alpha) + value * alpha);
    buf[i + 3] = 255;
  };
  for (let v = 100; v < 1000; v += 100) {
    const gx = Math.round((v * width) / 1000);
    const gy = Math.round((v * height) / 1000);
    for (let y = 0; y < height; y++) {
      setPixel(gx, y, 0, 0.32);
      if (gx + 1 < width) setPixel(gx + 1, y, 255, 0.24);
    }
    for (let x = 0; x < width; x++) {
      setPixel(x, gy, 0, 0.32);
      if (gy + 1 < height) setPixel(x, gy + 1, 255, 0.24);
    }
  }
  if (width < 320 || height < 180) return buf;
  const scale = width >= 1000 ? 3 : width >= 480 ? 2 : 1;
  const label = (text, anchorX, anchorY, align) => {
    const w = (text.length * 4 - 1) * scale;
    const h = 5 * scale;
    let left =
      align === "center"
        ? Math.round(anchorX - w / 2)
        : align === "right"
          ? anchorX - w
          : anchorX;
    left = Math.max(1, Math.min(width - w - 1, left));
    const top = Math.max(1, Math.min(height - h - 1, Math.round(anchorY)));
    const pad = Math.max(1, scale - 1);
    for (let y = top - pad; y < top + h + pad; y++)
      for (let x = left - pad; x < left + w + pad; x++) setPixel(x, y, 0, 0.62);
    for (let n = 0; n < text.length; n++) {
      const rows = glyphs[text[n]] || glyphs[0];
      for (let gy = 0; gy < 5; gy++)
        for (let gx = 0; gx < 3; gx++) {
          if (rows[gy][gx] !== "1") continue;
          for (let sy = 0; sy < scale; sy++)
            for (let sx = 0; sx < scale; sx++)
              setPixel(
                left + (n * 4 + gx) * scale + sx,
                top + gy * scale + sy,
                255,
                0.95,
              );
        }
    }
  };
  for (let v = 0; v <= 1000; v += 100) {
    const x = (v * width) / 1000;
    label(String(v), x, 1, v === 0 ? "left" : v === 1000 ? "right" : "center");
  }
  for (let v = 100; v <= 900; v += 100) {
    const y = (v * height) / 1000;
    label(String(v), 1, y - (5 * scale) / 2, "left");
  }
  return buf;
}

function annotateScreenshot(url, image, quality = 82) {
  try {
    const img = image.createFromDataURL(url);
    const { width, height } = img.getSize();
    if (!width || !height) return url;
    const buf = img.toBitmap();
    if (buf.length < width * height * 4) return url;
    drawGrid(buf, width, height);
    const out = image.createFromBitmap(buf, {
      width,
      height,
      scaleFactor: 1,
    });
    return "data:image/jpeg;base64," + out.toJPEG(quality).toString("base64");
  } catch {
    return url;
  }
}

module.exports = { drawGrid, annotateScreenshot };
