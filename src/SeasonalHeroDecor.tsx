import React from "react";
import { View } from "react-native";
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from "react-native-svg";
import { newYearNumber, type Season } from "./seasonalTheme";

// Decoration for the Today card. Purely visual: hidden from VoiceOver and
// touch, drawn only in the empty space beside the avatar and in a strip
// under the totals (the card gets extra bottom padding while it is shown).
export const SEASONAL_DECOR_HEIGHT = 44;

const GOLD = "#F6C453";

function Snowflake({
  x,
  y,
  r,
  o,
}: {
  x: number;
  y: number;
  r: number;
  o: number;
}) {
  const d = r * 0.7;
  return (
    <G opacity={o} stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round">
      <Line x1={x} y1={y - r} x2={x} y2={y + r} />
      <Line x1={x - r} y1={y} x2={x + r} y2={y} />
      <Line x1={x - d} y1={y - d} x2={x + d} y2={y + d} />
      <Line x1={x - d} y1={y + d} x2={x + d} y2={y - d} />
    </G>
  );
}

function Sparkle({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <Path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z"
      fill={GOLD}
    />
  );
}

function Lantern({ x, s }: { x: number; s: number }) {
  return (
    <G transform={`translate(${x} 0) scale(${s})`}>
      <Line x1={0} y1={0} x2={0} y2={14} stroke={GOLD} strokeWidth={1.2} />
      <Rect x={-8} y={13} width={16} height={4} rx={1.5} fill={GOLD} />
      <Ellipse cx={0} cy={28} rx={13} ry={12} fill="#E8463F" />
      <Path
        d="M0 16V40M-6 17Q-10 28 -6 39M6 17Q10 28 6 39"
        stroke="#B8232F"
        strokeWidth={1.3}
        fill="none"
      />
      <Rect x={-8} y={38} width={16} height={4} rx={1.5} fill={GOLD} />
      <Path
        d="M-3 42V52M0 42V55M3 42V52"
        stroke={GOLD}
        strokeWidth={1.3}
        strokeLinecap="round"
      />
    </G>
  );
}

const CONFETTI = ["#F6C453", "#F49AB0", "#7FD6C2", "#FFFFFF"];

function Top({ season }: { season: Season }) {
  if (season === "christmas")
    return (
      <>
        <Snowflake x={12} y={18} r={4} o={0.35} />
        <Snowflake x={34} y={34} r={3.5} o={0.3} />
        <Snowflake x={16} y={58} r={3} o={0.25} />
        <Snowflake x={30} y={84} r={4.5} o={0.3} />
      </>
    );
  if (season === "newyear")
    return (
      <>
        <Sparkle x={26} y={14} />
        <Sparkle x={40} y={60} s={0.8} />
        <Rect
          x={8}
          y={30}
          width={7}
          height={3.5}
          rx={1.5}
          fill={CONFETTI[1]}
          transform="rotate(-25 8 30)"
        />
        <Rect
          x={22}
          y={44}
          width={7}
          height={3.5}
          rx={1.5}
          fill={CONFETTI[2]}
          transform="rotate(30 22 44)"
        />
        <Circle cx={12} cy={62} r={2.2} fill={CONFETTI[3]} opacity={0.75} />
        <Circle cx={30} cy={78} r={2.2} fill={CONFETTI[0]} opacity={0.75} />
      </>
    );
  return (
    <>
      <Lantern x={12} s={0.9} />
      <Lantern x={36} s={0.72} />
    </>
  );
}

const BAUBLES: [number, string][] = [
  [28, "#E0565B"],
  [64, GOLD],
  [100, "#FFFFFF"],
  [136, "#E0565B"],
  [206, GOLD],
  [242, "#E0565B"],
  [278, "#FFFFFF"],
  [314, GOLD],
];

function Bottom({ season }: { season: Season }) {
  if (season === "christmas")
    return (
      <>
        <Path
          d="M-4 4 Q 85 32 171 14 Q 257 32 346 4"
          fill="none"
          stroke="#C9A24A"
          strokeWidth={1.5}
        />
        {BAUBLES.map(([x, colour]) => {
          const t = (x < 171 ? x : x - 171) / 171;
          const y = 4 + 20 * Math.sin(Math.PI * t) * 0.75;
          return (
            <G key={x}>
              <Line
                x1={x}
                y1={y}
                x2={x}
                y2={y + 8}
                stroke="#C9A24A"
                strokeWidth={1}
              />
              <Circle cx={x} cy={y + 13} r={5.5} fill={colour} />
              <Circle
                cx={x - 1.6}
                cy={y + 11.4}
                r={1.6}
                fill="#FFFFFF"
                opacity={0.55}
              />
            </G>
          );
        })}
      </>
    );
  if (season === "newyear")
    return (
      <>
        {[
          [18, 14, 0, -30],
          [46, 30, 1, 40],
          [80, 20, 2, 0],
          [120, 34, 3, 0],
          [150, 16, 0, 60],
          [190, 30, 1, 0],
          [222, 12, 2, -40],
          [250, 36, 3, 20],
        ].map(([x, y, colour, rotate], index) =>
          index % 2 ? (
            <Circle
              key={x}
              cx={x}
              cy={y}
              r={2.2}
              fill={CONFETTI[colour]}
              opacity={0.75}
            />
          ) : (
            <Rect
              key={x}
              x={x}
              y={y}
              width={7}
              height={3.5}
              rx={1.5}
              fill={CONFETTI[colour]}
              opacity={0.8}
              transform={`rotate(${rotate} ${x} ${y})`}
            />
          ),
        )}
        <Sparkle x={40} y={28} />
        <SvgText
          x={326}
          y={46}
          textAnchor="end"
          fontSize={40}
          fontWeight="800"
          fill="none"
          stroke={GOLD}
          strokeWidth={1.2}
          opacity={0.32}
        >
          {String(newYearNumber(new Date()))}
        </SvgText>
      </>
    );
  return (
    <>
      {[
        [18, 24, 1.2],
        [120, 30, 0.9],
        [210, 22, 1],
        [292, 28, 0.8],
      ].map(([x, y, s]) => (
        <Path
          key={x}
          transform={`translate(${x} ${y}) scale(${s})`}
          d="M0 10 q0 -10 10 -10 q6 -8 14 0 q10 0 10 10 z"
          fill="none"
          stroke={GOLD}
          strokeWidth={1.5}
          opacity={0.28}
        />
      ))}
    </>
  );
}

export default function SeasonalHeroDecor({
  season,
  showTop,
}: {
  season: Season;
  showTop: boolean;
}) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
    >
      {showTop ? (
        <Svg
          width={50}
          height={100}
          viewBox="0 0 50 100"
          style={{ position: "absolute", top: 10, right: 24 + 64 + 6 }}
        >
          <Top season={season} />
        </Svg>
      ) : null}
      <Svg
        width="100%"
        height={SEASONAL_DECOR_HEIGHT + 8}
        viewBox={`0 0 342 ${SEASONAL_DECOR_HEIGHT + 8}`}
        preserveAspectRatio="xMidYMax slice"
        style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
      >
        <Bottom season={season} />
      </Svg>
    </View>
  );
}
