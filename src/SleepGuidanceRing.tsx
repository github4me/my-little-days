import React, { useContext, useState } from "react";
import { Platform, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import { formatDate, formatTime, t } from "./i18n";
import { calendarDayKey } from "./recordCalendar";
import {
  layoutSleepDialLabels,
  sleepDialLabelsOverlap,
  type SleepDialEndpoint,
} from "./sleepDialLabels";
import {
  sleepTimelineArcPath,
  type SleepGuidanceTimeline,
} from "./sleepGuidanceTimeline";
import { T, Theme } from "./ui";
import { chartFontFamily } from "./chartLayout";

/** Current local half-day; estimated arcs describe starts, never nap lengths. */
export default function SleepGuidanceRing({
  timeline,
  nextWindow,
  windowPassed = false,
  windowText,
}: {
  timeline: SleepGuidanceTimeline;
  nextWindow?: { startEarliest: number; startLatest: number };
  windowPassed?: boolean;
  windowText?: string;
}) {
  const c = useContext(Theme);
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(280);
  const [centerTooTall, setCenterTooTall] = useState(false);
  const diameter = Math.min(width, 360);
  const dial = timeline.dial;
  const period = t(
    dial.period === "am"
      ? "凌晨至中午 · 00:00–12:00"
      : "中午至午夜 · 12:00–24:00",
  );
  // SVG text does not inherit Dynamic Type. Scale it explicitly in physical
  // points and give the dial less space as labels grow, rather than clipping
  // type at the edge or capping the caregiver's chosen size.
  const labelSize = (16 * fontScale * 320) / Math.max(diameter, 1);
  const labelRadius = 160 - labelSize * 0.7;
  const radius = Math.max(
    18,
    Math.min(103, labelRadius - labelSize * 0.65 - 26),
  );
  const outside = fontScale > 1.25 || centerTooTall;
  const point = (ratio: number, radius: number) => ({
    x: 160 + radius * Math.sin(ratio * Math.PI * 2),
    y: 160 - radius * Math.cos(ratio * Math.PI * 2),
  });
  const ranges = [
    ...dial.actual.map((segment, index) => ({
      ...segment,
      id: `actual-${index}`,
      color: "sleep" as const,
      ordinal: 0,
    })),
    ...dial.estimatedStartWindows.map((segment) => ({
      ...segment,
      id: `estimate-${segment.ordinal}`,
      color: "estimate" as const,
      kind: "estimate" as const,
    })),
  ]
    .sort(
      (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
    )
    .map((segment, index) => ({ ...segment, index: index + 1 }));
  const endpoints: SleepDialEndpoint[] = ranges.flatMap((segment) => [
    ...(segment.sourceStart === segment.start
      ? [
          {
            id: `${segment.id}-start`,
            ratio: segment.startRatio,
            text: formatTime(segment.sourceStart),
            color: segment.color,
          },
        ]
      : []),
    ...(segment.sourceEnd === null || segment.sourceEnd === segment.end
      ? [
          {
            id: `${segment.id}-end`,
            ratio: segment.endRatio,
            text:
              segment.sourceEnd === null
                ? t("现在")
                : segment.end === dial.end && dial.period === "pm"
                  ? "24:00"
                  : formatTime(segment.sourceEnd),
            color: segment.color,
          },
        ]
      : []),
  ]);
  const labelLayout = layoutSleepDialLabels({ endpoints, diameter, fontScale });
  const markers = ranges.map((segment) => ({
    ...point(
      (segment.startRatio + segment.endRatio) / 2,
      segment.color === "sleep" ? radius : radius + 16,
    ),
    segment,
  }));
  const markerFontSize = (12 * fontScale * 320) / Math.max(diameter, 1);
  const markerRadius = markerFontSize * 0.95;
  // Dense clusters or accessibility text use the complete native-text ranges.
  // Never squeeze more SVG text into the clock to preserve an annotation.
  const showIndexes =
    labelLayout.mode === "indexed" &&
    fontScale <= 1.25 &&
    markers.every((marker, index) =>
      markers
        .slice(0, index)
        .every(
          (other) =>
            Math.hypot(marker.x - other.x, marker.y - other.y) >=
            markerRadius * 2 + 4,
        ),
    );
  const endpointTime = (value: number) =>
    calendarDayKey(new Date(value)) ===
    calendarDayKey(new Date(timeline.dayStart))
      ? formatTime(value)
      : `${formatDate(value)} ${formatTime(value)}`;
  // A next range in another half-day remains available in the ordinary
  // estimate/details below; this dial must not imply that it is on its clock.
  const centerWindow =
    nextWindow &&
    nextWindow.startLatest > dial.start &&
    nextWindow.startEarliest < dial.end
      ? nextWindow
      : undefined;
  const status = timeline.hasOngoingSleep
    ? "正在睡觉"
    : nextWindow && !centerWindow
      ? "参考窗口在另一时段"
      : "暂无参考时间窗";
  const center = (
    <View
      testID="sleep-ring-center"
      style={{ gap: 6, alignItems: "center" }}
      onLayout={(event) => {
        if (!outside && event.nativeEvent.layout.height > diameter * 0.49)
          setCenterTooTall(true);
      }}
    >
      <T
        style={{
          color: c.muted,
          fontSize: 15,
          lineHeight: 21,
          textAlign: "center",
        }}
      >
        {centerWindow
          ? windowPassed
            ? "已过的参考窗口"
            : "下一次睡眠参考"
          : "今日睡眠"}
      </T>
      <T
        raw={!!centerWindow}
        style={{
          fontSize: centerWindow ? 24 : 20,
          lineHeight: 30,
          fontWeight: "700",
          textAlign: "center",
          fontVariant: ["tabular-nums"],
        }}
      >
        {centerWindow
          ? (windowText ??
            `${formatTime(centerWindow.startEarliest)}–${formatTime(centerWindow.startLatest)}`)
          : status}
      </T>
    </View>
  );
  return (
    <View
      style={{ gap: 8, alignItems: "center" }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <T
        raw
        testID="sleep-ring-period"
        style={{
          fontSize: 15,
          lineHeight: 22,
          fontWeight: "600",
          textAlign: "center",
        }}
      >
        {period}
      </T>
      <View style={{ width: diameter, height: diameter }}>
        <View
          testID="sleep-guidance-ring"
          accessible
          accessibilityRole="image"
          accessibilityLabel={t(
            "时间环仅显示{period}，睡眠和入睡窗口的起止时间列在下方。",
            { period },
          )}
        >
          <Svg
            width={diameter}
            height={diameter}
            viewBox="0 0 320 320"
            accessible={false}
            aria-hidden
          >
            <Circle
              cx={160}
              cy={160}
              r={radius}
              stroke={c.line}
              strokeWidth={12}
              fill="none"
            />
            {dial.actual.map((segment, index) => (
              <Path
                key={`${segment.kind}-${index}`}
                testID={`sleep-ring-actual-${index}`}
                d={sleepTimelineArcPath({
                  centerX: 160,
                  centerY: 160,
                  radius,
                  ...segment,
                })}
                stroke={c.chartSleepLine}
                strokeWidth={12}
                strokeLinecap="butt"
                fill="none"
              />
            ))}
            {dial.estimatedStartWindows.map((window) => (
              <Path
                key={window.ordinal}
                testID={`sleep-ring-estimate-${window.ordinal}`}
                d={sleepTimelineArcPath({
                  centerX: 160,
                  centerY: 160,
                  radius: radius + 16,
                  ...window,
                })}
                stroke={c.primary}
                strokeWidth={7}
                strokeDasharray="3 3"
                strokeLinecap="butt"
                fill="none"
              />
            ))}
            {dial.clockLabels.map((label) => {
              const p = point(label.ratio, labelRadius);
              const tickStart = point(label.ratio, radius - 12);
              const tickEnd = point(label.ratio, radius - 7);
              return (
                <React.Fragment key={label.hour}>
                  <Line
                    x1={tickStart.x}
                    y1={tickStart.y}
                    x2={tickEnd.x}
                    y2={tickEnd.y}
                    stroke={c.muted}
                    strokeWidth={1}
                  />
                  {!labelLayout.labels.some((endpoint) =>
                    sleepDialLabelsOverlap(endpoint, {
                      x: p.x,
                      y: p.y,
                      width: labelSize * 1.3,
                      height: labelSize * 1.3,
                    }),
                  ) ? (
                    <SvgText
                      x={p.x}
                      y={p.y + labelSize * 0.35}
                      fontSize={labelSize}
                      fontFamily={chartFontFamily(Platform.OS)}
                      fontWeight="500"
                      fill={c.muted}
                      textAnchor="middle"
                    >
                      {String(label.hour).padStart(2, "0")}
                    </SvgText>
                  ) : null}
                </React.Fragment>
              );
            })}
            {ranges.flatMap((segment) => {
              const continuedStart = segment.sourceStart < dial.start;
              const continuedEnd =
                segment.sourceEnd !== null && segment.sourceEnd > dial.end;
              const r = segment.color === "sleep" ? radius : radius + 16;
              const stroke =
                segment.color === "sleep" ? c.chartSleepLine : c.primary;
              // A small continuation chevron identifies clipping, not a new
              // sleep start/end. Full original endpoints remain in text below.
              return [
                continuedStart ? 0 : null,
                continuedEnd ? 1 : null,
              ].flatMap((ratio, index) => {
                if (ratio === null) return [];
                const p = point(ratio, r);
                return [
                  <Path
                    key={`${segment.id}-continuation-${index}`}
                    testID={`sleep-ring-continuation-${segment.id}-${index}`}
                    d={`M ${p.x - 4} ${p.y - 4} L ${p.x + 1} ${p.y} L ${p.x - 4} ${p.y + 4}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={2}
                  />,
                ];
              });
            })}
            {labelLayout.labels.map((label) => {
              const stroke =
                label.color === "sleep" ? c.chartSleepLine : c.primary;
              const p = point(
                label.ratio,
                radius + (label.color === "sleep" ? 8 : 21),
              );
              const q = point(label.ratio, 130);
              return (
                <React.Fragment key={label.id}>
                  <Line
                    x1={p.x}
                    y1={p.y}
                    x2={q.x}
                    y2={q.y}
                    stroke={stroke}
                    strokeWidth={1}
                  />
                  <SvgText
                    testID={`sleep-ring-endpoint-${label.id}`}
                    x={label.x}
                    y={label.y + labelLayout.fontSize * 0.35}
                    fontFamily={chartFontFamily(Platform.OS)}
                    fontSize={labelLayout.fontSize}
                    fill={stroke}
                    textAnchor="middle"
                  >
                    {label.text}
                  </SvgText>
                </React.Fragment>
              );
            })}
            {showIndexes
              ? markers.map(({ x, y, segment }) => (
                  <React.Fragment key={`marker-${segment.id}`}>
                    <Circle
                      cx={x}
                      cy={y}
                      r={markerRadius}
                      fill={c.card}
                      stroke={
                        segment.color === "sleep" ? c.chartSleepLine : c.primary
                      }
                      strokeWidth={1.5}
                    />
                    <SvgText
                      testID={`sleep-ring-index-${segment.id}`}
                      x={x}
                      y={y + markerFontSize * 0.35}
                      fontSize={markerFontSize}
                      fontFamily={chartFontFamily(Platform.OS)}
                      fill={c.text}
                      textAnchor="middle"
                    >
                      {segment.index}
                    </SvgText>
                  </React.Fragment>
                ))
              : null}
            <Circle
              cx={point(dial.nowRatio, radius).x}
              cy={point(dial.nowRatio, radius).y}
              r={6}
              stroke={c.card}
              strokeWidth={2}
              fill={c.primary}
            />
          </Svg>
        </View>
        {!outside ? (
          <View
            style={{
              position: "absolute",
              left: "22%",
              right: "22%",
              top: 0,
              bottom: 0,
              justifyContent: "center",
            }}
          >
            {center}
          </View>
        ) : null}
      </View>
      {outside ? center : null}
      <T style={{ color: c.muted, fontSize: 14, lineHeight: 21 }}>
        {t("当前时间{time}", {
          time: formatTime(
            timeline.dayStart +
              timeline.nowRatio * (timeline.dayEnd - timeline.dayStart),
          ),
        })}
      </T>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12,
          justifyContent: "center",
        }}
      >
        <T style={{ color: c.chartSleepLine, fontSize: 14, lineHeight: 21 }}>
          实线：已记录睡眠
        </T>
        <T style={{ color: c.primary, fontSize: 14, lineHeight: 21 }}>
          虚线：预计入睡窗口
        </T>
      </View>
      <View
        testID="sleep-ring-ranges"
        style={{ gap: 12, alignSelf: "stretch", paddingTop: 8 }}
      >
        <T style={{ fontSize: 15, lineHeight: 22, fontWeight: "600" }}>
          本时段起止时间
        </T>
        {showIndexes && ranges.length ? (
          <T style={{ color: c.muted, fontSize: 14, lineHeight: 21 }}>
            编号对应下方起止时间。
          </T>
        ) : null}
        {!ranges.length ? (
          <T style={{ color: c.muted, fontSize: 15, lineHeight: 22 }}>
            本时段暂无睡眠记录或入睡窗口。
          </T>
        ) : null}
        {ranges.map((segment) => (
          <View
            key={segment.id}
            testID={`sleep-ring-range-${segment.id}`}
            style={{ gap: 3 }}
          >
            <T
              style={{
                color: segment.color === "sleep" ? c.chartSleepLine : c.primary,
                fontSize: 15,
                lineHeight: 22,
                fontWeight: "600",
              }}
            >
              {t(
                segment.color === "sleep" ? "睡眠 {index}" : "入睡窗口 {index}",
                { index: segment.index },
              )}
            </T>
            {segment.sourceStart < dial.start ||
            (segment.sourceEnd !== null && segment.sourceEnd > dial.end) ? (
              <T style={{ color: c.muted, fontSize: 14, lineHeight: 21 }}>
                跨越本时段边界，以下为完整起止时间。
              </T>
            ) : null}
            <T
              style={{
                fontSize: 15,
                lineHeight: 22,
                fontVariant: ["tabular-nums"],
              }}
            >
              {t(
                segment.color === "sleep" ? "开始：{time}" : "最早入睡：{time}",
                { time: endpointTime(segment.sourceStart) },
              )}
            </T>
            <T
              style={{
                fontSize: 15,
                lineHeight: 22,
                fontVariant: ["tabular-nums"],
              }}
            >
              {t(
                segment.sourceEnd === null
                  ? "至今：{time}（进行中）"
                  : segment.color === "sleep"
                    ? "结束：{time}"
                    : "最晚入睡：{time}",
                { time: endpointTime(segment.sourceEnd ?? segment.end) },
              )}
            </T>
          </View>
        ))}
        {dial.estimatedStartWindows.length ? (
          <T style={{ color: c.muted, fontSize: 14, lineHeight: 21 }}>
            入睡窗口表示可能开始睡觉的范围，不是预计睡眠时长。
          </T>
        ) : null}
      </View>
    </View>
  );
}
