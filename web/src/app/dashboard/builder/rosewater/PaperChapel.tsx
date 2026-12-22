import { useWedding } from "./lib/wedding";
import s from "./PaperChapel.module.css";

// The crest and envelope use the same engraved leaf pattern as the book.
function Sprig() {
  return (
    <g fill="currentColor">
      <path d="M0 0 Q22 6 45 -22" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 0Q2-4 4-12Q13-7 8 0 M16-3Q11-11 17-19Q21-11 16-3 M25-7Q20-16 28-24Q30-16 25-7 M35-13Q31-22 38-28Q41-21 35-13 M40-17Q40-28 54-31Q51-20 40-17 M12-1Q18 7 27 4Q22-2 12-1 M25-6Q37-12 43-5Q31 0 25-6 M36-15Q48-20 56-15Q44-10 36-15" />
    </g>
  );
}

export function Crest() {
  return (
    <div className={s.crest} aria-hidden>
      <svg viewBox="0 0 222 74">
        <g transform="translate(144 52)">
          <Sprig />
        </g>
        <g transform="translate(78 52) scale(-1 1)">
          <Sprig />
        </g>
        <g fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="99" cy="41" r="21" />
          <circle cx="123" cy="41" r="21" />
          <path d="M87 12l5-7h14l5 7-12 10z M87 12h24 M96 5l-2 7 5 10 5-10-2-7 M80 42a19 19 0 0 0 18 18 M142 41a19 19 0 0 1-18 19" />
        </g>
        <path
          className={s.glint}
          fill="#fffef1"
          d="M110 0q0 11 12 12-12 1-12 14-1-13-13-14 12-1 13-12"
        />
      </svg>
    </div>
  );
}

export function Foil() {
  return (
    <svg aria-hidden className={s.foil} viewBox="0 0 600 370">
      <g stroke="currentColor" fill="none">
        <rect x="10" y="10" width="580" height="350" rx="3" strokeWidth="1.6" />
        <rect x="16" y="16" width="568" height="338" rx="2" />
        <path d="M10 337Q31 337 33 360M590 337Q569 337 567 360" strokeWidth="2" />
        <path d="M10 344Q24 344 26 360M590 344Q576 344 574 360" />
      </g>
      <g transform="translate(31 340) scale(1.1)">
        <Sprig />
      </g>
      <g transform="translate(569 340) scale(-1.1 1.1)">
        <Sprig />
      </g>
    </svg>
  );
}

const mirror = "translate(800 0) scale(-1 1)";

