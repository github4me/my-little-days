import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  AppState,
  Easing,
  Platform,
  Pressable,
  View,
  useWindowDimensions,
} from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import type { AiSleepPeriod } from "./aiSleep";
import { useAccessibilityPreferences } from "./accessibilityPreferences";
import {
  buildAiSleepRingPresentation,
  layoutAiSleepRingLabels,
  type AiSleepRingRange,
  type AiSleepRingEndpoint,
} from "./aiSleepRingPresentation";
import { chartFontFamily } from "./chartLayout";
import { formatDate, formatTime, t } from "./i18n";
import { calendarDayKey } from "./recordCalendar";
import type { SleepGuidanceTimeline } from "./sleepGuidanceTimeline";
import {
  sleepSpiralPath,
  sleepSpiralPoint,
  sleepSpiralProgress,
} from "./sleepSpiral";
import { T, Theme } from "./ui";

/** Pure presentation: all future endpoints remain the validated AI values. */
export default function AiSleepGuidanceRing({
  timeline,
  periods,
  loading = false,
}: {
  timeline: SleepGuidanceTimeline;
  periods: readonly AiSleepPeriod[];
  loading?: boolean;
}) {
  const c = useContext(Theme);
  const { reduceMotion } = useAccessibilityPreferences();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(280);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [foreground, setForeground] = useState(
    AppState.currentState !== "background" &&
      AppState.currentState !== "inactive",
  );
  const breath = useRef(new Animated.Value(0)).current;
  // Keep the native graph stable across the parent's one-second clock renders.
  const { opacity, brainScale } = useMemo(
    () => ({
      opacity: breath.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [1, 0.64, 1],
      }),
      brainScale: breath.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [1, 1.25, 1],
      }),
    }),
    [breath],
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    breath.stopAnimation();
    breath.setValue(0);
    if (!loading || reduceMotion || !foreground) return;
    // A single timing loop stays native; a sequence restarts each cycle on JS.
    const animation = Animated.loop(
      Animated.timing(breath, {
        toValue: 1,
        duration: 1800,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
        isInteraction: false,
      }),
    );
    animation.start();
    return () => {
      animation.stop();
      breath.stopAnimation();
      breath.setValue(0);
    };
  }, [breath, foreground, loading, reduceMotion]);

  const diameter = Math.min(width, 420);
  const centerInRing =
    diameter >= 300 && fontScale <= 1.25 && diameter * 0.38 >= 110 * fontScale;
  const radius = diameter < 300 ? 101 : 118;
  const brainSize = diameter < 300 ? 60 : 70;
  const point = (ratio: number, offset = 0) =>
    sleepSpiralPoint(ratio, offset, radius);
  const strokeWidth = 10;
  const dial = timeline.dial;
  const noonRatio =
    dial.clockLabels.find((label) => label.hour === 12)?.ratio ?? 0.5;
  const progress = (ratio: number) => sleepSpiralProgress(ratio, noonRatio);
  const { ranges, arcs, next, now } = buildAiSleepRingPresentation(
    timeline,
    periods,
  );
  const startDate = new Date(dial.start);
  const endDate = new Date(dial.end);
  const sameDate = calendarDayKey(startDate) === calendarDayKey(endDate);
  const endsAtMidnight =
    endDate.getHours() === 0 &&
    endDate.getMinutes() === 0 &&
    endDate.getSeconds() === 0 &&
    endDate.getMilliseconds() === 0;
  const shortEndpoint = (value: number) =>
    `${formatDate(value, { month: "short", day: "numeric" })} ${formatTime(value)}`;
  const period =
    sameDate || endsAtMidnight
      ? `${formatTime(dial.start)}–${endsAtMidnight ? "24:00" : formatTime(dial.end)}`
      : `${shortEndpoint(dial.start)} – ${shortEndpoint(dial.end)}`;
  const recordedColor = c.isDark ? "#62d59b" : "#167547";
  const predictedColor = c.isDark ? "#ff8c87" : "#c33732";
  const settleColor = "#f4cd61";
  const settleTextColor = c.isDark ? settleColor : "#886200";
  const color = (range: AiSleepRingRange, text = false) =>
    range.kind === "recorded" || range.kind === "ongoing"
      ? recordedColor
      : range.kind === "predicted"
        ? predictedColor
        : text
          ? settleTextColor
          : settleColor;
  const labelLayout = layoutAiSleepRingLabels({
    diameter,
    fontScale,
    // Ten-point track needs six points of clearance from its centreline.
    radius: radius - 4,
    endpoints: ranges
      .flatMap<AiSleepRingEndpoint>((range) => {
        if (
          range.kind === "soothe" &&
          range.sourceStart === range.start &&
          range.sourceEnd === range.end
        )
          return [
            {
              id: `${range.id}-window`,
              rangeId: range.id,
              ratio: (range.startRatio + range.endRatio) / 2,
              text: `${formatTime(range.sourceStart)}–${formatTime(range.sourceEnd!)}`,
              fallback: [
                {
                  id: `${range.id}-start`,
                  rangeId: range.id,
                  ratio: range.startRatio,
                  text: formatTime(range.sourceStart),
                },
                {
                  id: `${range.id}-end`,
                  rangeId: range.id,
                  ratio: range.endRatio,
                  text: formatTime(range.sourceEnd!),
                },
              ],
            },
          ];
        return [
          ...(range.sourceStart === range.start
            ? [
                {
                  id: `${range.id}-start`,
                  rangeId: range.id,
                  ratio: range.startRatio,
                  text: formatTime(range.sourceStart),
                },
              ]
            : []),
          ...(range.sourceEnd === null || range.sourceEnd === range.end
            ? [
                {
                  id: `${range.id}-end`,
                  rangeId: range.id,
                  ratio: range.endRatio,
                  text:
                    range.sourceEnd === null
                      ? t("现在")
                      : range.end === dial.end && endsAtMidnight
                        ? "24:00"
                        : formatTime(range.sourceEnd),
                },
              ]
            : []),
        ];
      })
      .map((endpoint) => ({
        ...endpoint,
        ratio: progress(endpoint.ratio) * 2,
        ...(endpoint.fallback
          ? {
              fallback: endpoint.fallback.map((value) => ({
                ...value,
                ratio: progress(value.ratio) * 2,
              })),
            }
          : {}),
      })),
  });
  const endpointTime = (value: number) =>
    calendarDayKey(new Date(value)) ===
    calendarDayKey(new Date(timeline.dayStart))
      ? formatTime(value)
      : `${formatDate(value)} ${formatTime(value)}`;
  const title = (range: AiSleepRingRange) =>
    range.kind === "soothe"
      ? "AI建议开始哄睡"
      : range.kind === "predicted"
        ? "AI预计睡眠"
        : "已记录睡眠";
  const rangeKey = (range: AiSleepRingRange) =>
    `${range.kind}|${range.sourceStart}|${range.sourceEnd}`;
  const selected = ranges.find((range) => rangeKey(range) === selectedKey);
  const describe = (range: AiSleepRingRange) =>
    `${t(title(range))} · ${endpointTime(range.sourceStart)} – ${range.sourceEnd === null ? t("现在") : endpointTime(range.sourceEnd)}`;
  const showNext = () => {
    if (!ranges.length) return;
    const index = ranges.findIndex((range) => rangeKey(range) === selectedKey);
    setSelectedKey(rangeKey(ranges[(index + 1) % ranges.length]));
  };
  const caption = { color: c.muted, fontSize: 15, lineHeight: 22 };
  const center = next ? (
    <View
      testID={centerInRing ? "ai-sleep-center" : "ai-sleep-next-summary"}
      pointerEvents="none"
      style={{ gap: 4, alignItems: "center" }}
    >
      <T
        style={{
          color: c.muted,
          fontSize: 12,
          lineHeight: 16,
          textAlign: "center",
        }}
      >
        下次预计入睡
      </T>
      <T
        raw
        testID="ai-sleep-next-time"
        style={{
          fontWeight: "700",
          fontSize: 32,
          lineHeight: 38,
          textAlign: "center",
          fontVariant: ["tabular-nums"],
        }}
      >
        {formatTime(Date.parse(next.sleepStart))}
      </T>
      {next.sootheStart ? (
        <T
          raw
          testID="ai-sleep-next-soothe"
          style={{
            color: settleTextColor,
            fontSize: 12,
            lineHeight: 16,
            textAlign: "center",
            fontVariant: ["tabular-nums"],
          }}
        >
          {t("{time} 起可哄睡", {
            time: formatTime(Date.parse(next.sootheStart)),
          })}
        </T>
      ) : null}
    </View>
  ) : null;
  return (
    <View
      testID="ai-sleep-ring-section"
      style={{ gap: 12 }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <T
        raw
        style={{ fontWeight: "600", textAlign: "center" }}
        testID="ai-sleep-period"
      >
        {period}
      </T>
      <Pressable
        testID="ai-sleep-ring"
        accessible
        accessibilityRole="button"
        accessibilityHint={t("轻点时间环，逐段查看完整起止时间。")}
        accessibilityLabel={t(
          "时间环显示{period}。绿色为已记录睡眠，红色为AI预计睡眠，黄色为可开始哄睡。",
          { period },
        )}
        accessibilityValue={{
          text: loading
            ? t("正在获取AI睡眠时段…")
            : selected
              ? describe(selected)
              : next
                ? [
                    `${t("下次预计入睡")} ${formatTime(Date.parse(next.sleepStart))}`,
                    ...(next.sootheStart
                      ? [
                          t("{time} 起可哄睡", {
                            time: formatTime(Date.parse(next.sootheStart)),
                          }),
                        ]
                      : []),
                  ].join("，")
                : t("查看时段"),
        }}
        accessibilityState={{ busy: loading }}
        aria-busy={loading}
        onPress={showNext}
        style={{ alignSelf: "center", width: diameter, height: diameter }}
      >
        <Animated.View
          testID="ai-sleep-ring-pulse"
          pointerEvents="none"
          style={{ position: "absolute", inset: 0, opacity }}
        >
          <Svg
            width={diameter}
            height={diameter}
            viewBox="0 0 320 320"
            accessible={false}
            aria-hidden
          >
            <Path
              testID="ai-sleep-spiral-track"
              d={sleepSpiralPath(0, 1, radius)}
              stroke={c.line}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            {arcs.map((range) => (
              <Path
                key={`${range.id}-${range.fragment}`}
                testID={`ai-sleep-arc-${range.id}${range.fragment ? `-part-${range.fragment}` : ""}`}
                d={sleepSpiralPath(
                  progress(range.startRatio),
                  progress(range.endRatio),
                  radius,
                )}
                stroke={color(range)}
                strokeWidth={strokeWidth}
                strokeLinecap="butt"
                fill="none"
              />
            ))}
          </Svg>
        </Animated.View>
        <Svg
          width={diameter}
          height={diameter}
          viewBox="0 0 320 320"
          accessible={false}
          aria-hidden
          pointerEvents="none"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          {fontScale <= 1.25
            ? dial.clockLabels.map((label) => {
                const p = point(
                  progress(label.ratio),
                  label.hour <= 12 ? 13 : -13,
                );
                return (
                  <SvgText
                    key={label.hour}
                    testID={`ai-sleep-clock-${label.hour}`}
                    x={p.x}
                    y={p.y + 4}
                    fontSize={(10 * fontScale * 320) / diameter}
                    fontFamily={chartFontFamily(Platform.OS)}
                    fill={c.muted}
                    textAnchor="middle"
                  >
                    {String(label.hour).padStart(2, "0")}
                  </SvgText>
                );
              })
            : null}
          {labelLayout.labels.map((label) => {
            const range = ranges.find((range) => range.id === label.rangeId)!;
            const p = point(label.ratio / 2, strokeWidth / 2);
            const dx = p.x - label.x,
              dy = p.y - label.y;
            const factor = Math.min(
              label.width / 2 / Math.max(Math.abs(dx), 1),
              label.height / 2 / Math.max(Math.abs(dy), 1),
            );
            return (
              <React.Fragment key={label.id}>
                <Line
                  x1={p.x}
                  y1={p.y}
                  x2={label.x + dx * factor}
                  y2={label.y + dy * factor}
                  stroke={color(range, true)}
                  strokeWidth={0.8}
                />
                <SvgText
                  testID={`ai-sleep-endpoint-${label.id}`}
                  x={label.x}
                  y={label.y + labelLayout.fontSize * 0.35}
                  fontSize={labelLayout.fontSize}
                  fontWeight="600"
                  fontFamily={chartFontFamily(Platform.OS)}
                  fill={color(range, true)}
                  textAnchor="middle"
                >
                  {label.text}
                </SvgText>
              </React.Fragment>
            );
          })}
          <Circle
            cx={point(progress(dial.nowRatio)).x}
            cy={point(progress(dial.nowRatio)).y}
            r={4.5}
            stroke={c.text}
            strokeWidth={1.8}
            fill={c.card}
          />
        </Svg>
        {loading ? (
          <View
            pointerEvents="none"
            accessible={false}
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Animated.View
              testID="ai-sleep-brain"
              accessible={false}
              aria-hidden
              style={{
                width: brainSize,
                height: brainSize,
                opacity,
                transform: [{ scale: brainScale }],
              }}
            >
              <Svg
                width={brainSize}
                height={brainSize}
                viewBox="0 0 40 40"
                accessible={false}
                aria-hidden
              >
                <Path
                  d="M20 8c-1-3-6-4-8-1-3-1-6 2-5 5-4 2-5 6-3 9-2 4 0 8 4 9 0 5 6 7 9 4 2 0 3-2 3-4V8Zm0 0c1-3 6-4 8-1 3-1 6 2 5 5 4 2 5 6 3 9 2 4 0 8-4 9 0 5-6 7-9 4-2 0-3-2-3-4M12 7c-1 3 0 5 3 6M7 12c0 3 1 5 4 5m-7 4c3-2 6-1 8 1m-4 8c1-3 3-4 6-3m3 7c-2-3-2-6 0-8m11-19c1 3 0 5-3 6m8-1c0 3-1 5-4 5m7 4c-3-2-6-1-8 1m4 8c-1-3-3-4-6-3m-3 7c2-3 2-6 0-8M15 18c3 0 5 2 5 5m5-5c-3 0-5 2-5 5"
                  fill="none"
                  stroke={c.primary}
                  strokeWidth={1.45}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </Animated.View>
          </View>
        ) : center && centerInRing ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: "31%",
              right: "31%",
              top: 0,
              bottom: 0,
              justifyContent: "center",
            }}
          >
            {center}
          </View>
        ) : null}
      </Pressable>
      {!loading && !centerInRing ? center : null}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "center",
          gap: 6,
        }}
      >
        <View
          accessible={false}
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            borderWidth: 2,
            borderColor: c.text,
          }}
        />
        <T style={{ ...caption, textAlign: "center" }}>
          {t("当前时间{time}", { time: formatTime(now) })}
        </T>
      </View>
      <View
        testID="ai-sleep-legend"
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        {[
          [recordedColor, "已睡"],
          [predictedColor, "预计睡眠"],
          [settleColor, "可开始哄睡"],
        ].map(([line, text]) => (
          <View
            key={text}
            style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
          >
            <View
              accessible={false}
              style={{
                width: 17,
                height: 4,
                borderRadius: 2,
                backgroundColor: line,
              }}
            />
            <T style={{ ...caption, fontSize: 13, lineHeight: 18 }}>{text}</T>
          </View>
        ))}
      </View>
      {selected ? (
        <View
          testID="ai-sleep-selected-range"
          accessibilityLiveRegion="polite"
          style={{ gap: 4 }}
        >
          <T style={{ fontWeight: "600", color: color(selected, true) }}>
            {title(selected)}
          </T>
          <T
            raw
            selectable
            style={{ fontVariant: ["tabular-nums"] }}
          >{`${endpointTime(selected.sourceStart)} – ${selected.sourceEnd === null ? t("现在") : endpointTime(selected.sourceEnd)}`}</T>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSelectedKey(null)}
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <T style={{ color: c.primary }}>收起时段详情</T>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
