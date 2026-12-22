type Context = CanvasRenderingContext2D;
const { sin, cos, PI, max, min } = Math;
function ease(t: number, a: number, b: number) {
  const u = min(1, max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

// Local coordinates are hundredths of the groom's height, with the floor at 0.
function walkers(c: Context, step: number) {
  function shade(x: number, radius: number, ...colors: string[]) {
    const g = c.createLinearGradient(x - radius, 0, x + radius, 0);
    colors.forEach((color, i) =>
      g.addColorStop(i / (colors.length - 1), color),
    );
    return g;
  }
  function path(d: string, fill: string | CanvasGradient) {
    c.fillStyle = fill;
    c.fill(new Path2D(d));
  }
  function oval(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string | CanvasGradient,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * PI);
    c.fill();
  }
  const skin = ["#e5b580", "#935532", "#69351e", "#bd794c"];
  const cloth = [
    "#ffdea1",
    "#433535",
    "#1d171a",
    "#110f13",
    "#38282a",
    "#bb8861",
  ];
  const silk = ["#fff9ea", "#c29d81", "#ffefdb", "#e0c6ae", "#fff9ee"];
  const wave = sin(step),
    sway = 1.35 * wave,
    bob = 1.6 * wave * wave;
  const hand = -1 + sway * 0.45;
  const wrist = -45 + bob;
  for (const side of [1, -1]) {
    const bride = side < 0;
    const x = side * 17 + sway;
    c.save();
    c.translate(x, bob);
    if (!bride) {
      for (const leg of [-1, 1]) {
        // Feet plant on alternate half cycles. The raised heel shortens the
        // projected shin while the opposite knee moves away from the viewer.
        const phase = step + (leg * PI) / 2;
        const lift = 8 * max(0, sin(phase)) ** 2;
        const foot = leg * 4.8 - sway * 0.82 + leg * 0.65 * cos(phase);
        const ankle = -3 - lift - bob + cos(phase) * 2.4;
        c.save();
        c.translate(foot, ankle);
        oval(0, 0, 3.25, 3.9, "#100d0d");
        oval(0, 1, 2.8, 2, "#352728");
        path(
          "M-3.6 0 Q0 -1 3.6 0 L3.3 -2 L3.9 -4 L3 -6 L3.9 -18 L3.3 -20 L4 -22 L5 -49 L-5 -49 L-3.8 -24 L-4.3 -21 L-3.6 -20 L-4 -17 L-3 -5 L-3.7 -3 L-3 -2Z",
          shade(0, 5, ...cloth),
        );
        c.restore();
      }
      path(
        "M-13 -80 Q-11 -82 -6 -83 L-4 -85 H4 L6 -83 Q12 -82 13 -80 Q9 -65 10 -61 L11 -45 L1 -44 L0 -49 L-.6 -44 L-11 -45 L-10 -62Z",
        shade(0, 13, ...cloth),
      );
      path(
        "M0 -81 L.45 -49 L0 -52 L-.2 -78 M-10 -61 L-4 -60 L-10 -62 M10 -63 L3 -60 L10 -62",
        "#07030a88",
      );
      path("M-6 -84 L0 -81 L6 -84 L4 -86 L-4 -86Z", "#fff3df");
    } else {
      // Each pleat trails the hip by a different amount at the hem.
      const hem = 2 - bob;
      path(
        `M-9 -59 Q-14 -40 -31 ${hem} Q-9 6 19 ${hem} Q12 -24 8 -59Z`,
        shade(-7, 24, ...silk),
      );
      for (let i = 0; i < 17; i++) {
        const u = i / 16;
        const end = -30 + 46 * u + sin(step - 0.8 + u * 3) * 1.6;
        const start = -9 + 17 * u;
        path(
          `M${start} -57 Q${start * 1.25} -32 ${end} ${hem} l3 0 Q${start * 1.5} -25 ${start} -57`,
          i % 2 ? "#80553a44" : "#fff9e4aa",
        );
      }
      path("M-11 -76 L0 -80 L11 -76 L8 -55 L-9 -55Z", shade(0, 11, ...silk));
      path("M-7 -78 Q0 -60 7 -78 L3 -81 L-3 -81Z", shade(0, 7, ...skin));
    }
    const shoulder = bride ? -75 : -80;
    for (const dir of [-1, 1]) {
      const joined = dir !== side;
      const end = joined ? hand - x : dir * (14 + 1.9 * cos(step));
      const y = joined ? wrist - bob : -44 + 3.3 * cos(step) * dir;
      const start = dir * (bride ? 9 : 10.7);
      c.save();
      c.translate(start, shoulder);
      c.rotate(-Math.atan2(end - start, y - shoulder));
      const len = Math.hypot(end - start, y - shoulder);
      oval(0, len, 2.05, 3.65, shade(0, 2, ...skin));
      path(
        `M-3 0 Q0 -4 3 0 L2.5 15 L1.6 ${len} L-1.6 ${len} L-3 16Z`,
        shade(0, 3, ...skin),
      );
      const cuff = bride ? 7 : len - 2;
      path(
        `M-3.4 1 Q0 -4 3.4 1 Q4 ${cuff * 0.43} 3 ${cuff * 0.57} L3.4 ${cuff * 0.62} L2.3 ${cuff} H-2.4 L-3 ${cuff * 0.65} L-2.8 ${cuff * 0.55}Z`,
        shade(0, 3.3, ...(bride ? silk : cloth)),
      );
      c.restore();
    }
    c.translate(0, bride ? -86 : -92);
    oval(0, 5, 3.6, 4.1, shade(0, 4, ...skin));
    for (const ear of [-1, 1]) oval(ear * 5.65, 0, 0.95, 1.9, "#a26c47");
    oval(
      0,
      -1,
      6,
      6.8,
      shade(0, 6, "#ac7652", "#251814", "#100d0c", "#251919", "#e4b37b"),
    );
    if (!bride) {
      path(
        "M-5 -1 Q-8 -6 -4 -7 Q-3 -10 1 -8 Q6 -9 6 -5 L5 1 L4 5 Q0 4 -4 5Z",
        "#170f10",
      );
      for (let j = -4; j < 5; j++)
        oval(j, -6 + Math.abs(j) * 0.28, 1.7, 1.8, "#231719");
    }
    if (bride) {
      const tail = -58 - sway * 2;
      path(
        `M-4 5 C-16 35 -12 74 ${tail} 90 Q-27 97 12 88 Q-10 46 1 5Z`,
        shade(-24, 32, "#fffaf3ca", "#f3d6b4cc", "#fffefa99", "#fffffbe0"),
      );
      for (let i = 0; i < 13; i++) {
        const end = tail + i * 5;
        path(`M-2 6 Q-14 76 ${end} 90 l2 0 Q-12 73 -2 6`, "#fff8e795");
      }
      oval(-1, 4, 5, 4.7, "#201416");
      for (let i = 0; i < 8; i++)
        oval(-1 + 5 * cos(i * 0.42), 4 - 4 * sin(i * 0.42), 1, 1, "#faead2");
    }
    c.restore();
  }
}

// Perspective projection of the original carved door texture on two hinged
// planes. Each narrow strip has its own depth as the leaves swing inwards.
function gateway(
  c: Context,
  church: HTMLImageElement,
  hall: HTMLImageElement,
  x: number,
  y: number,
  r: number,
  h: number,
  angle: number,
  zoom: number,
) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.moveTo(-r, 0);
  c.lineTo(-r, -h * 0.55);
  c.quadraticCurveTo(-r, -h * 0.82, 0, -h);
  c.quadraticCurveTo(r, -h * 0.82, r, -h * 0.55);
  c.lineTo(r, 0);
  c.closePath();
  c.clip();
  const scale = zoom;
  const w = hall.naturalWidth * scale,
    height = hall.naturalHeight * scale;
  c.drawImage(hall, -w / 2, -h * 0.51 - height / 2, w, height);
  for (const side of [-1, 1]) {
    const project = (u: number) => 1 / (1 + u * sin(angle) * 0.36);
    const edge = (u: number) => side * r * (1 - u * cos(angle)) * project(u);
    for (let i = 0; i < 64; i++) {
      const u = i / 64,
        a = edge(u),
        b = edge(u + 1 / 64);
      const k = project(u);
      c.drawImage(
        church,
        x + side * r * (1 - u) - (side > 0 ? r / 64 : 0),
        y - h,
        r / 64,
        h,
        min(a, b),
        (-h * (1 + k)) / 2,
        Math.abs(b - a) + 0.35,
        h * k,
      );
    }
  }
  c.restore();
}

