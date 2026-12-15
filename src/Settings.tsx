import React, { useContext, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { State } from "./domain";
import { Theme, T, Card, Field, Button, row, heading } from "./ui";
import CareIcon from "./CareIcon";
import { exportBackup, importBackup } from "./backup";
import {
  saveAutoFeedReminder,
  loadReminderSettings,
  saveReminderSettings,
} from "./storage";
import {
  Reminder,
  addAutoFeedReminder,
  addReminder,
  cancelReminder,
  listReminders,
  updateReminderSilent,
} from "./reminders";
import { type ReminderMode, type ReminderSettings } from "./reminderSettings";
import { deleteAvatarFile } from "./avatar";
import {
  LOCALE_REGISTRY,
  localeDefinition,
  t,
  useI18n,
  type LanguagePreference,
} from "./i18n";
import type { RecordView } from "./recordCalendar";
import type { RecordExpansionDefaults } from "./recordPreferences";
import NativeDateTimeField from "./NativeDateTimeField";
import RecordActionButton from "./RecordActionButton";
import SettingsSection from "./SettingsSection";
import AppIconSection from "./AppIconSection";
import { appIconChoiceAvailable } from "./seasonalIconSync";
import Modal from "./AccessibleModal";
import { DEFAULT_BOTTLE_CAPACITY, isBottleCapacity } from "./bottleCapacity";
import { formatEditableNumber, parseLocalizedNumber } from "./localeNumbers";

const reminderKindLabels = {
  feed: "喂养",
  diaper: "换尿布",
  sleep: "睡眠",
} as const;

export default function Settings({
  familyUiPreview = false,
  accountPanel,
  accountDeletionPanel,
  familySharingVisible = false,
  sharedMode = false,
  onExportFamilyBackup,
  sharedReminders,
  initialProfileExpanded = false,
  personalChildId,
  multiplePersonalChildren = false,
  childManagement,
  onChildrenExpanded,
  state,
  avatarUri,
  onAvatarChange,
  onCommit,
  themePreference,
  recordView,
  onRecordViewChange,
  recordExpansionDefaults,
  recordPreferencesReady = true,
  recordPreferencesLoadFailed = false,
  onRetryRecordPreferences,
  onRecordExpansionDefaultsChange,
  bottleCapacity = DEFAULT_BOTTLE_CAPACITY,
  bottleCapacityReady = true,
  bottleCapacityLoadFailed = false,
  onRetryBottleCapacity,
  onBottleCapacityChange,
  onDarkMode,
  language,
  onLanguageChange,
  onOpenPrivacy,
  onOpenSupport,
  onOpenFamily,
}: {
  familyUiPreview?: boolean;
  accountPanel?: React.ReactNode;
  accountDeletionPanel?: React.ReactNode;
  familySharingVisible?: boolean;
  sharedMode?: boolean;
  onExportFamilyBackup?: () => Promise<void>;
  sharedReminders?: React.ReactNode;
  initialProfileExpanded?: boolean;
  personalChildId?: string;
  multiplePersonalChildren?: boolean;
  childManagement: React.ReactNode;
  onChildrenExpanded?: (expanded: boolean) => void;
  state: State;
  avatarUri: string | null;
  onAvatarChange: (uri: string | null) => Promise<void>;
  onCommit: (
    next: State,
    recovery?: boolean,
    baseVersion?: string,
  ) => Promise<void>;
  themePreference: boolean | null;
  recordView: RecordView;
  onRecordViewChange: (value: RecordView) => Promise<void>;
  recordExpansionDefaults: RecordExpansionDefaults;
  recordPreferencesReady?: boolean;
  recordPreferencesLoadFailed?: boolean;
  onRetryRecordPreferences?: () => void;
  onRecordExpansionDefaultsChange: (
    value: RecordExpansionDefaults,
  ) => Promise<void>;
  bottleCapacity?: number;
  bottleCapacityReady?: boolean;
  bottleCapacityLoadFailed?: boolean;
  onRetryBottleCapacity?: () => void;
  onBottleCapacityChange?: (value: number) => Promise<void>;
  onDarkMode: (v: boolean | null) => Promise<void>;
  language: LanguagePreference;
  onLanguageChange: (language: LanguagePreference) => Promise<void>;
  onOpenPrivacy: () => void;
  onOpenSupport?: () => void;
  onOpenFamily: () => void;
}) {
  const c = useContext(Theme);
  const { localize: copy, formattingLocale } = useI18n();
  const [capacityText, setCapacityText] = useState(() =>
    formatEditableNumber(bottleCapacity, formattingLocale),
  );
  const [capacityError, setCapacityError] = useState("");
  const [capacityMessage, setCapacityMessage] = useState("");
  useEffect(() => {
    setCapacityText(formatEditableNumber(bottleCapacity, formattingLocale));
  }, [bottleCapacity, formattingLocale]);
  const { fontScale } = useWindowDimensions();
  const largeText = fontScale > 1.3;
  const sharing = useRef(sharedMode);
  sharing.current = sharedMode;
  const [busy, setBusy] = useState(false),
    lock = useRef(false),
    mounted = useRef(true);
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);
  const [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [pending, setPending] = useState<State | null>(null),
    [backupNotice, setBackupNotice] = useState("");
  const [backupImportError, setBackupImportError] = useState("");
  const source = "备份文件";
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [mode, setMode] = useState<ReminderMode>("once"),
    [minutes, setMinutes] = useState("120"),
    [dailyTime, setDailyTime] = useState("09:00"),
    [kind, setKind] = useState<ReminderSettings["kind"]>("feed"),
    [title, setTitle] = useState(""),
    [silent, setSilent] = useState(true);
  function applyReminderSettings(settings: ReminderSettings) {
    setKind(settings.kind);
    setMode(settings.mode);
    setMinutes(String(settings.minutes));
    setDailyTime(settings.dailyTime || "09:00");
    setTitle(settings.title);
    setSilent(settings.silent);
  }
  useEffect(() => {
    if (sharedMode) {
      setPending(null);
      setBackupNotice("");
      setBackupImportError("");
      setReminders([]);
    }
  }, [sharedMode]);
  useEffect(() => {
    mounted.current = true;
    if (!sharedMode && Platform.OS !== "web")
      Promise.all([
        listReminders(personalChildId),
        loadReminderSettings(personalChildId),
      ])
        .then(([items, savedSettings]) => {
          if (!mounted.current || sharing.current) return;
          setReminders(items);
          const activeSettings = items.find((item) => item.settings)?.settings;
          const settings = savedSettings ?? activeSettings;
          if (settings) {
            applyReminderSettings(settings);
            if (!savedSettings)
              void saveReminderSettings(settings, personalChildId).catch(
                () => {},
              );
          }
        })
        .catch((e) => {
          if (mounted.current)
            setError(e instanceof Error ? e.message : "暂时无法读取提醒");
        });
    return () => {
      mounted.current = false;
    };
  }, [sharedMode, personalChildId]);
  async function run(task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await task();
    } catch (e) {
      if (mounted.current)
        setError(e instanceof Error ? e.message : "操作失败，请重试");
    } finally {
      lock.current = false;
      if (mounted.current) {
        setBusy(false);
      }
    }
  }
  async function refresh() {
    const values = await listReminders(personalChildId);
    if (mounted.current) setReminders(values);
  }
  function reminderSettings(nextSilent = silent): ReminderSettings {
    const currentMinutes = Number(minutes);
    return {
      kind,
      mode,
      title: title.trim() || t(`${reminderKindLabels[kind]}提醒`),
      minutes:
        mode === "daily" &&
        (!Number.isFinite(currentMinutes) ||
          currentMinutes < 1 ||
          currentMinutes > 10080)
          ? 120
          : currentMinutes,
      dailyTime: mode === "daily" ? dailyTime.trim() : "",
      silent: nextSilent,
    };
  }
  function changeSilent(nextSilent: boolean) {
    const previous = silent;
    setSilent(nextSilent);
    void run(async () => {
      try {
        const settings = reminderSettings(nextSilent);
        await saveReminderSettings(settings, personalChildId);
        if (settings.mode === "after-feed")
          await saveAutoFeedReminder(settings, personalChildId);
        await Promise.all(
          reminders
            .filter(
              (reminder) =>
                reminder.settings?.kind === settings.kind &&
                reminder.settings.mode === settings.mode,
            )
            .map((reminder) =>
              updateReminderSilent(reminder.id, nextSilent, personalChildId),
            ),
        );
        await refresh();
        setMessage("提醒设置已自动保存");
      } catch (error) {
        setSilent(previous);
        throw error;
      }
    });
  }
  function changeTheme(nextDarkMode: boolean | null) {
    void run(async () => {
      await onDarkMode(nextDarkMode);
      setMessage("主题已自动保存");
    });
  }
  function changeCapacity() {
    if (lock.current || !bottleCapacityReady || !onBottleCapacityChange) return;
    const next = parseLocalizedNumber(capacityText, formattingLocale);
    setCapacityMessage("");
    if (!isBottleCapacity(next)) {
      setCapacityError("请输入 1–2000 mL 之间的整数容量。");
      return;
    }
    setCapacityError("");
    void run(async () => {
      try {
        await onBottleCapacityChange(next);
        if (mounted.current) setCapacityMessage("奶瓶容量已保存");
      } catch {
        if (mounted.current) setCapacityError("无法保存奶瓶容量，请重试。");
      }
    });
  }
  async function changeRecordExpansion(
    key: keyof RecordExpansionDefaults,
    value: boolean,
  ) {
    if (lock.current || !recordPreferencesReady) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await onRecordExpansionDefaultsChange({
        ...recordExpansionDefaults,
        [key]: value,
      });
    } catch {
      if (mounted.current) setError(t("无法保存视图设置，请重试。"));
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return (
    <View style={{ gap: 18 }}>
      <View>
        <T style={{ color: c.muted }}>属于宝宝，也属于你的小小日常。</T>
      </View>
      {!!error && (
        <Card>
          <T accessibilityRole="alert" style={{ color: c.danger }}>
            {t(error)}
          </T>
        </Card>
      )}
      {!!message && (
        <Card>
          <T accessibilityLiveRegion="polite" style={{ color: c.primary }}>
            {t(message)}
          </T>
        </Card>
      )}
      {accountPanel}
      <SettingsSection
        title={copy("孩子管理", "Manage children")}
        busy={busy || !!pending}
        initialExpanded={initialProfileExpanded}
        onExpandedChange={onChildrenExpanded}
        retainContent
      >
        {childManagement}
      </SettingsSection>
      {familySharingVisible || familyUiPreview ? (
        <Card>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy("家庭共享", "Family sharing")}
            onPress={onOpenFamily}
            style={({ pressed }) => [
              row,
              { minHeight: 44, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <T raw style={{ flex: 1, fontSize: 18, fontWeight: "700" }}>
              {copy("家庭共享", "Family sharing")}
            </T>
            <T
              raw
              accessibilityElementsHidden
              style={{ color: c.primary, fontSize: 22 }}
            >
              ›
            </T>
          </Pressable>
        </Card>
      ) : null}
      <Card style={{ paddingVertical: 4, gap: 0 }}>
        <Pressable
          testID="language-picker-row"
          accessibilityRole="button"
          accessibilityLabel={`${t("语言")}，${
            language === "system"
              ? t("跟随系统")
              : localeDefinition(language).autonym
          }`}
          accessibilityHint={t("跟随系统语言，或在这里固定选择显示语言。")}
          accessibilityState={{ expanded: languagePickerOpen, disabled: busy }}
          aria-expanded={languagePickerOpen}
          disabled={busy}
          onPress={() => setLanguagePickerOpen(true)}
          style={({ pressed }) => [
            row,
            {
              minHeight: 56,
              paddingVertical: 8,
              opacity: pressed || busy ? 0.7 : 1,
            },
          ]}
        >
          <T style={{ flex: 1, minWidth: 0, fontSize: 18, fontWeight: "700" }}>
            语言
          </T>
          <T
            raw
            numberOfLines={largeText ? undefined : 1}
            style={{
              maxWidth: largeText ? "55%" : "48%",
              color: c.muted,
              fontSize: 15,
              textAlign: "right",
            }}
          >
            {language === "system"
              ? t("跟随系统")
              : localeDefinition(language).autonym}
          </T>
          <T
            raw
            accessibilityElementsHidden
            style={{ color: c.muted, fontSize: 22 }}
          >
            ›
          </T>
        </Pressable>
      </Card>
      <Modal
        visible={languagePickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!busy) setLanguagePickerOpen(false);
        }}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "rgba(0,0,0,0.4)",
          }}
        >
          <Pressable
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            disabled={busy}
            onPress={() => setLanguagePickerOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <SafeAreaView
            edges={["bottom"]}
            style={{
              width: "100%",
              maxWidth: 720,
              maxHeight: "88%",
              alignSelf: "center",
              backgroundColor: c.elevated,
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                ...row,
                minHeight: 56,
                paddingHorizontal: 20,
                borderBottomWidth: 1,
                borderBottomColor: c.line,
              }}
            >
              <T
                accessibilityRole="header"
                style={{ flex: 1, fontSize: 20, fontWeight: "700" }}
              >
                语言
              </T>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("完成")}
                disabled={busy}
                onPress={() => setLanguagePickerOpen(false)}
                style={({ pressed }) => ({
                  minHeight: 44,
                  minWidth: 44,
                  alignItems: "flex-end",
                  justifyContent: "center",
                  opacity: pressed || busy ? 0.7 : 1,
                })}
              >
                <T style={{ color: c.primary, fontWeight: "600" }}>完成</T>
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingBottom: 8,
              }}
            >
              <View
                testID="language-options"
                accessibilityRole="radiogroup"
                accessibilityLabel={t("语言")}
              >
                {[
                  {
                    value: "system" as const,
                    label: t("跟随系统"),
                  },
                  ...LOCALE_REGISTRY.map((item) => ({
                    value: item.locale,
                    label: item.autonym,
                  })),
                ].map(({ value, label }, index, options) => {
                  const selected = language === value;
                  return (
                    <Pressable
                      key={value}
                      testID={`language-option-${value}`}
                      accessibilityRole="radio"
                      accessibilityLabel={label}
                      accessibilityState={{ checked: selected, disabled: busy }}
                      aria-checked={selected}
                      disabled={busy}
                      onPress={() => {
                        if (selected) {
                          setLanguagePickerOpen(false);
                          return;
                        }
                        setLanguagePickerOpen(false);
                        void run(async () => {
                          await onLanguageChange(value);
                          if (!sharing.current && Platform.OS !== "web")
                            await refresh().catch(() => {
                              // The language is already saved. Reminder rows
                              // can be reloaded the next time this screen opens.
                            });
                          setMessage(t("语言已保存"));
                        });
                      }}
                      style={({ pressed }) => ({
                        minHeight: 52,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        borderBottomWidth: index === options.length - 1 ? 0 : 1,
                        borderBottomColor: c.line,
                        opacity: pressed || busy ? 0.7 : 1,
                      })}
                    >
                      <T raw style={{ flex: 1, fontSize: 17 }}>
                        {label}
                      </T>
                      <T
                        raw
                        accessibilityElementsHidden
                        style={{
                          width: 24,
                          color: c.primary,
                          fontSize: 20,
                          fontWeight: "700",
                          textAlign: "center",
                        }}
                      >
                        {selected ? "✓" : ""}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
      <SettingsSection title="主题" busy={busy}>
        <View accessibilityRole="radiogroup" accessibilityLabel={t("主题")}>
          {(
            [
              [null, "自动（跟随系统）", "◐"],
              [false, "浅色", "☼"],
              [true, "深色", "☾"],
            ] as const
          ).map(([value, label, icon], index) => (
            <Pressable
              key={label}
              accessibilityRole="radio"
              aria-checked={themePreference === value}
              accessibilityLabel={t(label)}
              accessibilityState={{
                checked: themePreference === value,
                disabled: busy,
              }}
              disabled={busy}
              onPress={() => changeTheme(value)}
              style={[
                row,
                {
                  minHeight: 52,
                  paddingVertical: 10,
                  borderTopWidth: index ? 1 : 0,
                  borderTopColor: c.line,
                },
              ]}
            >
              <T style={{ fontSize: 25, width: 30, textAlign: "center" }}>
                {icon}
              </T>
              <T style={{ flex: 1, fontSize: 17 }}>{label}</T>
              <T
                style={{
                  color: themePreference === value ? c.primary : c.muted,
                  fontSize: 23,
                }}
              >
                {themePreference === value ? "✓" : "○"}
              </T>
            </Pressable>
          ))}
        </View>
        <T style={{ color: c.muted, fontSize: 13 }}>
          自动跟随设备的系统外观，选择后立即保存。
        </T>
      </SettingsSection>
      {appIconChoiceAvailable ? <AppIconSection busy={busy} /> : null}
      <SettingsSection title="奶瓶容量" busy={busy}>
        {bottleCapacityLoadFailed ? (
          <>
            <T accessibilityRole="alert" style={{ color: c.danger }}>
              无法读取奶瓶容量，请重试。
            </T>
            <Button
              label="重新读取"
              onPress={() => onRetryBottleCapacity?.()}
              disabled={busy}
            />
          </>
        ) : !bottleCapacityReady && !busy ? (
          <T accessibilityLiveRegion="polite" style={{ color: c.muted }}>
            正在读取奶瓶容量…
          </T>
        ) : null}
        <View testID="bottle-capacity-field">
          <Field
            label="容量 · mL"
            value={capacityText}
            keyboardType="number-pad"
            editable={!busy && bottleCapacityReady}
            onChange={(value) => {
              setCapacityText(value);
              setCapacityError("");
              setCapacityMessage("");
            }}
          />
        </View>
        <T style={{ color: c.muted, fontSize: 13 }}>
          用于选择奶量时的最大刻度，默认 250 mL。
        </T>
        {capacityError ? (
          <T accessibilityRole="alert" style={{ color: c.danger }}>
            {capacityError}
          </T>
        ) : null}
        <View testID="bottle-capacity-save">
          <Button
            label="保存容量"
            onPress={changeCapacity}
            disabled={busy || !bottleCapacityReady || !onBottleCapacityChange}
          />
        </View>
        {capacityMessage ? (
          <T accessibilityLiveRegion="polite" style={{ color: c.primary }}>
            {capacityMessage}
          </T>
        ) : null}
      </SettingsSection>
      <SettingsSection title="记录默认视图" busy={busy}>
        {recordPreferencesLoadFailed ? (
          <>
            <T accessibilityRole="alert" style={{ color: c.danger }}>
              无法读取记录视图设置，请重试。
            </T>
            <Button
              label="重新读取"
              onPress={() => onRetryRecordPreferences?.()}
            />
          </>
        ) : !recordPreferencesReady && !busy ? (
          <ActivityIndicator color={c.primary} />
        ) : null}
        {(
          [
            ["overview", "概览", "概览"],
            ["rhythm", "作息规律", "作息规律"],
            ["pastDays", "每日图表", "往日柱状图"],
          ] as const
        ).map(([key, title, label]) => (
          <View
            key={key}
            testID={`record-default-group-${key}`}
            style={{
              gap: 4,
              ...(key !== "overview"
                ? {
                    borderTopWidth: 1,
                    borderColor: c.line,
                    paddingTop: 16,
                    marginTop: 4,
                  }
                : {}),
            }}
          >
            <T accessibilityRole="header" style={{ fontWeight: "600" }}>
              {title}
            </T>
            <Pressable
              testID={`record-default-target-${key}`}
              accessible={false}
              focusable={false}
              tabIndex={-1}
              disabled={busy || !recordPreferencesReady}
              onPress={() =>
                void changeRecordExpansion(key, !recordExpansionDefaults[key])
              }
              style={[row, { minHeight: 52, gap: 12 }]}
            >
              <T style={{ flex: 1 }}>
                {key === "pastDays" ? "默认展开往日图表" : "默认展开"}
              </T>
              <Switch
                testID={`record-default-${key}`}
                accessibilityLabel={`${t("默认展开")} · ${t(label)}`}
                hitSlop={8}
                value={recordExpansionDefaults[key]}
                disabled={busy || !recordPreferencesReady}
                onValueChange={(value) =>
                  void changeRecordExpansion(key, value)
                }
              />
            </Pressable>
            {key === "overview" ? (
              <>
                <T style={{ fontSize: 13, color: c.muted }}>默认视图</T>
                <View
                  accessibilityRole="radiogroup"
                  accessibilityLabel={`${t("概览")} · ${t("默认视图")}`}
                >
                  {(
                    [
                      ["calendar", "日历视图", "▦"],
                      ["bars", "柱状图", "▥"],
                    ] as const
                  ).map(([value, optionLabel, icon]) => (
                    <Pressable
                      key={value}
                      accessibilityRole="radio"
                      accessibilityLabel={t(optionLabel)}
                      accessibilityState={{
                        checked: recordView === value,
                        disabled: busy,
                      }}
                      disabled={busy}
                      style={[row, { minHeight: 52 }]}
                      onPress={async () => {
                        if (lock.current) return;
                        lock.current = true;
                        setBusy(true);
                        setError("");
                        try {
                          await onRecordViewChange(value);
                        } catch {
                          if (mounted.current)
                            setError(t("无法保存视图设置，请重试。"));
                        } finally {
                          lock.current = false;
                          if (mounted.current) setBusy(false);
                        }
                      }}
                    >
                      <T style={{ fontSize: 24, width: 30 }}>{icon}</T>
                      <T style={{ flex: 1 }}>{optionLabel}</T>
                      <T style={{ color: c.primary, fontSize: 22 }}>
                        {recordView === value ? "✓" : "○"}
                      </T>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : key === "pastDays" ? (
              <T style={{ fontSize: 13, color: c.muted }}>
                今天的柱状图始终展开。
              </T>
            ) : null}
          </View>
        ))}
        <T style={{ fontSize: 13, color: c.muted }}>
          选择后立即保存；每次进入记录页时使用，也可在记录页临时切换。
        </T>
      </SettingsSection>
      <SettingsSection title="照护提醒" busy={busy}>
        {sharedMode ? (
          (sharedReminders ?? (
            <T raw style={{ color: c.muted, fontSize: 13 }}>
              {copy(
                "请先更新家庭服务并刷新，再管理共享提醒。",
                "Update the family service and refresh to manage shared reminders.",
              )}
            </T>
          ))
        ) : (
          <>
            <T style={{ color: c.muted, fontSize: 13 }}>
              {kind === "feed"
                ? "跟随模式会在每次保存喂奶后，按最新开始时间安排下一次提醒。"
                : "按自己的需要设置。间隔提醒从现在算起，只提醒一次。"}
            </T>
            {Platform.OS === "web" ? (
              <T style={{ color: c.muted }}>
                浏览器预览不支持本地通知，请在手机安装版中设置和测试。
              </T>
            ) : (
              <>
                <View
                  pointerEvents={busy ? "none" : "auto"}
                  style={{ gap: 13 }}
                >
                  <View
                    style={{
                      flexDirection: largeText ? "column" : "row",
                      gap: 10,
                    }}
                  >
                    {[
                      { value: "feed", careIcon: "feed" as const },
                      { value: "diaper", careIcon: "diaper" as const },
                      { value: "sleep", careIcon: "sleep" as const },
                    ].map(({ value, careIcon }) => {
                      const selected = kind === value;
                      return (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t(
                            reminderKindLabels[
                              value as ReminderSettings["kind"]
                            ],
                          )}
                          accessibilityState={{ selected, disabled: busy }}
                          disabled={busy}
                          key={value}
                          onPress={() => {
                            const next = value as ReminderSettings["kind"];
                            setKind(next);
                            if (next !== "feed" && mode === "after-feed")
                              setMode("once");
                          }}
                          style={({ pressed }) => [
                            {
                              flex: 1,
                              minHeight: 70,
                              paddingVertical: 8,
                              paddingHorizontal: 8,
                              borderRadius: 18,
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: selected ? c.soft : c.card,
                              borderWidth: 1,
                              borderColor: selected ? c.primary : c.line,
                              opacity: pressed ? 0.7 : 1,
                            },
                          ]}
                        >
                          <CareIcon
                            kind={careIcon}
                            size={24}
                            color={selected ? c.primary : c.muted}
                          />
                          <T
                            style={{
                              color: selected ? c.primary : c.muted,
                              fontSize: 12,
                              fontWeight: selected ? "700" : "400",
                              textAlign: "center",
                            }}
                          >
                            {
                              reminderKindLabels[
                                value as ReminderSettings["kind"]
                              ]
                            }
                          </T>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Field
                    editable={!busy}
                    label="提醒标题 · 可选"
                    value={title}
                    onChange={setTitle}
                    placeholder={t(`${reminderKindLabels[kind]}提醒`)}
                    maxLength={100}
                  />
                  <View
                    style={{
                      flexDirection: largeText ? "column" : "row",
                      gap: 10,
                    }}
                  >
                    {(kind === "feed"
                      ? [
                          {
                            value: "after-feed" as const,
                            label: "随最新喂养",
                            shortLabel: "跟随",
                            icon: "↻",
                          },
                          {
                            value: "once" as const,
                            label: "仅提醒一次",
                            shortLabel: "一次",
                            icon: "◷",
                          },
                          {
                            value: "daily" as const,
                            label: "每天固定时间",
                            shortLabel: "每天",
                            icon: "☀",
                          },
                        ]
                      : [
                          {
                            value: "once" as const,
                            label: "稍后提醒一次",
                            shortLabel: "一次",
                            icon: "◷",
                          },
                          {
                            value: "daily" as const,
                            label: "每天固定时间",
                            shortLabel: "每天",
                            icon: "☀",
                          },
                        ]
                    ).map(({ value, label, shortLabel, icon }) => {
                      const selected = mode === value;
                      return (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t(label)}
                          accessibilityState={{ selected, disabled: busy }}
                          disabled={busy}
                          key={value}
                          onPress={() => setMode(value)}
                          style={({ pressed }) => [
                            {
                              flex: 1,
                              minHeight: 68,
                              paddingVertical: 8,
                              paddingHorizontal: 8,
                              borderRadius: 18,
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: selected ? c.soft : c.card,
                              borderWidth: 1,
                              borderColor: selected ? c.primary : c.line,
                              opacity: pressed ? 0.7 : 1,
                            },
                          ]}
                        >
                          <T
                            style={{
                              color: selected ? c.primary : c.muted,
                              fontSize: 24,
                              lineHeight: 28,
                            }}
                          >
                            {icon}
                          </T>
                          <T
                            style={{
                              color: selected ? c.primary : c.muted,
                              fontSize: 12,
                              fontWeight: selected ? "700" : "400",
                              textAlign: "center",
                            }}
                          >
                            {shortLabel}
                          </T>
                        </Pressable>
                      );
                    })}
                  </View>
                  {mode === "daily" ? (
                    <NativeDateTimeField
                      editable={!busy}
                      label="每天当地时间 · HH:mm"
                      mode="time"
                      value={dailyTime}
                      onChange={setDailyTime}
                      placeholder="09:00"
                    />
                  ) : (
                    <Field
                      editable={!busy}
                      label={
                        mode === "after-feed"
                          ? "喂养开始后多少分钟"
                          : "多少分钟后"
                      }
                      value={minutes}
                      onChange={setMinutes}
                      keyboardType="number-pad"
                      placeholder="120"
                    />
                  )}
                  <View style={row}>
                    <View style={{ flex: 1 }}>
                      <T>静音提醒</T>
                      <T style={{ color: c.muted, fontSize: 11 }}>
                        切换后自动保存
                      </T>
                    </View>
                    <Switch
                      accessibilityLabel={t("静音提醒")}
                      value={silent}
                      onValueChange={changeSilent}
                      disabled={busy}
                      trackColor={{ true: c.primary }}
                    />
                  </View>
                </View>
                <Button
                  label="添加提醒"
                  disabled={busy}
                  onPress={() =>
                    run(async () => {
                      if (mode !== "daily" && !minutes.trim())
                        throw new Error("请填写提醒间隔");
                      if (
                        mode === "daily" &&
                        !/^([01]\d|2[0-3]):[0-5]\d$/.test(dailyTime.trim())
                      )
                        throw new Error("时间格式应为 HH:mm");
                      const settings = reminderSettings();
                      const reminderTitle = settings.title;
                      if (mode === "after-feed")
                        await addAutoFeedReminder(
                          reminderTitle,
                          settings.minutes,
                          silent,
                          state.entries,
                          personalChildId,
                        );
                      else
                        await addReminder(
                          reminderTitle,
                          settings.minutes,
                          mode === "daily" ? dailyTime.trim() : undefined,
                          silent,
                          kind,
                          personalChildId,
                        );
                      await saveReminderSettings(settings, personalChildId);
                      await refresh();
                      setMessage(
                        mode === "after-feed"
                          ? "提醒已添加；保存下一次喂养后会自动重置"
                          : "提醒已添加",
                      );
                    })
                  }
                />
                {reminders.length === 0 ? (
                  <T style={{ color: c.muted, fontSize: 13 }}>
                    还没有待提醒事项
                  </T>
                ) : (
                  reminders.map((reminder) => (
                    <View
                      key={reminder.id}
                      style={{
                        ...row,
                        borderTopWidth: 1,
                        borderTopColor: c.line,
                        paddingTop: 12,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <T style={{ fontWeight: "600" }}>{t(reminder.title)}</T>
                        <T style={{ color: c.muted, fontSize: 12 }}>
                          {t(reminder.detail)}
                        </T>
                      </View>
                      <RecordActionButton
                        action="delete"
                        accessibilityLabel={
                          copy("取消提醒：", "Cancel reminder: ") +
                          t(reminder.title)
                        }
                        accessibilityHint={copy(
                          "停止此设备上的这项提醒",
                          "Stops this reminder on this device",
                        )}
                        disabled={busy}
                        onPress={() =>
                          run(async () => {
                            await cancelReminder(reminder.id, personalChildId);
                            await refresh();
                            setMessage("提醒已取消");
                          })
                        }
                      />
                    </View>
                  ))
                )}
              </>
            )}
          </>
        )}
        {Platform.OS === "ios" ? (
          <T raw style={{ color: c.muted, fontSize: 13 }}>
            {copy(
              "照护提醒在手机设置；Apple Watch 仅接收通知。请在 iPhone 的 Watch App → 通知中允许小日子镜像提醒。Apple 按设备状态选择在手机或手表提示，静音与专注模式仍适用。",
              "Set care reminders on iPhone; Apple Watch only receives alerts. Allow Little Days to mirror alerts in the iPhone Watch app → Notifications. Apple chooses which device alerts; silent settings and Focus still apply.",
            )}
          </T>
        ) : null}
      </SettingsSection>
      <SettingsSection title="备份与恢复" busy={busy}>
        {sharedMode ? (
          <>
            <T raw style={{ color: c.muted, fontSize: 13 }}>
              {copy(
                "每位当前家庭成员都可下载服务器已确认的最新资料，包括宝宝档案、全部记录、照片、共享提醒和早教资料。JSON 文件未加密，含家庭私密信息，请妥善保存。",
                "Every active family member can download the latest confirmed server data: baby profile, all records, photo, shared reminders and play data. The JSON file is unencrypted and contains private family information; store it privately.",
              )}
            </T>
            <Button
              label={copy("下载家庭备份", "Download family backup")}
              disabled={busy || !onExportFamilyBackup}
              onPress={() =>
                run(async () => {
                  if (!sharing.current || !onExportFamilyBackup) return;
                  await onExportFamilyBackup();
                  const notice = copy(
                    "分享操作已结束，请确认文件已保存。",
                    "Sharing finished. Check that the file was saved.",
                  );
                  setMessage(notice);
                  setBackupNotice(notice);
                })
              }
            />
            <T raw style={{ color: c.muted, fontSize: 13 }}>
              {copy(
                "下载不包含本机待同步修改或未解决的冲突，也不会改动共享资料。家庭文件仅供备份或个人分析，暂不支持导入或恢复。",
                "Downloads exclude pending local edits and unresolved conflicts, and do not change shared data. Family files are for backup or personal analysis; importing or restoring them is not supported.",
              )}
            </T>
            {!onExportFamilyBackup ? (
              <T raw style={{ color: c.muted, fontSize: 13 }}>
                {copy(
                  "请先联网刷新家庭权限，才能下载备份。",
                  "Connect and refresh family access before downloading a backup.",
                )}
              </T>
            ) : null}
          </>
        ) : (
          <>
            {multiplePersonalChildren ? (
              <T raw style={{ color: c.muted, fontSize: 13 }}>
                {copy(
                  "备份和恢复适用于当前孩子「{name}」。",
                  "Backup and restore apply to the selected child, {name}.",
                  { name: state.profile.name },
                )}
              </T>
            ) : null}
            <T style={{ color: c.muted, fontSize: 13 }}>
              记录保存在当前设备。换手机或卸载前，请导出备份并妥善保存。备份包含宝宝档案和全部记录，不含提醒；重新安装后需重新设置提醒。
            </T>
            <Button
              label="导出备份文件"
              disabled={busy || !!pending}
              onPress={() =>
                run(async () => {
                  if (sharing.current) return;
                  await exportBackup(state);
                  const notice = "导出操作已完成，请确认备份文件已保存";
                  setMessage(notice);
                  setBackupNotice(notice);
                })
              }
            />
            <Button
              label="选择备份文件"
              secondary
              disabled={busy || !!pending}
              onPress={() =>
                run(async () => {
                  if (sharing.current) return;
                  setBackupImportError("");
                  setBackupNotice("");
                  try {
                    const next = await importBackup();
                    if (next && !sharing.current && mounted.current) {
                      setPending(next);
                    }
                  } catch (e) {
                    if (!sharing.current && mounted.current)
                      setBackupImportError(
                        e instanceof Error ? e.message : "操作失败，请重试",
                      );
                  }
                })
              }
            />
            {backupImportError ? (
              <T
                accessibilityRole="alert"
                accessibilityLiveRegion="assertive"
                style={{ color: c.danger, fontSize: 15 }}
              >
                {t(backupImportError)}
              </T>
            ) : null}
            {pending && (
              <View
                style={{
                  backgroundColor: c.soft,
                  padding: 16,
                  borderRadius: 16,
                  gap: 12,
                }}
              >
                <T style={{ fontWeight: "700" }}>
                  {t("确认恢复：{source}", { source: t(source) })}
                </T>
                <T>
                  {t("{name} · {count} 条记录", {
                    name: pending.profile.name,
                    count:
                      pending.entries.length +
                      (pending.careRecords?.length ?? 0),
                  })}
                </T>
                <T style={{ fontSize: 13 }}>
                  {t(
                    "这会替换当前「{name}」的 {count} 条记录，不会合并。替换前的数据会保留一份，可从上方入口恢复。",
                    {
                      name: state.profile.name,
                      count:
                        state.entries.length + (state.careRecords?.length ?? 0),
                    },
                  )}
                </T>
                <Button
                  label="确认替换当前数据"
                  disabled={busy}
                  onPress={() =>
                    run(async () => {
                      if (sharing.current) return;
                      await onCommit(pending, true);
                      await onAvatarChange(null);
                      await deleteAvatarFile(avatarUri);
                      setPending(null);
                      setBackupNotice("");
                      setMessage(
                        "记录已恢复；头像已移除，现有提醒保持不变，请按需检查",
                      );
                    })
                  }
                />
                <Button
                  label="取消恢复"
                  secondary
                  disabled={busy}
                  onPress={() => {
                    setPending(null);
                    setBackupNotice("");
                  }}
                />
              </View>
            )}
          </>
        )}
        {backupNotice ? (
          <View
            style={{
              backgroundColor: c.soft,
              borderRadius: 14,
              paddingHorizontal: 14,
              paddingVertical: 12,
            }}
          >
            <T style={{ color: c.muted, fontSize: 12 }}>{t(backupNotice)}</T>
          </View>
        ) : null}
      </SettingsSection>
      {onOpenSupport ? (
        <Card style={{ padding: 0 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("请我喝杯咖啡")}
            accessibilityHint={t("查看支持选项")}
            onPress={onOpenSupport}
            style={({ pressed }) => ({
              minHeight: 72,
              padding: 20,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <View style={[row, { alignItems: "center" }]}>
              <View
                accessibilityElementsHidden
                aria-hidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: c.soft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <T raw style={{ color: c.primary, fontSize: 22 }}>
                  ☕︎
                </T>
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <T style={{ fontSize: 18, fontWeight: "700" }}>请我喝杯咖啡</T>
                <T style={{ color: c.muted, fontSize: 13, lineHeight: 19 }}>
                  自愿、单次支持，不会订阅或解锁额外功能
                </T>
              </View>
              <T raw style={{ color: c.primary, fontSize: 22 }}>
                ›
              </T>
            </View>
          </Pressable>
        </Card>
      ) : null}
      <Card>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("隐私与支持")}
          accessibilityHint={t("了解本机记录、家庭共享、备份和软件更新")}
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={onOpenPrivacy}
          style={({ pressed }) => [
            row,
            {
              minHeight: 44,
              alignItems: "center",
              opacity: busy ? 0.65 : pressed ? 0.7 : 1,
            },
          ]}
        >
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <T style={{ fontSize: 18, fontWeight: "700" }}>隐私与支持</T>
            <T style={{ color: c.muted, fontSize: 13, lineHeight: 19 }}>
              了解本机记录、家庭共享、备份和软件更新
            </T>
          </View>
          <T
            raw
            accessibilityElementsHidden
            style={{ color: c.primary, fontSize: 22 }}
          >
            ›
          </T>
        </Pressable>
      </Card>
      <SettingsSection title="致谢" busy={busy}>
        <T style={{ color: c.muted, fontSize: 13 }}>
          感谢 Trista（来自 FPH）和她群里的 Mia、Violet、Bill
          提出的建议与想法，也感谢群里每一位妈妈爸爸的支持。期待更多妈妈爸爸出现在这里，一起让小日子更好。
        </T>
      </SettingsSection>
      {accountDeletionPanel}
      <View style={{ padding: 10, gap: 5 }}>
        <T style={{ color: c.muted, fontSize: 12, textAlign: "center" }}>
          {copy(
            "小日子 · 本机记录与家庭共享",
            "My Little Days · Offline records and family sharing",
          )}
        </T>
        <T style={{ color: c.muted, fontSize: 12, textAlign: "center" }}>
          {copy(
            "本机记录无需账号 · 家庭共享前查看并确认资料",
            "No account for offline records · Review and confirm before sharing",
          )}
        </T>
        <T style={{ color: c.muted, fontSize: 12, textAlign: "center" }}>
          日期按设备当地时区显示和统计
        </T>
      </View>
    </View>
  );
}
