import React, { useContext, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import Modal from "./AccessibleModal";
import type { Entry } from "./domain";
import { formatDate, formatTime, t, useI18n } from "./i18n";
import { buildSleepGuidanceTimeline } from "./sleepGuidanceTimeline";
import AiSleepGuidanceRing from "./AiSleepGuidanceRing";
import type { AiSleepViewModel } from "./aiSleepView";
import type { AiSleepPeriod } from "./aiSleep";
import { Button, Card, T, Theme } from "./ui";

export type { AiSleepViewModel } from "./aiSleepView";

const noPeriods: readonly AiSleepPeriod[] = [];

const disabledView: AiSleepViewModel = {
  status: "disabled",
  periods: [],
  consented: false,
  providerLabel: "OpenAI",
  busy: false,
  enable: async () => {},
  revoke: async () => {},
};
const statusMessages: Partial<Record<AiSleepViewModel["status"], string>> = {
  signed_out: "登录后可使用可选的AI睡眠建议，本机记录不受影响。",
  reconnecting: "AI连接尚未恢复，请检查网络并恢复连接。已保存的记录不受影响。",
  disabled: "AI睡眠建议暂未开放。已记录的睡眠仍可查看。",
  invalid_birth_date: "请填写有效的出生日期，AI需要准确日龄。",
  invalid_input: "记录或设备时间暂时无法用于AI建议，请检查后重试。",
  error: "AI暂时无法提供建议，请稍后再试。",
  insufficient_data:
    "AI暂时无法根据现有记录提供睡眠时段。记录更新后会自动重试。",
  expired: "正在等待新的当天AI建议。",
};
const failureMessages: Record<
  NonNullable<AiSleepViewModel["failureReason"]>,
  string
> = {
  timeout: "这次等待时间过长，未能取得AI建议。",
  invalid_response: "AI这次未能生成可用的睡眠安排。",
  busy: "AI正忙，请稍后再试。",
  hourly_limit: "本小时AI使用次数已用完，请稍后再试。",
  daily_limit: "AI的每日使用次数已用完，请稍后再试。",
  rate_limited: "AI请求较多，请稍后再试。",
  network: "未能取得AI建议，请检查网络后再试。",
  sign_in_required: "请重新登录后使用AI。",
  forbidden: "当前账户无法使用AI建议。",
  invalid_input: "记录或设备时间暂时无法用于AI建议，请检查后重试。",
  day_changed: "日期已切换，这次建议已失效。",
  unavailable: "AI暂时无法提供建议，请稍后再试。",
};
const consentFailureMessages: Record<
  NonNullable<AiSleepViewModel["consentErrorReason"]>,
  string
> = {
  storage: "无法在此设备保存AI设置，请重试。AI尚未启用。",
  connection: "AI服务暂时无法完成启用，请稍后重试。已保存的记录不受影响。",
  sign_in_required: "登录已过期，请重新登录后启用AI。",
  access_changed: "账户或家庭共享状态已变化，请刷新状态后再启用AI。",
};

function AiSharingDetails({ provider }: { provider: string }) {
  const c = useContext(Theme);
  const caption = { color: c.muted, fontSize: 15, lineHeight: 22 };
  return (
    <View style={{ gap: 12 }}>
      <T selectable style={caption}>
        {t(
          "启用后，准确日龄、时区、当前时间，以及不含今天的前7个完整本地日期和今天截至现在的睡眠、喂奶时间、类型及奶量，会发送到我们的服务器和{provider}，用于估计从现在到当地午夜的睡眠及开始哄睡的时间段。",
          { provider },
        )}
      </T>
      <T selectable style={caption}>
        不会发送姓名、出生日期、照片或备注。此功能可选；不启用也可继续记录。
      </T>
      <T selectable style={caption}>
        启用后，新增或修改记录会用于更新建议。可随时关闭并停止后续发送；关闭不会撤回已经发送的数据。
      </T>
      <T selectable style={caption}>
        每次更新会连同上次AI生成的当天时段一起发送，以重新估计从现在到当地午夜的睡眠安排。已记录的睡眠始终以保存的记录为准，不由AI重建。
      </T>
      <T selectable style={caption}>
        为避免切换应用中断生成，我们的服务器会临时保存请求和结果。任务结束后清除请求内容；结果在当地午夜失效并定期清理。返回应用时会继续读取同一任务。关闭AI会在联网后取消任务并清除服务器上的对应结果。
      </T>
    </View>
  );
}

/** Recorded data is local presentation; forecast intervals are cloud AI only. */
export default function SleepGuidanceSection({
  entries,
  birthDate: _birthDate,
  now,
  onOpenProfile,
  ai = disabledView,
}: {
  entries: Entry[];
  birthDate: string;
  now: number;
  onOpenProfile?: () => void;
  ai?: AiSleepViewModel;
}) {
  const c = useContext(Theme);
  useI18n();
  const [expanded, setExpanded] = useState(false);
  const [helpExpanded, setHelpExpanded] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const enabling = useRef(false);
  const closeConsent = () => setConsentOpen(false);
  const enableAi = async () => {
    if (ai.busy || enabling.current) return;
    enabling.current = true;
    try {
      await ai.enable();
    } finally {
      enabling.current = false;
    }
  };
  const periods = ai.status === "ready" ? ai.periods : noPeriods;
  const timeline = useMemo(
    () =>
      buildSleepGuidanceTimeline({
        entries,
        now: new Date(now),
        windows: [],
        fullDay: true,
      }),
    [entries, now],
  );
  const caption = { color: c.muted, fontSize: 15, lineHeight: 22 };
  const statusText =
    ai.status === "error" &&
    ai.failureReason &&
    Object.hasOwn(failureMessages, ai.failureReason)
      ? failureMessages[ai.failureReason]
      : statusMessages[ai.status];
  return (
    <View testID="sleep-guidance-section">
      <Card style={{ padding: 16 }}>
        <Pressable
          testID="sleep-guidance-toggle"
          accessibilityRole="button"
          accessibilityLabel={t(expanded ? "收起{section}" : "展开{section}", {
            section: t("睡眠建议"),
          })}
          accessibilityState={{ expanded }}
          aria-expanded={expanded}
          onPress={() => setExpanded((value) => !value)}
          style={({ pressed }) => ({
            minHeight: 48,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            opacity: pressed ? 0.72 : 1,
          })}
        >
          <T style={{ flex: 1, fontSize: 18, fontWeight: "700" }}>睡眠建议</T>
          <Svg
            width={16}
            height={16}
            viewBox="0 0 16 16"
            accessible={false}
            aria-hidden
          >
            <Path
              d={expanded ? "M3 10 L8 5 L13 10" : "M3 6 L8 11 L13 6"}
              fill="none"
              stroke={c.primary}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Pressable>
        {expanded ? (
          <View testID="ai-sleep-content" style={{ gap: 20 }}>
            {timeline ? (
              <AiSleepGuidanceRing
                timeline={timeline}
                periods={periods}
                loading={ai.status === "loading"}
              />
            ) : null}
            <View testID="ai-sleep-actions" style={{ gap: 12 }}>
              {ai.status === "consent_required" ? (
                <Button
                  label="启用AI"
                  busy={ai.busy}
                  onPress={() => {
                    void enableAi();
                  }}
                />
              ) : null}
              {ai.consented ? (
                <Button
                  label="关闭AI"
                  secondary
                  busy={ai.consentBusy ?? (ai.busy && ai.status !== "loading")}
                  onPress={() => {
                    void ai.revoke();
                  }}
                />
              ) : null}
              {ai.onReconnect ? (
                <Button
                  label="恢复AI连接"
                  secondary
                  busy={ai.recovering}
                  onPress={() => {
                    void ai.onReconnect?.();
                  }}
                />
              ) : null}
              {(ai.status === "signed_out" ||
                (ai.consentError &&
                  ai.consentErrorReason === "sign_in_required")) &&
              ai.onSignIn ? (
                <Button label="登录使用AI" onPress={ai.onSignIn} secondary />
              ) : null}
              {ai.consentError ? (
                <View style={{ gap: 12 }}>
                  <T
                    selectable
                    accessibilityRole="alert"
                    style={{ color: c.danger }}
                  >
                    {ai.consentErrorAction !== "revoke" && ai.consentErrorReason
                      ? consentFailureMessages[ai.consentErrorReason]
                      : "无法保存AI授权设置，请重试。建议已停止更新。"}
                  </T>
                  {ai.consentErrorAction === "revoke" ? (
                    <Button
                      label="重试保存关闭选择"
                      busy={ai.busy}
                      secondary
                      onPress={() => {
                        void ai.revoke();
                      }}
                    />
                  ) : null}
                </View>
              ) : null}
              <Pressable
                testID="ai-sleep-consent-link"
                accessibilityRole="button"
                accessibilityLabel={t("AI授权说明")}
                onPress={() => setConsentOpen(true)}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <T
                  style={{ color: c.primary, textDecorationLine: "underline" }}
                >
                  AI授权说明
                </T>
              </Pressable>
            </View>
            <View style={{ gap: 8 }}>
              <Pressable
                testID="ai-sleep-help-toggle"
                accessibilityRole="button"
                accessibilityState={{ expanded: helpExpanded }}
                aria-expanded={helpExpanded}
                onPress={() => setHelpExpanded((value) => !value)}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <T style={{ color: c.primary }}>
                  {helpExpanded ? "收起使用说明" : "使用说明"}
                </T>
              </Pressable>
              {helpExpanded ? (
                <View testID="ai-sleep-help" style={{ gap: 12 }}>
                  {statusText ? (
                    <View
                      testID={`ai-sleep-${ai.status}`}
                      accessibilityLiveRegion="polite"
                      style={{ gap: 12 }}
                    >
                      <T selectable style={caption}>
                        {statusText}
                      </T>
                      {ai.status === "invalid_birth_date" && onOpenProfile ? (
                        <Button
                          label="打开宝宝档案"
                          onPress={onOpenProfile}
                          secondary
                        />
                      ) : null}
                    </View>
                  ) : null}
                  {ai.status === "ready" && ai.generatedAt ? (
                    <T selectable style={caption}>
                      {t("AI生成于{time}", {
                        time: `${formatDate(Date.parse(ai.generatedAt))} ${formatTime(Date.parse(ai.generatedAt))}`,
                      })}
                    </T>
                  ) : null}
                  <T selectable style={caption}>
                    哄睡时间段表示可开始安抚的范围，不是哄睡持续时长。
                  </T>
                  <T selectable style={caption}>
                    轻点时间环，逐段查看完整起止时间。
                  </T>
                  <T selectable style={caption}>
                    AI时间段仅供参考，可能不准确。优先观察困倦和饥饿信号；不要为匹配时间而叫醒、延后喂养或强行保持清醒。
                  </T>
                  {ai.consented ? (
                    <T selectable style={caption}>
                      关闭后清除本机建议并停止后续发送，已保存的记录不受影响。
                    </T>
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
      </Card>
      {consentOpen ? (
        <Modal
          visible
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={closeConsent}
        >
          <SafeAreaProvider>
            <SafeAreaView style={{ flex: 1, backgroundColor: c.card }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: c.line,
                }}
              >
                <T
                  accessibilityRole="header"
                  style={{ flex: 1, fontSize: 20, fontWeight: "700" }}
                >
                  AI授权说明
                </T>
                <Pressable
                  accessibilityRole="button"
                  onPress={closeConsent}
                  style={{
                    minWidth: 44,
                    minHeight: 44,
                    justifyContent: "center",
                  }}
                >
                  <T style={{ color: c.primary }}>完成</T>
                </Pressable>
              </View>
              <ScrollView
                testID="ai-sleep-consent"
                contentContainerStyle={{
                  padding: 20,
                  gap: 20,
                  width: "100%",
                  maxWidth: 640,
                  alignSelf: "center",
                }}
              >
                <AiSharingDetails provider={ai.providerLabel} />
              </ScrollView>
            </SafeAreaView>
          </SafeAreaProvider>
        </Modal>
      ) : null}
    </View>
  );
}