function Engraving() {
  return (
    <defs>
      <linearGradient id="ej-paper" x2=".95" y2=".22">
        <stop stopColor="#c99d6c" />
        <stop offset=".14" stopColor="#fff4d7" />
        <stop offset=".48" stopColor="#fffced" />
        <stop offset=".86" stopColor="#f5e3c3" />
        <stop offset="1" stopColor="#cfaa80" />
      </linearGradient>
      <linearGradient id="ej-gold" x2=".88" y2=".45">
        <stop stopColor="#a66b2d" />
        <stop offset=".24" stopColor="#f6d695" />
        <stop offset=".46" stopColor="#fff2b6" />
        <stop offset=".66" stopColor="#ae6d26" />
        <stop offset=".85" stopColor="#ffe7aa" />
        <stop offset="1" stopColor="#ad7739" />
      </linearGradient>
      <linearGradient id="ej-roof" x2=".92" y2=".32">
        <stop stopColor="#13273b" />
        <stop offset=".35" stopColor="#30506b" />
        <stop offset=".48" stopColor="#4e7990" />
        <stop offset=".51" stopColor="#223955" />
        <stop offset="1" stopColor="#0a202e" />
      </linearGradient>
      <linearGradient id="ej-page">
        <stop stopColor="#b88956" />
        <stop offset=".045" stopColor="#f2d4a1" />
        <stop offset=".29" stopColor="#fff8e4" />
        <stop offset=".88" stopColor="#ffedcf" />
        <stop offset="1" stopColor="#c89e71" />
      </linearGradient>
      <linearGradient id="ej-night" x2="0" y2="1">
        <stop stopColor="#142838" />
        <stop offset=".45" stopColor="#30546b" />
        <stop offset="1" stopColor="#182e45" />
      </linearGradient>
      <linearGradient id="ej-arch" x2="0" y2="1">
        <stop stopColor="#ee8429" />
        <stop offset=".26" stopColor="#ffdf7c" />
        <stop offset=".59" stopColor="#ffffe4" />
        <stop offset=".83" stopColor="#fff2ae" />
        <stop offset="1" stopColor="#f6ad43" />
      </linearGradient>
      <radialGradient id="ej-beam">
        <stop stopColor="#fff8ab" stopOpacity=".97" />
        <stop offset=".32" stopColor="#ffbc39" stopOpacity=".62" />
        <stop offset="1" stopColor="#ff8c0d" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="ej-warm">
        <stop stopColor="#ffeab9" stopOpacity=".75" />
        <stop offset=".53" stopColor="#efa33b" stopOpacity=".23" />
        <stop offset="1" stopColor="#fbba54" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="ej-rose" x1="0" x2=".7" y2="1">
        <stop stopColor="#fff1d7" />
        <stop offset=".42" stopColor="#f9b497" />
        <stop offset="1" stopColor="#9c453f" />
      </linearGradient>
      <path id="ej-star" d="M0 -15 Q1 -1 11 0 Q1 1 0 15 Q-1 1 -11 0 Q-1 -1 0 -15" fill="#fff4bb" />
      <path id="ej-window" d="M-17 0V-53Q-17-79 0-95Q17-79 17-53V0Z" />
      <g id="ej-lancet">
        <use href="#ej-window" fill="url(#ej-night)" stroke="#b7844f" strokeWidth="7" />
        <use href="#ej-window" className={s.lit} fill="url(#ej-arch)" />
        <path
          d="M0-2V-56M-17-28H17M-17-54H17M-17-51Q-3-75 0-51Q3-75 17-51"
          fill="none"
          stroke="#88582c"
          strokeWidth="2.4"
        />
        <circle cy="-73" r="6" fill="#e4ac66" stroke="#9c6027" strokeWidth="2" />
        <path d="M-23 3H23M-21 9H21" stroke="url(#ej-gold)" strokeWidth="5" />
      </g>
      <g id="ej-spire">
        <path
          fill="url(#ej-paper)"
          stroke="#a66d39"
          strokeWidth="2"
          d="M-44 417V224L0 171L44 224V417Z"
        />
        <path
          fill="url(#ej-roof)"
          stroke="#edbf74"
          strokeWidth="3"
          d="M-48 224L0 81L48 224L0 198Z"
        />
        <path d="M-21 209L0 81L21 209M0 81V62" fill="none" stroke="#ebc780" strokeWidth="2" />
        <circle cy="79" r="6" fill="url(#ej-gold)" />
        <path
          d="M-47 225L0 196L47 225M-46 234L0 206L46 234M-48 306H48M-48 314H48M-48 404H48"
          fill="none"
          stroke="#b2834f"
          strokeWidth="4"
        />
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${side * 36})`}>
            <path
              d="M-5 416V224L0 177L5 224V416"
              fill="url(#ej-paper)"
              stroke="#bd8c53"
              strokeWidth="1.6"
            />
            <circle cy="177" r="3.2" fill="#efd294" />
          </g>
        ))}
        <use href="#ej-lancet" transform="translate(0 293) scale(.9 .73)" />
        <use href="#ej-lancet" transform="translate(0 391) scale(.91 .68)" />
      </g>
      <g id="ej-tree">
        <path
          d="M0 0V-168M0-32L-42-72M0-66L37-108M0-101L-27-136"
          fill="none"
          stroke="#dcb475"
          strokeWidth="5"
        />
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            transform={`translate(0 ${-27 - 14 * i}) scale(${i % 2 ? 1 : -1} 1) rotate(${i * 3})`}
            d="M0 0 Q-43 -4 -45 -54 Q-1 -46 0 0"
            fill={i % 3 === 1 ? "#e4bb76" : "url(#ej-paper)"}
            stroke="#b78d59"
            strokeWidth="1.2"
          />
        ))}
      </g>
      <g id="ej-bloom">
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 137}) scale(${1 - i * 0.068})`}
            d="M-19 4Q-30-19 -5-24Q18-29 23-5Q5-15-19 4"
            fill="url(#ej-rose)"
            stroke="#ffe5c0"
            strokeWidth="1.25"
          />
        ))}
        <circle r="5" fill="#b96b48" />
        <circle cy="-2" r="2" fill="#ffe8a3" />
      </g>
      <g id="ej-flower">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse
            key={angle}
            transform={`rotate(${angle})`}
            cy="-9"
            rx="5.6"
            ry="10"
            fill="#fff9da"
            stroke="#e1b56d"
            strokeWidth="1"
          />
        ))}
        <circle r="5" fill="#b87733" />
      </g>
      <g id="ej-garland">
        {Array.from({ length: 10 }, (_, i) => (
          <g
            key={i}
            transform={`translate(${18 * i} ${Math.sin(i * 0.7) * 13}) rotate(${-32 + ((i * 43) % 65)})`}
          >
            <path
              d="M0 10Q-26-22-16-42Q5-30 0 10M6 4Q13-33 34-33Q33-6 6 4"
              fill={i % 2 ? "#3c6659" : "#23483f"}
              stroke="#b89e61"
              strokeWidth="1.5"
            />
            <use
              href={i % 3 === 0 ? "#ej-flower" : "#ej-bloom"}
              transform={`translate(2 ${i % 2 ? -8 : 0}) scale(${i % 2 ? 0.72 : 0.97})`}
            />
            <use href="#ej-flower" transform={`translate(11 ${-16 - 11 * (i % 3)}) scale(.42)`} />
          </g>
        ))}
      </g>
      <g id="ej-dove">
        <path
          fill="url(#ej-paper)"
          d="M-12 0Q-17-29-52-48Q-51-36-45-29Q-50-33-57-34Q-55-20-43-11Q-55-16-59-12Q-42 2-18 12Z"
        />
        <path
          fill="url(#ej-paper)"
          stroke="#d4ad72"
          strokeWidth="1.2"
          d="M-28 3Q-4 4 14-8Q27-18 37-6L44-2L33 1Q16 28-22 16L-50 30L-61 16Z"
        />
        <circle cx="29" cy="-6" r="2" fill="#182c3e" />
        <path d="M35-5L45-2L35 0" fill="#c57f22" />
        <g className={s.wing}>
          <path
            d="M10 5C-6-3-4-42-33-67Q-37-57-32-43L-44-52Q-46-39-36-29L-47-33Q-48-21-31-9L-41-11Q-34 7-12 11Z"
            fill="url(#ej-paper)"
            stroke="#ebcc90"
            strokeWidth="1"
          />
          <path
            d="M-31-49Q-24-19-7-8M-36-34Q-25-14-13-8M-34-20L-17-6"
            stroke="#cba469"
            fill="none"
            opacity=".7"
          />
        </g>
      </g>
    </defs>
  );
}

