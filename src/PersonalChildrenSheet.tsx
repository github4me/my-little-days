import React, { useContext, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Alert,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Modal from "./AccessibleModal";
import NativeDateTimeField from "./NativeDateTimeField";
import type { State } from "./domain";
import { useI18n } from "./i18n";
import type { PersonalChild } from "./personalChildren";
import { Button, Card, Chips, Field, T, Theme, heading } from "./ui";
import SettingsSection from "./SettingsSection";

type Props = {
  childrenList: PersonalChild[];
  selectedId: string;
  inline?: boolean;
  initialOpenId?: string;
  renderProfile?: (child: PersonalChild, disabled: boolean) => React.ReactNode;
  shared?: boolean;
  choosing?: boolean;
  canAdd?: boolean;
  canArchive?: (child: PersonalChild) => boolean;
  canDelete?: (child: PersonalChild) => boolean;
  // "family" removal erases the child for every member, not just this device.
  deleteScope?: "device" | "family";
  avatars?: Record<string, string>;
  onRetryManagement?: () => Promise<void>;
  onClose?: () => void;
  onSelect: (id: string) => Promise<void>;
  onAdd: (profile: State["profile"]) => Promise<void>;
  onArchive: (id: string, archived: boolean) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
};

export default function PersonalChildrenSheet({
  childrenList,
  selectedId,
  inline = false,
  initialOpenId,
  renderProfile,
  shared = false,
  choosing = false,
  canAdd = true,
  canArchive,
  canDelete,
  deleteScope = "device",
  avatars,
  onRetryManagement,
  onClose,
  onSelect,
  onAdd,
  onArchive,
  onDelete,
}: Props) {
  const c = useContext(Theme);
  const { localize: text } = useI18n();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [sex, setSex] = useState<State["profile"]["sex"]>("unspecified");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [archiveTarget, setArchiveTarget] = useState<PersonalChild | null>(
    null,
  );
  const saving = useRef(false);

  async function run(task: () => Promise<void>) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (cause) {
      const code = cause instanceof Error ? cause.message : "";
      setError(
        code === "child_active_timer" || code === "active_timer_conflict"
          ? text(
              "请先结束这个孩子的计时。",
              "Finish this child’s active timers first.",
            )
          : code === "child_scheduled_reminders"
            ? text(
                "请先取消这个孩子已安排的提醒。",
                "Cancel this child’s scheduled reminders first.",
              )
            : code === "child_creation_disabled" || code === "child_limit"
              ? text(
                  "暂时无法添加更多孩子。",
                  "You can’t add another child right now.",
                )
              : code === "record_pending"
                ? text(
                    "请先等这个孩子的记录同步。",
                    "Wait for this child’s records to sync first.",
                  )
                : code === "last_child"
                  ? text(
                      "家庭需要保留至少一个孩子。请先添加另一个孩子，再移除这个孩子。未做任何更改。",
                      "A family keeps at least one child. Add another child before removing this one. Nothing was changed.",
                    )
                  : code === "child_deletion_disabled" ||
                      code === "owner_required"
                    ? text(
                        "现在无法移除这个孩子。",
                        "This child can’t be removed right now.",
                      )
                    : code === "network_unavailable" && deleteScope === "family"
                      ? text(
                          "无法连接服务，未做任何更改。请联网后重试。",
                          "Couldn’t reach the service, so nothing was changed. Connect and try again.",
                        )
                      : text(
                          "操作未完成，请重试。",
                          "Couldn’t complete this action. Try again.",
                        ),
      );
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function close() {
    if (saving.current) return;
    if (archiveTarget) {
      setArchiveTarget(null);
      setError("");
    } else if (adding) {
      setAdding(false);
      setError("");
    } else onClose?.();
  }

  const active = childrenList.filter((child) => !child.archived);
  const hidden = childrenList.filter((child) => child.archived);
  const childName = (child: PersonalChild) =>
    child.name.trim() || text("宝宝", "Baby");
  // A family always keeps one child profile, so its last child, shown or
  // hidden, is not removable. A private profile can always be removed.
  const lastFamilyChild = deleteScope === "family" && childrenList.length <= 1;
  const removable = (child: PersonalChild) =>
    !!onDelete && !lastFamilyChild && (canDelete?.(child) ?? true);
  const explainLastChild =
    lastFamilyChild &&
    !choosing &&
    !!onDelete &&
    childrenList.some((child) => canDelete?.(child) ?? true);

  function confirmRemoval(child: PersonalChild) {
    if (!onDelete) return;
    const name = childName(child);
    const title = text("移除 {name}？", "Remove {name}?", { name });
    const detail =
      deleteScope === "family"
        ? text(
            "这会为所有家庭成员永久删除这个孩子的档案、记录、提醒和照片，且无法恢复。其他成员的设备会在下次同步时移除。\n\n继续前可能需要先用邮箱验证码确认身份。",
            "This permanently deletes this child’s profile, records, reminders, and photo for every family member. It can’t be undone. Other members’ devices remove it the next time they sync.\n\nYou may be asked to confirm your email with a one-time code first.",
          )
        : text(
            "这会永久删除这台设备上的档案、记录、提醒和照片，且无法恢复。",
            "This permanently deletes this device’s profile, records, reminders, and photo. It can’t be undone.",
          );
    const remove = () =>
      void run(async () => {
        await onDelete(child.id);
        setArchiveTarget(null);
      });
    // Alert.alert is a no-op in the browser build, so ask with the platform
    // dialog there; the same consequence text is shown either way.
    if (Platform.OS === "web") {
      if (globalThis.confirm(`${title}\n\n${detail}`)) remove();
      return;
    }
    Alert.alert(title, detail, [
      { text: text("取消", "Cancel"), style: "cancel" },
      { text: text("移除", "Remove"), style: "destructive", onPress: remove },
    ]);
  }

  const content = (
    <>
      {!inline ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <T raw accessibilityRole="header" style={[heading, { flex: 1 }]}>
            {choosing
              ? text("切换孩子", "Switch child")
              : text("孩子管理", "Manage children")}
          </T>
          <Button
            label={adding || archiveTarget ? "取消" : "关闭"}
            secondary
            disabled={busy}
            onPress={close}
          />
        </View>
      ) : null}
      {error ? (
        <T raw accessibilityRole="alert" style={{ color: c.danger }}>
          {error}
        </T>
      ) : null}
      {canAdd && !choosing ? (
        adding ? (
          <View style={{ gap: 12 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <T raw style={{ flex: 1, fontSize: 16, fontWeight: "700" }}>
                {text("添加孩子", "Add a child")}
              </T>
              <Button label="取消" secondary disabled={busy} onPress={close} />
            </View>
            <T raw style={{ color: c.muted }}>
              {shared
                ? text(
                    "家庭成员都能查看这个孩子的资料。",
                    "Family members can see this child’s profile.",
                  )
                : text(
                    "孩子的资料保存在这台设备上。",
                    "Child profiles are stored on this device.",
                  )}
            </T>
            <Field
              label="宝宝名字"
              value={name}
              onChange={setName}
              maxLength={100}
              editable={!busy}
            />
            <NativeDateTimeField
              label="出生日期 · 可暂不填写"
              value={birthDate}
              onChange={setBirthDate}
              mode="date"
              optional
              minimumDate={new Date(1900, 0, 1)}
              maximumDate={new Date()}
              editable={!busy}
            />
            <Chips
              disabled={busy}
              value={sex}
              onChange={(value) => {
                if (
                  value === "male" ||
                  value === "female" ||
                  value === "unspecified"
                )
                  setSex(value);
              }}
              options={[
                { value: "male", label: "男宝宝" },
                { value: "female", label: "女宝宝" },
                { value: "unspecified", label: "暂不填写" },
              ]}
            />
            <Button
              label="保存档案"
              disabled={busy || !name.trim()}
              onPress={() =>
                void run(async () => {
                  await onAdd({ name: name.trim(), birthDate, sex });
                  setAdding(false);
                  setName("");
                  setBirthDate("");
                  setSex("unspecified");
                })
              }
            />
          </View>
        ) : (
          <Button
            label={text("添加孩子", "Add a child")}
            disabled={busy || adding || !!archiveTarget}
            onPress={() => {
              setError("");
              setAdding(true);
            }}
          />
        )
      ) : null}
      {active.map((child) => {
        const selected = child.id === selectedId;
        const displayName = childName(child);
        const canHide = !choosing && (canArchive?.(child) ?? true);
        const canRemove = !choosing && removable(child);
        const portrait = avatars?.[child.id] ? (
          <Image
            accessible={false}
            source={{ uri: avatars[child.id] }}
            style={{ width: 36, height: 36, borderRadius: 18 }}
          />
        ) : null;
        const actions = (
          <>
            {!inline && child.birthDate ? (
              <T raw style={{ color: c.muted }}>
                {child.birthDate}
              </T>
            ) : null}
            {choosing && !selected ? (
              <Button
                label={text("切换到 {name}", "Switch to {name}", {
                  name: displayName,
                })}
                disabled={busy}
                onPress={() =>
                  void run(async () => {
                    await onSelect(child.id);
                    onClose?.();
                  })
                }
              />
            ) : null}
            {canHide ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                <Button
                  label={text("不显示 {name}", "Hide {name}", {
                    name: displayName,
                  })}
                  secondary
                  disabled={busy || adding || !!archiveTarget}
                  onPress={() => {
                    setError("");
                    setArchiveTarget(child);
                  }}
                />
              </View>
            ) : null}
            {canRemove ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                <Button
                  label={text("移除 {name}", "Remove {name}", {
                    name: displayName,
                  })}
                  secondary
                  disabled={busy || adding || !!archiveTarget}
                  onPress={() => confirmRemoval(child)}
                />
              </View>
            ) : null}
            {archiveTarget?.id === child.id ? (
              <View style={{ gap: 10 }}>
                <T raw style={{ color: c.muted, fontSize: 13 }}>
                  {shared
                    ? text(
                        "这个档案会从家庭的孩子列表和切换菜单中隐藏。资料和记录会保留，可随时重新显示。",
                        "The profile will be hidden from the family’s child list and switcher. The records are kept, and you can show the profile again anytime.",
                      )
                    : text(
                        "孩子的资料和记录会保留。你可以在「已隐藏的孩子」中重新显示。",
                        "The profile and records are kept. You can show the child again under Hidden children.",
                      )}
                </T>
                <View
                  style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}
                >
                  <Button
                    label={text("确认不显示 {name}", "Confirm hiding {name}", {
                      name: displayName,
                    })}
                    disabled={busy}
                    onPress={() =>
                      void run(async () => {
                        await onArchive(child.id, true);
                        setArchiveTarget(null);
                      })
                    }
                  />
                  <Button
                    label="取消"
                    secondary
                    disabled={busy}
                    onPress={close}
                  />
                </View>
              </View>
            ) : null}
          </>
        );
        return inline ? (
          <SettingsSection
            key={child.id}
            title={text("{name}的档案", "{name}’s profile", {
              name: displayName,
            })}
            leading={portrait}
            busy={busy}
            initialExpanded={child.id === initialOpenId}
            retainContent
            nested
          >
            {renderProfile?.(child, busy || !!archiveTarget)}
            {actions}
          </SettingsSection>
        ) : (
          <Card key={child.id}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              {portrait}
              <T raw style={{ fontSize: 18, fontWeight: "600", flex: 1 }}>
                {displayName}
              </T>
            </View>
            {actions}
          </Card>
        );
      })}
      {hidden.length && !choosing ? (
        <SettingsSection
          title={text("已隐藏的孩子", "Hidden children")}
          busy={busy}
          nested={inline}
        >
          {hidden.map((child) => {
            const name = childName(child);
            return (
              <View key={child.id} style={{ gap: 6 }}>
                <T raw style={{ fontWeight: "600" }}>
                  {name}
                </T>
                {(canArchive?.(child) ?? true) ? (
                  <Button
                    label={text("重新显示 {name}", "Show {name} again", {
                      name,
                    })}
                    secondary
                    disabled={busy}
                    onPress={() => void run(() => onArchive(child.id, false))}
                  />
                ) : null}
                {removable(child) ? (
                  <Button
                    label={text("移除 {name}", "Remove {name}", { name })}
                    secondary
                    disabled={busy}
                    onPress={() => confirmRemoval(child)}
                  />
                ) : null}
              </View>
            );
          })}
        </SettingsSection>
      ) : null}
      {explainLastChild ? (
        <T raw style={{ color: c.muted, fontSize: 13 }}>
          {text(
            "家庭需要保留至少一个孩子，所以无法移除最后一个孩子。要移除这个孩子，请先添加另一个孩子。",
            "A family keeps at least one child, so the last child can’t be removed. To remove this child, add another child first.",
          )}
        </T>
      ) : null}
      {onRetryManagement ? (
        <Button
          label={text("重试未确认的更改", "Retry pending change")}
          secondary
          disabled={busy}
          onPress={() => void run(onRetryManagement)}
        />
      ) : null}
    </>
  );

  if (inline) return content;
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={{
              padding: 20,
              gap: 14,
              width: "100%",
              maxWidth: 720,
              alignSelf: "center",
            }}
            keyboardShouldPersistTaps="handled"
          >
            {content}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