export function paint(
  c: Context,
  church: HTMLImageElement,
  hall: HTMLImageElement,
  pose: HTMLImageElement,
  t: number,
) {
  const { width: w, height: h } = c.canvas;
  const phone = church.naturalWidth < church.naturalHeight;
  const [x, y, r, dh, feet, size] = phone
    ? [455, 1312, 63, 186, 1428, 320]
    : [836, 758, 63, 176, 841, 202];
  const iw = church.naturalWidth,
    ih = church.naturalHeight;
  const sy = (h * (phone ? 1 : 0.95)) / ih;
  const sx = phone
    ? min(w, h * 0.62) / iw
    : min(max(w, iw * sy), h * 1.82) / iw;
  const cy = y - dh * 0.51;
  const approach = ease(t, 0, 0.83);
  const enter = ease(t, 0.52, 0.95);
  const z = Math.exp(
    1.28 * approach +
      enter * Math.log(max(w / (r * 1.65 * sx), h / (dh * 0.65 * sy)) / 3.6),
  );
  const travel = ease(t, 0.02, 0.87);
  const door = ease(t, 0.39, 0.715);
  const focus = sy * cy + (h * 0.5 - sy * cy) * ease(t, 0, 0.72);
  c.clearRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, focus);
  c.scale(sx * z, sy * z);
  c.translate(-x, -cy);
  c.drawImage(church, 0, 0);
  if (door > 0) {
    // The distant hall moves more slowly than the foreground doorway.
    const close = max((2 * r) / hall.naturalWidth, dh / hall.naturalHeight);
    const far = max(
      w / (sx * z * hall.naturalWidth),
      h / (sy * z * hall.naturalHeight),
    );
    const interior = min(close * (1 + 0.32 * enter), far * (1 + 0.12 * enter));
    gateway(c, church, hall, x, y, r, dh, door * 1.96, interior);
    const light = c.createRadialGradient(x, y - 48, 0, x, y - 48, 142);
    light.addColorStop(0, "#ffedc9");
    light.addColorStop(1, "#ffdf9800");
    c.globalAlpha = 0.42 * door * (1 - ease(t, 0.67, 0.86));
    c.fillStyle = light;
    c.fillRect(x - 142, y - 190, 284, 284);
    c.globalAlpha = 1;
  }
  const height = size + ((phone ? 73 : 63) - size) * (1 - (1 - travel) ** 2);
  const floor = feet - (feet - y - 22) * travel - 38 * ease(t, 0.51, 0.8);
  c.translate(x, floor);
  const s = height / 100;
  c.scale((s * sy) / sx, s);
  const phase = PI * (0.17 + 7.8 * (t < 0.86 ? t / 0.86 : 1));
  const turn = pose.naturalWidth ? ease(t, 0.035, 0.14) : 1;
  if (turn < 1) {
    c.save();
    const width = (100 * pose.naturalWidth) / pose.naturalHeight;
    const left = -width * 0.65;
    const glow = c.createRadialGradient(0, -79, 1, 0, -79, 44);
    glow.addColorStop(0, "#ffdea3ac");
    glow.addColorStop(1, "#ffc27a00");
    c.globalAlpha = 1 - turn;
    c.fillStyle = glow;
    c.fillRect(-44, -123, 88, 88);
    c.fillStyle = "#200b0a7a";
    c.beginPath();
    c.ellipse(-8, 0, 28, 2.2, 0, 0, 2 * PI);
    c.fill();
    c.drawImage(pose, left, -99, width, 100);
    c.scale(1, -0.72);
    c.globalAlpha *= 0.21;
    c.drawImage(pose, left, -99, width, 100);
    c.restore();
  }
  c.globalAlpha = turn * (1 - ease(t, 0.62, 0.765));
  c.save();
  c.globalAlpha *= 0.19 * (1 - ease(t, 0.38, 0.62));
  c.scale(1, -0.82);
  walkers(c, phase);
  c.restore();
  c.fillStyle = "#1b0c0988";
  c.beginPath();
  c.ellipse(-4, 0, 38, 3, 0, 0, PI * 2);
  c.fill();
  walkers(c, phase);
  c.restore();
}