function Pages() {
  return (
    <g className={s.pages}>
      <ellipse cx="400" cy="546" rx="393" ry="42" fill="#010f21" opacity=".52" />
      <path
        d="M12 533L145 393H655L788 533V551L425 577Q400 599 375 577L12 551Z"
        fill="#13344a"
        stroke="url(#ej-gold)"
        strokeWidth="7"
      />
      {[undefined, mirror].map((transform, i) => (
        <g key={i} transform={transform}>
          <path
            d="M25 512L400 490V578Q228 538 25 542Z"
            fill="url(#ej-paper)"
            stroke="#ae8149"
            strokeWidth="3"
          />
          {[0, 1, 2, 3].map((n) => (
            <path
              key={n}
              d={`M25 ${516 + 6 * n}Q212 ${510 + 6 * n} 400 ${545 + 8 * n}`}
              fill="none"
              stroke="#ac8152"
              strokeWidth="1.5"
            />
          ))}
          <path
            d="M25 514L145 388Q276 360 400 401V548Q213 501 25 514Z"
            fill="url(#ej-page)"
            stroke="#d7b06f"
            strokeWidth="2"
          />
          <path
            d="M60 502L155 401Q268 379 378 414L373 528Q245 494 60 502Z"
            fill="none"
            stroke="#be904f"
            strokeWidth="2"
          />
        </g>
      ))}
    </g>
  );
}

