import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  watchSleepRanges,
  widgetLastFeedAt,
  widgetSleepTiming,
  widgetUsualSleep,
} from "./src/watchSummary";
import {
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Appearance,
  Image,
  Keyboard,
  Platform,
  useWindowDimensions,
  useColorScheme,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useLocales } from "expo-localization";
import Modal from "./src/AccessibleModal";
import RecordActionButton from "./src/RecordActionButton";
import {
  AccessibilityPreferencesProvider,
  useAccessibilityPreferences,
} from "./src/accessibilityPreferences";
import { selectPalette } from "./src/palette";
import SeasonalIconSuggestion from "./src/SeasonalIconSuggestion";
import SeasonalHeroDecor, {
  SEASONAL_DECOR_HEIGHT,
} from "./src/SeasonalHeroDecor";
import { heroColours } from "./src/seasonalTheme";
import { useSeason } from "./src/useSeason";
import {
  AppTabBar,
  appTabs,
  type AppTab,
  useNavigationAnnouncement,
} from "./src/AppNavigation";
import {
  Entry,
  State,
  initialState,
  summarize,
  validateState,
} from "./src/domain";
import {
  loadState,
  saveState,
  listPersonalChildren,
  loadSelectedPersonalChild,
  selectPersonalChild,
  createPersonalChild,
  setPersonalChildArchived,
  loadTheme,
  saveTheme,
  loadRecovery,
  loadAvatarUri,
  saveAvatarUri,
  loadLanguage,
  saveLanguage,
  loadRecordView,
  saveRecordView,
  setPersonalStorageBlocked,
  loadWatchWorkspace,
  savePersonalWatchCommand,
} from "./src/storage";
import { exportFamilyBackup, importBackup } from "./src/backup";
import EntryEditor, { newEntry } from "./src/EntryEditor";
import GrowthChart, { Metric } from "./src/GrowthChart";
import GrowthMetricIcon from "./src/GrowthMetricIcon";
import Records from "./src/Records";
import { useAiSleep } from "./src/useAiSleep";
import AppVersion from "./src/AppVersion";
import type { RecordView } from "./src/recordCalendar";
import { useRecordExpansionDefaults } from "./src/useRecordExpansionDefaults";
import { useBottleCapacity } from "./src/useBottleCapacity";
import Settings from "./src/Settings";
import PrivacySupport from "./src/PrivacySupport";
import SupportPurchaseRoute from "./src/support/SupportPurchaseRoute";
import {
  SupportPurchaseProvider,
  useSupportPurchases,
} from "./src/support/SupportPurchaseProvider";
import FamilyScreen from "./src/family/FamilyScreen";
import FamilyScreenView from "./src/family/FamilyScreenView";
import {
  FamilyConflictPrompt,
  FamilyFreshness,
  FamilySyncBanner,
} from "./src/family/FamilySyncStatus";
import { useFamilyPilot } from "./src/family/useFamilyPilot";
import { useFamilyPush } from "./src/family/useFamilyPush";
import { useWatchCompanion } from "./src/useWatchCompanion";
import { useForegroundClock } from "./src/useForegroundClock";
import { useWidgetHomeLink } from "./src/useWidgetHomeLink";
import { summarizeToday } from "./src/todaySummary";
import {
  invalidateWatchContext,
  suspendPhoneRecording,
  watchBridgeAvailable,
} from "./src/watchBridge";
import type { WatchContext } from "./src/watchProtocol";
import { watchTimerContextEntry } from "./src/watchTimerContext";
import { familyErrorMessage } from "./src/family/messages";
import { createFamilyBackup } from "./src/family/backup";
import { conflictMessage } from "./src/family/conflictMessages";
import SharedReminders from "./src/family/SharedReminders";
import type { FamilyExtraRecord } from "./src/family/extras";
import { readSelectedAvatarDataUrl } from "./src/avatar";
import {
  CryptoDigestAlgorithm,
  digestStringAsync,
  randomUUID,
} from "expo-crypto";
import FamilyDemoScreen from "./src/family/FamilyDemoScreen";
import { familyDemoEnabled } from "./src/family/demoConfig";
import FeedStopButton from "./src/FeedStopButton";
import FinishFeedDialog from "./src/FinishFeedDialog";
import { discardFeedEntry, finishFeed } from "./src/feedFinish";
import { finishLiveSleep } from "./src/sleepTimer";
import CareIcon from "./src/CareIcon";
import PlayLearning from "./src/PlayLearning";
import {
  archivePersonalChild,
  removePersonalChild,
  rescheduleAutoFeedReminders,
} from "./src/reminders";
import PersonalChildrenSheet from "./src/PersonalChildrenSheet";
import ChildProfileForm from "./src/ChildProfileForm";
import {
  activePersonalChild,
  primaryChildId,
  type PersonalChild,
} from "./src/personalChildren";
import { Theme, T, Card, Button, Chips, Field, row, heading } from "./src/ui";
import {
  formatDate,
  formatNumber,
  formatTime,
  hydrateLocaleCatalog,
  age,
  elapsed,
  I18nProvider,
  isChineseLocale,
  type LanguagePreference,
  resolveAppLocalization,
  setActiveLocale,
  t,
  useI18n,
} from "./src/i18n";
const kinds: Record<
  Entry["type"],
  { label: string; icon: string; color: string }
