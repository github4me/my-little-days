import React, { useContext, useMemo, useState } from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import CareIcon from "./CareIcon";
import type { Entry } from "./domain";
import {
  elapsed,
  formatDate,
  formatNumber,
  formatTime,
  t,
  useI18n,
} from "./i18n";
import { calendarDayKey, shiftCalendarDay } from "./recordCalendar";
import {
  buildRoutineTimeline,
  routineDayEntries,
  type RoutineDay,
} from "./routineTimeline";
import { Card, T, Theme } from "./ui";

const plotHeight = 360;
const plotInset = 8;
const clockY = (minute: number) => plotInset + (minute / 1440) * plotHeight;

function Chevron({
  direction,
  color,
}: {
  direction: "left" | "right" | "up" | "down";
  color: string;
}) {
  const paths = {
    left: "M11 3 L5 8 L11 13",
    right: "M5 3 L11 8 L5 13",
    up: "M3 11 L8 5 L13 11",
    down: "M3 5 L8 11 L13 5",
  };
  return (
    <Svg
      width={16}
      height={16}
      viewBox="0 0 16 16"
      accessible={false}
      aria-hidden
    >
      <Path
        d={paths[direction]}
        stroke={color}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** A read-only view of the current records; it never caches or changes entries. */
export default function RoutineTimelineSection({
  entries,
  now,
  authorLabel,
  defaultExpanded = false,
}: {
  entries: Entry[];
  now: number;
  authorLabel?: (id: string) => string;
  defaultExpanded?: boolean;
}) {
  const c = useContext(Theme);
  const [expanded, setExpanded] = useState(defaultExpanded);
  return (
    <View testID="record-routine-section">
      <Card style={{ padding: 16 }}>
        <Pressable
          testID="record-routine-toggle"
          accessibilityRole="button"
          accessibilityLabel={t(expanded ? "收起{section}" : "展开{section}", {
            section: t("作息规律"),
          })}
          accessibilityState={{ expanded }}
          aria-expanded={expanded}
          onPress={() => setExpanded((value) => !value)}
          style={({ pressed }) => ({
            minHeight: 44,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            opacity: pressed ? 0.72 : 1,
          })}
        >
          <T style={{ flex: 1, fontSize: 18, fontWeight: "700" }}>作息规律</T>
          <Chevron direction={expanded ? "up" : "down"} color={c.primary} />
        </Pressable>
        {expanded ? (
          <RoutineContent
            entries={entries}
            now={now}
            authorLabel={authorLabel}
          />
        ) : null}
      </Card>
    </View>
  );
}

function RoutineContent({
  entries,
  now,
  authorLabel,
}: {
  entries: Entry[];
  now: number;
  authorLabel?: (id: string) => string;
}) {
  const c = useContext(Theme);
  useI18n();
  const { fontScale } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [width, setWidth] = useState(300);
  const endDate = shiftCalendarDay(new Date(now), -page * 7);
  const endKey = calendarDayKey(endDate);
  const endTimestamp = endDate.getTime();
  // The chart displays minute precision. New entries still invalidate
  // immediately; historical pages need no clock-driven data recalculation.
  const clockBucket = page === 0 ? Math.floor(now / 60000) : null;
  const days = useMemo(
    () => buildRoutineTimeline(entries, endDate, now),
    [entries, endTimestamp, clockBucket],
  );
  if (!days.length)
    return (
      <T style={{ fontSize: 14, color: c.muted }}>这七天没有睡眠或喂奶记录</T>
    );
  const todayKey = calendarDayKey(new Date(now));
  const selectedDay = days.find((day) => day.key === selectedKey);
  const axisWidth = Math.ceil(32 * fontScale);
  const headerHeight = Math.ceil(52 * Math.max(1, fontScale));
  // Dates are equal-width categories, independent of the number of feeds.
  // Preserve full-sized dots, true times and 44pt day targets.
  const columnWidth = Math.max(
    Math.ceil(44 * Math.max(1, fontScale)),
    (width - axisWidth) / days.length,
  );
  const totalPlotWidth = columnWidth * days.length;
  const timeMinute = new Date(now).getHours() * 60 + new Date(now).getMinutes();
  const hasRecords = days.some((day) => day.sleeps.length || day.feeds.length);
  function changePage(next: number) {
    setPage(Math.max(0, next));
    setSelectedKey(null);
  }
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Pressable
          testID="routine-previous"
          accessibilityRole="button"
          accessibilityLabel={t("上一组七天")}
          onPress={() => changePage(page + 1)}
          style={({ pressed }) => ({
            minWidth: 44,
            minHeight: 44,
            justifyContent: "center",
            alignItems: "center",
            opacity: pressed ? 0.72 : 1,
          })}
        >
          <Chevron direction="left" color={c.primary} />
        </Pressable>
        <T
          raw
          selectable
          style={{
            flex: 1,
            textAlign: "center",
            fontSize: 14,
            fontWeight: "600",
          }}
        >
          {formatDate(days[0].date, {
            month: "short",
            day: "numeric",
            year:
              days[0].date.getFullYear() !== days[6].date.getFullYear()
                ? "numeric"
                : undefined,
          })}{" "}
          –{" "}
          {formatDate(days[6].date, {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </T>
        <Pressable
          testID="routine-next"
          accessibilityRole="button"
          accessibilityLabel={t("下一组七天")}
          accessibilityState={{ disabled: page === 0 }}
          disabled={page === 0}
          onPress={() => changePage(page - 1)}
          style={({ pressed }) => ({
            minWidth: 44,
            minHeight: 44,
            justifyContent: "center",
            alignItems: "center",
            opacity: page === 0 ? 0.4 : pressed ? 0.72 : 1,
          })}
        >
          <Chevron direction="right" color={c.primary} />
        </Pressable>
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Svg width={14} height={14} accessible={false} aria-hidden>
            <Rect
              x={1}
              y={1}
              width={12}
              height={12}
              rx={3}
              fill={c.chartSleep}
              stroke={c.chartSleepLine}
            />
          </Svg>
          <T style={{ fontSize: 13, color: c.muted }}>睡眠</T>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Svg width={14} height={14} accessible={false} aria-hidden>
            <Circle cx={7} cy={7} r={4.5} fill={c.chartFeed} stroke={c.icon} />
          </Svg>
          <T style={{ fontSize: 13, color: c.muted }}>喂奶</T>
        </View>
        <Pressable
          testID="routine-today"
          accessibilityRole="button"
          accessibilityLabel={t("今天")}
          onPress={() => changePage(0)}
          style={({ pressed }) => ({
            marginLeft: "auto",
            minWidth: 44,
            minHeight: 44,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.72 : 1,
          })}
        >
          <T style={{ fontSize: 13, color: c.primary, fontWeight: "600" }}>
            今天
          </T>
        </Pressable>
      </View>
      {!hasRecords ? (
        <T style={{ fontSize: 14, color: c.muted }}>这七天没有睡眠或喂奶记录</T>
      ) : null}
      <View
        testID="record-routine-chart"
        accessibilityLabel={t("睡眠与喂奶时间")}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ marginHorizontal: -12, flexDirection: "row" }}
      >
        <View
          testID="routine-time-axis"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: axisWidth,
            height: headerHeight + plotHeight + plotInset * 2,
          }}
        >
          {Array.from({ length: 9 }, (_, index) => index * 3).map((hour) => (
            <T
              key={hour}
              raw
              style={{
                position: "absolute",
                top: headerHeight + clockY(hour * 60) - 8 * fontScale,
                right: 5,
                fontSize: 11,
                lineHeight: 16,
                fontVariant: ["tabular-nums"],
                color: c.muted,
              }}
            >
              {formatNumber(hour, { minimumIntegerDigits: 2 })}
            </T>
          ))}
        </View>
        <ScrollView
          key={endKey}
          testID="routine-horizontal-scroll"
          horizontal
          showsHorizontalScrollIndicator={
            totalPlotWidth > width - axisWidth + 1
          }
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 5 }}
        >
          {days.map((day, index) => {
            const selected = day.key === selectedKey;
            const today = day.key === todayKey;
            const shortDate = formatDate(day.date, {
              month: "numeric",
              day: "numeric",
            });
            const fullDate = formatDate(day.date, {
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "long",
            });
            const dayLabel = t("{date}，已记录睡眠{duration}，{count}次喂奶", {
              date: fullDate,
              duration: elapsed(day.sleepMinutes * 60000),
              count: day.feeds.length,
            });
            return (
              <Pressable
                key={day.key}
                testID={`routine-day-${day.key}`}
                accessibilityRole="button"
                accessibilityLabel={dayLabel}
                accessibilityHint={t("查看{date}的作息记录", {
                  date: fullDate,
                })}
                accessibilityState={{ selected }}
                aria-selected={selected}
                onPress={() =>
                  setSelectedKey((value) =>
                    value === day.key ? null : day.key,
                  )
                }
                style={({ pressed }) => ({
                  width: columnWidth,
                  backgroundColor: selected
                    ? c.soft
                    : index % 2
                      ? c.bg
                      : c.card,
                  opacity: pressed ? 0.8 : 1,
                  borderTopWidth: 2,
                  borderTopColor: selected || today ? c.primary : c.line,
                })}
              >
                <View
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    height: headerHeight - 2,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <T
                    raw
                    numberOfLines={1}
                    style={{
                      fontSize: 11,
                      lineHeight: 16,
                      color: today || selected ? c.primary : c.muted,
                    }}
                  >
                    {formatDate(day.date, { weekday: "short" })}
                  </T>
                  <T
                    raw
                    numberOfLines={1}
                    style={{
                      fontSize: 12,
                      lineHeight: 18,
                      fontWeight: today || selected ? "700" : "500",
                      color: today || selected ? c.primary : c.text,
                    }}
                  >
                    {shortDate}
                    {day.dayMinutes !== 1440 ? "*" : ""}
                  </T>
                </View>
                <Svg
                  width={columnWidth}
                  height={plotHeight + plotInset * 2}
                  accessible={false}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  aria-hidden
                >
                  {today && day.dayMinutes === 1440 ? (
                    <Rect
                      x={0}
                      y={clockY(timeMinute)}
                      width={columnWidth}
                      height={plotHeight * (1 - timeMinute / 1440)}
                      fill={c.input}
                    />
                  ) : null}
                  {Array.from({ length: 9 }, (_, tick) => tick * 3).map(
                    (hour) => (
                      <Line
                        key={hour}
                        x1={0}
                        x2={columnWidth}
                        y1={clockY(hour * 60)}
                        y2={clockY(hour * 60)}
                        stroke={c.line}
                      />
                    ),
                  )}
                  {day.sleeps.map((sleep) => {
                    const laneWidth = (columnWidth - 10) / sleep.laneCount;
                    const x = 5 + laneWidth * sleep.lane;
                    const y = clockY(sleep.clockStartMinute);
                    const height =
                      ((sleep.clockEndMinute - sleep.clockStartMinute) / 1440) *
                      plotHeight;
                    return (
                      <React.Fragment key={sleep.id}>
                        <Rect
                          testID={`routine-sleep-${sleep.entry.id}`}
                          x={x}
                          y={y}
                          width={Math.max(1, laneWidth - 2)}
                          height={height}
                          rx={Math.min(3, height / 2)}
                          fill={
                            sleep.lane % 2
                              ? c.chartSleepAlternate
                              : c.chartSleep
                          }
                          stroke={c.chartSleepLine}
                          strokeWidth={c.isHighContrast ? 1.5 : 1}
                          strokeDasharray={sleep.running ? "3 2" : undefined}
                        />
                        {sleep.continuesBefore ? (
                          <Path
                            d={`M${x + laneWidth / 2 - 2} ${y + 3} l2 -2 l2 2`}
                            stroke={c.chartSleepLine}
                            strokeWidth={1.2}
                            fill="none"
                          />
                        ) : null}
                        {sleep.continuesAfter ? (
                          <Path
                            d={`M${x + laneWidth / 2 - 2} ${y + height - 3} l2 2 l2 -2`}
                            stroke={c.chartSleepLine}
                            strokeWidth={1.2}
                            fill="none"
                          />
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                  {day.feeds.map((feed) => (
                    <Circle
                      testID={`routine-feed-${feed.entry.id}`}
                      key={feed.id}
                      cx={columnWidth / 2}
                      cy={clockY(feed.clockMinute)}
                      r={4.5}
                      fill={c.chartFeed}
                      stroke={c.icon}
                      strokeWidth={c.isHighContrast ? 2 : 1.2}
                    />
                  ))}
                  {today ? (
                    <>
                      <Line
                        x1={0}
                        x2={columnWidth}
                        y1={clockY(timeMinute)}
                        y2={clockY(timeMinute)}
                        stroke={c.primary}
                        strokeWidth={1.5}
                      />
                      <Circle
                        cx={columnWidth - 3}
                        cy={clockY(timeMinute)}
                        r={2}
                        fill={c.primary}
                      />
                    </>
                  ) : null}
                </Svg>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      {page === 0 ? (
        <T raw style={{ fontSize: 12, color: c.muted, textAlign: "right" }}>
          {t("当前时间")} {formatTime(now)}
        </T>
      ) : null}
      {days
        .filter((day) => day.dayMinutes !== 1440)
        .map((day) => (
          <T key={day.key} raw style={{ fontSize: 12, color: c.muted }}>
            * {formatDate(day.date, { month: "short", day: "numeric" })} ·{" "}
            {t("当地时钟变更，当天为 {hours} 小时", {
              hours: day.dayMinutes / 60,
            })}
          </T>
        ))}
      {selectedDay ? (
        <DayDetails day={selectedDay} now={now} authorLabel={authorLabel} />
      ) : null}
    </View>
  );
}

function DayDetails({
  day,
  now,
  authorLabel,
}: {
  day: RoutineDay;
  now: number;
  authorLabel?: (id: string) => string;
}) {
  const c = useContext(Theme);
  const events = routineDayEntries(day);
  return (
    <View
      testID="routine-day-details"
      style={{
        borderTopWidth: 1,
        borderColor: c.line,
        paddingTop: 12,
        gap: 12,
      }}
    >
      <T
        raw
        accessibilityRole="header"
        style={{ fontSize: 16, fontWeight: "600" }}
      >
        {t("{date} 的作息", {
          date: formatDate(day.date, {
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
        })}
      </T>
      <T raw selectable style={{ fontSize: 13, color: c.muted }}>
        {t("睡眠")} {elapsed(day.sleepMinutes * 60000)} · {t("喂奶")}{" "}
        {formatNumber(day.feeds.length)}
      </T>
      {!events.length ? (
        <T style={{ color: c.muted, fontSize: 14 }}>当天没有睡眠或喂奶记录</T>
      ) : null}
      {events.map((entry) => {
        const start = Date.parse(entry.start);
        const isSleep = entry.type === "sleep";
        const finish = entry.end
          ? Math.min(now, Date.parse(entry.end))
          : isSleep || entry.feedRunning
            ? now
            : start;
        const overnight =
          isSleep &&
          calendarDayKey(new Date(start)) !== calendarDayKey(new Date(finish));
        const showOffset =
          day.dayMinutes !== 1440 ||
          new Date(start).getTimezoneOffset() !==
            new Date(finish).getTimezoneOffset();
        const clock = (time: number) => {
          const timeLabel = showOffset
            ? formatDate(time, {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
                timeZoneName: "shortOffset",
              })
            : formatTime(time);
          return overnight
            ? `${formatDate(time, { year: "numeric", month: "numeric", day: "numeric" })} ${timeLabel}`
            : timeLabel;
        };
        const title = isSleep
          ? `${t("睡眠")} · ${elapsed(finish - start)}`
          : entry.amount === undefined
            ? t("亲喂")
            : `${t("喂奶")} · ${formatNumber(entry.amount)} mL`;
        return (
          <View
            key={entry.id}
            style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}
          >
            <View style={{ paddingTop: 2 }}>
              <CareIcon
                kind={isSleep ? "sleep" : "feed"}
                size={18}
                color={c.icon}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T raw selectable style={{ fontSize: 15, fontWeight: "600" }}>
                {title}
              </T>
              <T raw selectable style={{ fontSize: 13, color: c.muted }}>
                {isSleep
                  ? `${clock(start)} – ${entry.end ? clock(finish) : t("进行中")}`
                  : clock(start)}
              </T>
              {authorLabel ? (
                <T raw style={{ fontSize: 12, color: c.muted }}>
                  {authorLabel(entry.id)}
                </T>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
