import React, { useContext, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  type GestureResponderEvent,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from "react-native-svg";
import { useI18n } from "./i18n";
import { formatEditableNumber, formatDisplayNumber } from "./localeNumbers";
import { Button, T, Theme } from "./ui";
import { chartFontFamily } from "./chartLayout";
import {
  dragMilkAmount,
  isMilkAmount,
  milkScaleMaximum,
  milkScaleTicks,
  parseMilkAmount,
  stepMilkAmount,
} from "./milkAmount";
import { DEFAULT_BOTTLE_CAPACITY } from "./bottleCapacity";

const VIEW_WIDTH = 336;
const VIEW_HEIGHT = 360;
const TRACK_TOP = 132;
const TRACK_BOTTOM = 328;
const SIDES = ["left", "right"] as const;
type DragSide = (typeof SIDES)[number];

/** Inline content for the existing recording modal; never opens a second sheet. */
export function MilkAmountPicker({
  initialAmount,
  bottleCapacity = DEFAULT_BOTTLE_CAPACITY,
  onCancel,
  onConfirm,
}: {
  initialAmount: number;
  bottleCapacity?: number;
  onCancel: () => void;
  onConfirm: (amount: number) => void;
}) {
  const c = useContext(Theme);
  const { t, formattingLocale } = useI18n();
  const initial = isMilkAmount(initialAmount)
    ? initialAmount
    : Math.min(120, milkScaleMaximum(0, bottleCapacity));
  const [text, setText] = useState(() =>
    formatEditableNumber(initial, formattingLocale),
  );
  const [maximum] = useState(() => milkScaleMaximum(initial, bottleCapacity));
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [figureWidth, setFigureWidth] = useState(VIEW_WIDTH);
  const [inputWidth, setInputWidth] = useState(VIEW_WIDTH);
  // Preserve Dynamic Type up to the width available for all digits and caret.
  // UITextField otherwise scrolls the leading digits offscreen at AX sizes.
  const inputFontScale = Math.max(
    1,
    (inputWidth - 32) / (40 * Math.max(4, Array.from(text).length) * 0.75),
  );
  // Yoga applies maxWidth after aspectRatio on this RN version. Use measured
  // width so the SVG and the gesture track share exactly the same geometry.
  const figureHeight = (figureWidth * VIEW_HEIGHT) / VIEW_WIDTH;
  const input = useRef<TextInput>(null);
  const gesture = useRef<{
    side: DragSide;
    identifier: string;
    y: number;
    amount: number;
    maximum: number;
    height: number;
  } | null>(null);
  const closed = useRef(false);
  const amount = parseMilkAmount(text, formattingLocale, maximum);
  const lastValid = useRef(initial);
  if (amount !== null) lastValid.current = amount;
  const shown = amount ?? lastValid.current;
  const level =
    TRACK_BOTTOM - Math.min(1, shown / maximum) * (TRACK_BOTTOM - TRACK_TOP);
  const valid = amount !== null;

  function change(value: number) {
    setText(formatEditableNumber(value, formattingLocale));
  }
  function step(direction: -1 | 1) {
    if (amount !== null && !gesture.current && !closed.current)
      change(stepMilkAmount(amount, direction, maximum));
  }
  function begin(side: DragSide, event: GestureResponderEvent) {
    if (
      amount === null ||
      closed.current ||
      gesture.current ||
      event.nativeEvent.touches.length > 1
    )
      return;
    Keyboard.dismiss();
    input.current?.blur();
    setEditing(false);
    gesture.current = {
      side,
      identifier: event.nativeEvent.identifier,
      y: event.nativeEvent.pageY,
      amount,
      maximum,
      height: (figureHeight * (TRACK_BOTTOM - TRACK_TOP)) / VIEW_HEIGHT,
    };
    setDragging(true);
  }
  function move(side: DragSide, event: GestureResponderEvent, ending = false) {
    const active = gesture.current;
    if (!active || active.side !== side || closed.current) return false;
    // One finger owns the shared value until it ends. A second finger on
    // either rail must not replace its origin or cause a jump on release.
    const touches = ending
      ? event.nativeEvent.changedTouches
      : event.nativeEvent.touches;
    const point = touches.find(
      (touch) => touch.identifier === active.identifier,
    );
    if (!point) return false;
    change(
      dragMilkAmount(
        active.amount,
        point.pageY - active.y,
        active.height,
        active.maximum,
      ),
    );
    return true;
  }
  function end(side: DragSide, event: GestureResponderEvent) {
    if (!move(side, event, true)) return;
    gesture.current = null;
    setDragging(false);
  }
  function cancel() {
    if (closed.current) return;
    closed.current = true;
    gesture.current = null;
    Keyboard.dismiss();
    onCancel();
  }
  function confirm() {
    // Re-read the text; never commit a stale valid value behind invalid input.
    const selected = parseMilkAmount(text, formattingLocale, maximum);
    if (closed.current || gesture.current || selected === null) return;
    closed.current = true;
    Keyboard.dismiss();
    onConfirm(selected);
  }
  const webKeys =
    Platform.OS === "web"
      ? ({
          // RN web does not map native accessibilityValue/State to ARIA.
          "aria-valuemin": 0,
          "aria-valuemax": maximum,
          "aria-valuenow": shown,
          "aria-valuetext": `${formatDisplayNumber(shown, formattingLocale)} mL`,
          "aria-disabled": !valid,
          "aria-orientation": "vertical",
          onKeyDown: (event: { key: string; preventDefault: () => void }) => {
            if (
              ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].includes(
                event.key,
              )
            ) {
              event.preventDefault();
              step(
                event.key === "ArrowUp" || event.key === "ArrowRight" ? 1 : -1,
              );
            }
          },
        } as ViewProps)
      : {};
  const ticks = milkScaleTicks(maximum).map((value) => ({
    value,
    y: TRACK_BOTTOM - ((TRACK_BOTTOM - TRACK_TOP) * value) / maximum,
  }));
  const body =
    "M113 108 H222 Q245 108 245 137 V311 Q245 342 218 342 H117 Q90 342 90 311 V137 Q90 108 113 108 Z";

  return (
    <KeyboardAvoidingView
      testID="milk-amount-picker"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: c.card }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderBottomWidth: 1,
          borderColor: c.line,
        }}
      >
        <Pressable
          testID="milk-amount-cancel"
          onPress={cancel}
          accessibilityRole="button"
          accessibilityLabel={t("取消")}
          style={{ minWidth: 44, minHeight: 44, justifyContent: "center" }}
        >
          <T style={{ color: c.primary }}>{t("取消")}</T>
        </Pressable>
        <T
          accessibilityRole="header"
          style={{ fontWeight: "700", flex: 1, textAlign: "center" }}
        >
          {t("选择奶量")}
        </T>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView
        scrollEnabled={!dragging}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        contentContainerStyle={{
          padding: 20,
          gap: 16,
          width: "100%",
          maxWidth: 440,
          alignSelf: "center",
        }}
      >
        <View style={{ alignItems: "center", gap: 4 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              justifyContent: "center",
              width: "100%",
              gap: 8,
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <TextInput
                ref={input}
                testID="milk-amount-input"
                value={text}
                editable={!dragging}
                onChangeText={setText}
                onFocus={() => setEditing(true)}
                onBlur={() => setEditing(false)}
                onLayout={(event) => {
                  const width = event.nativeEvent.layout.width;
                  if (Number.isFinite(width) && width > 0) setInputWidth(width);
                }}
                accessibilityLabel={`${t("实际喝奶量")} · mL`}
                accessibilityHint={t("点击数字可直接输入")}
                aria-invalid={!valid}
                keyboardType="decimal-pad"
                inputMode="decimal"
                keyboardAppearance={c.isDark ? "dark" : "light"}
                selectTextOnFocus
                allowFontScaling
                maxFontSizeMultiplier={inputFontScale}
                selectionColor={c.primary}
                style={{
                  color: editing ? c.text : "transparent",
                  backgroundColor: c.input,
                  borderBottomColor: valid ? c.controlLine : c.danger,
                  borderBottomWidth: 1,
                  borderRadius: 8,
                  fontSize: 40,
                  fontWeight: "700",
                  minHeight: 56,
                  width: "100%",
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  textAlign: "center",
                }}
              />
              {!editing && (
                <View
                  pointerEvents="none"
                  accessible={false}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    left: 12,
                    right: 12,
                    justifyContent: "center",
                  }}
                >
                  {/* UITextField can retain a horizontal caret offset after a
                      controlled update. A fitted readout never hides digits
                      while dragging; the native field still owns editing/AX. */}
                  <T
                    raw
                    testID="milk-amount-display"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.25}
                    style={{
                      color: c.text,
                      fontSize: 40,
                      lineHeight: 48,
                      fontWeight: "700",
                      textAlign: "center",
                    }}
                  >
                    {text}
                  </T>
                </View>
              )}
            </View>
            <T raw style={{ color: c.muted }}>
              mL
            </T>
          </View>
          <T style={{ color: c.muted, textAlign: "center", fontSize: 15 }}>
            {t("点击数字可直接输入")}
          </T>
          {!valid && (
            <T
              accessibilityRole="alert"
              style={{ color: c.danger, textAlign: "center" }}
            >
              {t("请输入 0–{maximum} mL 之间的奶量。", {
                maximum: formatDisplayNumber(maximum, formattingLocale),
              })}
            </T>
          )}
        </View>
        <View
          testID="milk-amount-slider"
          accessible
          focusable
          accessibilityRole="adjustable"
          accessibilityLabel={t("奶量滑块")}
          accessibilityHint={t("向上增加，向下减少，每次 5 mL")}
          accessibilityState={{ disabled: !valid }}
          accessibilityValue={{
            min: 0,
            max: maximum,
            now: shown,
            text: `${formatDisplayNumber(shown, formattingLocale)} mL`,
          }}
          accessibilityActions={[
            { name: "increment", label: t("增加奶量") },
            { name: "decrement", label: t("减少奶量") },
          ]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === "increment") step(1);
            else if (event.nativeEvent.actionName === "decrement") step(-1);
          }}
          {...webKeys}
          onLayout={(event) => setFigureWidth(event.nativeEvent.layout.width)}
          style={{
            width: "100%",
            maxWidth: VIEW_WIDTH,
            height: figureHeight,
            alignSelf: "center",
          }}
        >
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Defs>
              <ClipPath id="milk-bottle">
                <Path d={body} />
              </ClipPath>
            </Defs>
            <Ellipse
              cx={168}
              cy={351}
              rx={65}
              ry={5}
              fill={c.line}
              opacity={0.35}
            />
            <Path
              d="M124 73 C129 61 145 62 150 43 L152 29 C154 9 181 9 183 29 L185 43 C190 62 206 61 211 73 Z"
              fill={c.isDark ? "#A77862" : "#F4C9B2"}
            />
            <Rect
              x={110}
              y={72}
              width={116}
              height={35}
              rx={9}
              fill={c.soft}
              stroke={c.primary}
              strokeWidth={1.5}
            />
            {Array.from({ length: 10 }, (_, i) => (
              <Line
                key={i}
                x1={121 + i * 10}
                x2={121 + i * 10}
                y1={80}
                y2={99}
                stroke={c.primary}
                opacity={0.5}
                strokeWidth={2}
              />
            ))}
            <Path
              d={body}
              fill={c.input}
              stroke={c.controlLine}
              strokeWidth={2}
            />
            <G clipPath="url(#milk-bottle)">
              <Rect
                x={90}
                y={level}
                width={155}
                height={shown > 0 ? 342 - level : 0}
                fill={c.isDark ? "#685342" : "#F8E8CE"}
              />
              <Path
                d={`M90 ${level} Q125 ${level - 3} 167 ${level} T245 ${level}`}
                fill="none"
                stroke={c.primary}
                strokeWidth={2}
                opacity={shown > 0 ? 1 : 0}
              />
              <Rect
                x={101}
                y={123}
                width={8}
                height={205}
                rx={4}
                fill={c.card}
                opacity={0.45}
              />
            </G>
            {ticks.map(({ value, y }, index) => (
              <G key={index}>
                <Line
                  x1={215}
                  x2={235}
                  y1={y}
                  y2={y}
                  stroke={c.controlLine}
                  strokeWidth={1.5}
                />
                <SvgText
                  x={205}
                  y={y + 4}
                  textAnchor="end"
                  fontSize={12}
                  fontFamily={chartFontFamily(Platform.OS)}
                  fill={c.text}
                >
                  {formatDisplayNumber(value, formattingLocale, {
                    maximumFractionDigits: 1,
                  })}
                </SvgText>
              </G>
            ))}
            {SIDES.map((side) => {
              const x = side === "left" ? 40 : 296;
              return (
                <G key={side}>
                  <Line
                    x1={x}
                    x2={x}
                    y1={TRACK_TOP}
                    y2={TRACK_BOTTOM}
                    stroke={c.line}
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                  <Line
                    x1={x}
                    x2={x}
                    y1={level}
                    y2={TRACK_BOTTOM}
                    stroke={c.primary}
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                  <Line
                    x1={side === "left" ? x : 245}
                    x2={side === "left" ? 90 : x}
                    y1={level}
                    y2={level}
                    stroke={c.primary}
                    strokeWidth={2}
                  />
                  <Rect
                    testID={`milk-amount-thumb-${side}`}
                    x={x - 30}
                    y={level - 30}
                    width={60}
                    height={60}
                    rx={30}
                    fill={c.primary}
                  />
                  <Path
                    d={`M${x - 6} ${level - 5} L${x} ${level - 11} L${x + 6} ${level - 5} M${x - 6} ${level + 5} L${x} ${level + 11} L${x + 6} ${level + 5}`}
                    fill="none"
                    stroke={c.onPrimary}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </G>
              );
            })}
          </Svg>
          {SIDES.map((side) => (
            <View
              key={side}
              testID={`milk-amount-slider-${side}`}
              accessible={false}
              focusable={false}
              importantForAccessibility="no"
              onStartShouldSetResponder={(event) =>
                valid &&
                !closed.current &&
                !gesture.current &&
                event.nativeEvent.touches.length <= 1
              }
              onMoveShouldSetResponder={() => false}
              onResponderGrant={(event) => begin(side, event)}
              onResponderMove={(event) => move(side, event)}
              onResponderEnd={(event) => end(side, event)}
              onResponderRelease={(event) => end(side, event)}
              onResponderTerminationRequest={() => false}
              onResponderTerminate={() => {
                if (gesture.current?.side !== side) return;
                gesture.current = null;
                setDragging(false);
              }}
              style={{
                position: "absolute",
                [side]: 0,
                top: `${(100 / VIEW_HEIGHT) * 100}%`,
                width: `${(88 / VIEW_WIDTH) * 100}%`,
                height: `${(260 / VIEW_HEIGHT) * 100}%`,
                minWidth: 48,
                ...(Platform.OS === "web"
                  ? ({ touchAction: "none" } as ViewStyle)
                  : {}),
              }}
            />
          ))}
        </View>
        <T style={{ color: c.muted, textAlign: "center", fontSize: 15 }}>
          {t("左右两侧均可上下滑动")}
        </T>
        <View style={{ flexDirection: "row", gap: 12 }}>
          {([-1, 1] as const).map((direction) => (
            <Pressable
              key={direction}
              testID={
                direction === -1
                  ? "milk-amount-decrease"
                  : "milk-amount-increase"
              }
              accessibilityRole="button"
              accessibilityLabel={t(direction === -1 ? "减少奶量" : "增加奶量")}
              accessibilityState={{
                disabled:
                  !valid ||
                  dragging ||
                  (direction === -1 ? shown <= 0 : shown >= maximum),
              }}
              disabled={
                !valid ||
                dragging ||
                (direction === -1 ? shown <= 0 : shown >= maximum)
              }
              onPress={() => step(direction)}
              style={{
                minHeight: 48,
                flex: 1,
                padding: 12,
                borderRadius: 14,
                backgroundColor: c.soft,
                opacity:
                  !valid || (direction === -1 ? shown <= 0 : shown >= maximum)
                    ? 0.5
                    : 1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T
                raw
                style={{
                  color: c.primary,
                  fontWeight: "600",
                  textAlign: "center",
                }}
              >
                {direction === -1 ? "−5 mL" : "+5 mL"}
              </T>
            </Pressable>
          ))}
        </View>
        <View testID="milk-amount-confirm">
          <Button
            label="确定奶量"
            onPress={confirm}
            disabled={!valid || dragging}
          />
        </View>
        <T style={{ color: c.muted, textAlign: "center", fontSize: 15 }}>
          {t("确认后返回喂养表单，不会保存记录。")}
        </T>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