function Couple() {
  return (
    <g>
      <path fill="#fff9eb" opacity=".78" d="M376 347Q363 357 358 381T330 413L389 417Z" />
      <path
        fill="url(#ej-paper)"
        stroke="#af7643"
        strokeWidth="1.5"
        d="M372 351Q356 368 370 378Q369 397 336 416Q360 425 409 416Q390 392 385 375L392 360Z"
      />
      <path
        d="M375 379Q373 396 359 411M379 378L379 412M382 384L391 406"
        fill="none"
        stroke="#daba90"
        strokeWidth="2"
      />
      <path
        d="M373 354L375 347Q368 334 377 329Q391 326 390 338L393 341L390 343Q390 349 384 348L384 354L391 361Z"
        fill="#663a2f"
      />
      <path
        d="M374 348Q366 345 366 338Q359 334 363 329Q365 325 371 328Q382 319 391 333L383 335Q379 346 374 348"
        fill="#301f26"
      />
      <path d="M381 358Q387 369 400 362L403 365Q394 376 380 365" fill="#794533" />
      <path
        d="M416 345Q409 346 408 339L405 337L409 332Q405 319 419 318Q432 324 427 334L425 344L421 350Z"
        fill="#57352e"
      />
      <path d="M407 331Q400 319 415 315Q432 312 431 326L426 338L420 330L417 326Z" fill="#271e27" />
      <path
        d="M415 343L426 340Q439 344 436 369L439 389L433 390L436 418H422L421 383L416 418H402L409 411L410 384L408 379L411 361L404 368L397 363Z"
        fill="#102234"
      />
      <path d="M415 343L421 348L413 360M418 354Q414 372 401 369" fill="#fff3d1" />
      <use href="#ej-bloom" transform="translate(401 361) scale(.32)" />
    </g>
  );
}

function Chapel() {
  return (
    <>
      <g className={s.back}>
        {[undefined, mirror].map((transform, i) => (
          <g key={i} transform={transform}>
            <use href="#ej-tree" transform="translate(128 434) scale(.81)" />
            <use href="#ej-tree" transform="translate(77 450) scale(.5)" />
            <use href="#ej-spire" transform="translate(219 9)" />
            <path
              d="M252 417V236L400 127V417Z"
              fill="url(#ej-paper)"
              stroke="#b18d5d"
              strokeWidth="3"
            />
            <path
              d="M248 235L400 100V142L248 269Z"
              fill="url(#ej-roof)"
              stroke="url(#ej-gold)"
              strokeWidth="5"
            />
            <use href="#ej-lancet" transform="translate(288 395) scale(1.17 1.19)" />
          </g>
        ))}
      </g>
      <g className={s.church}>
        <path d="M400 13V113M371 42H429" stroke="#8e5524" strokeWidth="12" />
        <path d="M400 12V110M371 41H429" stroke="url(#ej-gold)" strokeWidth="9" />
        <circle cx="400" cy="41" r="100" fill="url(#ej-warm)" className={s.lit} />
        <path
          d="M311 413V185L400 83L489 185V413Z"
          fill="url(#ej-paper)"
          stroke="#bb8d52"
          strokeWidth="5"
        />
        <path
          d="M300 186L400 73L500 186V201L400 96L300 201Z"
          fill="url(#ej-roof)"
          stroke="url(#ej-gold)"
          strokeWidth="5"
        />
        <path
          d="M320 194L400 111L480 194M320 401V204M480 401V204"
          fill="none"
          stroke="#bd8a54"
          strokeWidth="3"
        />
        <g transform="translate(400 215)">
          <circle r="61" fill="url(#ej-gold)" stroke="#996338" strokeWidth="2" />
          <circle r="54" fill="url(#ej-night)" stroke="#fff7dc" strokeWidth="5" />
          <circle r="53" fill="url(#ej-arch)" className={s.lit} />
          {Array.from({ length: 12 }, (_, n) => (
            <g key={n} transform={`rotate(${n * 30})`}>
              <path
                d="M0-48Q20-33 0-13Q-20-33 0-48Z"
                fill={["#b95439", "#397383", "#983b4b"][n % 3]}
                stroke="#f8d384"
                strokeWidth="2"
              />
              <path d="M0-40L4-29L0-21L-4-29Z" fill="#ffd88b" />
            </g>
          ))}
          <circle r="13" fill="#e49b41" stroke="#ffde95" strokeWidth="3" />
          <use href="#ej-star" />
          <circle r="82" fill="url(#ej-warm)" className={s.lit} />
        </g>
        <path
          d="M338 414V350Q338 301 400 275Q462 301 462 350V414Z"
          fill="url(#ej-arch)"
          stroke="#d6a055"
          strokeWidth="13"
        />
        <path
          d="M338 413V350Q338 301 400 275Q462 301 462 350V413"
          fill="none"
          stroke="#fffce4"
          strokeWidth="5"
        />
        <circle cx="400" cy="368" r="115" className={s.lit} fill="url(#ej-beam)" />
        <path
          d="M212 411H588L661 480H139Z"
          fill="url(#ej-paper)"
          stroke="#9a7047"
          strokeWidth="2"
        />
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d={`M${209 - i * 11} ${419 + i * 11}h${382 + i * 22}`}
            stroke="url(#ej-gold)"
            strokeWidth="4"
          />
        ))}
        <path d="M363 417H437L487 480H314Z" fill="#8b3737" stroke="#f6cd7e" strokeWidth="3" />
        <Couple />
        {[undefined, mirror].map((transform, i) => (
          <g key={i} transform={transform}>
            <g className={s.door}>
              <path
                d="M342 415V348Q342 307 401 280V415Z"
                fill="url(#ej-roof)"
                stroke="#ab7942"
                strokeWidth="4"
              />
              <path
                d="M351 406V348Q351 316 392 296V406ZM352 370H392"
                stroke="#ffda90"
                strokeWidth="2.7"
                fill="none"
              />
              <circle cx="385" cy="362" r="4" fill="url(#ej-gold)" />
            </g>
          </g>
        ))}
      </g>
    </>
  );
}

