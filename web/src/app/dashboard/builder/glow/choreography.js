import { T, V, s, c, pi, tau, clamp } from "./forms.js";

// Two eighth notes per step in the invitation's existing 0.455 s score.
const step = 0.91;
const ease = (q) => {
  q = clamp(q);
  return q * q * q * (10 - 15 * q + 6 * q * q);
};
const windowed = (x, inAt, inBy, outAt, outBy) =>
  ease((x - inAt) / (inBy - inAt)) * (1 - ease((x - outAt) / (outBy - outAt)));
const up = V(0, 1, 0);
// Accelerate through the first step and settle through the last. Integrating
// a smooth velocity ramp keeps the middle of a turn at a steady speed.
function pivot(q) {
  q = clamp(q);
  const ramp = 0.208;
  const d = Math.min(q, 1 - q);
  const u = d / ramp;
  const distance = d < ramp ? ramp * u ** 3 * (1 - 0.5 * u) : d - ramp / 2;
  const sweep = distance / (1 - ramp);
  return q < 0.5 ? sweep : 1 - sweep;
}
export function measure(t, age) {
  const count = t / step,
    phase = (count * pi) / 2;
  // Release the supporting hand first, then raise the linked hands. The turn
  // leads the fabric, which continues past the return to a closed hold.
  const h = age / step;
  const lift = windowed(h, 0.06, 1.31, 3.47, 4.5);
  const open = windowed(h, -0.01, 0.83, 3.7, 4.64);
  const travel = windowed(h, 0.19, 1.38, 3.23, 4.51);
  const turn = pivot((h - 0.96) / 2.73);
  const spin = s(pi * turn),
    trail = s(pi * pivot((h - 1.14) / 2.92));
  const sway = 0.412 * s(phase - 0.11) + 0.055 * s(phase * 2 - 0.41);
  const breath = 0.035 * s(0.63 * t) + 0.03 * s(1.27 * t);
  const close = windowed(count % 16, 1.31, 2.64, 3.61, 5.11) * (1 - open);
  const beat = c(phase * 2 - 0.14);
  const arc = 0.148 * s(phase * 0.5 + 0.33) + 0.046 * s(phase - 0.34);
  return {
    h,
    count,
    phase,
    turn,
    spin,
    trail,
    open,
    travel,
    lift,
    sway,
    breath,
    close,
    beat,
    arc,
  };
}

// Form an orthonormal palm frame from the middle finger and the index-to-little
// finger axis. Map both hands onto one hold.
export function handFrame(direction, indexSide) {
  const y = direction.clone().normalize();
  const z = indexSide.clone().cross(y).normalize();
  const x = y.clone().cross(z);
  return new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(x, y, z),
  );
}
export function clasp(f, score, hold, yaw) {
  const { phase, lift, turn } = score;
  const d = f ? 1 : -1;
  const axis = V(0, 1, 0);
  const forward = V(
    -d * (0.038 - 0.024 * lift),
    1,
    0.157 + 0.05 * s(phase),
  ).normalize();
  const thumb = V(0.04, -0.14, -1);
  // The bride rolls her wrist as the groom guides her under the arch.
  const swivel = f ? -tau * turn : 0;
  forward.applyAxisAngle(axis, swivel);
  thumb.applyAxisAngle(axis, swivel);
  const grip = V(
    (0.143 - 0.054 * lift) * d,
    (f ? 0.09 : -0.12) * (1 - lift),
    -0.102 * d,
  );
  const a = grip
    .addScaledVector(forward, f ? -0.844 : -0.957)
    .applyAxisAngle(up, yaw);
  return {
    wrist: hold.clone().add(a),
    dir: forward.applyAxisAngle(up, yaw),
    index: thumb.applyAxisAngle(up, yaw),
  };
}
export function stepTarget(f, side, j, scale, origin, rootYaw, m) {
  const { count, h, turn, spin, travel } = m;
  const prefix = side > 0 ? "l-" : "r-";
  const foot = j[prefix + "ankle"];
  // Stagger the free foot and the supporting foot. Between steps the contact
  // position stays in world space, including through the couple's sway.
  const cycle = (((count + (f ? 2 : 0) + (side > 0 ? 0 : 2)) % 4) + 4) % 4;
  const u = ease((cycle - 0.14) / 0.79),
    v = ease((cycle - 2.17) / 0.79);
  const spread = u - v;
  const cross = f ? side : -side;
  const stepOut = windowed(
    h,
    side > 0 ? 0.14 : 0.61,
    side > 0 ? 0.95 : 1.4,
    side > 0 ? 3.66 : 3.17,
    side > 0 ? 4.54 : 4.02,
  );
  const rise = 0.105 * (s(pi * u) + s(pi * v)) + 0.145 * s(pi * stepOut);
  const angle = f ? -1.29 : 1.29;
  const loc = V(
    side * ((f ? 0.71 : 0.88) + 0.28 * spread),
    0,
    side * 0.291 + 0.09,
  );
  loc.applyAxisAngle(up, angle).multiplyScalar(scale);
  loc.x += (f ? 1 : -1) * (2.358 + (f ? 0.948 : 0.554) * stepOut);
  loc.z += cross * 0.106;
  let target = loc.sub(origin).applyAxisAngle(up, -rootYaw).divideScalar(scale);
  target.y = foot.y + 0.004 + rise;
  if (f) {
    // A pair of close pivot steps under the skirt.
    const pivot = V(
      side * (0.657 - 0.157 * spin),
      foot.y + 0.093 * (1 + side * s(turn * 4 * pi)),
      side * 0.266,
    );
    target.lerp(pivot, travel);
  }
  return {
    target,
    angle:
      (angle - rootYaw - (f ? tau * turn : 0)) * (f ? 1 - travel : 1) +
      side * 0.057,
    roll: rise * 0.397,
  };
}

