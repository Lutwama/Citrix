import type { ProjectArtKind } from "@/lib/types";

// Branded illustrations used in place of photos until real project images are
// uploaded. Pure SVG in the brand palette; `label` is printed on the artwork.

const C = {
  blue: "#004E9B",
  cyan: "#0091B9",
  teal: "#115B70",
  ice: "#BAE4F0",
  mist: "#EAF6FB",
  ink: "#0B2540",
  white: "#FFFFFF",
};

const BACKGROUNDS: Record<ProjectArtKind, [string, string]> = {
  cards: [C.blue, C.cyan],
  packaging: [C.teal, C.cyan],
  web: [C.blue, C.teal],
  event: [C.ink, C.blue],
  stand: [C.cyan, C.ice],
  signage: [C.teal, C.blue],
  social: [C.cyan, C.blue],
  campaign: [C.blue, C.ice],
  pylon: [C.ink, C.teal],
  lightbox: [C.ink, C.blue],
  plaque: [C.teal, C.cyan],
  camera: [C.ink, C.teal],
  network: [C.blue, C.ink],
};

// Brass tones for engraved plaques.
const BRASS = "#C9A24A";
const BRASS_DARK = "#8C6A1F";

// Shortens a label to whole words that fit in `max` characters.
function fit(label: string, max: number) {
  if (label.length <= max) return label;
  const space = label.lastIndexOf(" ", max);
  if (space <= 0) return label.slice(0, max);
  return label.slice(0, space).replace(/[\s&,·–-]+$/, "");
}

function Mark({ x, y, r, a = C.blue, b = C.cyan }: { x: number; y: number; r: number; a?: string; b?: string }) {
  // Simplified two-tone swirl, echoing the Citrix mark.
  return (
    <g transform={`translate(${x - r} ${y - r}) scale(${r / 50})`}>
      <path d="M50 4 A46 46 0 0 0 50 96 A23 23 0 0 1 50 50 A23 23 0 0 0 50 4 Z" fill={a} />
      <path d="M50 96 A46 46 0 0 0 50 4 A23 23 0 0 1 50 50 A23 23 0 0 0 50 96 Z" fill={b} />
    </g>
  );
}

function Lines({
  x,
  y,
  w,
  n,
  gap = 14,
  color = C.ice,
  h = 6,
}: {
  x: number;
  y: number;
  w: number;
  n: number;
  gap?: number;
  color?: string;
  h?: number;
}) {
  return (
    <g fill={color}>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x} y={y + i * gap} width={i === n - 1 ? w * 0.6 : w} height={h} rx={h / 2} />
      ))}
    </g>
  );
}

