import React, { useContext, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { Card, Theme, T, heading, row } from "./ui";
import { t, useI18n } from "./i18n";
import { SUPPORT_PURCHASES_ENABLED } from "./support/release";
import {
  PRIVACY_POLICY_URL,
  SUPPORT_WEBSITE_URL,
  privacyLinkCopy,
} from "./privacyLinks";

const supportEmail = "contact@reticle.com.au";

function PublicPageLink({
  title,
  url,
  testID,
}: {
  title: string;
  url: string;
  testID: string;
}) {
  const c = useContext(Theme);
  const { locale } = useI18n();
  const words = privacyLinkCopy(locale);
  const [failed, setFailed] = useState(false);
  async function openPage() {
    setFailed(false);
    try {
      await Linking.openURL(url);
    } catch {
      setFailed(true);
    }
  }
  return (
    <View style={{ gap: 8 }}>
      <Pressable
        testID={testID}
        accessibilityRole="link"
        accessibilityLabel={title}
        accessibilityHint={words.destination}
        onPress={openPage}
        style={({ pressed }) => ({
          minHeight: 44,
          minWidth: 44,
          paddingVertical: 10,
          gap: 4,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <T
          raw
          style={{
            color: c.primary,
            fontSize: 17,
            fontWeight: "600",
            textDecorationLine: "underline",
          }}
        >
          {title}
        </T>
        <T raw style={{ color: c.muted, fontSize: 15 }}>
          {words.destination}
        </T>
      </Pressable>
      {failed ? (
        <View style={{ gap: 6 }}>
          <T raw accessibilityRole="alert" style={{ color: c.danger }}>
            {words.error}
          </T>
          <T raw selectable style={{ color: c.text }}>
            {url}
          </T>
        </View>
      ) : null}
    </View>
  );
}

function PrivacySection({
  icon,
  title,
  children,
  last = false,
}: {
  icon: string;
  title: string;
  children: string;
  last?: boolean;
}) {
  const c = useContext(Theme);
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 12,
        paddingBottom: last ? 0 : 16,
        borderBottomWidth: last ? 0 : 1,
        borderColor: c.line,
      }}
    >
      <View
        accessibilityElementsHidden
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: c.soft,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <T raw style={{ color: c.primary, fontSize: 17, lineHeight: 20 }}>
          {icon}
        </T>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T
          accessibilityRole="header"
          style={{ fontSize: 17, fontWeight: "700" }}
        >
          {title}
        </T>
        <T style={{ color: c.muted, fontSize: 17, lineHeight: 25 }}>
          {children}
        </T>
      </View>
    </View>
  );
}

export default function PrivacySupport({ onBack }: { onBack: () => void }) {
  const c = useContext(Theme);
  const { localize: copy, locale } = useI18n();
  const links = privacyLinkCopy(locale);
  const [supportError, setSupportError] = useState(false);
  return (
    <View style={{ gap: 18 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("返回我的")}
        onPress={onBack}
        style={({ pressed }) => [
          {
            alignSelf: "flex-start",
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            minHeight: 44,
            minWidth: 44,
            paddingVertical: 8,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <T raw style={{ color: c.primary, fontSize: 22, lineHeight: 24 }}>
          ‹
        </T>
        <T style={{ color: c.primary, fontSize: 17, fontWeight: "600" }}>
          返回我的
        </T>
      </Pressable>

      <View style={{ gap: 4 }}>
        <T
          accessibilityRole="header"
          dynamicTypeRamp="title1"
          style={[heading, { fontSize: 28, lineHeight: 36 }]}
        >
          隐私与支持
        </T>
        <T raw style={{ color: c.muted }}>
          {copy(
            "了解本机记录、可选家庭共享与AI分享",
            "Understand offline records, optional family sharing and AI sharing",
          )}
        </T>
      </View>

      <Card style={{ gap: 0 }}>
        <PublicPageLink
          title={links.privacy}
          url={PRIVACY_POLICY_URL}
          testID="privacy-policy-link"
        />
        <View style={{ height: 1, backgroundColor: c.line }} />
        <PublicPageLink
          title={links.support}
          url={SUPPORT_WEBSITE_URL}
          testID="support-website-link"
        />
      </Card>

      <Card style={{ backgroundColor: c.soft }}>
        <T
          accessibilityRole="header"
          style={{ color: c.primary, fontSize: 18, fontWeight: "700" }}
        >
          你的数据，由你掌控
        </T>
        <T
          raw
          testID="privacy-sharing-summary"
          style={{ color: c.muted, fontSize: 17 }}
        >
          {copy(
            "离线记录无需账户。家庭共享与AI分享均可选，且需分别确认。首次家庭共享需确认创建或加入家庭；已加入家庭的账户再次登录时会恢复家庭共享。AI分享需在记录页单独同意，个人模式也可使用；仅登录不会启用AI或执行新的个人资料清理。",
            "Offline records need no account. Family sharing and AI sharing are optional and require separate confirmation. First-time family sharing requires confirmation to create or join a family; signing back into an existing family resumes its sharing. AI sharing needs separate consent on the Records page and is also available in personal mode. Signing in alone does not enable AI or trigger new personal-data cleanup.",
          )}
        </T>
      </Card>

      <Card>
        <View testID="privacy-ai-sharing" style={{ gap: 12 }}>
          <T
            raw
            accessibilityRole="header"
            style={{ fontSize: 18, fontWeight: "700" }}
          >
            {copy("可选AI睡眠建议", "Optional AI sleep suggestions")}
          </T>
          <T raw selectable style={{ color: c.muted, fontSize: 17 }}>
            {copy(
              "AI睡眠建议需登录，并在当前宝宝的记录页单独同意。登录、家庭共享或安装更新不会自动启用AI。不启用也可继续记录。",
              "AI sleep suggestions require sign-in and separate consent on the current baby's Records page. Signing in, family sharing or installing an update does not automatically enable AI. You can keep recording without it.",
            )}
          </T>
          <T raw selectable style={{ color: c.muted, fontSize: 17 }}>
            {copy(
              "启用后，准确日龄、时区、当前时间，以及不含今天的前7个完整本地日期和今天截至现在的睡眠、喂奶时间、类型及奶量，会发送到我们的服务器和{provider}，用于估计从现在到当地午夜的睡眠及开始哄睡的时间段。",
              "When enabled, the exact age in days, time zone, current time, and sleep and feeding times, types and milk amounts for the previous 7 complete local days excluding today, plus today up to now, are sent to our server and {provider} to estimate sleep periods and windows to begin settling from now until local midnight.",
              { provider: "OpenAI" },
            )}
          </T>
          <T raw selectable style={{ color: c.muted, fontSize: 17 }}>
            {copy(
              "不会发送姓名、出生日期、照片或备注。此功能可选；不启用也可继续记录。",
              "Names, dates of birth, photos and notes are not sent. This is optional; you can keep recording without enabling it.",
            )}
          </T>
          <T raw selectable style={{ color: c.muted, fontSize: 17 }}>
            {copy(
              "启用后，新增或修改记录会用于更新建议。关闭AI会清除本机建议并停止后续发送，但不会撤回已经发送的数据；已保存的记录不受影响。",
              "New or edited records are used to update suggestions while enabled. Turning off AI clears predictions on this device and stops future sharing, but does not recall data already sent. Your saved records are unaffected.",
            )}
          </T>
          <T raw selectable style={{ color: c.muted, fontSize: 17 }}>
            {copy(
              "每次更新会连同上次AI生成的当天时段一起发送，以重新估计从现在到当地午夜的睡眠安排。已记录的睡眠始终以保存的记录为准，不由AI重建。",
              "Each update also sends the previous AI plan for today to re-estimate sleep from now until local midnight. Recorded sleep always comes from your saved records, not an AI reconstruction.",
            )}
          </T>
          <T raw selectable style={{ color: c.muted, fontSize: 17 }}>
            {copy(
              "为避免切换应用中断生成，我们的服务器会临时保存请求和结果。任务结束后清除请求内容；结果在当地午夜失效并定期清理。返回应用时会继续读取同一任务。关闭AI会在联网后取消任务并清除服务器上的对应结果。",
              "To keep generation running when you switch apps, our server temporarily stores the request and result. Request contents are cleared when the task ends; results expire at local midnight and are regularly removed. Returning to the app reconnects to the same task. Turning off AI cancels tasks and clears their server results once connected.",
            )}
          </T>
          <T raw selectable style={{ color: c.muted, fontSize: 17 }}>
            {copy(
              "AI时间段仅供参考，可能不准确。优先观察困倦和饥饿信号；不要为匹配时间而叫醒、延后喂养或强行保持清醒。",
              "AI times are estimates and may be inaccurate. Follow tired and hunger cues; do not wake your baby, delay feeds or keep them awake to match these times.",
            )}
          </T>
        </View>
      </Card>

      <Card>
        <T
          raw
          accessibilityRole="header"
          style={{ fontSize: 18, fontWeight: "700" }}
        >
          {copy("家庭共享", "Family sharing")}
        </T>
        <T raw style={{ color: c.muted, fontSize: 17 }}>
          {copy(
            "家庭账户通过 Microsoft Entra External ID 登录。创建家庭会上传你审核并确认的宝宝档案、全部已保存喂养、尿布、睡眠、成长、里程碑与照护记录，以及当前宝宝头像、提醒规则与设置、早教打卡和活动选择。上传成功且家庭资料已保存到本机后，会清理原个人资料及恢复副本，之后使用家庭记录，不保留可恢复的个人副本。建议由资料最完整的成员创建。",
            "Family accounts use Microsoft Entra External ID. Creating a family uploads the baby profile, all saved feeding, nappy, sleep, growth, milestone and care records, the current baby avatar, reminder rules and settings, play check-ins and activity selections that you review and confirm. After successful upload and local saving of the family data, the original personal data and recovery copies are cleared. You then use the family records; no recoverable personal copy is retained. The member with the most complete history should create the family.",
          )}
        </T>
        <T raw style={{ color: c.muted, fontSize: 17 }}>
          {copy(
            "确认加入家庭后，会先验证并保存下载的家庭资料，再清空并替换原本机资料及恢复副本，包括原头像、提醒和早教资料；不保留可恢复的个人副本，也不会上传或合并你的原有资料。仅查看邀请或取消确认不会清理资料。",
            "After you confirm joining, the app validates and saves the downloaded family data before clearing and replacing your original on-device data and recovery copies, including your avatar, reminders and play data. No recoverable personal copy is retained, and your original data is not uploaded or merged. Viewing an invitation or cancelling confirmation does not clear data.",
          )}
        </T>
        <T raw style={{ color: c.muted, fontSize: 17 }}>
          {copy(
            "成员可以查看全部家庭记录并编辑或删除自己的记录；管理员可编辑或删除任何记录，并管理头像和早教设置。管理员可不经提前通知移除成员。离开或被移除后，服务端访问停止；本机检测到变更后会清理家庭缓存、草稿和未发送修改，离线设备需重连后才能检测。退出登录也会清理本机家庭内容；已共享的贡献仍留在家庭。",
            "Members can view all family records and edit or delete their own records. Admins can edit or delete any record and manage the avatar and play settings. Admins can remove members without advance notice. Leaving or removal ends server access; the app clears family cache, drafts and unsent changes when it detects the change, which requires reconnection on an offline device. Signing out also clears local family content; contributions already shared stay with the family.",
          )}
        </T>
        <T raw style={{ color: c.muted, fontSize: 17 }}>
          {copy(
            "语言、主题、视图偏好、通知权限和本机通知启用状态不共享。家庭模式下，记录保存在服务器；本机缓存和待同步修改不等于备份，也不会写回个人离线资料。每位成员可下载并导出服务器已确认的家庭资料，但不能从文件恢复到共享家庭。",
            "Language, theme, view preferences, notification permissions and this phone’s notification opt-in are not shared. Family records are stored on the server; local cache and pending changes are not a backup and are not copied into personal offline records. Every member can download and export confirmed server data, but cannot restore a file into the shared family.",
          )}
        </T>
        <T raw style={{ color: c.muted, fontSize: 17 }}>
          {copy(
            "iOS 系统备份不包含应用的 SQLite 数据目录，包括个人记录、家庭缓存和待同步修改。个人记录可手动导出，当前家庭成员可下载服务器已确认的记录。此排除规则不涵盖你在应用外保存或分享的文件。",
            "iOS system backups exclude the app’s SQLite directory, including personal records, family cache and pending changes. Personal records can be exported manually; active family members can download confirmed server records. This exclusion does not cover files you save or share outside the app.",
          )}
        </T>
      </Card>

      <Card style={{ gap: 16 }}>
        <PrivacySection
          icon="⌂"
          title="本机记录"
          children={copy(
            "未启用家庭共享或AI分享时，宝宝资料保存在这台设备上，不会自动上传。个人模式下单独启用AI后，仅会分享上文列出的日龄、时间与睡眠和喂奶数据。主题、语言和视图偏好始终由本机保存。",
            "Without family sharing or AI sharing, baby information stays on this device and is not uploaded automatically. Separately enabling AI in personal mode shares only the age, time, sleep and feeding data listed above. Theme, language and view preferences always remain on-device.",
          )}
        />
        <PrivacySection
          icon="◉"
          title="宝宝照片"
          children="只有在你主动选择照片时才会访问所选照片。个人模式的头像保存在本机；创建家庭时会上传确认的当前头像，供家庭成员查看，之后由管理员修改或移除。不会上传整个相册。"
        />
        <PrivacySection
          icon="◷"
          title="本地提醒"
          children="个人模式的提醒仅保存在本机。家庭模式会共享提醒规则与设置，但通知由每台手机自行安排。下载规则不会自动开启通知，需在该手机选择启用并取得系统权限；关闭本机通知不会删除家庭规则。"
        />
        <PrivacySection
          icon="⇧"
          title="备份与删除"
          children="个人备份支持导入；家庭资料仅可下载，暂不支持从文件恢复。导出文件未加密；选择云端保存位置时，由你选择的服务处理文件。退出、移除成员、删除家庭或账户不会撤回已保存或分享的副本，请自行管理这些文件。卸载应用不会删除服务端记录或账户；删除账户请使用「我的账户」中的相应流程。"
        />
        {SUPPORT_PURCHASES_ENABLED ? (
          <PrivacySection
            icon="♡"
            title="可选支持"
            children="iOS 上可以选择单次支持。付款由 Apple 处理；小日子不会收到你的银行卡或 Apple 账户详情，也不会把支持与你的宝宝、家庭或应用登录关联。未完成交易仅通过 StoreKit 恢复；收据和购买记录不会上传到小日子服务器。"
          />
        ) : null}
        <PrivacySection
          icon="↻"
          title="软件更新"
          children={copy(
            "此安全版本仅通过安装新版应用更新，不接受远程代码热更新。安装更新不会上传宝宝记录或照片。",
            "This security version is updated by installing a new app build; remote code updates are disabled. Installing an update does not upload baby records or photos.",
          )}
          last
        />
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("联系支持")}
        onPress={() => {
          setSupportError(false);
          void Linking.openURL(`mailto:${supportEmail}`).catch(() =>
            setSupportError(true),
          );
        }}
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      >
        <Card>
          <View style={row}>
            <View style={{ flex: 1, gap: 3 }}>
              <T style={{ fontSize: 17, fontWeight: "700" }}>联系支持</T>
              <T style={{ color: c.muted, fontSize: 17 }}>
                这款应用可离线使用，无需账号。需要帮助？请发送邮件给我们。
              </T>
              <T
                style={{ color: c.primary, fontSize: 17, fontWeight: "600" }}
                selectable
                raw
              >
                {supportEmail}
              </T>
            </View>
            <T raw style={{ color: c.primary, fontSize: 22 }}>
              ✉
            </T>
          </View>
        </Card>
      </Pressable>
      {supportError ? (
        <T raw accessibilityRole="alert" style={{ color: c.danger }}>
          {copy(
            "无法打开邮件应用。请复制上方邮箱地址，在你的邮件应用中联系我们。",
            "Could not open your email app. Copy the address above and contact us using your email app.",
          )}
        </T>
      ) : null}
    </View>
  );
}