// Guests alternate short phrases, with a small reaction delay for each person.
export function guestPhrase(t, k, score) {
  const reaction = 0.052 + 0.314 * (0.5 + 0.5 * s(k * 31.82));
  const beat = t / step - reaction + 0.031 * s(t * 0.71 + 2 * k);
  const phase = (beat * pi) / 2 + k * 2.761;
  const measure = (beat + 32 + 3 * k) % 16;
  const cheers = windowed(score.h - reaction, 0.61, 1.89, 3.66, 5.15);
  const clap = windowed(measure, 0.11, 1.58, 5.82, 7.43);
  const wave = windowed(measure, 7.56, 9.24, 12.74, 14.38);
  const applause = (k % 3 ? clap : clap * 0.62) * (1 - 0.78 * cheers);
  const cheer = Math.max(
    wave * (k % 3 ? 0.58 : 1),
    cheers * (k % 3 === 1 ? 0.64 : 1),
  );
  const bounce = 0.5 + 0.5 * c(beat * tau - 0.12);
  const sway = 0.358 * s(phase) + 0.146 * s(phase * 0.5 + 1.31);
  const glance = 0.22 * s(0.49 * t + k * 4.14) + 0.082 * s(phase * 0.86);
  return { phase, beat, applause, cheer, bounce, sway, glance };
}
export function guestArm(g, k, side, A) {
  const { phase, beat, applause, cheer } = g;
  const active = side === (k % 2 ? 1 : -1);
  const height = active ? cheer : cheer * (k % 3 === 0 ? 0.89 : 0.18);
  const accent = s(phase * 2 + 0.22 * side);
  const wrist = V(
    side * (2.62 + 0.51 * accent),
    A.y - 3.15 + 0.544 * s(phase + side),
    1.733 + 0.571 * c(phase + 0.68 * side),
  );
  wrist.lerp(
    V(
      side * (3.12 + 0.89 * c(phase * 1.6 + side)),
      A.y + 3.48 + 0.74 * accent,
      1.78 + 0.35 * c(phase),
    ),
    height,
  );
  const beatGap = Math.pow(
    0.5 - 0.5 * c(beat * tau * (k % 3 === 0 ? 1 : 2)),
    0.87,
  );
  const clap = V(
    side * (0.158 + 0.87 * beatGap),
    A.y - 0.496 + 0.19 * s(beat * pi) + 0.106 * side,
    2.92 + 0.29 * c(beat * pi),
  );
  wrist.lerp(clap, applause);
  const fingers = V(-side * (0.028 + 0.095 * beatGap), 1, 0.489);
  const thumb = V(0, 0.41, -1);
  return { wrist, fingers, thumb, applause, height };
}
