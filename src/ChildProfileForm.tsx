import React, { useContext, useEffect, useRef, useState } from "react";
import { Image, Platform, View, useWindowDimensions } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { copyAvatarFile, deleteAvatarFile } from "./avatar";
import { validateState, type State } from "./domain";
import { useI18n } from "./i18n";
import NativeDateTimeField from "./NativeDateTimeField";
import RecordActionButton from "./RecordActionButton";
import { Button, Chips, Field, T, Theme } from "./ui";

export default function ChildProfileForm({
  profile,
  profileVersion,
  avatarUri,
  sharedMode,
  sharedOwner,
  sharedAvatarEditable,
  disabled,
  onAvatarChange,
  onSaveProfile,
}: {
  profile: State["profile"];
  profileVersion?: string;
  avatarUri: string | null;
  sharedMode: boolean;
  sharedOwner: boolean;
  sharedAvatarEditable: boolean;
  disabled?: boolean;
  onAvatarChange: (uri: string | null) => Promise<void>;
  onSaveProfile: (
    profile: State["profile"],
    baseVersion?: string,
  ) => Promise<void>;
}) {
  const c = useContext(Theme);
  const { t, localize: copy } = useI18n();
  const { fontScale } = useWindowDimensions();
  const largeText = fontScale > 1.3;
  const [profileDirty, setProfileDirty] = useState(false);
  const draftProfileVersion = useRef(profileVersion);
  const sharing = useRef(sharedMode);
  sharing.current = sharedMode;
  const [name, setName] = useState(profile.name);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [sex, setSex] = useState<string>(profile.sex);
  const [saving, setSaving] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const mounted = useRef(true);
  const busy = saving || disabled;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (profileDirty) return;
    setName(profile.name);
    setBirthDate(profile.birthDate);
    setSex(profile.sex);
    draftProfileVersion.current = profileVersion;
  }, [
    profile.name,
    profile.birthDate,
    profile.sex,
    profileVersion,
    profileDirty,
  ]);

  async function run(task: () => Promise<void>, profileSave = false) {
    if (lock.current || disabled) return;
    lock.current = true;
    setSaving(true);
    setSavingProfile(profileSave);
    setError("");
    setMessage("");
    try {
      await task();
    } catch (cause) {
      if (mounted.current)
        setError(
          t(cause instanceof Error ? cause.message : "操作失败，请重试"),
        );
    } finally {
      lock.current = false;
      if (mounted.current) {
        setSaving(false);
        setSavingProfile(false);
      }
    }
  }

  return (
    <>
      {!!error && (
        <T accessibilityRole="alert" style={{ color: c.danger }}>
          {error}
        </T>
      )}
      {!!message && (
        <T accessibilityLiveRegion="polite" style={{ color: c.primary }}>
          {message}
        </T>
      )}
      {sharedMode && !sharedOwner ? (
        <T raw style={{ color: c.muted, fontSize: 13 }}>
          {copy(
            "宝宝档案由家庭管理员编辑。",
            "Only the family admin can edit the baby profile.",
          )}
        </T>
      ) : null}
      <View
        pointerEvents={busy || (sharedMode && !sharedOwner) ? "none" : "auto"}
        style={{ gap: 14 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View
            style={{
              width: 70,
              height: 70,
              borderRadius: 35,
              backgroundColor: c.avatar,
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {avatarUri ? (
              <Image
                accessibilityLabel={t("宝宝头像")}
                resizeMode="cover"
                source={{ uri: avatarUri }}
                style={{ width: 70, height: 70 }}
              />
            ) : (
              <T style={{ color: c.primary, fontSize: 28 }}>☘</T>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <T style={{ fontWeight: "600" }}>宝宝头像</T>
            <T raw style={{ color: c.muted, fontSize: 12 }}>
              {sharedMode
                ? copy(
                    "宝宝头像与家庭共享，由管理员管理。",
                    "The baby photo is shared with the family and managed by the admin.",
                  )
                : t("仅保存在这台设备，不会上传")}
            </T>
          </View>
        </View>
        {sharedMode && !sharedOwner ? null : Platform.OS === "web" ? (
          <T style={{ color: c.muted, fontSize: 12 }}>
            网页预览不支持保存本机头像，请在手机安装版中设置。
          </T>
        ) : (
          <View
            style={{
              flexDirection: largeText ? "column" : "row",
              gap: 10,
            }}
          >
            <Button
              label={avatarUri ? "更换照片" : "选择照片"}
              secondary
              disabled={busy || (sharedMode && !sharedAvatarEditable)}
              style={{ flex: 1 }}
              onPress={() =>
                run(async () => {
                  if (sharedMode && !sharedAvatarEditable) return;
                  const result = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ["images"],
                    allowsEditing: true,
                    aspect: [1, 1],
                    quality: 0.7,
                  });
                  if (
                    result.canceled ||
                    sharing.current !== sharedMode ||
                    !mounted.current
                  )
                    return;
                  if (sharedMode) {
                    await onAvatarChange(result.assets[0].uri);
                    if (mounted.current)
                      setMessage(
                        copy(
                          "头像已保存，等待家庭同步。",
                          "Photo saved, waiting for family sync.",
                        ),
                      );
                    return;
                  }
                  const nextAvatar = await copyAvatarFile(result.assets[0].uri);
                  try {
                    await onAvatarChange(nextAvatar);
                  } catch (e) {
                    await deleteAvatarFile(nextAvatar);
                    throw e;
                  }
                  await deleteAvatarFile(avatarUri);
                  setMessage("宝宝头像已保存到本机");
                })
              }
            />
            {avatarUri ? (
              <RecordActionButton
                action="delete"
                accessibilityLabel={t("移除头像")}
                accessibilityHint={copy(
                  "移除宝宝头像",
                  "Removes the baby photo",
                )}
                disabled={busy || (sharedMode && !sharedAvatarEditable)}
                onPress={() =>
                  run(async () => {
                    await onAvatarChange(null);
                    if (!sharedMode) await deleteAvatarFile(avatarUri);
                    setMessage("宝宝头像已移除");
                  })
                }
              />
            ) : null}
          </View>
        )}
        <Field
          editable={!busy && (!sharedMode || sharedOwner)}
          label="宝宝名字"
          value={name}
          onChange={(value) => {
            setProfileDirty(true);
            setName(value);
          }}
          maxLength={100}
          placeholder="宝宝"
        />
        <NativeDateTimeField
          editable={!busy && (!sharedMode || sharedOwner)}
          label="出生日期 · 可暂不填写"
          mode="date"
          optional
          minimumDate={new Date(1900, 0, 1)}
          maximumDate={new Date()}
          value={birthDate}
          onChange={(value) => {
            setProfileDirty(true);
            setBirthDate(value);
          }}
          placeholder="YYYY-MM-DD"
        />
        <T style={{ color: c.muted, fontSize: 13 }}>
          性别 · 用于匹配成长参考曲线
        </T>
        <Chips
          disabled={busy || (sharedMode && !sharedOwner)}
          value={sex}
          onChange={(value) => {
            setProfileDirty(true);
            setSex(value);
          }}
          iconized
          options={[
            { label: "男宝宝", value: "male", icon: "♂" },
            { label: "女宝宝", value: "female", icon: "♀" },
            { label: "暂不填写", value: "unspecified", icon: "○" },
          ]}
        />
      </View>
      <Button
        label={savingProfile ? "正在保存" : "保存档案"}
        disabled={busy || (sharedMode && !sharedOwner)}
        onPress={() =>
          run(async () => {
            if (sharedMode && !sharedOwner) return;
            const validated = validateState({
              schemaVersion: 1,
              entries: [],
              profile: {
                name: name.trim(),
                birthDate: birthDate.trim(),
                sex,
              },
            });
            if (validated.profile.birthDate) {
              const now = new Date(),
                today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
              if (validated.profile.birthDate > today)
                throw new Error("出生日期不能在未来");
            }
            await onSaveProfile(validated.profile, draftProfileVersion.current);
            setProfileDirty(false);
            setMessage("宝宝档案已保存");
          }, true)
        }
      />
      {sharedMode && profileDirty ? (
        <Button
          secondary
          label={copy(
            "取消修改，查看最新档案",
            "Discard changes and show latest profile",
          )}
          onPress={() => {
            setProfileDirty(false);
            setError("");
          }}
        />
      ) : null}
    </>
  );
}
