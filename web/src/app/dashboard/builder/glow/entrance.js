import { stamp } from "./stamp.js";
// The engraving is drawn once and mirrored onto the two bottom corners.
function decorate(dialog) {
  const corner = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  corner.setAttribute("viewBox", "0 0 600 368");
  const flower = (
    x,
    y,
    r,
    n,
  ) => `<g transform="translate(${x} ${y}) scale(${r})">
  ${Array.from({ length: n }, (_, i) => `<path transform="rotate(${(360 * i) / n})" d="M0 -4 Q-13 -17 -3 -28 Q0 -31 3 -28 Q13 -17 0 -4 M0 -7 L0 -23"/>`).join("")}
  <circle r="4" fill="#eabe79"/></g>`;
  const sprig = (
    x,
    y,
    rot,
    scale,
  ) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
    <path d="M0 0 Q8 -54 0 -114"/>
    ${Array.from(
      { length: 6 },
      (
        _,
        i,
      ) => `<g transform="translate(${3 * Math.sin(i * 0.58)} ${-i * 14 - 6}) scale(${i % 2 ? -1 : 1} 1)">
      <path d="M0 0 Q10 -28 30 -27 Q22 -7 0 0 M0 0 L23 -22" /></g>`,
    ).join("")}
    <path d="M1 -94 Q-11 -108 -2 -126 Q9 -110 1 -94Z"/></g>`;
  corner.innerHTML = `<g stroke="url(#foil)" stroke-width="1">
   <g id="cornerPrint">${sprig(38, 322, 82, 0.96)}${sprig(34, 322, 15, 0.8)}
   ${sprig(62, 316, 47, 0.68)}${flower(41, 325, 1.1, 12)}${flower(98, 272, 0.72, 10)}
   ${flower(40, 207, 0.36, 8)}${flower(179, 328, 0.33, 8)}
   <path d="M204 342H290L300 337L310 342H396M27 178V134"/><circle cx="300" cy="342" r="2"/>
   </g><use href="#cornerPrint" transform="translate(600 0) scale(-1 1)"/></g>`;
  corner.classList.add("engraving");
  dialog.querySelector(".envelope").append(corner);
  const leaf = corner.cloneNode(false);
  leaf.setAttribute("viewBox", "0 0 500 600");
  leaf.innerHTML = Array.from(
    { length: 17 },
    (_, i) =>
      `<path transform="rotate(${-95 + i * 6.5} 0 0)" d="M0 0 Q${12 + i} 195 -70 ${580 - i * 6} Q6 230 0 0"/>`,
  ).join("");
  dialog.querySelector(".shade").append(leaf, leaf.cloneNode(true));
  const petals = [
    [13, 16, 27, -45],
    [16, 20, 15, 17],
    [24, 81, 27, 135],
    [21, 86, 17, 56],
    [73, 12, 24, 102],
    [84, 61, 28, -15],
    [87, 57, 17, 75],
    [79, 86, 33, -110],
    [29, 8, 14, 25],
    [8, 59, 28, 15],
    [65, 94, 14, 37],
  ];
  for (const [x, y, size, a] of petals) {
    const petal = document.createElement("span");
    petal.style.cssText = `left:${x}%;top:${y}%;width:min(${size}px,${size / 6}vw);transform:rotate(${a}deg)`;
    dialog.querySelector(".sprinkles").append(petal);
  }
  const tile = document.createElement("canvas");
  tile.width = tile.height = 180;
  const g = tile.getContext("2d"),
    grain = g.createImageData(180, 180);
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = Math.random() * 255;
    grain.data.set([v, v, v, 255], i);
  }
  g.putImageData(grain, 0, 0);
  dialog.style.setProperty("--grain", "url(" + tile.toDataURL() + ")");
}

export function entrance(arrival, autoOpen, initials) {
  if (!arrival.querySelector(".engraving")) decorate(arrival);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const animations = [];
  let auto;
  const packet = arrival.querySelector(".packet");
  const seal = arrival.querySelector(".seal");

  function finish() {
    clearTimeout(auto);
    for (const a of animations.splice(0)) a.cancel();
    arrival.close();
  }

  function play() {
    clearTimeout(auto);
    if (reduce.matches || !packet.animate) return finish();
    if (animations.length) return;
    const animate = (
      selector,
      frames,
      duration,
      delay = 0,
      easing = "cubic-bezier(.44,.03,.22,1)",
    ) => {
      const a = arrival
        .querySelector(selector)
        .animate(frames, { duration, delay, easing, fill: "forwards" });
      animations.push(a);
      return a;
    };
    for (const id of [".salutation", ".prompt"])
      animate(id, [{ opacity: 1 }, { opacity: 0 }], 380);
    animate(
      ".seal",
      [
        { transform: "scale(1)" },
        { transform: "scale(1.18) rotate(-9deg)", opacity: 1, offset: 0.4 },
        {
          transform: "scale(1.3) translate(13%,42%) rotate(14deg)",
          opacity: 0,
        },
      ],
      625,
    );
    animate(
      ".packet",
      [
        { transform: "translateY(3svh)" },
        { transform: "translateY(12svh) scale(.91)", offset: 0.32 },
        { transform: "translateY(36svh) scale(.96)", offset: 0.64 },
        { transform: "translateY(123svh) scale(1)" },
      ],
      3000,
      200,
      "linear",
    );
    animate(".crease", [{ opacity: 0.48 }, { opacity: 0 }], 340, 375);
    animate(
      ".hinge",
      [{ transform: "rotateX(0deg)" }, { transform: "rotateX(179.5deg)" }],
      975,
      375,
      "ease-in-out",
    );
    animate(".hinge", [{ zIndex: 3 }, { zIndex: 0 }], 1, 863);
    animate(".note", [{ opacity: 0 }, { opacity: 1 }], 1, 350);
    animate(
      ".note",
      [
        { transform: "translateY(0)" },
        { transform: "translateY(-36svh)", offset: 0.47 },
        { transform: "translateY(-123svh)" },
      ],
      2040,
      1160,
      "linear",
    );

    animate(
      ".note",
      [{ scale: 1 }, { scale: 1.13, offset: 0.55 }, { scale: 2.35 }],
      1540,
      2620,
    );
    animate(".packet", [{ opacity: 1 }, { opacity: 0 }], 520, 3530);
    const end = arrival.animate([{ opacity: 1 }, { opacity: 0 }], {
      delay: 3550,
      duration: 720,
      easing: "ease-in-out",
      fill: "forwards",
    });
    animations.push(end);
    end.onfinish = finish;
  }

  function present() {
    if (arrival.open) return;
    arrival.classList.remove("keyed");
    arrival.onkeydown = () => arrival.classList.add("keyed");
    arrival.showModal();
    const redraw = () => {
      if (arrival.open) stamp(seal.querySelector("canvas"), initials);
    };
    redraw();
    document.fonts.ready.then(redraw);
    if (!reduce.matches) auto = setTimeout(play, 2450);
  }

  const abort = new AbortController();
  const options = { signal: abort.signal };
  arrival.querySelector(".envelope").addEventListener("click", play, options);
  arrival.querySelector(".bypass").addEventListener("click", finish, options);
  arrival.addEventListener(
    "cancel",
    (event) => {
      event.preventDefault();
      finish();
    },
    options,
  );
  reduce.addEventListener(
    "change",
    () => {
      if (arrival.open && reduce.matches) finish();
    },
    options,
  );
  window.addEventListener(
    "hashchange",
    () => {
      if (arrival.open) finish();
    },
    options,
  );
  if (autoOpen && !location.hash && !reduce.matches) present();
  return {
    present,
    dispose() {
      abort.abort();
      finish();
    },
  };
}
