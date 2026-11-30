import React, { useContext, useEffect, useRef, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, View } from "react-native";
import Modal from "./AccessibleModal";
import { MilkAmountPicker } from "./MilkAmountPicker";
import { SafeAreaView } from "react-native-safe-area-context";
import { Entry } from "./domain";
import { isBottleFeed } from "./feedFinish";
import { elapsed, formatTime, useI18n } from "./i18n";
import { Button, T, Theme } from "./ui";
import { DEFAULT_BOTTLE_CAPACITY } from "./bottleCapacity";

export default function FinishFeedDialog({
  entry,
  stoppedAt,
  onSave,
  onCancel,
  onDiscard,
  sharedMode = false,
  bottleCapacity = DEFAULT_BOTTLE_CAPACITY,
  bottleCapacityReady = true,
  bottleCapacityLoadFailed = false,
  onRetryBottleCapacity,
}: {
  entry: Entry;
  stoppedAt: string;
  onSave: (amount?: number) => Promise<void>;
  onCancel: () => void;
  onDiscard?: () => Promise<void>;
  sharedMode?: boolean;
  bottleCapacity?: number;
  bottleCapacityReady?: boolean;
  bottleCapacityLoadFailed?: boolean;
  onRetryBottleCapacity?: () => void;
}) {
  const c = useContext(Theme);
  const { t } = useI18n();
  const bottle = isBottleFeed(entry);
  const [amount, setAmount] = useState(entry.amount ?? 0);
  const [milkPickerOpen, setMilkPickerOpen] = useState(false);
  const milkPickerRef = useRef(milkPickerOpen);
  milkPickerRef.current = milkPickerOpen;
  const [saving, setSaving] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const confirming = useRef<symbol | null>(null);
  const dismissed = useRef(false);
  useEffect(() => {
    dismissed.current = false;
    return () => {
      dismissed.current = true;
    };
  }, []);
  function cancel() {
    if (lock.current || confirming.current || dismissed.current) return;
    if (milkPickerRef.current) {
      setMilkPickerOpen(false);
      return;
    }
    dismissed.current = true;
    onCancel();
  }
  async function save() {
    if (
      lock.current ||
      confirming.current ||
      dismissed.current ||
      milkPickerRef.current
    )
      return;
    lock.current = true;
    setSaving(true);
    setError("");
    try {
      await onSave(bottle ? amount : undefined);
      dismissed.current = true;
    } catch {
      if (!dismissed.current) setError("保存失败，请重试；喂养记录尚未结束。");
    } finally {
      lock.current = false;
      if (!dismissed.current) setSaving(false);
    }
  }
  async function discard() {
    if (
      !onDiscard ||
      lock.current ||
      dismissed.current ||
      milkPickerRef.current
    )
      return;
    lock.current = true;
    setSaving(true);
    setDiscarding(true);
    setError("");
    try {
      await onDiscard();
      dismissed.current = true;
    } catch {
      if (!dismissed.current)
        setError("无法放弃记录。记录可能已更改，请关闭后重试。");
    } finally {
      lock.current = false;
      if (!dismissed.current) {
        setSaving(false);
        setDiscarding(false);
      }
    }
  }
  function requestDiscard() {
    if (
      !onDiscard ||
      lock.current ||
      confirming.current ||
      dismissed.current ||
      milkPickerRef.current
    )
      return;
    const prompt = Symbol("discard-feed");
    confirming.current = prompt;
    const title = t("放弃本次喂养？");
    const detail =
      t("结束计时并删除这条喂养记录。此操作无法撤销。") +
      (sharedMode ? "\n\n" + t("家庭记录的删除将在联网后同步。") : "");
    const keep = () => {
      if (confirming.current === prompt) confirming.current = null;
    };
    const confirm = () => {
      if (confirming.current !== prompt) return;
      confirming.current = null;
      void discard();
    };
    if (Platform.OS === "web") {
      if (globalThis.confirm(`${title}\n\n${detail}`)) confirm();
      else keep();
    } else {
      Alert.alert(
        title,
        detail,
        [
          { text: t("保留记录"), style: "cancel", onPress: keep },
          { text: t("放弃记录"), style: "destructive", onPress: confirm },
        ],
        { cancelable: true, onDismiss: keep },
      );
    }
  }
  return (
    <Modal visible transparent animationType="fade" onRequestClose={cancel}>
      <SafeAreaView
        style={
          milkPickerOpen
            ? { flex: 1, backgroundColor: c.bg }
            : {
                flex: 1,
                backgroundColor: "rgba(0,0,0,0.45)",
                justifyContent: "center",
                padding: 20,
              }
        }
      >
        {milkPickerOpen ? (
          <MilkAmountPicker
            bottleCapacity={bottleCapacity}
            initialAmount={amount}
            onCancel={() => setMilkPickerOpen(false)}
            onConfirm={(selected) => {
              if (lock.current || dismissed.current) return;
              setAmount(selected);
              setMilkPickerOpen(false);
            }}
          />
        ) : (
          <View
            accessibilityViewIsModal
            onAccessibilityEscape={cancel}
            style={{
              backgroundColor: c.elevated,
              borderRadius: 24,
              padding: 20,
              gap: 12,
              width: "100%",
              maxWidth: 420,
              alignSelf: "center",
              maxHeight: "100%",
            }}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 12 }}
            >
              <T
                accessibilityRole="header"
                style={{ fontSize: 22, fontWeight: "700" }}
              >
                确认结束喂养
              </T>
              <T style={{ color: c.muted }}>
                {t("结束时间：{time} · 时长：{duration}", {
                  time: formatTime(stoppedAt),
                  duration: elapsed(
                    Date.parse(stoppedAt) - Date.parse(entry.start),
                  ),
                })}
              </T>
              {bottle ? (
                <>
                  <T>
                    {t("原选奶量：{amount} mL", { amount: entry.amount ?? 0 })}
                  </T>
                  <T
                    accessibilityLiveRegion="polite"
                    style={{
                      textAlign: "center",
                      fontSize: 22,
                      fontWeight: "700",
                      color: c.primary,
                    }}
                  >
                    {t("实际奶量：{amount} mL", { amount })}
                  </T>
                  <Button
                    label="滑动选择奶量"
                    secondary
                    disabled={saving || !bottleCapacityReady}
                    onPress={() => {
                      if (bottleCapacityReady) setMilkPickerOpen(true);
                    }}
                  />
                  {!bottleCapacityReady ? (
                    <>
                      <T
                        accessibilityRole={
                          bottleCapacityLoadFailed ? "alert" : undefined
                        }
                        style={{
                          color: bottleCapacityLoadFailed ? c.danger : c.muted,
                        }}
                      >
                        {bottleCapacityLoadFailed
                          ? "无法读取奶瓶容量，请重试。"
                          : "正在读取奶瓶容量…"}
                      </T>
                      {bottleCapacityLoadFailed ? (
                        <Button
                          label="重新读取"
                          secondary
                          disabled={saving}
                          onPress={() => onRetryBottleCapacity?.()}
                        />
                      ) : null}
                    </>
                  ) : null}
                </>
              ) : (
                <T>亲喂仅记录时长，不估算奶量。</T>
              )}
              {error ? <T accessibilityRole="alert">{error}</T> : null}
              <Button
                label={saving && !discarding ? "正在保存" : "确认并保存"}
                disabled={saving}
                onPress={() => void save()}
              />
              <Button
                label="取消，继续喂养"
                secondary
                disabled={saving}
                onPress={cancel}
              />
              {onDiscard ? (
                <Pressable
                  testID="discard-feed-record"
                  accessibilityRole="button"
                  accessibilityLabel={t(
                    discarding ? "正在放弃记录" : "放弃记录",
                  )}
                  accessibilityState={{ disabled: saving, busy: discarding }}
                  disabled={saving}
                  onPress={requestDiscard}
                  style={({ pressed }) => ({
                    minHeight: 48,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: saving ? 0.65 : pressed ? 0.72 : 1,
                  })}
                >
                  <T
                    style={{
                      color: c.danger,
                      textAlign: "center",
                      fontWeight: "600",
                    }}
                  >
                    {discarding ? "正在放弃记录" : "放弃记录"}
                  </T>
                </Pressable>
              ) : null}
            </ScrollView>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}
