const test = require("node:test");
const assert = require("node:assert/strict");
const { annotateScreenshot, drawGrid } = require("../app/controls/grid");

const raw = "data:image/jpeg;base64,cmF3";

test("drawGrid adds 0-1000 lines without changing pixels between them", () => {
  const width = 400,
    height = 200;
  const pixels = Buffer.alloc(width * height * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 120;
    pixels[i + 3] = 255;
  }
  assert.equal(drawGrid(pixels, width, height), pixels);
  const pixel = (x, y) => [
    ...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 4),
  ];
  // Lines fall at x=120, y=100 (rounded from 0-1000).
  assert.ok(pixel(120, 110).some((value) => value !== 120));
  assert.deepEqual(pixel(125, 110), [120, 120, 120, 255]);
  assert.equal(pixel(120, 110)[3], 255);
});

test("annotateScreenshot re-encodes the grid through the image adapter", () => {
  const width = 100,
    height = 50;
  const pixels = Buffer.alloc(width * height * 4, 120);
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
  const calls = [];
  const image = {
    createFromDataURL(url) {
      assert.equal(url, raw);
      return {
        getSize: () => ({ width, height }),
        toBitmap: () => Buffer.from(pixels),
      };
    },
    createFromBitmap(buf, options) {
      calls.push({ buf, options });
      return {
        toJPEG(quality) {
          calls.push({ quality });
          return Buffer.from("gridded");
        },
      };
    },
  };
  const result = annotateScreenshot(raw, image, 82);
  assert.equal(
    result,
    "data:image/jpeg;base64," + Buffer.from("gridded").toString("base64"),
  );
  assert.deepEqual(calls[0].options, { width, height, scaleFactor: 1 });
  assert.equal(calls[0].buf.length, pixels.length);
  assert.notDeepEqual(calls[0].buf, pixels);
  assert.equal(calls[1].quality, 82);
  const broken = {
    createFromDataURL() {
      throw Error("bad image");
    },
  };
  assert.equal(annotateScreenshot(raw, broken), raw);
});
