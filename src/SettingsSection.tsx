import React, { useContext, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { t } from "./i18n";
import { Card, T, Theme, row } from "./ui";

export default function SettingsSection({
  title,
  busy,
  children,
  initialExpanded = false,
  onExpandedChange,
  retainContent = false,
  nested = false,
  leading,
}: {
  title: string;
  busy: boolean;
  children: React.ReactNode;
  initialExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  retainContent?: boolean;
  nested?: boolean;
  leading?: React.ReactNode;
}) {
  const c = useContext(Theme);
  const [expanded, setExpanded] = useState(initialExpanded);
  const [opened, setOpened] = useState(initialExpanded);
  useEffect(() => {
    if (initialExpanded) {
      setExpanded(true);
      setOpened(true);
    }
  }, [initialExpanded]);
  const contents = (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(expanded ? "收起{section}" : "展开{section}", {
          section: t(title),
        })}
        accessibilityState={{ expanded, disabled: busy }}
        aria-expanded={expanded}
        disabled={busy}
        onPress={() => {
          setExpanded(!expanded);
          if (!expanded && retainContent) setOpened(true);
          onExpandedChange?.(!expanded);
        }}
        style={({ pressed }) => [
          row,
          { minHeight: 44, flexWrap: "wrap", opacity: pressed ? 0.7 : 1 },
        ]}
      >
        {leading}
        <T
          raw
          style={{ flex: 1, minWidth: 0, fontSize: 18, fontWeight: "700" }}
        >
          {t(title)}
        </T>
        <T style={{ color: c.primary, fontSize: 13, flexShrink: 0 }}>
          {expanded ? "收起　⌃" : "展开　⌄"}
        </T>
      </Pressable>
      {retainContent && opened ? (
        <View style={{ display: expanded ? "flex" : "none", gap: 12 }}>
          {children}
        </View>
      ) : expanded ? (
        children
      ) : null}
    </>
  );
  return nested ? (
    <View
      style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 8, gap: 12 }}
    >
      {contents}
    </View>
  ) : (
    <Card>{contents}</Card>
  );
}