export function PaperChapel() {
  const { church, placeName } = useWedding();
  return (
    <div className={s.popup}>
      <svg aria-hidden viewBox="0 0 800 600">
        <Engraving />
        <ellipse cx="400" cy="273" rx="500" ry="370" fill="url(#ej-warm)" className={s.lit} />
        <Pages />
        <Chapel />
        {[undefined, mirror].map((transform, i) => (
          <g key={i} transform={transform}>
            <g className={s.garden}>
              <use href="#ej-garland" transform="translate(75 435) rotate(-12)" />
              <use href="#ej-garland" transform="translate(150 467) rotate(-13) scale(.94)" />
              {[0, 1, 2].map((n) => (
                <g key={n} transform={`translate(${258 + n * 26} ${432 + n * 7})`}>
                  <path d="M-7 0V-27H7V0Z" fill="#fffbdc" stroke="#c3995a" strokeWidth="1.5" />
                  <g className={s.lit}>
                    <circle cy="-35" r="39" fill="url(#ej-beam)" />
                    <path d="M0-50Q-10-28 0-28Q9-28 0-50" fill="#fffceb" />
                  </g>
                </g>
              ))}
            </g>
            <g className={s.arc}>
              <path
                pathLength="1"
                d="M363 371C235 286 148 395 105 300Q89 262 109 224"
                fill="none"
                stroke="#ffda87"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => (
                <circle
                  key={n}
                  cx={74 + 7 * Math.sin(n * 0.73)}
                  cy={193 + n * 11}
                  r={n % 3 === 0 ? 3.4 : 1.7}
                  fill="#ffeab1"
                />
              ))}
            </g>
            <g className={s.flight}>
              <g transform="translate(111 171) rotate(-19)">
                <use href="#ej-dove" />
              </g>
            </g>
            <g className={s.lit}>
              {[
                [45, 258],
                [113, 89],
                [320, 58],
                [268, 153],
                [83, 319],
                [175, 111],
                [354, 42],
                [297, 104],
                [161, 265],
                [240, 45],
              ].map(([x, y], n) => (
                <g key={n} transform={`translate(${x} ${y}) scale(${n % 3 === 0 ? 1 : 0.56})`}>
                  <use
                    className={s.twinkle}
                    href="#ej-star"
                    style={{ animationDelay: -n * 0.63 + "s" }}
                  />
                </g>
              ))}
            </g>
          </g>
        ))}
        <g className={s.front}>
          <path
            d="M145 474H655Q655 492 679 493V551Q654 552 654 569H146Q146 552 121 551V493Q145 492 145 474Z"
            fill="url(#ej-night)"
            stroke="url(#ej-gold)"
            strokeWidth="6"
          />
          <path
            d="M153 484H647Q649 498 669 501V544Q650 544 647 559H153Q150 544 131 544V501Q150 498 153 484Z"
            fill="none"
            stroke="#edc890"
            strokeWidth="1.6"
          />
          <use href="#ej-star" x="160" y="522" />
          <use href="#ej-star" x="640" y="522" />
        </g>
      </svg>
      <div className={s.inscription}>
        <strong>{church.name}</strong>
        <small>
          {church.time} · {placeName}
        </small>
      </div>
    </div>
  );
}