function Scene({ kind, label }: { kind: ProjectArtKind; label: string }) {
  switch (kind) {
    case "cards":
      return (
        <g>
          {/* letterhead */}
          <g transform="rotate(-8 400 300)">
            <rect x="250" y="90" width="300" height="420" rx="8" fill={C.white} opacity="0.95" />
            <Mark x={300} y={140} r={22} />
            <text x="335" y="148" fontSize="20" fontWeight="700" fill={C.blue}>
              {label}
            </text>
            <Lines x={280} y={210} w={240} n={6} gap={22} />
            <rect x="250" y="470" width="300" height="40" fill={C.blue} />
          </g>
          {/* business cards */}
          <g transform="rotate(10 560 400)">
            <rect
              x="430"
              y="330"
              width="280"
              height="165"
              rx="10"
              fill={C.ink}
              opacity="0.25"
              transform="translate(8 10)"
            />
            <rect x="430" y="330" width="280" height="165" rx="10" fill={C.blue} />
            <Mark x={570} y={395} r={34} a={C.white} b={C.ice} />
            <text x="570" y="465" fontSize="18" fontWeight="700" fill={C.white} textAnchor="middle">
              {label}
            </text>
          </g>
          <g transform="rotate(-14 230 430)">
            <rect
              x="90"
              y="360"
              width="280"
              height="165"
              rx="10"
              fill={C.ink}
              opacity="0.25"
              transform="translate(8 10)"
            />
            <rect x="90" y="360" width="280" height="165" rx="10" fill={C.white} />
            <Mark x={140} y={410} r={24} />
            <text x="120" y="470" fontSize="17" fontWeight="700" fill={C.blue}>
              {label}
            </text>
            <Lines x={120} y={485} w={150} n={2} gap={14} h={5} />
          </g>
        </g>
      );
    case "packaging":
      return (
        <g>
          <ellipse cx="400" cy="520" rx="300" ry="26" fill={C.ink} opacity="0.2" />
          {/* box */}
          <polygon points="170,240 380,200 380,500 170,520" fill={C.white} />
          <polygon points="380,200 520,240 520,520 380,500" fill={C.ice} />
          <polygon points="170,240 380,200 520,240 310,280" fill={C.mist} />
          <Mark x={275} y={340} r={46} />
          <text x="275" y="430" fontSize="20" fontWeight="700" fill={C.blue} textAnchor="middle">
            {label}
          </text>
          <rect x="190" y="455" width="170" height="10" rx="5" fill={C.cyan} />
          {/* bottle */}
          <rect x="590" y="150" width="40" height="50" rx="8" fill={C.blue} />
          <path
            d="M575 200 h70 q25 30 25 70 v230 q0 20 -20 20 h-80 q-20 0 -20 -20 v-230 q0 -40 25 -70 z"
            fill={C.mist}
            opacity="0.95"
          />
          <rect x="555" y="300" width="110" height="130" fill={C.blue} />
          <Mark x={610} y={345} r={22} a={C.white} b={C.ice} />
          <text x="610" y="400" fontSize="13" fontWeight="700" fill={C.white} textAnchor="middle">
            {fit(label, 14)}
          </text>
        </g>
      );
    case "web":
      return (
        <g>
          {/* laptop */}
          <rect x="120" y="110" width="480" height="310" rx="14" fill={C.ink} />
          <rect x="136" y="126" width="448" height="278" rx="4" fill={C.white} />
          <rect x="136" y="126" width="448" height="26" fill={C.mist} />
          <circle cx="152" cy="139" r="5" fill={C.cyan} />
          <circle cx="168" cy="139" r="5" fill={C.ice} />
          <rect x="136" y="152" width="448" height="120" fill={C.blue} />
          <Mark x={175} y={190} r={16} a={C.white} b={C.ice} />
          <text x="200" y="197" fontSize="16" fontWeight="700" fill={C.white}>
            {label}
          </text>
          <Lines x={160} y={222} w={200} n={2} gap={16} />
          <rect x="160" y="252" width="90" height="12" rx="6" fill={C.cyan} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={160 + i * 140} y={290} width="120" height="90" rx="8" fill={C.mist} />
              <rect
                x={172 + i * 140}
                y={302}
                width="40"
                height="40"
                rx="8"
                fill={i === 1 ? C.cyan : C.blue}
                opacity="0.85"
              />
              <rect x={172 + i * 140} y={352} width="90" height="7" rx="3" fill={C.ice} />
            </g>
          ))}
          <path d="M80 420 h560 l-30 28 h-500 z" fill={C.ice} />
          {/* phone */}
          <rect x="560" y="200" width="150" height="290" rx="22" fill={C.ink} />
          <rect x="570" y="212" width="130" height="266" rx="14" fill={C.white} />
          <rect x="570" y="212" width="130" height="110" rx="14" fill={C.cyan} />
          <Mark x={635} y={255} r={22} a={C.white} b={C.ice} />
          <text x="635" y="305" fontSize="11" fontWeight="700" fill={C.white} textAnchor="middle">
            {fit(label, 18)}
          </text>
          <Lines x={585} y={340} w={100} n={4} gap={18} h={7} />
          <rect x="585" y="430" width="100" height="26" rx="13" fill={C.blue} />
        </g>
      );
    case "event":
      return (
        <g>
          {/* spotlights */}
          <polygon points="160,0 240,0 330,420 70,420" fill={C.ice} opacity="0.12" />
          <polygon points="560,0 640,0 730,420 470,420" fill={C.ice} opacity="0.12" />
          {/* backdrop */}
          <rect x="170" y="110" width="460" height="260" rx="6" fill={C.blue} />
          <rect x="170" y="110" width="460" height="260" rx="6" fill="url(#swirlDots)" opacity="0.25" />
          <Mark x={400} y={200} r={48} a={C.white} b={C.ice} />
          <text x="400" y="295" fontSize="30" fontWeight="700" fill={C.white} textAnchor="middle">
            {label}
          </text>
          <rect x="320" y="315" width="160" height="8" rx="4" fill={C.cyan} />
          {/* stage */}
          <rect x="90" y="370" width="620" height="40" fill={C.teal} />
          <rect x="90" y="410" width="620" height="18" fill={C.ink} opacity="0.6" />
          {/* podium */}
          <path d="M370 330 h60 l-8 40 h-44 z" fill={C.white} />
          {/* pull-ups */}
          {[100, 640].map((x) => (
            <g key={x}>
              <rect x={x} y="160" width="60" height="210" fill={C.white} />
              <Mark x={x + 30} y={200} r={16} />
              <Lines x={x + 10} y={240} w={40} n={5} gap={16} h={5} color={C.ice} />
              <rect x={x - 6} y="370" width="72" height="8" rx="3" fill={C.ice} />
            </g>
          ))}
          {/* audience */}
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx={130 + i * 68} cy={540} r={26} fill={C.ink} opacity="0.75" />
          ))}
        </g>
      );
    case "stand":
      return (
        <g>
          <polygon points="80,500 720,500 800,600 0,600" fill={C.white} opacity="0.35" />
          {/* back wall */}
          <rect x="180" y="90" width="460" height="330" fill={C.white} />
          <rect x="180" y="90" width="460" height="60" fill={C.blue} />
          <text x="410" y="130" fontSize="26" fontWeight="700" fill={C.white} textAnchor="middle">
            {label}
          </text>
          <Mark x={300} y={260} r={60} />
          <rect x="400" y="190" width="200" height="120" rx="6" fill={C.ink} />
          <rect x="410" y="200" width="180" height="100" rx="3" fill={C.cyan} opacity="0.85" />
          <Lines x={400} y={330} w={200} n={3} gap={18} color={C.ice} />
          {/* side wall */}
          <polygon points="120,130 180,90 180,420 120,470" fill={C.ice} />
          {/* counter */}
          <rect x="300" y="380" width="230" height="130" rx="6" fill={C.blue} />
          <rect x="290" y="372" width="250" height="16" rx="4" fill={C.teal} />
          <Mark x={415} y={445} r={28} a={C.white} b={C.ice} />
          {/* brochure stand */}
          <rect x="580" y="380" width="70" height="130" rx="4" fill={C.teal} />
          <rect x="590" y="392" width="50" height="30" rx="3" fill={C.white} />
          <rect x="590" y="430" width="50" height="30" rx="3" fill={C.white} />
        </g>
      );
    case "signage":
      return (
        <g>
          {/* building */}
          <rect x="90" y="80" width="620" height="460" fill={C.mist} />
          <rect x="90" y="80" width="620" height="40" fill={C.ice} />
          {/* sign fascia */}
          <rect x="120" y="150" width="560" height="110" rx="8" fill={C.ink} />
          <rect
            x="120"
            y="150"
            width="560"
            height="110"
            rx="8"
            fill="none"
            stroke={C.cyan}
            strokeWidth="4"
            opacity="0.6"
          />
          <Mark x={200} y={205} r={36} a={C.cyan} b={C.ice} />
          <text x="255" y="218" fontSize="36" fontWeight="700" fill={C.white}>
            {label}
          </text>
          {/* glow */}
          <rect x="120" y="262" width="560" height="14" fill={C.cyan} opacity="0.25" />
          {/* windows and door */}
          <rect x="130" y="310" width="200" height="200" fill={C.blue} opacity="0.85" />
          <rect x="470" y="310" width="200" height="200" fill={C.blue} opacity="0.85" />
          <rect x="350" y="320" width="100" height="220" fill={C.teal} />
          <circle cx="435" cy="430" r="5" fill={C.ice} />
          <Lines x={150} y={340} w={160} n={2} gap={20} color={C.ice} h={8} />
          <Mark x={570} y={410} r={40} a={C.white} b={C.ice} />
          <rect x="60" y="540" width="680" height="16" fill={C.ink} opacity="0.4" />
        </g>
      );
    case "pylon":
      return (
        <g>
          {/* road and forecourt */}
          <rect x="0" y="500" width="800" height="100" fill={C.ink} opacity="0.55" />
          <g fill={C.ice} opacity="0.5">
            {[40, 200, 360, 520, 680].map((x) => (
              <rect key={x} x={x} y="548" width="90" height="8" rx="4" />
            ))}
          </g>
          {/* canopy */}
          <rect x="40" y="250" width="360" height="56" rx="4" fill={C.white} />
          <rect x="40" y="250" width="360" height="18" fill={C.cyan} />
          <Mark x={95} y={287} r={16} />
          <rect x="125" y="280" width="140" height="12" rx="6" fill={C.blue} />
          {[90, 330].map((x) => (
            <rect key={x} x={x} y="306" width="20" height="194" fill={C.ice} opacity="0.9" />
          ))}
          <rect x="170" y="400" width="70" height="100" rx="6" fill={C.blue} />
          <rect x="182" y="414" width="46" height="26" rx="3" fill={C.cyan} />
          {/* pylon */}
          <rect x="560" y="70" width="150" height="430" rx="6" fill={C.white} />
          <rect x="560" y="70" width="150" height="150" rx="6" fill={C.blue} />
          <Mark x={635} y={128} r={40} a={C.white} b={C.ice} />
          <text x="635" y="200" fontSize="20" fontWeight="700" fill={C.white} textAnchor="middle">
            {label.split(" ")[0]}
          </text>
          {["Petrol", "Diesel", "Gas"].map((fuel, i) => (
            <g key={fuel}>
              <rect x="572" y={238 + i * 62} width="126" height="50" rx="4" fill={C.ink} />
              <text x="582" y={258 + i * 62} fontSize="13" fontWeight="700" fill={C.ice}>
                {fuel}
              </text>
              <text x="688" y={278 + i * 62} fontSize="24" fontWeight="700" fill={C.cyan} textAnchor="end">
                {["5,150", "4,890", "9,500"][i]}
              </text>
            </g>
          ))}
          <rect x="600" y="430" width="70" height="70" fill={C.teal} />
          {/* glow */}
          <rect x="548" y="60" width="174" height="170" rx="12" fill={C.cyan} opacity="0.12" />
        </g>
      );
    case "lightbox":
      return (
        <g>
          {/* mall frontage */}
          <rect x="60" y="90" width="680" height="450" fill={C.mist} />
          <rect x="60" y="90" width="680" height="30" fill={C.ice} />
          {/* ACP fascia with halo letters */}
          <rect x="90" y="140" width="520" height="100" rx="6" fill={C.teal} />
          <rect x="96" y="232" width="508" height="10" fill={C.cyan} opacity="0.35" />
          <Mark x={150} y={190} r={32} a={C.white} b={C.ice} />
          <text x="200" y="204" fontSize="34" fontWeight="700" fill={C.white}>
            {label}
          </text>
          {/* projecting double-sided light box */}
          <rect x="620" y="170" width="20" height="16" fill={C.ink} />
          <circle cx="690" cy="200" r="62" fill={C.cyan} opacity="0.2" />
          <circle cx="690" cy="200" r="48" fill={C.white} stroke={C.cyan} strokeWidth="6" />
          <rect x="676" y="170" width="28" height="60" rx="4" fill={C.cyan} />
          <rect x="660" y="186" width="60" height="28" rx="4" fill={C.cyan} />
          {/* glazing and door */}
          <rect x="100" y="280" width="230" height="240" fill={C.blue} opacity="0.85" />
          <rect x="470" y="280" width="230" height="240" fill={C.blue} opacity="0.85" />
          <rect x="350" y="290" width="100" height="230" fill={C.teal} />
          <Lines x={120} y={310} w={180} n={3} gap={22} color={C.ice} h={8} />
          {/* backlit fabric poster inside */}
          <rect x="500" y="310" width="170" height="180" rx="4" fill={C.white} />
          <rect x="500" y="310" width="170" height="180" rx="4" fill={C.cyan} opacity="0.25" />
          <Mark x={585} y={380} r={40} />
          <rect x="530" y="440" width="110" height="10" rx="5" fill={C.blue} />
          <rect x="30" y="540" width="740" height="16" fill={C.ink} opacity="0.4" />
        </g>
      );
    case "plaque":
      return (
        <g>
          <rect x="0" y="520" width="800" height="80" fill={C.ink} opacity="0.35" />
          {/* granite plaque with brass panel */}
          <rect x="70" y="110" width="400" height="330" rx="10" fill={C.ink} />
          <rect x="96" y="136" width="348" height="278" rx="6" fill={BRASS} />
          <rect x="108" y="148" width="324" height="254" rx="4" fill="none" stroke={BRASS_DARK} strokeWidth="3" />
          <Mark x={270} y={205} r={34} a={BRASS_DARK} b={C.ink} />
          <text x="270" y="275" fontSize="22" fontWeight="700" fill={C.ink} textAnchor="middle">
            {label}
          </text>
          <Lines x={150} y={300} w={240} n={4} gap={22} color={BRASS_DARK} h={7} />
          <rect x="150" y="440" width="240" height="80" fill={C.ink} opacity="0.85" />
          {/* wayfinding post */}
          <rect x="610" y="140" width="14" height="380" fill={C.ice} />
          {[
            ["Library", 170, 1],
            ["Workshops", 240, -1],
            ["Admin", 310, 1],
            ["Hostels", 380, -1],
          ].map(([text, y, dir]) => {
            const right = dir === 1;
            const x = right ? 624 : 474;
            return (
              <g key={text as string}>
                <polygon
                  points={
                    right
                      ? `${x},${y} ${x + 130},${y} ${x + 150},${(y as number) + 24} ${x + 130},${(y as number) + 48} ${x},${(y as number) + 48}`
                      : `${x + 136},${y} ${x + 6},${y} ${x - 14},${(y as number) + 24} ${x + 6},${(y as number) + 48} ${x + 136},${(y as number) + 48}`
                  }
                  fill={right ? C.white : C.blue}
                />
                <text
                  x={right ? x + 16 : x + 124}
                  y={(y as number) + 31}
                  fontSize="18"
                  fontWeight="700"
                  fill={right ? C.blue : C.white}
                  textAnchor={right ? "start" : "end"}
                >
                  {text}
                </text>
              </g>
            );
          })}
        </g>
      );
    case "social":
      return (
        <g>
          <rect x="250" y="40" width="300" height="540" rx="40" fill={C.ink} />
          <rect x="266" y="60" width="268" height="500" rx="28" fill={C.white} />
          <Mark x={302} y={100} r={18} />
          <text x="330" y="106" fontSize="16" fontWeight="700" fill={C.blue}>
            {fit(label, 20)}
          </text>
          <Lines x={286} y={132} w={228} n={1} color={C.mist} h={8} />
          {Array.from({ length: 9 }, (_, i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const fills = [C.blue, C.cyan, C.teal, C.ice];
            return (
              <g key={i}>
                <rect x={282 + col * 82} y={160 + row * 82} width="76" height="76" rx="6" fill={fills[(i + row) % 4]} />
                {i % 4 === 0 && <Mark x={320 + col * 82} y={198 + row * 82} r={18} a={C.white} b={C.ice} />}
                {i % 4 === 2 && (
                  <Lines x={292 + col * 82} y={180 + row * 82} w={56} n={3} gap={14} color={C.white} h={6} />
                )}
              </g>
            );
          })}
          <rect x="286" y="420" width="228" height="120" rx="12" fill={C.mist} />
          <Lines x={302} y={440} w={196} n={4} gap={22} color={C.ice} h={8} />
          {/* floating reactions */}
          <circle cx="600" cy="170" r="34" fill={C.white} />
          <path d="M600 190 l-18 -18 a11 11 0 0 1 18 -14 a11 11 0 0 1 18 14 z" fill={C.cyan} />
          <circle cx="190" cy="380" r="30" fill={C.white} />
          <rect x="176" y="368" width="28" height="22" rx="5" fill={C.blue} />
        </g>
      );
    case "campaign":
      return (
        <g>
          {/* billboard */}
          <rect x="250" y="350" width="22" height="230" fill={C.ink} opacity="0.7" />
          <rect x="528" y="350" width="22" height="230" fill={C.ink} opacity="0.7" />
          <rect x="90" y="70" width="620" height="300" rx="6" fill={C.white} />
          <rect x="100" y="80" width="600" height="280" fill={C.blue} />
          <circle cx="600" cy="220" r="120" fill={C.cyan} opacity="0.55" />
          <Mark x={600} y={220} r={70} a={C.white} b={C.ice} />
          <text x="130" y="170" fontSize="40" fontWeight="700" fill={C.white}>
            {fit(label, 16)}
          </text>
          <Lines x={130} y={200} w={300} n={2} gap={22} color={C.ice} h={10} />
          <rect x="130" y="270" width="150" height="40" rx="20" fill={C.cyan} />
          <rect x="140" y="360" width="80" height="10" fill={C.ink} opacity="0.6" />
          {/* poster */}
          <g transform="rotate(6 690 470)">
            <rect x="620" y="380" width="140" height="190" rx="4" fill={C.white} />
            <rect x="630" y="390" width="120" height="100" fill={C.teal} />
            <Mark x={690} y={440} r={28} a={C.white} b={C.ice} />
            <Lines x={632} y={505} w={110} n={3} gap={16} color={C.ice} h={6} />
          </g>
        </g>
      );
    case "camera":
      return (
        <g>
          {/* softbox light */}
          <polygon points="80,90 210,60 210,250 80,220" fill={C.white} opacity="0.9" />
          <polygon points="210,60 250,120 250,190 210,250" fill={C.ice} />
          <rect x="242" y="150" width="8" height="300" fill={C.ice} opacity="0.7" />
          <polygon points="250,120 520,40 520,330 250,190" fill={C.ice} opacity="0.08" />
          {/* backdrop with subject */}
          <rect x="420" y="70" width="300" height="330" rx="6" fill={C.mist} />
          <Mark x={570} y={170} r={46} />
          <text x="570" y="262" fontSize="20" fontWeight="700" fill={C.blue} textAnchor="middle">
            {fit(label, 22)}
          </text>
          <rect x="500" y="280" width="140" height="8" rx="4" fill={C.cyan} />
          {/* camera on tripod */}
          <rect x="300" y="250" width="170" height="110" rx="14" fill={C.ink} />
          <rect x="330" y="232" width="56" height="24" rx="6" fill={C.ink} />
          <circle cx="385" cy="305" r="42" fill={C.teal} />
          <circle cx="385" cy="305" r="30" fill={C.ink} />
          <circle cx="385" cy="305" r="16" fill={C.cyan} />
          <circle cx="376" cy="296" r="5" fill={C.white} opacity="0.8" />
          <rect x="440" y="266" width="16" height="10" rx="3" fill={C.cyan} />
          <path d="M385 360 L330 540 M385 360 L385 540 M385 360 L440 540" stroke={C.ice} strokeWidth="8" strokeLinecap="round" />
          {/* video timeline */}
          <rect x="460" y="430" width="290" height="120" rx="12" fill={C.white} opacity="0.95" />
          <circle cx="490" cy="460" r="12" fill={C.cyan} />
          <path d="M486 453 l10 7 l-10 7 z" fill={C.white} />
          <rect x="512" y="455" width="210" height="10" rx="5" fill={C.ice} />
          <rect x="512" y="455" width="90" height="10" rx="5" fill={C.blue} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={480 + i * 66} y={490} width="58" height="40" rx="4" fill={i % 2 ? C.teal : C.blue} opacity="0.85" />
          ))}
        </g>
      );
    case "network":
      return (
        <g>
          {/* monitor */}
          <rect x="90" y="90" width="380" height="250" rx="14" fill={C.ink} />
          <rect x="106" y="106" width="348" height="218" rx="4" fill={C.white} />
          <rect x="106" y="106" width="348" height="30" fill={C.blue} />
          <Mark x={128} y={121} r={10} a={C.white} b={C.ice} />
          <text x="146" y="127" fontSize="13" fontWeight="700" fill={C.white}>
            {fit(label, 28)}
          </text>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={124 + i * 108} y={152} width="96" height="70" rx="8" fill={C.mist} />
              <rect x={136 + i * 108} y={166} width={[50, 64, 40][i]} height="8" rx="4" fill={C.blue} />
              <rect x={136 + i * 108} y={184} width="70" height="24" rx="4" fill={i === 1 ? C.cyan : C.ice} />
            </g>
          ))}
          <path d="M124 300 l40 -30 l40 14 l40 -40 l40 20 l40 -34 l60 10" stroke={C.cyan} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="250" y="340" width="60" height="50" fill={C.ink} />
          <rect x="200" y="388" width="160" height="12" rx="6" fill={C.ink} />
          {/* server rack */}
          <rect x="560" y="70" width="170" height="330" rx="10" fill={C.ink} />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect x={576} y={88 + i * 60} width="138" height="46" rx="5" fill={C.teal} />
              <circle cx={594} cy={111 + i * 60} r="5" fill={i === 2 ? C.cyan : C.ice} />
              <circle cx={610} cy={111 + i * 60} r="5" fill={C.ice} opacity="0.6" />
              <rect x={630} y={106 + i * 60} width="70" height="10" rx="3" fill={C.ink} opacity="0.5" />
            </g>
          ))}
          {/* network links */}
          <path d="M470 220 C 520 220, 520 180, 560 180" stroke={C.ice} strokeWidth="5" fill="none" strokeDasharray="10 8" />
          <circle cx="160" cy="500" r="34" fill={C.white} />
          <circle cx="400" cy="500" r="34" fill={C.white} />
          <circle cx="640" cy="500" r="34" fill={C.white} />
          <path d="M194 500 H366 M434 500 H606 M645 466 V400 M400 466 V400 M160 466 V400" stroke={C.ice} strokeWidth="5" />
          <rect x="144" y="488" width="32" height="22" rx="3" fill={C.blue} />
          <rect x="384" y="488" width="32" height="22" rx="3" fill={C.cyan} />
          <rect x="624" y="488" width="32" height="22" rx="3" fill={C.teal} />
          {/* wrench */}
          <g transform="rotate(-35 470 470)">
            <rect x="455" y="420" width="30" height="110" rx="10" fill={C.cyan} />
            <circle cx="470" cy="420" r="28" fill={C.cyan} />
            <rect x="460" y="388" width="20" height="30" fill={C.blue} />
          </g>
        </g>
      );
  }
}

export function ProjectArt({ kind, label, seed = "" }: { kind: ProjectArtKind; label: string; seed?: string }) {
  const [from, to] = BACKGROUNDS[kind];
  const id = `art-${kind}-${seed.replace(/[^a-z0-9-]/gi, "")}`;
  return (
    <svg
      viewBox="0 0 800 600"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${label} — illustration`}
      style={{ display: "block", fontFamily: "inherit" }}
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
        <pattern id="swirlDots" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="20" cy="20" r="3" fill={C.white} />
        </pattern>
      </defs>
      <rect width="800" height="600" fill={`url(#${id}-bg)`} />
      <circle cx="720" cy="70" r="160" fill={C.white} opacity="0.06" />
      <circle cx="60" cy="560" r="200" fill={C.white} opacity="0.05" />
      <Scene kind={kind} label={label} />
    </svg>
  );
}
