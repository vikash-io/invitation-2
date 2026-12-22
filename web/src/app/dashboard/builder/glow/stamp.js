// Cast a wax seal from a relief map so the stamped initials follow the couple.
export function stamp(canvas, initials) {
  const size = 420;
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.translate(210, 210);
  g.fillStyle = g.strokeStyle = "white";
  g.textAlign = "center";
  g.font = "500 132px 'Cormorant Garamond Variable', serif";
  g.fillText(initials[0], -48, 32, 94);
  g.fillText(initials[1], 48, 32, 94);
  g.font = "italic 65px 'Cormorant Garamond Variable', serif";
  g.fillText("&", 0, 36, 46);
  for (const r of [138, 145]) {
    g.beginPath();
    g.lineWidth = r === 138 ? 3 : 6;
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  }
  for (const sign of [-1, 1]) {
    g.save();
    g.scale(1, sign);
    for (let i = -10; i <= 10; i++) {
      g.beginPath();
      g.arc(121 * Math.sin(i * 0.102), 121 * Math.cos(i * 0.102), 1.7, 0, 7);
      g.fill();
    }
    g.translate(0, 86);
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.ellipse(0, 10, 3, 10, 0, 0, 7);
      g.fill();
      g.rotate(Math.PI / 4);
    }
    g.restore();
  }
  const relief = g.getImageData(0, 0, size, size);
  const data = relief.data,
    height = new Float32Array(size * size);
  const { sin, cos, hypot, atan2, exp } = Math;
  const hump = (x) => exp(-x * x);
  let seed = 723;
  const grain = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296 - 0.5;
  for (let i = 0; i < height.length; i++) {
    const x = (i % size) - 210,
      y = Math.floor(i / size) - 210;
    const a = atan2(y, x),
      r = hypot(x, y);
    const edge =
      186 +
      5 * sin(3 * a) +
      3 * cos(5 * a) +
      2 * cos(9 * a) +
      2 * sin(13 * a) +
      sin(23 * a);
    const d = edge - r;
    const lip = Math.max(0, Math.min(1, (r - 150) / (edge - 150)));
    const bowl =
      1.3 * sin(x * 0.063) * cos(y * 0.055) + 0.52 * cos(x * 0.17 + y * 0.08);
    height[i] =
      bowl * 0.27 +
      grain() * 0.43 +
      data[4 * i + 3] / 56 +
      14 * hump((lip - 0.54) / 0.34) +
      4 * hump((r - 154) / 3) -
      7 * hump((r - 150) / 3.8) +
      lip * (2 * bowl - 10 * hump(d / 3));
    data[i * 4 + 3] = Math.min(255, Math.max(0, 255 * d));
  }
  // Rounded bevels pick up highlights from the upper left.
  const temp = height.slice();
  for (let pass = 0; pass < 3; pass++) {
    for (let i = size + 1; i < height.length - size - 1; i++)
      temp[i] = (height[i - 1] + height[i] * 2 + height[i + 1]) / 4;
    for (let i = size; i < height.length - size; i++)
      height[i] = (temp[i - size] + temp[i] * 2 + temp[i + size]) / 4;
  }
  for (let i = size; i < height.length - size; i++) {
    if (!data[4 * i + 3]) continue;
    const x = (i % size) - 210,
      y = Math.floor(i / size) - 210;
    const dx = (height[i + 1] - height[i - 1]) * 0.5 + 0.0014 * x;
    const dy = (height[i + size] - height[i - size]) * 0.5 + 0.0014 * y;
    const light = (dx * 0.54 + dy * 0.68 + 0.53) / hypot(dx, dy, 1);
    const shine =
      hump((light - 0.87) / 0.09) + 0.53 * hump((light - 0.65) / 0.06);
    const tone = Math.max(
      0,
      Math.min(
        1,
        light * 0.98 +
          0.08 +
          0.07 * grain() +
          0.08 * cos(0.052 * x + 0.027 * y),
      ),
    );
    data[4 * i] = 99 + 164 * tone + 55 * shine;
    data[4 * i + 1] = 45 + 161 * tone + 70 * shine;
    data[4 * i + 2] = 9 + 79 * tone + 86 * shine;
  }
  g.putImageData(relief, 0, 0);
}