> = {
  feed: { label: "喂奶", icon: "◒", color: "#FBE0D3" },
  diaper: { label: "尿布", icon: "♧", color: "#FFF0C9" },
  sleep: { label: "睡眠", icon: "☾", color: "#E5DDF7" },
  growth: { label: "测量", icon: "↗", color: "#D8EEE8" },
  milestone: { label: "里程碑", icon: "✧", color: "#F0D7B5" },
};
const feedLabels = {
  formula: "配方奶",
  expressed: "瓶喂母乳",
  "breast-left": "亲喂 · 左侧",
  "breast-right": "亲喂 · 右侧",
  "breast-both": "亲喂 · 双侧",
};
const diaperLabels = { wet: "尿", dirty: "便", mixed: "尿＋便" };
const time = (iso: string) => formatTime(iso);
const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function sleepTime(iso: string, now: number) {
  const date = new Date(iso);
  const today = new Date(now);
  if (localDay(date) === localDay(today)) return time(iso);
  return `${formatDate(date, {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== today.getFullYear()
      ? { year: "numeric" as const }
      : {}),
  })} ${time(iso)}`;
}
function sleepRange(start: string, end: string, now: number) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  const today = new Date(now);
  const shortDate = (date: Date) =>
    formatDate(date, {
      month: "numeric",
      day: "numeric",
      ...(date.getFullYear() !== today.getFullYear()
        ? { year: "numeric" as const }
        : {}),
    });
  const startLabel =
    localDay(startDate) === localDay(today)
      ? time(start)
      : `${shortDate(startDate)} ${time(start)}`;
  const endLabel =
    localDay(startDate) === localDay(endDate) ||
    localDay(endDate) === localDay(today)
      ? time(end)
      : `${shortDate(endDate)} ${time(end)}`;
  return `${startLabel}–${endLabel}`;
}
function detail(e: Entry, now: number, metric: Metric = "all") {
  if (e.type === "feed")
    return [
      t(feedLabels[e.feedKind!]),
      e.amount !== undefined ? `${formatNumber(e.amount)} mL` : null,
      e.end ? elapsed(Date.parse(e.end) - Date.parse(e.start)) : null,
    ]
      .filter(Boolean)
      .join(" · ");
  if (e.type === "diaper") return t(diaperLabels[e.diaperKind!]);
  if (e.type === "sleep")
    return e.end
      ? `${time(e.start)}–${time(e.end)} · ${elapsed(Date.parse(e.end) - Date.parse(e.start))}`
      : t("正在睡 · {duration}", {
          duration: elapsed(now - Date.parse(e.start)),
        });
  if (e.type === "growth")
    return [
      (metric === "all" || metric === "weight") && e.weight !== undefined
        ? `${formatNumber(e.weight)} kg`
        : null,
      (metric === "all" || metric === "length") && e.length !== undefined
        ? t("身长 {value} cm", { value: formatNumber(e.length) })
        : null,
      (metric === "all" || metric === "head") && e.head !== undefined
        ? t("头围 {value} cm", { value: formatNumber(e.head) })
        : null,
    ]
      .filter(Boolean)
      .join(" · ");
  return e.title!;
}
export default function App() {
  const loadingColorScheme = useColorScheme();
  const preferredLocales = useLocales();
  const initialPreferredLocales = useRef(preferredLocales);
  const preferredLocalesKey = preferredLocales
    .map(
      ({ languageCode, languageTag, languageScriptCode, regionCode }) =>
        `${languageCode ?? ""}:${languageTag ?? ""}:${languageScriptCode ?? ""}:${regionCode ?? ""}`,
    )
    .join("|");
  const loadingPalette = selectPalette(loadingColorScheme === "dark", false);
  const [localization, setLocalization] = useState<{
    language: LanguagePreference;
    catalogLocale: ReturnType<typeof resolveAppLocalization>["catalogLocale"];
    formattingLocale: string;
  } | null>(null);
  useEffect(() => {
    let mounted = true;
    void (async () => {
      let language: LanguagePreference = "system";
      try {
        language = (await loadLanguage()) ?? "system";
      } catch {}

      let resolved = resolveAppLocalization(
        language,
        initialPreferredLocales.current,
      );
      try {
        await hydrateLocaleCatalog(resolved.catalogLocale);
      } catch {
        language = "en";
        resolved = resolveAppLocalization(language, []);
      }
      if (!mounted) return;
      setActiveLocale(resolved.catalogLocale, resolved.formattingLocale);
      setLocalization({ language, ...resolved });
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (localization?.language !== "system") return;
    const resolved = resolveAppLocalization("system", preferredLocales);
    if (
      resolved.catalogLocale === localization.catalogLocale &&
      resolved.formattingLocale === localization.formattingLocale
    )
      return;

    let cancelled = false;
    void hydrateLocaleCatalog(resolved.catalogLocale)
      .then(() => {
        if (cancelled) return;
        setLocalization((current) =>
          current?.language === "system"
            ? { language: "system", ...resolved }
            : current,
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    localization?.catalogLocale,
    localization?.formattingLocale,
    localization?.language,
    preferredLocalesKey,
  ]);

  if (localization === null)
    return (
      <AccessibilityPreferencesProvider>
        <SafeAreaProvider>
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: loadingPalette.bg,
            }}
          >
            <ActivityIndicator color={loadingPalette.primary} />
          </View>
        </SafeAreaProvider>
      </AccessibilityPreferencesProvider>
    );
  const { language, catalogLocale: locale, formattingLocale } = localization;
  return (
    <AccessibilityPreferencesProvider>
      <SafeAreaProvider>
        <I18nProvider locale={locale} formattingLocale={formattingLocale}>
          <SupportPurchaseProvider>
            <BabyApp
              language={language}
              onLanguageChange={async (next) => {
                const resolved = resolveAppLocalization(next, preferredLocales);
                try {
                  await hydrateLocaleCatalog(resolved.catalogLocale);
                } catch {
                  throw new Error("操作失败，请重试");
                }
                await saveLanguage(next);
                setActiveLocale(
                  resolved.catalogLocale,
                  resolved.formattingLocale,
                );
                setLocalization({ language: next, ...resolved });
              }}
            />
          </SupportPurchaseProvider>
        </I18nProvider>
      </SafeAreaProvider>
    </AccessibilityPreferencesProvider>
  );
}
function BabyApp({
  language,
  onLanguageChange,
}: {
  language: LanguagePreference;
  onLanguageChange: (language: LanguagePreference) => Promise<void>;
}) {
  const { locale, formattingLocale, localize: text } = useI18n();
  const { width, fontScale } = useWindowDimensions();
  const compactTitle = width < 360;
  const largeType = fontScale >= 1.35;
  const { highContrast } = useAccessibilityPreferences();
  const supportPurchases = useSupportPurchases();
  const systemTheme = useColorScheme();
  const [themePreference, setThemePreference] = useState<boolean | null>(null);
  const [recordView, setRecordView] = useState<RecordView>("bars");
  const recordPreferences = useRecordExpansionDefaults();
  const bottlePreference = useBottleCapacity();
  const [activeRecordView, setActiveRecordView] = useState<RecordView>("bars");
  const darkMode = themePreference ?? systemTheme === "dark";
  const c = selectPalette(darkMode, highContrast);
  // Today's card only: the holiday look named by the API, else the palette.
  const season = useSeason();
  const heroC = season
    ? { ...c, ...heroColours(season, c.isDark, c.isHighContrast) }
    : { ...c, ring: c.card };
  useEffect(() => {
    if (Platform.OS === "web") return;
    Appearance.setColorScheme(
      themePreference === null
        ? "unspecified"
        : themePreference
          ? "dark"
          : "light",
    );
    return () => Appearance.setColorScheme("unspecified");
  }, [themePreference]);
  const [offlineState, setState] = useState<State | null>(null),
    [privateAvatarUri, setAvatarUri] = useState<string | null>(null),
    [avatarFailed, setAvatarFailed] = useState(false),
    [fatal, setFatal] = useState(""),
    [message, setMessage] = useState(""),
    [sleepNotice, setSleepNotice] = useState(""),
    [tab, setTab] = useState<AppTab>("today"),
    [settingsPage, setSettingsPage] = useState<
      "main" | "privacy" | "support" | "family" | "family-demo"
    >("main"),
    [now, setNow] = useState(Date.now()),
    [refreshingToday, setRefreshingToday] = useState(false),
    [editor, setEditor] = useState<Entry | null>(null),
    [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState<Entry | null>(null);
  const stateRef = useRef<State | null>(null),
    lock = useRef(false);
  const privateDataGeneration = useRef(0);
  const [personalChildren, setPersonalChildren] = useState<PersonalChild[]>([]);
  const [personalChildId, setPersonalChildId] = useState(primaryChildId);
  const [childrenOpen, setChildrenOpen] = useState(false);
  const [childrenSettingsOpen, setChildrenSettingsOpen] = useState(false);
  const [choosingChild, setChoosingChild] = useState(false);
  const [childAvatarsOpen, setChildAvatarsOpen] = useState(false);
  const [personalChildAvatars, setPersonalChildAvatars] = useState<
    Record<string, string>
  >({});
  const childRef = useRef(primaryChildId);
  const [primaryState, setPrimaryState] = useState<State | null>(null);
  const primaryStateRef = useRef<State | null>(null);
  function updatePrimaryState(value: State | null) {
    primaryStateRef.current = value;
    setPrimaryState(value);
  }

  useEffect(() => {
    if (!sleepNotice) return;
    const timer = setTimeout(() => setSleepNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [sleepNotice]);
  const family = useFamilyPilot(
    locale,
    tab === "settings" && settingsPage === "family",
    tab === "today",
  );
  // A permanently deleted original profile stays in the directory only as a
  // compatibility placeholder; it is never listed, selected or managed.
  const familyChildren = (family.childDirectory?.children ?? []).filter(
    (child) => !child.deletedAt,
  );
  const visibleChildren = family.sharedMode
    ? familyChildren.map((child) => ({
        id: child.id,
        name: child.profile.name,
        birthDate: child.profile.birthDate,
        sex: child.profile.sex,
        archived: !!child.archivedAt,
      }))
    : personalChildren;
  const activeChildren = visibleChildren.filter((child) => !child.archived);
  const alternateChildren = activeChildren.filter(
    (child) =>
      child.id !==
      (family.sharedMode ? family.activeChild?.id : personalChildId),
  );
  const personalAvatarIds = personalChildren.map(({ id }) => id).join(",");
  useEffect(() => {
    if (
      family.sharedMode ||
      (!childrenOpen &&
        !childAvatarsOpen &&
        !(
          childrenSettingsOpen &&
          tab === "settings" &&
          settingsPage === "main"
        )) ||
      !personalAvatarIds
    )
      return;
    let current = true;
    void Promise.all(
      personalAvatarIds.split(",").map(async (id) => {
        const uri = await loadAvatarUri(id).catch(() => null);
        return uri ? [[id, uri] as const] : [];
      }),
    ).then((photos) => {
      if (current) setPersonalChildAvatars(Object.fromEntries(photos.flat()));
    });
    return () => {
      current = false;
    };
  }, [
    family.sharedMode,
    childrenOpen,
    childAvatarsOpen,
    childrenSettingsOpen,
    tab,
    settingsPage,
    personalAvatarIds,
  ]);
  useEffect(() => {
    setChildAvatarsOpen(false);
  }, [
    tab,
    personalChildId,
    family.activeChild?.id,
    family.sharedMode,
    alternateChildren.length,
  ]);
  const childAvatars = family.sharedMode
    ? family.childAvatars
    : personalChildAvatars;
  const showChildAvatarArc =
    Platform.OS !== "web" &&
    !largeType &&
    width >= 350 &&
    alternateChildren.length <= 3;
  const childAvatarArcOpen = childAvatarsOpen && showChildAvatarArc;
  const childAvatarArcHasLowerRow =
    childAvatarArcOpen && alternateChildren.length > 1;
  const childAvatarLowerRow =
    alternateChildren.length === 3
      ? { top: 80, totalsSpacing: 34 }
      : { top: 70, totalsSpacing: 24 };
  const childAvatarOffsets =
    alternateChildren.length === 3 ? [80, 91, 7] : [80, 46];
  function showChildChooser() {
    setChoosingChild(true);
    setChildrenOpen(true);
  }
  const todayRefreshInFlight = useRef(false);
  async function refreshToday() {
    if (todayRefreshInFlight.current) return;
    todayRefreshInFlight.current = true;
    setRefreshingToday(true);
    setNow(Date.now());
    try {
      await family.refreshSleepFeed();
    } catch {
      // The sync controller owns failure feedback and preserves cached records.
    } finally {
      todayRefreshInFlight.current = false;
      setRefreshingToday(false);
      setNow(Date.now());
    }
  }
  useFamilyPush(family);
  const [widgetRequested, setWidgetRequested] = useState(false);
  const phoneSelectionPending = useRef(false);
  const [phoneSelectionVersion, setPhoneSelectionVersion] = useState(0);
  useWidgetHomeLink(() => setWidgetRequested(true));
  const sharingRef = useRef(family.sharedMode || family.booting);
  sharingRef.current = family.sharedMode || family.booting;
  setPersonalStorageBlocked(family.booting || family.sharedMode);
  const state = family.sharedMode ? family.sharedState : offlineState;
  const sharedAvatar = family.sharedExtras.find(
    (r) => r.record.kind === "avatar",
  )?.record;
  const avatarUri = family.sharedMode
    ? sharedAvatar?.kind === "avatar"
      ? sharedAvatar.dataUrl
      : null
    : privateAvatarUri;
  stateRef.current = state;
  const baseFamilyContext = family.fullSnapshot
    ? `${family.user?.id}|${family.fullSnapshot.family.id}|${family.fullSnapshot.family.membershipId}|${family.fullSnapshot.historyId}`
    : family.sharedMode
      ? "family-unavailable"
      : personalChildId === primaryChildId
        ? "private"
        : `private:${personalChildId}`;
  const familyContext = family.activeChild
    ? `${baseFamilyContext}|${family.activeChild.id}|${family.activeChild.epoch}`
    : baseFamilyContext;
  const aiProfileContext =
    family.activeChild?.isPrimary &&
    family.activeChild.epoch === family.activeChild.id
      ? baseFamilyContext
      : familyContext;
  // Keep automatic AI updates alive across tabs; authorization and consent are
  // still checked by the hook for every account/baby/data revision.
  const aiSleep = useAiSleep({
    entries: state?.entries ?? [],
    birthDate: state?.profile.birthDate ?? "",
    now,
    profileKey: JSON.stringify([
      aiProfileContext,
      state?.profile.name,
      state?.profile.birthDate,
      privateDataGeneration.current,
    ]),
    access: state && !family.booting ? family.aiSleepAccess : null,
    reconnecting: state ? family.aiSleepReconnecting : null,
    onReconnect: family.refresh,
    onSignIn: () => {
      setSettingsPage("family");
      setTab("settings");
    },
  });
  const activeFamilyContext = useRef(familyContext);
  activeFamilyContext.current = familyContext;
  const extrasAvailable = family.fullSnapshot?.extrasSchemaVersion === 1;
  const extraVersionFor = (id: string) =>
    family.fullSnapshot?.extraRecords?.find((r) => r.record.id === id)?.version;
  const sharedSelection = family.sharedExtras.find(
    (r) => r.record.kind === "play-selection",
  )?.record;
  const checkinsFor = (id: string) =>
    family.sharedExtras.filter(
      (r) =>
        r.record.kind === "play-checkin" &&
        r.record.day === localDay(new Date(now)) &&
        r.record.activityId === id,
    );
  const canToggleCheckin = (id: string) =>
    !!extrasAvailable &&
    checkinsFor(id).every((r) => family.canDeleteRecord("extra", r.record.id));
  async function saveExtra(record: FamilyExtraRecord, baseVersion?: string) {
    if (activeFamilyContext.current !== familyContext)
      throw new Error("membership_changed");
    if (!extrasAvailable) throw new Error("extras_sharing_unavailable");
    if (!family.canEditRecord("extra", record.id))
      throw new Error("record_forbidden");
    await family.saveRecord("extra", record, baseVersion);
  }
  async function deleteExtra(id: string, version: string) {
    if (activeFamilyContext.current !== familyContext)
      throw new Error("membership_changed");
    await family.deleteRecord("extra", id, version);
  }
  const editVersion = useRef<{
    id: string;
    version?: string;
    context: string;
  } | null>(null);
  const deleteVersion = useRef<string | undefined>(undefined);
  const versionFor = (id: string) =>
    family.fullSnapshot?.entries.find((r) => r.entry.id === id)?.version;
  const familyMemberName = (id?: string | null) =>
    family.fullSnapshot?.members.find((member) => member.id === id)
      ?.displayName ?? text("曾加入的家庭成员", "Former family member");
  const authorLabel = (id: string) => {
    const record = family.fullSnapshot?.entries.find((r) => r.entry.id === id);
    if (!record) {
      const pendingStart = family.recordPending.find(
        (item) =>
          item.operation.recordId === id &&
          item.operation.kind === "create" &&
          !!item.operation.entry,
      );
      const pendingEntry = pendingStart?.operation.entry;
      if (pendingEntry && family.user) {
        const starter =
          family.user.displayName || familyMemberName(family.user.id);
        const stoppedAt =
          pendingStart.sleepFollowUp?.stoppedAt ??
          pendingStart.feedFollowUp?.stoppedAt;
        if (stoppedAt)
          return text(
            "记录人：{starter} · {endedAt} 结束（等待同步）",
            "Recorded by {starter} · Ended at {endedAt} (waiting to sync)",
            { starter, endedAt: time(stoppedAt) },
          );
        return text(
          "{starter} 于 {startedAt} 开始 · 仍在进行（等待同步）",
          "Started by {starter} at {startedAt} · Ongoing (waiting to sync)",
          { starter, startedAt: time(pendingEntry.start) },
        );
      }
      return text("记录人：家庭成员", "Recorded by a family member");
    }
    const starter = familyMemberName(record.recordedBy);
    const replacementDetail = (value: {
      type: "feed" | "sleep";
      start: string;
      end?: string | null;
      amount?: number | null;
      noteChanged?: boolean;
    }) =>
      [
        conflictMessage(locale, value.type),
        `${time(value.start)}–${value.end ? time(value.end) : conflictMessage(locale, "ongoing")}`,
        value.type === "feed" &&
        value.amount !== undefined &&
        value.amount !== null
          ? `${value.amount} mL`
          : null,
        value.noteChanged ? conflictMessage(locale, "noteChanged") : null,
      ]
        .filter(Boolean)
        .join(" · ");
    const withReplacement = (label: string) => {
      const replacement = record.replacement;
      if (!replacement) return label;
      const replacedAt = new Date(replacement.replacedAt);
      const audit = conflictMessage(locale, "replacementAudit", {
        replacer: familyMemberName(replacement.replacedBy),
        previous: familyMemberName(replacement.previousEditedBy),
        date: Number.isFinite(replacedAt.getTime())
          ? replacedAt.toLocaleString(formattingLocale)
          : replacement.replacedAt,
      });
      return [
        label,
        audit,
        conflictMessage(locale, "previousVersion", {
          detail: replacementDetail(replacement.previousEntry),
        }),
        conflictMessage(locale, "currentVersion", {
          detail: replacementDetail({
            ...record.entry,
            type: replacement.previousEntry.type,
          }),
        }),
      ].join("\n");
    };
    const pendingCompletion = family.recordPending.find(
      (item) =>
        item.operation.recordId === id &&
        !!item.timerCompletion &&
        !!item.operation.entry?.end,
    );
    const pendingEnderId = family.user?.id;
    if (pendingCompletion?.operation.entry?.end && pendingEnderId) {
      const endedAt = time(pendingCompletion.operation.entry.end);
      if (pendingEnderId !== record.recordedBy) {
        const ender =
          family.user?.displayName ?? familyMemberName(pendingEnderId);
        return withReplacement(
          text(
            "开始：{starter} · {startedAt}　结束：{ender} · {endedAt}（等待同步）",
            "Started by {starter} · {startedAt} · Ended by {ender} · {endedAt} (waiting to sync)",
            { starter, startedAt: time(record.entry.start), ender, endedAt },
          ),
        );
      }
      return withReplacement(
        text(
          "记录人：{starter} · {endedAt} 结束（等待同步）",
          "Recorded by {starter} · Ended at {endedAt} (waiting to sync)",
          { starter, endedAt },
        ),
      );
    }
    const isRunning =
      (record.entry.type === "sleep" && !record.entry.end) ||
      (record.entry.type === "feed" &&
        !!record.entry.feedRunning &&
        !record.entry.end);
    if (isRunning)
      return withReplacement(
        text(
          "{starter} 于 {startedAt} 开始 · 仍在进行",
          "Started by {starter} at {startedAt} · Ongoing",
          { starter, startedAt: time(record.entry.start) },
        ),
      );
    if (
      record.endedBy &&
      record.endedBy !== record.recordedBy &&
      record.entry.end
    ) {
      const ender = familyMemberName(record.endedBy);
      return withReplacement(
        text(
          "开始：{starter} · {startedAt}　结束：{ender} · {endedAt}",
          "Started by {starter} · {startedAt} · Ended by {ender} · {endedAt}",
          {
            starter,
            startedAt: time(record.entry.start),
            ender,
            endedAt: time(record.entry.end),
          },
        ),
      );
    }
    return withReplacement(
      text("记录人：{starter}", "Recorded by {starter}", { starter }),
    );
  };
  function beginEditor(entry: Entry) {
    if (family.sharedMode && !family.canEditRecord("entry", entry.id)) return;
    editVersion.current = {
      id: entry.id,
      version: versionFor(entry.id),
      context: familyContext,
    };
    setEditor(entry);
  }
  function beginDelete(entry: Entry) {
    if (family.sharedMode && !family.canDeleteRecord("entry", entry.id)) return;
    deleteVersion.current = versionFor(entry.id);
    setDeleting(entry);
  }
  useEffect(() => {
    setEditor(null);
    setDeleting(null);
    setFinishingFeed(null);
    setRescue(null);
    setOpenProfile(false);
    setMessage("");
    setSleepNotice("");
    editVersion.current = null;
  }, [familyContext]);
  useEffect(() => {
    if (family.activationSerial) {
      privateDataGeneration.current++;
      childRef.current = primaryChildId;
      setPersonalChildId(primaryChildId);
      setPersonalChildren([]);
      setChildrenOpen(false);
      updatePrimaryState(initialState);
      setState(initialState);
      setAvatarUri(null);
      setRescue(null);
    }
  }, [family.activationSerial]);
  const [rescue, setRescue] = useState<State | null>(null);
  const [metric, setMetric] = useState<Metric>("all");
  const [growthHistoryExpanded, setGrowthHistoryExpanded] = useState(false);
  const [openProfile, setOpenProfile] = useState(false);
  const mainScroll = useRef<ScrollView>(null);
  function openFamilyPage() {
    setTab("settings");
    setSettingsPage(familyDemoEnabled ? "family-demo" : "family");
    mainScroll.current?.scrollTo({ y: 0, animated: false });
  }
  const [finishingFeed, setFinishingFeed] = useState<{
    entry: Entry;
    stoppedAt: string;
    baseVersion?: string;
    context: string;
  } | null>(null);
  useEffect(() => {
    if (!widgetRequested) return;
    if (
      family.booting ||
      (family.sharedMode ? !family.ready : personalChildren.length === 0)
    )
      return;
    setWidgetRequested(false);
    if (editor || deleting || finishingFeed || childrenOpen) return;
    Keyboard.dismiss();
    setTab("today");
    setSettingsPage("main");
    setOpenProfile(false);
    mainScroll.current?.scrollTo({ y: 0, animated: false });
  }, [
    widgetRequested,
    family.booting,
    family.sharedMode,
    family.ready,
    personalChildren,
    editor,
    deleting,
    finishingFeed,
    childrenOpen,
  ]);
  const routeKey = tab === "settings" ? `settings/${settingsPage}` : tab;
  const routeTitle = t(
    tab === "settings" && settingsPage !== "main"
      ? settingsPage === "privacy"
        ? "隐私与支持"
        : settingsPage === "support"
          ? "请我喝杯咖啡"
          : "家庭共享"
      : appTabs.find((item) => item.key === tab)!.label,
  );
  useNavigationAnnouncement(
    routeKey,
    routeTitle,
    !!editor || !!deleting || !!finishingFeed,
  );
  function showProfile() {
    setOpenProfile(true);
    setChildrenSettingsOpen(true);
    setSettingsPage("main");
    setMessage("");
    setTab("settings");
    mainScroll.current?.scrollTo({ y: 0, animated: false });
  }
  async function changeLanguage(next: LanguagePreference) {
    await onLanguageChange(next);
    if (stateRef.current && !family.sharedMode) {
      try {
        await rescheduleAutoFeedReminders(
          stateRef.current.entries,
          undefined,
          undefined,
          undefined,
          childRef.current,
        );
      } catch {
        // The language preference should still save if notification refresh fails.
      }
    }
  }
  async function init(persistSelection = false) {
    const generation = privateDataGeneration.current;
    try {
      const [children, savedId, preference, savedRecordView] =
        await Promise.all([
          listPersonalChildren(),
          loadSelectedPersonalChild(),
          loadTheme(),
          loadRecordView(),
        ]);
      if (generation !== privateDataGeneration.current) return;
      const childId = activePersonalChild(children, savedId)?.id;
      const originalAvailable = children.some(
        (child) => child.id === primaryChildId && !child.archived,
      );
      const [selected, original, savedAvatarUri] = await Promise.all([
        childId ? loadState(childId) : null,
        childId !== primaryChildId && originalAvailable
          ? loadState().catch(() => null)
          : null,
        childId ? loadAvatarUri(childId) : null,
      ]);
      if (generation !== privateDataGeneration.current) return;
      if (
        persistSelection &&
        childId &&
        childId !== savedId &&
        !sharingRef.current
      )
        await selectPersonalChild(childId);
      if (generation !== privateDataGeneration.current) return;
      childRef.current = childId ?? primaryChildId;
      setPersonalChildId(childRef.current);
      updatePrimaryState(childId === primaryChildId ? selected : original);
      setPersonalChildren(children);
      if (!sharingRef.current) stateRef.current = selected;
      setState(selected);
      setAvatarUri(savedAvatarUri);
      setFatal("");
      setThemePreference(preference);
      setRecordView(savedRecordView);
    } catch (e) {
      if (generation !== privateDataGeneration.current) return;
      setFatal(
        `${t("无法读取本地数据，原数据没有被覆盖。")} ${(e as Error).message}`,
      );
      if (persistSelection) throw e;
    }
  }
  async function withChildChange(task: () => Promise<void>) {
    if (
      sharingRef.current ||
      family.busy ||
      aiSleep.consentBusy ||
      lock.current ||
      busy ||
      editor ||
      deleting ||
      finishingFeed
    )
      throw new Error("action_busy");
    lock.current = true;
    setBusy(true);
    try {
      await task();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function switchPersonalChild(childId: string) {
    if (childRef.current === childId && stateRef.current) return;
    await withChildChange(async () => {
      const generation = privateDataGeneration.current;
      const [next, photo] = await Promise.all([
        loadState(childId),
        loadAvatarUri(childId),
      ]);
      await selectPersonalChild(childId);
      if (sharingRef.current || privateDataGeneration.current !== generation)
        return;
      childRef.current = childId;
      stateRef.current = next;
      if (childId === primaryChildId) updatePrimaryState(next);
      setPersonalChildId(childId);
      setState(next);
      setAvatarUri(photo);
      setNow(Date.now());
      mainScroll.current?.scrollTo({ y: 0, animated: false });
    });
  }
  async function selectAppChild(childId: string) {
    if (phoneSelectionPending.current) throw new Error("action_busy");
    phoneSelectionPending.current = true;
    try {
      await suspendPhoneRecording();
      if (family.sharedMode) await family.selectFamilyChild(childId);
      else await switchPersonalChild(childId);
    } finally {
      phoneSelectionPending.current = false;
      setPhoneSelectionVersion((value) => value + 1);
    }
  }
  async function openChildren() {
    if (family.sharedMode) {
      if (
        busy ||
        family.busy ||
        aiSleep.consentBusy ||
        lock.current ||
        editor ||
        deleting ||
        finishingFeed
      )
        throw new Error("action_busy");
      await family.openChildDirectory();
      setChoosingChild(false);
      setChildrenOpen(true);
      return;
    }
    await withChildChange(async () => {
      const children = await listPersonalChildren();
      if (sharingRef.current) return;
      setPersonalChildren(children);
      setChoosingChild(false);
      setChildrenOpen(true);
    });
  }
  useEffect(() => {
    void init();
  }, []);
  useForegroundClock(
    setNow,
    tab === "today" &&
      !editor &&
      !deleting &&
      !finishingFeed &&
      !!state?.entries.some(
        (entry) => entry.type === "feed" && entry.feedRunning,
      ),
  );
  const personalStateLoaded = offlineState !== null;
  useEffect(() => {
    if (!personalStateLoaded || family.booting || family.sharedMode) return;
    const personalGeneration = privateDataGeneration.current;
    let active = true;
    void rescheduleAutoFeedReminders(
      offlineState!.entries,
      locale,
      formattingLocale,
      () =>
        active &&
        personalGeneration === privateDataGeneration.current &&
        !sharingRef.current,
      personalChildId,
    ).catch(() => {
      // Loading personal records and changing language must still succeed if
      // native notification reconciliation is temporarily unavailable.
    });
    return () => {
      active = false;
    };
  }, [
    family.booting,
    family.sharedMode,
    formattingLocale,
    locale,
    personalStateLoaded,
    personalChildId,
  ]);
  useEffect(() => setAvatarFailed(false), [avatarUri]);
  async function commit(
    next: State,
    recovery = false,
    profileVersion?: string,
    optimistic = false,
  ) {
    if (family.sharedMode) {
      if (recovery || !family.sharedState || !family.fullSnapshot)
        throw new Error("refresh_required");
      if (
        JSON.stringify(next.entries) !==
          JSON.stringify(family.sharedState.entries) ||
        JSON.stringify(next.careRecords ?? []) !==
          JSON.stringify(family.sharedState.careRecords ?? [])
      )
        throw new Error("shared_backup_disabled");
      await family.saveFullProfile(
        next.profile,
        profileVersion ?? family.fullSnapshot.family.profileVersion,
      );
      return;
    }
    if (sharingRef.current || childRef.current !== personalChildId)
      throw new Error("membership_changed");
    if (lock.current) throw new Error("正在保存，请稍后再试");
    lock.current = true;
    setBusy(true);
    const previous = stateRef.current;
    const generation = privateDataGeneration.current;
    let optimisticState: State | null = null;
    try {
      const checked = validateState(next);
      if (optimistic) {
        optimisticState = checked;
        stateRef.current = checked;
        setState(checked);
      }
      await saveState(checked, recovery, personalChildId);
      if (
        personalChildId === primaryChildId &&
        generation === privateDataGeneration.current
      )
        updatePrimaryState(checked);
      if (generation !== privateDataGeneration.current || sharingRef.current)
        return;
      stateRef.current = checked;
      setState(checked);
      setPersonalChildren((children) =>
        children.map((child) =>
          child.id === personalChildId
            ? {
                ...child,
                name: checked.profile.name,
                birthDate: checked.profile.birthDate,
                sex: checked.profile.sex,
              }
            : child,
        ),
      );
      try {
        if (sharingRef.current) return;
        await rescheduleAutoFeedReminders(
          checked.entries,
          undefined,
          undefined,
          undefined,
          personalChildId,
        );
      } catch {
        // Saving a record must not fail just because a previously configured notification cannot refresh.
      }
    } catch (error) {
      if (
        optimisticState &&
        stateRef.current === optimisticState &&
        generation === privateDataGeneration.current &&
        !sharingRef.current
      ) {
        stateRef.current = previous;
        setState(previous);
      }
      throw error;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function upsert(
    e: Entry,
    explicitVersion?: string,
    optimistic = false,
  ) {
    if (activeFamilyContext.current !== familyContext)
      throw new Error("membership_changed");
    const current = stateRef.current!;
    if (
      current.profile.birthDate &&
      localDay(new Date(e.start)) < current.profile.birthDate
    )
      throw new Error("记录日期不能早于出生日期");
    if (family.sharedMode) {
      const draft =
        editVersion.current?.id === e.id ? editVersion.current : null;
      if (draft && draft.context !== familyContext)
        throw new Error("membership_changed");
      await family.saveRecord(
        "entry",
        e,
        explicitVersion ?? draft?.version ?? versionFor(e.id),
      );
    } else
      await commit(
        {
          ...current,
          entries: [...current.entries.filter((x) => x.id !== e.id), e],
        },
        false,
        undefined,
        optimistic,
      );
    setEditor(null);
    setMessage(family.sharedMode ? "" : "已保存到本机");
  }
  async function toggleSleep(active?: Entry) {
    const context = familyContext;
    const tappedAt = Date.now();
    const stoppedAt = new Date(tappedAt).toISOString();
    setNow(tappedAt);
    setSleepNotice("");
    if (!active) {
      await upsert({ ...newEntry("sleep"), start: stoppedAt }, undefined, true);
      return;
    }
    const finished = finishLiveSleep(active, stoppedAt);
    if (family.sharedMode) await family.finishSleep(active.id, stoppedAt);
    else {
      const current = stateRef.current!;
      await commit(
        {
          ...current,
          entries: [
            ...current.entries.filter((entry) => entry.id !== active.id),
            ...(finished ? [finished] : []),
          ],
        },
        false,
        undefined,
        true,
      );
    }
    if (activeFamilyContext.current !== context) return;
    setMessage("");
    if (!finished && !family.sharedMode)
      setSleepNotice(
        "本次睡眠不足 1 分钟，已按误触取消，不计入记录。如需保留，请补录睡眠。",
      );
  }
  const privateCompanionRevision = useMemo(
    () => [state, primaryState],
    [state, primaryState],
  );
  useWatchCompanion({
    recordsRevision: family.sharedMode
      ? family.companionRevision
      : privateCompanionRevision,
    changeToken: JSON.stringify([
      family.booting,
      family.busy,
      family.sharedMode,
      family.ready,
      family.watchWorkspaceKey,
      family.watchRecordingEnabled,
      family.watchExpiresAt,
      language,
      locale,
      formattingLocale,
      localDay(new Date(now)),
      (family.sharedMode ? state : primaryState)?.profile,
      (family.sharedMode ? state : primaryState)?.entries.filter(
        (entry) => entry.feedRunning || (entry.type === "sleep" && !entry.end),
      ),
      (family.sharedMode ? state : primaryState)?.entries.length,
      family.watchReceipts,
      familyContext,
      phoneSelectionVersion,
    ]),
    context: async () => {
      if (
        !watchBridgeAvailable ||
        family.booting ||
        phoneSelectionPending.current
      )
        return null;
      const shared = sharingRef.current;
      const familyState = family.getWatchState();
      const phoneState = shared ? family.getPhoneCompanionState() : null;
      const activePrivateId = childRef.current;
      const widgetState = shared ? phoneState?.readableState : stateRef.current;
      const recordingEnabled = shared
        ? familyState.snapshot?.watchRecordingEnabled === true
        : !!primaryStateRef.current;
      const current = familyState.admissionBlocked
        ? null
        : shared
          ? familyState.readableState
          : primaryStateRef.current;
      const workspaceKey = shared
        ? familyState.workspaceKey
        : primaryStateRef.current
          ? await loadWatchWorkspace()
          : personalChildren.length > 0
            ? "personal:unavailable"
            : null;
      // Unknown identity is a recovery state, never permission to publish the
      // private workspace or another account's cached records.
      if (!workspaceKey) return null;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const totals = summarize(current?.entries ?? [], today, tomorrow);
      const expiresAt = shared
        ? familyState.expiresAt
        : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const phoneKey = shared
        ? phoneState?.workspaceKey
        : widgetState
          ? activePrivateId === primaryChildId
            ? workspaceKey
            : await loadWatchWorkspace(activePrivateId)
          : null;
      const widgetNow = new Date();
      const widgetTotals = widgetState
        ? summarizeToday(widgetState.entries, widgetNow)
        : undefined;
      const sleepTiming = widgetState
        ? widgetSleepTiming(widgetState.entries, widgetNow.getTime())
        : {};
      const context: WatchContext = {
        schemaVersion: 1,
        workspaceKey,
        mode: shared ? "family" : "personal",
        status: current ? "ready" : "unavailable",
        expiresAt,
        language: isChineseLocale(locale) ? "zh" : "en",
        locale,
        formattingLocale,
        recordingEnabled,
        feedDiscardEnabled: true,
        profile: current
          ? { name: current.profile.name, birthDate: current.profile.birthDate }
          : { name: "", birthDate: "" },
        entries: await Promise.all(
          (current?.entries ?? [])
            .filter(
              (entry) =>
                entry.feedRunning || (entry.type === "sleep" && !entry.end),
            )
            .map(async (entry) => {
              const server = familyState.snapshot?.entries.find(
                (record) => record.entry.id === entry.id,
              );
              const pending = familyState.pending.find(
                (record) =>
                  record.operation.recordId === entry.id &&
                  record.status !== "failed",
              );
              const canControl =
                recordingEnabled &&
                (!shared ||
                  (!pending &&
                    !!server &&
                    (familyState.snapshot?.family.role === "owner" ||
                      server.recordedBy === family.user?.id ||
                      familyState.snapshot
                        ?.crossMemberTimerCompletionEnabled === true)) ||
                  (!!pending &&
                    familyState.receipts.some(
                      (receipt) =>
                        receipt.commandId === pending.operation.operationId,
                    )));
              return watchTimerContextEntry(
                entry,
                {
                  mode: shared ? "family" : "personal",
                  canControl,
                  canDiscard: !shared || family.canDiscardPrimaryFeed(entry.id),
                  ...(shared && server && !pending
                    ? { version: server.version }
                    : {}),
                  ...(shared && pending
                    ? { pendingOperationId: pending.operation.operationId }
                    : {}),
                },
                (source) =>
                  digestStringAsync(CryptoDigestAlgorithm.SHA256, source),
              );
            }),
        ),
        totals: {
          feedMl: totals.feedMl,
          feedCount: totals.feedCount,
          diaperCount: totals.diaperCount,
          sleepMinutes: totals.sleepMinutes,
        },
        totalsDate: localDay(today),
        sleepRanges: watchSleepRanges(current?.entries ?? [], today, tomorrow),
        phone:
          phoneKey && widgetState && widgetTotals
            ? {
                workspaceKey: phoneKey,
                status: "ready",
                expiresAt,
                language: isChineseLocale(locale) ? "zh" : "en",
                locale,
                formattingLocale,
                recordingEnabled: shared
                  ? phoneState?.recordingEnabled === true
                  : true,
                entries: widgetState.entries
                  .filter((entry) => entry.type === "sleep" && !entry.end)
                  .map((entry) => {
                    const server = phoneState?.snapshot?.entries.find(
                      (item) => item.entry.id === entry.id,
                    );
                    const pending = phoneState?.pending.find(
                      (item) =>
                        item.operation.recordId === entry.id &&
                        item.status !== "failed",
                    );
                    return {
                      id: entry.id,
                      type: "sleep",
                      start: entry.start,
                      note: "",
                      canControl:
                        !shared ||
                        (phoneState?.recordingEnabled === true &&
                          (pending
                            ? phoneState.receipts.some(
                                (receipt) =>
                                  receipt.commandId ===
                                  pending.operation.operationId,
                              )
                            : !!server &&
                              (phoneState.snapshot?.family.role === "owner" ||
                                server.recordedBy === family.user?.id ||
                                phoneState.snapshot
                                  ?.crossMemberTimerCompletionEnabled ===
                                  true))),
                      ...(pending
                        ? { pendingOperationId: pending.operation.operationId }
                        : server
                          ? { version: server.version }
                          : {}),
                    };
                  }),
                totalsDate: localDay(today),
                widgetTotals: {
                  feedMl: widgetTotals.feedMl,
                  diaperCount: widgetTotals.diaperCount,
                  sleepMinutes: widgetTotals.sleepMinutes,
                },
                widgetLastFeedAt: widgetLastFeedAt(widgetState.entries),
                ...sleepTiming,
                ...widgetUsualSleep(widgetState.entries, widgetNow.getTime()),
                ...(sleepTiming.widgetSleepStartedAt
                  ? {
                      widgetSleepTotalAnchor: new Date(
                        Math.round(
                          widgetNow.getTime() -
                            widgetTotals.sleepMinutes * 60_000,
                        ),
                      ).toISOString(),
                    }
                  : {}),
              }
            : null,
      };
      return context;
    },
    apply: async (command) => {
      if (sharingRef.current) return family.applyWatchCommand(command);
      if (lock.current) throw new Error("action_busy");
      lock.current = true;
      const generation = privateDataGeneration.current;
      try {
        const result = await savePersonalWatchCommand(command);
        if (
          !sharingRef.current &&
          generation === privateDataGeneration.current
        ) {
          if (result.childId === primaryChildId)
            updatePrimaryState(result.state);
          if (childRef.current === result.childId) {
            stateRef.current = result.state;
            setState(result.state);
          }
          void rescheduleAutoFeedReminders(
            result.state.entries,
            undefined,
            undefined,
            undefined,
            result.childId,
          ).catch(() => {});
        }
        return result.receipt;
      } finally {
        lock.current = false;
      }
    },
    receipts: () => family.getCompanionReceipts(),
  });
  async function updateAvatar(uri: string | null) {
    if (family.sharedMode) {
      const dataUrl = uri ? await readSelectedAvatarDataUrl(uri) : null;
      await saveExtra(
        { id: "avatar", kind: "avatar", dataUrl },
        extraVersionFor("avatar"),
      );
      return;
    }
    if (activeFamilyContext.current !== familyContext || sharingRef.current)
      throw new Error("membership_changed");
    await saveAvatarUri(uri, personalChildId);
    if (
      activeFamilyContext.current === familyContext &&
      childRef.current === personalChildId
    )
      setAvatarUri(uri);
  }
  async function act(fn: () => Promise<void>) {
    try {
      await fn();
    } catch (e) {
      setMessage(
        family.sharedMode
          ? familyErrorMessage(locale, (e as Error).message)
          : (e as Error).message,
      );
    }
  }
  const selectedChildId = family.sharedMode
    ? (family.activeChild?.id ?? family.fullSnapshot?.family.id ?? "")
    : personalChildId;
  const manageChildrenProps = {
    selectedId: selectedChildId,
    shared: family.sharedMode,
    avatars: {
      ...childAvatars,
      ...(avatarUri ? { [selectedChildId]: avatarUri } : {}),
    },
    onRetryManagement:
      family.sharedMode && family.childManagementPending
        ? family.retryChildManagement
        : undefined,
    canAdd: !family.sharedMode || family.childDirectory?.canAddChild === true,
    canArchive: family.sharedMode
      ? (child: PersonalChild) =>
          family.childDirectory?.role === "owner" &&
          (child.id !== family.childDirectory.familyId ||
            family.childDirectory.canArchivePrimary === true)
      : undefined,
    // Only the family admin can permanently remove a shared child, and only
    // when the service advertises it. A private child is always removable.
    canDelete: family.sharedMode
      ? () =>
          family.childDirectory?.role === "owner" &&
          family.childDirectory.canDeleteChild === true
      : undefined,
    deleteScope: family.sharedMode ? ("family" as const) : ("device" as const),
    onSelect: selectAppChild,
    onAdd: family.sharedMode
      ? family.addFamilyChild
      : (profile: State["profile"]) =>
          withChildChange(async () => {
            const id = await createPersonalChild(profile);
            if (!stateRef.current) {
              await init(true);
              return;
            }
            setPersonalChildren((children) => [
              ...children,
              { id, ...profile, archived: false },
            ]);
          }),
    onArchive: family.sharedMode
      ? family.archiveFamilyChild
      : (id: string, archived: boolean) =>
          withChildChange(async () => {
            if (archived) {
              await archivePersonalChild(id);
              if (id === primaryChildId) {
                updatePrimaryState(null);
                await invalidateWatchContext().catch(() => {});
              }
            } else await setPersonalChildArchived(id, false);
            try {
              await init(true);
            } catch (error) {
              if (archived && id === childRef.current) {
                stateRef.current = null;
                setState(null);
              }
              throw error;
            }
          }),
    onDelete: family.sharedMode
      ? family.deleteFamilyChild
      : (id: string) =>
          withChildChange(async () => {
            const deletingCurrentChild = id === childRef.current;
            if (deletingCurrentChild) await suspendPhoneRecording();
            await removePersonalChild(id);
            setPersonalChildAvatars((photos) => {
              const next = { ...photos };
              delete next[id];
              return next;
            });
            if (deletingCurrentChild) {
              stateRef.current = null;
              setState(null);
              setAvatarUri(null);
              updatePrimaryState(null);
              await invalidateWatchContext().catch(() => {});
            }
            await init(true);
          }),
  };

  function renderChildProfile(child: PersonalChild, disabled: boolean) {
    const scoped = familyChildren.find(({ id }) => id === child.id);
    const profileVersion =
      scoped?.profileVersion ?? family.fullSnapshot?.family.profileVersion;
    const sharedOwner =
      (family.childDirectory?.role ?? family.fullSnapshot?.family.role) ===
      "owner";
    return (
      <ChildProfileForm
        key={scoped?.epoch ?? child.id}
        profile={{
          name: child.name,
          birthDate: child.birthDate,
          sex: child.sex,
        }}
        profileVersion={profileVersion}
        avatarUri={manageChildrenProps.avatars[child.id] ?? null}
        sharedMode={family.sharedMode}
        sharedOwner={sharedOwner}
        sharedAvatarEditable={
          scoped
            ? sharedOwner && !!extrasAvailable
            : !!extrasAvailable && family.canEditRecord("extra", "avatar")
        }
        disabled={disabled || busy || family.busy}
        onSaveProfile={async (profile, baseVersion) => {
          if (activeFamilyContext.current !== familyContext)
            throw new Error("membership_changed");
          if (family.sharedMode) {
            if (!baseVersion) throw new Error("refresh_required");
            try {
              if (scoped)
                await family.saveChildProfile(scoped, profile, baseVersion);
              else await family.saveFullProfile(profile, baseVersion);
            } catch (cause) {
              throw new Error(
                familyErrorMessage(
                  locale,
                  cause instanceof Error ? cause.message : "request_failed",
                ),
              );
            }
            return;
          }
          await withChildChange(async () => {
            if (sharingRef.current) throw new Error("membership_changed");
            const generation = privateDataGeneration.current;
            const next = { ...(await loadState(child.id)), profile };
            if (
              sharingRef.current ||
              generation !== privateDataGeneration.current
            )
              throw new Error("membership_changed");
            await saveState(next, false, child.id);
            if (
              sharingRef.current ||
              generation !== privateDataGeneration.current
            )
              return;
            if (child.id === primaryChildId) updatePrimaryState(next);
            if (childRef.current === child.id) {
              stateRef.current = next;
              setState(next);
            }
            setPersonalChildren((children) =>
              children.map((item) =>
                item.id === child.id ? { ...item, ...profile } : item,
              ),
            );
          });
        }}
        onAvatarChange={async (uri) => {
          if (activeFamilyContext.current !== familyContext)
            throw new Error("membership_changed");
          if (family.sharedMode) {
            if (!scoped) return updateAvatar(uri);
            const dataUrl = uri ? await readSelectedAvatarDataUrl(uri) : null;
            if (activeFamilyContext.current !== familyContext)
              throw new Error("membership_changed");
            try {
              await family.saveChildAvatar(scoped, dataUrl);
            } catch (cause) {
              throw new Error(
                familyErrorMessage(
                  locale,
                  cause instanceof Error ? cause.message : "request_failed",
                ),
              );
            }
            return;
          }
          await withChildChange(async () => {
            if (sharingRef.current) throw new Error("membership_changed");
            const generation = privateDataGeneration.current;
            await loadState(child.id);
            if (
              sharingRef.current ||
              generation !== privateDataGeneration.current
            )
              throw new Error("membership_changed");
            await saveAvatarUri(uri, child.id);
            if (
              sharingRef.current ||
              generation !== privateDataGeneration.current
            )
              return;
            if (childRef.current === child.id) setAvatarUri(uri);
            setPersonalChildAvatars((photos) => {
              const next = { ...photos };
              if (uri) next[child.id] = uri;
              else delete next[child.id];
              return next;
            });
          });
        }}
      />
    );
  }

  const childSheet =
    childrenOpen && (!family.sharedMode || !!family.childDirectory) ? (
      <PersonalChildrenSheet
        {...manageChildrenProps}
        childrenList={choosingChild ? activeChildren : visibleChildren}
        choosing={choosingChild}
        onRetryManagement={
          choosingChild ? undefined : manageChildrenProps.onRetryManagement
        }
        onClose={() => setChildrenOpen(false)}
      />
    ) : null;
  if (family.booting || (family.sharedMode && !state))
    return (
      <Theme.Provider value={c}>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <ScrollView
            contentContainerStyle={{ padding: 20, gap: 16 }}
            automaticallyAdjustKeyboardInsets
            keyboardDismissMode={
              Platform.OS === "ios" ? "interactive" : "on-drag"
            }
            keyboardShouldPersistTaps="handled"
          >
            {family.booting ? (
              <ActivityIndicator />
            ) : (
              <>
                {family.childDirectory && !family.activeChild ? (
                  <>
                    <T raw accessibilityRole="header" style={heading}>
                      {text("暂无启用的孩子档案", "No active child profiles")}
                    </T>
                    <Button
                      label={text("孩子管理", "Children")}
                      onPress={() => {
                        setChoosingChild(false);
                        setChildrenOpen(true);
                      }}
                    />
                  </>
                ) : null}
                <FamilyScreen pilot={family} source={initialState} />
              </>
            )}
          </ScrollView>
          {childSheet}
        </SafeAreaView>
      </Theme.Provider>
    );
  if (!state)
    return (
      <Theme.Provider value={c}>
        <SafeAreaView
          style={{
            flex: 1,
            backgroundColor: c.bg,
            padding: 24,
            justifyContent: "center",
            gap: 20,
          }}
        >
          {activeChildren.length === 0 ? (
            <>
              <T raw accessibilityRole="header" style={heading}>
                {text("暂无启用的孩子档案", "No active child profiles")}
              </T>
              <Button
                label={text("孩子管理", "Children")}
                onPress={() => void act(openChildren)}
              />
            </>
          ) : fatal ? (
            <>
              <T>{fatal}</T>
              <Button label="重新读取" onPress={() => void init()} />
              <Button
                label="从备份文件恢复"
                disabled={busy}
                onPress={() =>
                  void act(async () => {
                    setRescue(await importBackup());
                  })
                }
              />
              <Button
                label="读取恢复副本"
                disabled={busy}
                secondary
                onPress={() =>
                  void act(async () => {
                    const old = await loadRecovery(personalChildId);
                    if (!old) throw new Error("没有恢复副本");
                    setRescue(old);
                  })
                }
              />
              {message ? <T>{t(message)}</T> : null}
              {rescue ? (
                <Card>
                  <T>
                    {t("用「{name}」的 {count} 条记录替换当前数据？", {
                      name: rescue.profile.name,
                      count:
                        rescue.entries.length +
                        (rescue.careRecords?.length ?? 0),
                    })}
                  </T>
                  <Button
                    label="确认恢复"
                    disabled={busy}
                    onPress={() =>
                      void act(async () => {
                        await commit(rescue, true);
                        setRescue(null);
                        setFatal("");
                      })
                    }
                  />
                  <Button
                    label="取消"
                    secondary
                    onPress={() => setRescue(null)}
                  />
                </Card>
              ) : null}
            </>
          ) : (
            <>
              <ActivityIndicator color={c.primary} />
              <T style={{ textAlign: "center" }}>打开成长记录…</T>
            </>
          )}
        </SafeAreaView>
        {childSheet}
      </Theme.Provider>
    );
  const entries = [...state.entries].sort(
    (a, b) => Date.parse(b.start) - Date.parse(a.start),
  );
  const growthEntries = entries.filter(
    (entry) =>
      entry.type === "growth" &&
      (metric === "all" || entry[metric] !== undefined),
  );
  const recentGrowthEntries = growthEntries.slice(0, 5);
  const olderGrowthEntries = growthEntries.slice(5);
  const growthHistoryLabel = growthHistoryExpanded
    ? t("收起历史记录")
    : t("显示 {count} 条历史记录", { count: olderGrowthEntries.length });
  const owned = (id: string) =>
    family.fullSnapshot?.entries.find((r) => r.entry.id === id)?.recordedBy ===
    family.user?.id;
  const activeCandidates = entries.filter((e) => e.type === "sleep" && !e.end);
  const feedCandidates = entries.filter(
    (e) => e.type === "feed" && e.feedRunning,
  );
  const active =
    activeCandidates.find((e) => owned(e.id)) ?? activeCandidates[0];
  const activeFeed =
    feedCandidates.find((e) => owned(e.id)) ?? feedCandidates[0];
  const feedSeconds = activeFeed
    ? Math.floor(Math.max(0, now - Date.parse(activeFeed.start)) / 1000)
    : 0;
  const feedTimer = `${String(Math.floor(feedSeconds / 3600)).padStart(2, "0")}:${String(Math.floor(feedSeconds / 60) % 60).padStart(2, "0")}:${String(feedSeconds % 60).padStart(2, "0")}`;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const summary = summarizeToday(entries, new Date(now));
  const latestFeed = entries.find((e) => e.type === "feed"),
    latestDiaper = entries.find((e) => e.type === "diaper"),
    latestSleep = entries
      .filter((e) => e.type === "sleep" && e.end)
      .sort((a, b) => Date.parse(b.end!) - Date.parse(a.end!))[0];
  const pageTitles: Record<string, string> = {
    today: "今天的小日子",
    records: "记录",
    growth: "成长",
    play: "照护",
    settings: "我的",
  };
  function entryRow(e: Entry) {
    return (
      <View
        key={e.id}
        testID="growth-history-row"
        style={{
          paddingVertical: 8,
          borderBottomWidth: 1,
          borderColor: c.line,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 9,
            flexWrap: largeType ? "wrap" : "nowrap",
          }}
        >
          <View
            style={{
              backgroundColor: c[e.type],
              borderRadius: 12,
              width: 36,
              height: 36,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {e.type === "feed" || e.type === "sleep" || e.type === "diaper" ? (
              <CareIcon kind={e.type} size={22} color={c.icon} />
            ) : (
              <T style={{ color: c.icon, fontSize: 20, lineHeight: 26 }}>
                {kinds[e.type].icon}
              </T>
            )}
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
            <T
              testID="growth-history-detail"
              style={{ fontSize: 13, lineHeight: 19, fontWeight: "600" }}
            >
              {detail(e, now, metric)}
            </T>
            <T style={{ fontSize: 11, lineHeight: 16, color: c.muted }}>
              {localDay(new Date(e.start))} · {time(e.start)}
            </T>
            {family.sharedMode ? (
              <T raw style={{ fontSize: 11, color: c.muted }}>
                {authorLabel(e.id)}
              </T>
            ) : null}
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              width: largeType ? "100%" : undefined,
              justifyContent: "flex-end",
            }}
          >
            <RecordActionButton
              action="edit"
              accessibilityLabel={`${t("编辑{kind}", {
                kind: t(kinds[e.type].label),
              })} · ${formatDate(e.start)} ${formatTime(e.start)}`}
              accessibilityHint={t("打开记录编辑界面")}
              disabled={
                family.sharedMode && !family.canEditRecord("entry", e.id)
              }
              onPress={() => beginEditor(e)}
            />
            <RecordActionButton
              action="delete"
              accessibilityLabel={`${t("删除{kind}", {
                kind: t(kinds[e.type].label),
              })} · ${formatDate(e.start)} ${formatTime(e.start)}`}
              accessibilityHint={t("打开删除确认")}
              disabled={
                family.sharedMode && !family.canDeleteRecord("entry", e.id)
              }
              onPress={() => beginDelete(e)}
            />
          </View>
        </View>
        {e.note ? (
          <T
            style={{
              color: c.muted,
              fontSize: 11,
              lineHeight: 16,
              paddingLeft: 45,
            }}
          >
            {e.note}
          </T>
        ) : null}
      </View>
    );
  }
  return (
    <Theme.Provider value={c}>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: c.bg }}
        edges={["top", "left", "right"]}
      >
        <StatusBar style={darkMode ? "light" : "dark"} />
        <View style={{ flex: 1 }}>
          <ScrollView
            ref={mainScroll}
            nativeID={`screen-${tab}`}
            alwaysBounceVertical={tab === "today" ? true : undefined}
            refreshControl={
              tab === "today" && Platform.OS !== "web" ? (
                <RefreshControl
                  refreshing={refreshingToday}
                  onRefresh={refreshToday}
                  tintColor={c.primary}
                  colors={[c.primary]}
                  progressBackgroundColor={c.card}
                />
              ) : undefined
            }
            {...(Platform.OS === "web"
              ? { role: "tabpanel" as const, "aria-labelledby": `tab-${tab}` }
              : {})}
            contentContainerStyle={{
              padding: 20,
              gap: 20,
              paddingBottom: 28,
              width: "100%",
              maxWidth: 720,
              alignSelf: "center",
            }}
            automaticallyAdjustKeyboardInsets
            keyboardDismissMode={
              Platform.OS === "ios" ? "interactive" : "on-drag"
            }
            keyboardShouldPersistTaps="handled"
          >
            {tab !== "settings" || settingsPage === "main" ? (
              <View
                style={{
                  flexDirection: largeType ? "column" : "row",
                  alignItems: largeType ? "stretch" : "center",
                  gap: 8,
                }}
              >
                <T
                  accessibilityRole="header"
                  style={[
                    heading,
                    {
                      fontSize: compactTitle ? 24 : 28,
                      lineHeight: compactTitle ? 31 : 36,
                      flexShrink: 1,
                      flex: largeType ? undefined : 1,
                      minWidth: 0,
                    },
                  ]}
                >
                  {tab === "today"
                    ? state.profile.name.trim()
                      ? t("{name}的小日子", { name: state.profile.name })
                      : t("今天的小日子")
                    : pageTitles[tab]}
                </T>
                {tab !== "settings" &&
                tab !== "today" &&
                activeChildren.length > 1 ? (
                  <Button
                    label={text("切换孩子 · {name}", "Switch child · {name}", {
                      name: state.profile.name || text("宝宝", "Baby"),
                    })}
                    secondary
                    disabled={busy || family.busy}
                    style={{ maxWidth: largeType ? "100%" : "55%" }}
                    onPress={showChildChooser}
                  />
                ) : null}
              </View>
            ) : null}
            {message ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setMessage("")}
                accessibilityLabel={t("关闭提示")}
                style={{
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: c.soft,
                  minHeight: 44,
                  justifyContent: "center",
                }}
              >
                <T style={{ fontSize: 13 }}>{t(message)}　×</T>
              </Pressable>
            ) : null}
            <FamilySyncBanner
              pilot={family}
              onOpenFamily={() => {
                if (family.authStatus === "authenticated") openFamilyPage();
                else {
                  setTab("settings");
                  setSettingsPage("main");
                  mainScroll.current?.scrollTo({ y: 0, animated: false });
                }
              }}
            />
            <FamilyConflictPrompt pilot={family} />
            {tab === "today" ? <FamilyFreshness pilot={family} /> : null}
            {tab === "today" ? <SeasonalIconSuggestion /> : null}
            {deleting ? (
              <Modal
                transparent
                animationType="fade"
                visible
                onRequestClose={() => {
                  if (!busy) setDeleting(null);
                }}
              >
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    padding: 24,
                    backgroundColor: "rgba(0,0,0,0.45)",
                  }}
                >
                  <View
                    accessibilityViewIsModal
                    style={{
                      width: "100%",
                      maxWidth: 420,
                      alignSelf: "center",
                    }}
                  >
                    <Card>
                      <T>
                        {t("删除这条{kind}记录？", {
                          kind: t(kinds[deleting.type].label),
                        })}
                      </T>
                      <View style={row}>
                        <Button
                          label="取消"
                          secondary
                          disabled={busy}
                          onPress={() => setDeleting(null)}
                        />
                        <Button
                          label="确认删除"
                          disabled={busy}
                          onPress={() =>
                            void act(async () => {
                              const e = deleting;
                              if (family.sharedMode) {
                                if (!deleteVersion.current)
                                  throw new Error("record_pending");
                                await family.deleteRecord(
                                  "entry",
                                  e.id,
                                  deleteVersion.current,
                                );
                              } else
                                await commit({
                                  ...stateRef.current!,
                                  entries: stateRef.current!.entries.filter(
                                    (x) => x.id !== e.id,
                                  ),
                                });
                              setDeleting(null);
                            })
                          }
                        />
                      </View>
                    </Card>
                  </View>
                </View>
              </Modal>
            ) : null}
            {tab === "today" ? (
              <>
                <View
                  style={{
                    backgroundColor: heroC.hero,
                    borderRadius: 28,
                    paddingHorizontal: 24,
                    paddingVertical: 20,
                    paddingBottom: season ? 20 + SEASONAL_DECOR_HEIGHT : 20,
                    gap: 14,
                    overflow: "hidden",
                  }}
                >
                  {season ? (
                    <SeasonalHeroDecor
                      season={season}
                      showTop={!childAvatarArcOpen}
                    />
                  ) : null}
                  <View style={row}>
                    <View
                      style={{
                        flex: 1,
                        paddingRight: childAvatarArcOpen ? 80 : 0,
                      }}
                    >
                      <T
                        style={{
                          color: heroC.heroMuted,
                          fontSize: 12,
                          lineHeight: 18,
                        }}
                      >
                        一点一滴，都是成长
                      </T>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t("打开宝宝档案")} · ${age(state.profile.birthDate, new Date(now))}`}
                        onPress={showProfile}
                        style={{ minHeight: 44, justifyContent: "center" }}
                      >
                        <T
                          style={{
                            color: heroC.heroMuted,
                            fontSize: 13,
                            lineHeight: 20,
                            marginTop: 5,
                          }}
                        >
                          {age(state.profile.birthDate, new Date(now))}　›
                        </T>
                      </Pressable>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        activeChildren.length > 1
                          ? text("切换孩子 · {name}", "Switch child · {name}", {
                              name: state.profile.name || text("宝宝", "Baby"),
                            })
                          : t("打开宝宝档案")
                      }
                      onPress={
                        activeChildren.length > 1
                          ? showChildAvatarArc
                            ? () => setChildAvatarsOpen((open) => !open)
                            : showChildChooser
                          : showProfile
                      }
                      accessibilityState={
                        activeChildren.length > 1 && showChildAvatarArc
                          ? { expanded: childAvatarsOpen }
                          : undefined
                      }
                      onAccessibilityEscape={() => setChildAvatarsOpen(false)}
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 32,
                        borderWidth: childAvatarArcOpen ? 2 : season ? 3 : 0,
                        borderColor: childAvatarArcOpen
                          ? c.isDark
                            ? c.controlLine
                            : c.card
                          : heroC.ring,
                        backgroundColor: c.avatar,
                        alignItems: "center",
                        alignSelf: childAvatarArcOpen
                          ? "flex-start"
                          : undefined,
                        justifyContent: "center",
                        overflow: "hidden",
                      }}
                    >
                      {avatarUri && !avatarFailed ? (
                        <Image
                          accessibilityLabel={t("宝宝头像")}
                          onError={() => setAvatarFailed(true)}
                          resizeMode="cover"
                          source={{ uri: avatarUri }}
                          style={{
                            width: "100%",
                            height: "100%",
                            borderRadius: 32,
                          }}
                        />
                      ) : (
                        <T
                          style={{
                            fontSize: 34,
                            lineHeight: 42,
                            color: heroC.heroText,
                          }}
                        >
                          ☘
                        </T>
                      )}
                    </Pressable>
                  </View>
                  <View
                    style={{ height: 1, backgroundColor: heroC.heroLine }}
                  />
                  <T
                    style={{
                      color: heroC.heroMuted,
                      fontSize: 11,
                      fontWeight: "600",
                    }}
                  >
                    今日数据
                  </T>
                  <View
                    testID="today-totals"
                    style={[
                      row,
                      childAvatarArcHasLowerRow && {
                        marginTop: childAvatarLowerRow.totalsSpacing,
                      },
                      largeType && {
                        flexDirection: "column",
                        alignItems: "stretch",
                        gap: 16,
                      },
                    ]}
                  >
                    {[
                      [formatNumber(summary.feedMl), "mL 奶量"],
                      [
                        summary.sleepMinutes
                          ? formatNumber(summary.sleepMinutes / 60, {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            })
                          : formatNumber(0),
                        "小时 睡眠",
                      ],
                      [formatNumber(summary.diaperCount), "次 尿布"],
                    ].map(([v, l], index) => (
                      <View key={l} style={{ flexShrink: 1, minWidth: 0 }}>
                        <T
                          style={{
                            color: heroC.heroText,
                            fontSize: 25,
                            fontWeight: "600",
                            lineHeight: 32,
                          }}
                        >
                          {v}
                        </T>
                        <T
                          testID={`today-total-label-${index}`}
                          style={{ color: heroC.heroMuted, fontSize: 11 }}
                        >
                          {l}
                        </T>
                      </View>
                    ))}
                  </View>
                  {childAvatarArcOpen ? (
                    <View
                      pointerEvents="box-none"
                      style={{
                        position: "absolute",
                        top: 20,
                        right: 24,
                        width: 168,
                        height: 158,
                      }}
                    >
                      {alternateChildren.map((child, index) => {
                        const name = child.name.trim() || text("宝宝", "Baby");
                        return (
                          <Pressable
                            key={child.id}
                            accessibilityRole="button"
                            accessibilityLabel={text(
                              "切换到{name}",
                              "Switch to {name}",
                              { name },
                            )}
                            disabled={busy || family.busy}
                            onAccessibilityEscape={() =>
                              setChildAvatarsOpen(false)
                            }
                            onPress={() =>
                              void act(async () => {
                                await selectAppChild(child.id);
                                setChildAvatarsOpen(false);
                              })
                            }
                            style={{
                              position: "absolute",
                              top: index === 0 ? 2 : childAvatarLowerRow.top,
                              right: childAvatarOffsets[index],
                              width: 74,
                              alignItems: "center",
                              zIndex: index === 0 ? 1 : 0,
                            }}
                          >
                            <View
                              style={{
                                width: 60,
                                height: 60,
                                borderRadius: 30,
                                borderWidth: 2,
                                borderColor: c.isDark ? c.controlLine : c.card,
                                backgroundColor: c.avatar,
                                alignItems: "center",
                                justifyContent: "center",
                                boxShadow: "0px 2px 6px rgba(0, 0, 0, 0.22)",
                              }}
                            >
                              {childAvatars[child.id] ? (
                                <Image
                                  accessible={false}
                                  source={{ uri: childAvatars[child.id] }}
                                  resizeMode="cover"
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    borderRadius: 28,
                                  }}
                                />
                              ) : (
                                <T
                                  raw
                                  style={{
                                    color: heroC.heroText,
                                    fontSize: 20,
                                    fontWeight: "600",
                                  }}
                                >
                                  {Array.from(name)[0]}
                                </T>
                              )}
                            </View>
                            <T
                              raw
                              numberOfLines={1}
                              style={{
                                maxWidth: "100%",
                                marginTop: -3,
                                paddingHorizontal: 6,
                                borderRadius: 12,
                                backgroundColor: c.card,
                                color: c.text,
                                fontSize: 13,
                                lineHeight: 18,
                                fontWeight: "700",
                                textAlign: "center",
                              }}
                            >
                              {name}
                            </T>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
                <View style={[row, { flexWrap: "wrap" }]}>
                  <T style={heading}>照顾此刻</T>
                  <T style={{ fontSize: 12, color: c.muted }}>
                    {formatDate(now, {
                      month: "long",
                      day: "numeric",
                      weekday: "short",
                    })}
                  </T>
                </View>
                {(["feed", "sleep", "diaper"] as const).map((type) => {
                  const last =
                    type === "feed"
                      ? latestFeed
                      : type === "diaper"
                        ? latestDiaper
                        : latestSleep;
                  const feedAmount =
                    type === "feed" && latestFeed
                      ? (activeFeed ?? latestFeed).amount
                      : undefined;
                  return (
                    <Card key={type} style={{ padding: 18 }}>
                      <View
                        testID={`today-${type}-header`}
                        style={[
                          row,
                          { flexWrap: largeType ? "wrap" : "nowrap" },
                        ]}
                      >
                        <View
                          style={{
                            backgroundColor: c[type],
                            width: 45,
                            height: 45,
                            borderRadius: 15,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <CareIcon kind={type} color={c.icon} />
                        </View>
                        <View
                          style={{ flex: 1, minWidth: largeType ? "70%" : 0 }}
                        >
                          <T style={{ fontWeight: "700", fontSize: 17 }}>
                            {type === "feed" && activeFeed
                              ? "正在喂养"
                              : type === "sleep" && active
                                ? "正在睡觉"
                                : kinds[type].label}
                          </T>
                        </View>
                        {type === "feed" && activeFeed ? (
                          <FeedStopButton
                            disabled={
                              busy ||
                              family.busy ||
                              (family.sharedMode &&
                                !family.canControlFeed(activeFeed.id))
                            }
                            onPress={() =>
                              setFinishingFeed({
                                entry: activeFeed,
                                context: familyContext,
                                baseVersion: versionFor(activeFeed.id),
                                stoppedAt: new Date(
                                  Math.max(
                                    Date.now(),
                                    Date.parse(activeFeed.start),
                                  ),
                                ).toISOString(),
                              })
                            }
                          />
                        ) : type === "sleep" && active ? (
                          <FeedStopButton
                            label="醒了"
                            secondary
                            disabled={
                              busy ||
                              family.busy ||
                              (family.sharedMode &&
                                !family.canControlSleep(active.id))
                            }
                            onPress={() => void act(() => toggleSleep(active))}
                          />
                        ) : (
                          <Button
                            label={type === "sleep" ? "睡了" : "＋记录"}
                            disabled={busy || (type === "sleep" && family.busy)}
                            secondary
                            style={largeType ? { width: "100%" } : undefined}
                            onPress={() => {
                              if (type === "sleep")
                                void act(() => toggleSleep(active));
                              else
                                beginEditor(
                                  newEntry(type, bottlePreference.capacity),
                                );
                            }}
                          />
                        )}
                      </View>
                      <View style={{ gap: 2 }}>
                        <T
                          testID={
                            type === "feed"
                              ? "today-feed-recency"
                              : type === "diaper"
                                ? "today-diaper-recency"
                                : undefined
                          }
                          style={{ fontSize: 12, color: c.muted }}
                        >
                          {type === "feed" && activeFeed
                            ? `${feedTimer}${feedAmount !== undefined ? ` · ${formatNumber(feedAmount)} mL` : ""}`
                            : type === "sleep" && active
                              ? t("已睡 {duration}", {
                                  duration: elapsed(
                                    now - Date.parse(active.start),
                                  ),
                                })
                              : last
                                ? type === "sleep"
                                  ? t("已清醒 · {duration}", {
                                      duration: elapsed(
                                        now - Date.parse(last.end!),
                                      ),
                                    })
                                  : `${t("{duration}前", {
                                      duration: elapsed(
                                        now - Date.parse(last.start),
                                      ),
                                    })}${type === "feed" && feedAmount !== undefined ? ` · ${formatNumber(feedAmount)} mL` : ""}`
                                : "还没有记录，轻点开始"}
                        </T>
                        {((type === "feed" && activeFeed) ||
                          (type === "sleep" && active)) &&
                        family.sharedMode ? (
                          <T
                            raw
                            style={{
                              fontSize: 11,
                              lineHeight: 16,
                              color: c.muted,
                            }}
                          >
                            {authorLabel(
                              type === "feed" ? activeFeed!.id : active!.id,
                            )}
                          </T>
                        ) : null}
                        {type === "sleep" && latestSleep && !active ? (
                          <T
                            testID="today-last-sleep"
                            accessibilityLabel={t(
                              "上一觉：{start}–{end} · 共睡 {duration}",
                              {
                                start: sleepTime(latestSleep.start, now),
                                end: sleepTime(latestSleep.end!, now),
                                duration: elapsed(
                                  Date.parse(latestSleep.end!) -
                                    Date.parse(latestSleep.start),
                                ),
                              },
                            )}
                            style={{
                              color: c.muted,
                              fontSize: 12,
                              fontWeight: "600",
                            }}
                          >
                            {width < 360
                              ? elapsed(
                                  Date.parse(latestSleep.end!) -
                                    Date.parse(latestSleep.start),
                                )
                              : t("上一觉 · {duration}", {
                                  duration: elapsed(
                                    Date.parse(latestSleep.end!) -
                                      Date.parse(latestSleep.start),
                                  ),
                                })}{" "}
                            ·{" "}
                            {sleepRange(
                              latestSleep.start,
                              latestSleep.end!,
                              now,
                            )}
                          </T>
                        ) : null}
                      </View>
                      {type === "sleep" ? (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            const entry = newEntry("sleep");
                            beginEditor({ ...entry, end: entry.start });
                          }}
                          style={{
                            alignSelf: "flex-start",
                            minHeight: 44,
                            justifyContent: "center",
                          }}
                        >
                          <T style={{ fontSize: 12, color: c.primary }}>
                            补录睡眠 ›
                          </T>
                        </Pressable>
                      ) : null}
                      {type === "sleep" && sleepNotice ? (
                        <T
                          accessibilityRole="alert"
                          style={{ color: c.muted, fontSize: 13 }}
                        >
                          {sleepNotice}
                        </T>
                      ) : null}
                    </Card>
                  );
                })}
              </>
            ) : null}
            {tab === "records" &&
            recordPreferences.ready &&
            recordPreferences.error ? (
              <T accessibilityRole="alert" style={{ color: c.danger }}>
                无法保存视图设置，请重试。
              </T>
            ) : null}
            {tab === "records" &&
            (!recordPreferences.ready || recordPreferences.saving) ? (
              <Card>
                {recordPreferences.error && !recordPreferences.saving ? (
                  <>
                    <T accessibilityRole="alert">
                      无法读取记录视图设置，请重试。
                    </T>
                    <Button
                      label="重新读取"
                      onPress={() => void recordPreferences.reload()}
                    />
                  </>
                ) : (
                  <ActivityIndicator color={c.primary} />
                )}
              </Card>
            ) : tab === "records" ? (
              <Records
                key={familyContext}
                aiSleep={aiSleep}
                birthDate={state.profile.birthDate}
                onOpenProfile={showProfile}
                authorLabel={family.sharedMode ? authorLabel : undefined}
                canEdit={
                  family.sharedMode
                    ? (id) => family.canEditRecord("entry", id)
                    : undefined
                }
                canDelete={
                  family.sharedMode
                    ? (id) => family.canDeleteRecord("entry", id)
                    : undefined
                }
                view={activeRecordView}
                onViewChange={setActiveRecordView}
                expansionDefaults={recordPreferences.defaults}
                entries={entries}
                now={now}
                onEdit={beginEditor}
                onDelete={beginDelete}
              />
            ) : null}
            {tab === "growth" ? (
              <>
                <Card>
                  <View style={[row, { flexWrap: "wrap" }]}>
                    <T style={heading}>成长曲线</T>
                    <Button
                      label="＋测量"
                      secondary
                      onPress={() => beginEditor(newEntry("growth"))}
                    />
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      gap: 6,
                      flexWrap: largeType ? "wrap" : "nowrap",
                    }}
                  >
                    {[
                      {
                        value: "all" as const,
                        icon: "≋",
                        growthIcon: undefined,
                        label: "全部",
                      },
                      {
                        value: "weight" as const,
                        icon: "⚖",
                        growthIcon: undefined,
                        label: "体重",
                      },
                      {
                        value: "length" as const,
                        icon: undefined,
                        growthIcon: "length" as const,
                        label: "身长",
                      },
                      {
                        value: "head" as const,
                        icon: undefined,
                        growthIcon: "head" as const,
                        label: "头围",
                      },
                    ].map(({ value, icon, growthIcon, label }) => {
                      const selected = metric === value;
                      const accent =
                        value === "length"
                          ? darkMode
                            ? "#F2AF94"
                            : "#9F4935"
                          : value === "head"
                            ? darkMode
                              ? "#C7B7FF"
                              : "#7565A5"
                            : c.primary;
                      return (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t(label)}
                          accessibilityState={{ selected }}
                          aria-selected={selected}
                          key={value}
                          onPress={() => setMetric(value)}
                          style={({ pressed }) => [
                            {
                              flex: 1,
                              minWidth: largeType ? "42%" : 0,
                              minHeight: 64,
                              borderRadius: 15,
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 2,
                              backgroundColor: selected ? c.soft : c.card,
                              borderWidth: 1,
                              borderColor: selected ? accent : c.line,
                              opacity: pressed ? 0.72 : 1,
                              paddingHorizontal: 5,
                              paddingVertical: 8,
                            },
                          ]}
                        >
                          {growthIcon ? (
                            <GrowthMetricIcon
                              kind={growthIcon}
                              color={selected ? accent : c.muted}
                              size={23}
                            />
                          ) : (
                            <T
                              raw
                              style={{
                                color: selected ? accent : c.muted,
                                fontSize: 19,
                                lineHeight: 23,
                                fontWeight: icon === "⚖" ? "500" : "700",
                              }}
                            >
                              {icon}
                            </T>
                          )}
                          <T
                            style={{
                              color: selected ? accent : c.muted,
                              fontSize: 13,
                              lineHeight: 18,
                              fontWeight: selected ? "700" : "500",
                            }}
                          >
                            {label}
                          </T>
                        </Pressable>
                      );
                    })}
                  </View>
                  <GrowthChart
                    entries={entries}
                    profile={state.profile}
                    metric={metric}
                  />
                  {recentGrowthEntries.map(entryRow)}
                  {olderGrowthEntries.length ? (
                    <>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={growthHistoryLabel}
                        accessibilityState={{ expanded: growthHistoryExpanded }}
                        onPress={() =>
                          setGrowthHistoryExpanded((expanded) => !expanded)
                        }
                        style={({ pressed }) => ({
                          minHeight: 48,
                          marginTop: 2,
                          paddingHorizontal: 14,
                          borderRadius: 14,
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          backgroundColor: c.soft,
                          opacity: pressed ? 0.72 : 1,
                        })}
                      >
                        <T style={{ color: c.primary, fontWeight: "700" }}>
                          {growthHistoryLabel}
                        </T>
                        <T raw style={{ color: c.primary, fontSize: 18 }}>
                          {growthHistoryExpanded ? "⌃" : "⌄"}
                        </T>
                      </Pressable>
                      {growthHistoryExpanded
                        ? olderGrowthEntries.map(entryRow)
                        : null}
                    </>
                  ) : null}
                </Card>
              </>
            ) : null}
            {tab === "play" ? (
              <PlayLearning
                key={familyContext}
                personalChildId={personalChildId}
                sharedMode={family.sharedMode}
                sharedPlay={
                  extrasAvailable
                    ? {
                        selection:
                          sharedSelection?.kind === "play-selection"
                            ? sharedSelection.selection
                            : { included: [], excluded: [] },
                        checkins: [
                          ...new Set(
                            family.sharedExtras.flatMap((r) =>
                              r.record.kind === "play-checkin" &&
                              r.record.day === localDay(new Date(now))
                                ? [r.record.activityId]
                                : [],
                            ),
                          ),
                        ],
                        canChangeSelection: family.canEditRecord(
                          "extra",
                          "play-selection",
                        ),
                        canToggleCheckin,
                        onChangeSelection: (selection) =>
                          saveExtra(
                            {
                              id: "play-selection",
                              kind: "play-selection",
                              selection,
                            },
                            extraVersionFor("play-selection"),
                          ),
                        onToggleCheckin: async (id) => {
                          if (!canToggleCheckin(id))
                            throw new Error("record_forbidden");
                          const existing = checkinsFor(id);
                          if (existing.length) {
                            for (const r of existing)
                              await deleteExtra(r.record.id, r.version);
                          } else
                            await saveExtra({
                              id: randomUUID(),
                              kind: "play-checkin",
                              day: localDay(new Date(now)),
                              activityId: id,
                            });
                        },
                      }
                    : undefined
                }
                careVersions={Object.fromEntries(
                  family.fullSnapshot?.careRecords.map((r) => [
                    r.record.id,
                    r.version,
                  ]) ?? [],
                )}
                canEditCare={(id) =>
                  !family.sharedMode || family.canEditRecord("care", id)
                }
                canDeleteCare={(id) =>
                  !family.sharedMode || family.canDeleteRecord("care", id)
                }
                birthDate={state.profile.birthDate}
                now={now}
                careRecords={state.careRecords ?? []}
                supplementsEnabled={
                  !family.sharedMode ||
                  family.fullSnapshot?.careSchemaVersion === 2
                }
                onSaveCare={async (record, baseVersion) => {
                  if (family.sharedMode) {
                    await family.saveRecord("care", record, baseVersion);
                    return;
                  }
                  const current = stateRef.current!;
                  await commit({
                    ...current,
                    careRecords: [
                      ...(current.careRecords ?? []).filter(
                        (r) => r.id !== record.id,
                      ),
                      record,
                    ],
                  });
                }}
                onDeleteCare={async (id, baseVersion) => {
                  if (family.sharedMode) {
                    if (!baseVersion) throw new Error("record_pending");
                    await family.deleteRecord("care", id, baseVersion);
                    return;
                  }
                  const current = stateRef.current!;
                  await commit({
                    ...current,
                    careRecords: (current.careRecords ?? []).filter(
                      (r) => r.id !== id,
                    ),
                  });
                }}
              />
            ) : null}
            {tab === "settings" ? (
              settingsPage === "privacy" ? (
                <PrivacySupport
                  onBack={() => {
                    setSettingsPage("main");
                    mainScroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                />
              ) : settingsPage === "support" ? (
                <SupportPurchaseRoute
                  onBack={() => {
                    setSettingsPage("main");
                    mainScroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                />
              ) : settingsPage === "family-demo" && familyDemoEnabled ? (
                <FamilyDemoScreen
                  onBack={() => {
                    setSettingsPage("main");
                    mainScroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                />
              ) : settingsPage === "family" ? (
                <FamilyScreen
                  source={offlineState ?? initialState}
                  pilot={family}
                  feedbackHandledByGlobalBanner
                  onBack={() => {
                    setSettingsPage("main");
                    mainScroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                />
              ) : (
                <Settings
                  key={familyContext}
                  sharedMode={family.sharedMode}
                  onExportFamilyBackup={
                    family.fullSnapshot
                      ? async () => {
                          const context = familyContext;
                          let document;
                          try {
                            const latest =
                              await family.downloadSnapshotForBackup();
                            if (activeFamilyContext.current !== context)
                              throw new Error("session_changed");
                            document = createFamilyBackup(latest);
                          } catch (cause) {
                            throw new Error(
                              familyErrorMessage(
                                locale,
                                cause instanceof Error
                                  ? cause.message
                                  : "request_failed",
                              ),
                            );
                          }
                          await exportFamilyBackup(document, () => {
                            if (activeFamilyContext.current !== context)
                              throw new Error(
                                familyErrorMessage(locale, "session_changed"),
                              );
                          });
                        }
                      : undefined
                  }
                  sharedReminders={
                    extrasAvailable && family.fullSnapshot ? (
                      <SharedReminders
                        key={familyContext}
                        records={family.sharedExtras}
                        multipleChildren={activeChildren.length > 1}
                        enabled={family.notificationsEnabled}
                        notificationError={family.notificationError}
                        canEdit={(id) => family.canEditRecord("extra", id)}
                        canDelete={(id) => family.canDeleteRecord("extra", id)}
                        onSave={saveExtra}
                        onDelete={deleteExtra}
                        onEnable={family.setNotificationsEnabled}
                      />
                    ) : undefined
                  }
                  familyUiPreview={familyDemoEnabled}
                  accountPanel={
                    <FamilyScreenView
                      pilot={family}
                      section="account"
                      feedbackHandledByGlobalBanner
                    />
                  }
                  familySharingVisible={!!family.user || family.sharedMode}
                  accountDeletionPanel={
                    <FamilyScreenView
                      pilot={family}
                      section="deletion"
                      feedbackHandledByGlobalBanner
                    />
                  }
                  initialProfileExpanded={openProfile}
                  personalChildId={personalChildId}
                  multiplePersonalChildren={
                    !family.sharedMode && personalChildren.length > 1
                  }
                  onChildrenExpanded={(expanded) => {
                    setChildrenSettingsOpen(expanded);
                    if (
                      expanded &&
                      family.sharedMode &&
                      !family.childDirectory &&
                      family.fullSnapshot?.childDirectorySchemaVersion === 1
                    )
                      void act(family.openChildDirectory);
                  }}
                  childManagement={
                    <PersonalChildrenSheet
                      {...manageChildrenProps}
                      inline
                      initialOpenId={openProfile ? selectedChildId : undefined}
                      childrenList={
                        visibleChildren.length
                          ? visibleChildren
                          : [
                              {
                                id: selectedChildId,
                                ...state.profile,
                                archived: false,
                              },
                            ]
                      }
                      renderProfile={renderChildProfile}
                    />
                  }
                  state={state}
                  avatarUri={avatarUri}
                  onAvatarChange={updateAvatar}
                  onCommit={async (next, recovery, baseVersion) => {
                    await commit(next, recovery, baseVersion);
                  }}
                  themePreference={themePreference}
                  bottleCapacity={bottlePreference.capacity}
                  bottleCapacityReady={
                    bottlePreference.ready && !bottlePreference.saving
                  }
                  bottleCapacityLoadFailed={
                    !bottlePreference.ready && !!bottlePreference.error
                  }
                  onRetryBottleCapacity={() => void bottlePreference.reload()}
                  onBottleCapacityChange={bottlePreference.save}
                  recordView={recordView}
                  recordExpansionDefaults={recordPreferences.defaults}
                  recordPreferencesReady={
                    recordPreferences.ready && !recordPreferences.saving
                  }
                  recordPreferencesLoadFailed={
                    !recordPreferences.ready && !!recordPreferences.error
                  }
                  onRetryRecordPreferences={() =>
                    void recordPreferences.reload()
                  }
                  onRecordExpansionDefaultsChange={recordPreferences.save}
                  onRecordViewChange={async (value) => {
                    await saveRecordView(value);
                    setRecordView(value);
                    setActiveRecordView(value);
                  }}
                  language={language}
                  onLanguageChange={changeLanguage}
                  onOpenPrivacy={() => {
                    setSettingsPage("privacy");
                    mainScroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                  onOpenSupport={
                    supportPurchases.visible
                      ? () => {
                          setSettingsPage("support");
                          mainScroll.current?.scrollTo({
                            y: 0,
                            animated: false,
                          });
                        }
                      : undefined
                  }
                  onOpenFamily={openFamilyPage}
                  onDarkMode={async (v) => {
                    const previous = themePreference;
                    setThemePreference(v);
                    try {
                      await saveTheme(v);
                    } catch (error) {
                      setThemePreference(previous);
                      throw error;
                    }
                  }}
                />
              )
            ) : null}
            {!(
              tab === "settings" &&
              (settingsPage === "privacy" || settingsPage === "support")
            ) ? (
              <T
                style={{
                  fontSize: 10,
                  color: c.muted,
                  textAlign: "center",
                  letterSpacing: 1,
                }}
              >
                陪伴成长 · 不必完美记录
              </T>
            ) : null}
            <AppVersion />
          </ScrollView>
          <SafeAreaView
            edges={["bottom"]}
            style={{
              backgroundColor: c.card,
              borderTopWidth: 1,
              borderColor: c.line,
            }}
          >
            <AppTabBar
              tab={tab}
              colors={c}
              onSelect={(key) => {
                Keyboard.dismiss();
                setOpenProfile(false);
                if (key === "records" && tab !== "records") {
                  setActiveRecordView(recordView);
                }
                if (key !== tab) {
                  mainScroll.current?.scrollTo({ y: 0, animated: false });
                }
                setTab(key);
                setSettingsPage("main");
                setMessage("");
                setDeleting(null);
              }}
            />
          </SafeAreaView>
        </View>
        {finishingFeed ? (
          <FinishFeedDialog
            bottleCapacity={bottlePreference.capacity}
            bottleCapacityReady={bottlePreference.ready}
            bottleCapacityLoadFailed={
              !bottlePreference.ready && !!bottlePreference.error
            }
            onRetryBottleCapacity={() => void bottlePreference.reload()}
            entry={finishingFeed.entry}
            stoppedAt={finishingFeed.stoppedAt}
            onCancel={() => setFinishingFeed(null)}
            sharedMode={family.sharedMode}
            onDiscard={
              !family.sharedMode ||
              family.canDiscardFeed(finishingFeed.entry.id)
                ? async () => {
                    const draft = finishingFeed;
                    if (activeFamilyContext.current !== draft.context)
                      throw new Error("membership_changed");
                    if (family.sharedMode) {
                      await family.discardFeed(
                        draft.entry.id,
                        draft.baseVersion,
                        draft.entry,
                      );
                    } else {
                      const current = stateRef.current;
                      if (!current) throw new Error("record_changed");
                      await commit({
                        ...current,
                        entries: discardFeedEntry(current.entries, draft.entry),
                      });
                    }
                    if (activeFamilyContext.current !== draft.context) return;
                    setFinishingFeed((open) => (open === draft ? null : open));
                  }
                : undefined
            }
            onSave={async (amount) => {
              const draft = finishingFeed;
              if (activeFamilyContext.current !== draft.context)
                throw new Error("membership_changed");
              const current = stateRef.current?.entries.find(
                (e) => e.id === finishingFeed.entry.id,
              );
              if (!current) throw new Error("喂养计时状态无效");
              if (family.sharedMode)
                await family.finishFeed(
                  current.id,
                  finishingFeed.stoppedAt,
                  amount,
                  finishingFeed.baseVersion,
                  finishingFeed.entry,
                );
              else
                await upsert(
                  finishFeed(current, finishingFeed.stoppedAt, amount),
                  finishingFeed.baseVersion,
                );
              if (activeFamilyContext.current === draft.context)
                setFinishingFeed((open) => (open === draft ? null : open));
            }}
          />
        ) : null}
        {childSheet}
        {editor ? (
          <EntryEditor
            bottleCapacity={bottlePreference.capacity}
            bottleCapacityReady={bottlePreference.ready}
            bottleCapacityLoadFailed={
              !bottlePreference.ready && !!bottlePreference.error
            }
            onRetryBottleCapacity={() => void bottlePreference.reload()}
            entry={editor}
            childName={
              activeChildren.length > 1 ? state.profile.name : undefined
            }
            birthDate={state.profile.birthDate}
            onSave={upsert}
            onClose={() => setEditor(null)}
            dark={darkMode}
            sharedMode={family.sharedMode}
            hasAccount={!!family.user || family.tokenRecognized}
          />
        ) : null}
      </SafeAreaView>
    </Theme.Provider>
  );
}
