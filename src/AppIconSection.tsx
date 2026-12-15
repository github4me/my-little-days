import React, { useContext, useEffect, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { t } from "./i18n";
import { T, Theme, row } from "./ui";
import SettingsSection from "./SettingsSection";
import { APP_ICON_IMAGES } from "./appIconImages";
import { APP_ICON_CHOICES, type SeasonalIconName } from "./seasonalIcon";
import { currentAppIcon, setAppIcon } from "./seasonalIconSync";

function Choices({ busy }: { busy: boolean }) {
  const c = useContext(Theme);
  const [current, setCurrent] = useState<string | null | undefined>(undefined);
  const [changing, setChanging] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    currentAppIcon().then(
      (name) => alive && setCurrent(name),
      () => alive && setCurrent(null),
    );
    return () => {
      alive = false;
    };
  }, []);
  const choose = async (name: SeasonalIconName | null) => {
    if (name === current) return;
    setChanging(true);
    setFailed(false);
    try {
      if (await setAppIcon(name)) setCurrent(name);
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setChanging(false);
    }
  };
  const unavailable = busy || changing || current === undefined;
  return (
    <>
      <View accessibilityRole="radiogroup" accessibilityLabel={t("应用图标")}>
        {APP_ICON_CHOICES.map(({ name, label }, index) => {
          const selected = current !== undefined && (current ?? null) === name;
          return (
            <Pressable
              key={label}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityLabel={t(label)}
              accessibilityState={{ checked: selected, disabled: unavailable }}
              disabled={unavailable}
              onPress={() => void choose(name)}
              style={({ pressed }) => [
                row,
                {
                  minHeight: 56,
                  paddingVertical: 8,
                  gap: 12,
                  borderTopWidth: index ? 1 : 0,
                  borderTopColor: c.line,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Image
                source={APP_ICON_IMAGES[name ?? "default"]}
                accessibilityIgnoresInvertColors
                style={{ width: 40, height: 40, borderRadius: 9 }}
              />
              <T style={{ flex: 1, fontSize: 17 }}>{label}</T>
              <T
                style={{ color: selected ? c.primary : c.muted, fontSize: 23 }}
              >
                {selected ? "✓" : "○"}
              </T>
            </Pressable>
          );
        })}
      </View>
      {failed ? (
        <T style={{ color: c.danger, fontSize: 15 }}>无法更换图标，请重试。</T>
      ) : null}
      <T style={{ color: c.muted, fontSize: 13 }}>
        选择后立即更换主屏幕上的图标，iOS 会提示图标已更改。
      </T>
    </>
  );
}

// More > App icon: the person picks the Home Screen icon, including going
// back to the default (App Review 4.6). iOS only.
export default function AppIconSection({ busy }: { busy: boolean }) {
  return (
    <SettingsSection title="应用图标" busy={busy}>
      <Choices busy={busy} />
    </SettingsSection>
  );
}
