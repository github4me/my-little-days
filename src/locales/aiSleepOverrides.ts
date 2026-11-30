import type { SupportedLocale } from "../locales";

// Reviewed Chinese and English consent text. Other locales use explicit English
// fallback until their privacy-sensitive copy has been reviewed.
const messages = [
  ["AI授权说明", "AI consent", "AI授權說明"],
  [
    "为避免切换应用中断生成，我们的服务器会临时保存请求和结果。任务结束后清除请求内容；结果在当地午夜失效并定期清理。返回应用时会继续读取同一任务。关闭AI会在联网后取消任务并清除服务器上的对应结果。",
    "To keep generation running when you switch apps, our server temporarily stores the request and result. Request contents are cleared when the task ends; results expire at local midnight and are regularly removed. Returning to the app reconnects to the same task. Turning off AI cancels tasks and clears their server results once connected.",
    "為避免切換應用中斷產生建議，我們的伺服器會暫時儲存請求和結果。任務結束後清除請求內容；結果在當地午夜失效並定期清理。返回應用時會繼續讀取同一任務。關閉AI會在連線後取消任務並清除伺服器上的對應結果。",
  ],
  [
    "这次等待时间过长，未能取得AI建议。",
    "This request took too long. AI suggestions could not be loaded.",
    "這次等待時間過長，未能取得AI建議。",
  ],
  [
    "AI这次未能生成可用的睡眠安排。",
    "AI could not create a usable sleep plan this time.",
    "AI這次未能產生可用的睡眠安排。",
  ],
  [
    "AI正忙，请稍后再试。",
    "AI is busy. Please try again later.",
    "AI正忙，請稍後再試。",
  ],
  [
    "本小时AI使用次数已用完，请稍后再试。",
    "Your AI allowance for this hour has been used. Please try again later.",
    "本小時AI使用次數已用完，請稍後再試。",
  ],
  [
    "AI的每日使用次数已用完，请稍后再试。",
    "The daily AI allowance has been used. Please try again later.",
    "AI的每日使用次數已用完，請稍後再試。",
  ],
  [
    "AI请求较多，请稍后再试。",
    "There are too many AI requests. Please try again later.",
    "AI請求較多，請稍後再試。",
  ],
  [
    "未能取得AI建议，请检查网络后再试。",
    "AI suggestions could not be loaded. Check your connection and try again.",
    "未能取得AI建議，請檢查網路後再試。",
  ],
  [
    "请重新登录后使用AI。",
    "Please sign in again to use AI.",
    "請重新登入後使用AI。",
  ],
  [
    "当前账户无法使用AI建议。",
    "This account cannot use AI suggestions.",
    "目前帳戶無法使用AI建議。",
  ],
  [
    "日期已切换，这次建议已失效。",
    "The day has changed, so these suggestions are no longer current.",
    "日期已切換，這次建議已失效。",
  ],
  [
    "AI暂时无法提供建议，请稍后再试。",
    "AI suggestions are unavailable. Please try again later.",
    "AI暫時無法提供建議，請稍後再試。",
  ],
  ["使用说明", "How to use", "使用說明"],
  ["收起使用说明", "Hide help", "收起使用說明"],
  ["下次预计入睡", "Next predicted sleep", "下次預計入睡"],
  ["{time} 起可哄睡", "Settle from {time}", "{time} 起可哄睡"],
  ["已睡", "Recorded", "已睡"],
  ["预计睡眠", "Predicted sleep", "預計睡眠"],
  ["可开始哄睡", "Begin settling", "可開始哄睡"],
  [
    "时间环显示{period}。绿色为已记录睡眠，红色为AI预计睡眠，黄色为可开始哄睡。",
    "The clock shows {period}. Green is recorded sleep, red is AI predicted sleep, and yellow is the window to begin settling.",
    "時間環顯示{period}。綠色為已記錄睡眠，紅色為AI預計睡眠，黃色為可開始哄睡。",
  ],
  [
    "AI仅供参考；勿为匹配时间叫醒、延后喂养或强行保持清醒。",
    "AI is a guide only. Do not wake, delay feeding or keep your baby awake to match it.",
    "AI僅供參考；勿為配合時間叫醒、延後餵養或強行保持清醒。",
  ],
  [
    "AI建议暂不可用，下次记录更新时会自动重试。不会用本机估算替代。",
    "AI suggestions are unavailable. They will retry automatically when records change. There is no on-device prediction fallback.",
    "AI建議暫不可用，下次紀錄更新時會自動重試。不會用本機估算替代。",
  ],
  [
    "AI暂时无法根据现有记录提供睡眠时段。记录更新后会自动重试。",
    "AI cannot suggest sleep periods from these records yet. It will retry automatically when records change.",
    "AI暫時無法根據現有紀錄提供睡眠時段。紀錄更新後會自動重試。",
  ],
  [
    "正在等待新的当天AI建议。",
    "Waiting for a new AI plan for today.",
    "正在等待新的當天AI建議。",
  ],
  [
    "每次更新会连同上次AI生成的当天时段一起发送，以重新估计从现在到当地午夜的睡眠安排。已记录的睡眠始终以保存的记录为准，不由AI重建。",
    "Each update also sends the previous AI plan for today to re-estimate sleep from now until local midnight. Recorded sleep always comes from your saved records, not an AI reconstruction.",
    "每次更新會連同上次AI產生的當天時段一起傳送，以重新估計從現在到當地午夜的睡眠安排。已記錄的睡眠始終以儲存的紀錄為準，不由AI重建。",
  ],
  [
    "时间环显示{period}。实线为记录，虚线为AI预计睡眠，点线为建议开始哄睡。",
    "The clock shows {period}. Solid lines are records, dashed lines are AI predicted sleep, and dotted lines are suggested settling-start windows.",
    "時間環顯示{period}。實線為紀錄，虛線為AI預計睡眠，點線為建議開始哄睡。",
  ],
  [
    "轻点时间环，逐段查看完整起止时间。",
    "Tap the clock to step through full start and end times.",
    "輕點時間環，逐段查看完整起止時間。",
  ],
  ["查看时段", "View periods", "查看時段"],
  ["收起时段详情", "Hide period details", "收起時段詳情"],
  [
    "了解本机记录、可选家庭共享与AI分享",
    "Understand offline records, optional family sharing and AI sharing",
    "了解本機紀錄、可選家庭共享與AI分享",
  ],
  [
    "离线记录无需账户。家庭共享与AI分享均可选，且需分别确认。首次家庭共享需确认创建或加入家庭；已加入家庭的账户再次登录时会恢复家庭共享。AI分享需在记录页单独同意，个人模式也可使用；仅登录不会启用AI或执行新的个人资料清理。",
    "Offline records need no account. Family sharing and AI sharing are optional and require separate confirmation. First-time family sharing requires confirmation to create or join a family; signing back into an existing family resumes its sharing. AI sharing needs separate consent on the Records page and is also available in personal mode. Signing in alone does not enable AI or trigger new personal-data cleanup.",
    "離線紀錄無需帳戶。家庭共享與AI分享均可選，且需分別確認。首次家庭共享需確認建立或加入家庭；已加入家庭的帳戶再次登入時會恢復家庭共享。AI分享需在紀錄頁單獨同意，個人模式也可使用；僅登入不會啟用AI或執行新的個人資料清理。",
  ],
  ["可选AI睡眠建议", "Optional AI sleep suggestions", "可選AI睡眠建議"],
  [
    "AI睡眠建议需登录，并在当前宝宝的记录页单独同意。登录、家庭共享或安装更新不会自动启用AI。不启用也可继续记录。",
    "AI sleep suggestions require sign-in and separate consent on the current baby's Records page. Signing in, family sharing or installing an update does not automatically enable AI. You can keep recording without it.",
    "AI睡眠建議需登入，並在目前寶寶的紀錄頁單獨同意。登入、家庭共享或安裝更新不會自動啟用AI。不啟用也可繼續記錄。",
  ],
  [
    "启用后，新增或修改记录会用于更新建议。关闭AI会清除本机建议并停止后续发送，但不会撤回已经发送的数据；已保存的记录不受影响。",
    "New or edited records are used to update suggestions while enabled. Turning off AI clears predictions on this device and stops future sharing, but does not recall data already sent. Your saved records are unaffected.",
    "啟用後，新增或修改紀錄會用於更新建議。關閉AI會清除本機建議並停止後續傳送，但不會撤回已經傳送的資料；已儲存的紀錄不受影響。",
  ],
  [
    "未启用家庭共享或AI分享时，宝宝资料保存在这台设备上，不会自动上传。个人模式下单独启用AI后，仅会分享上文列出的日龄、时间与睡眠和喂奶数据。主题、语言和视图偏好始终由本机保存。",
    "Without family sharing or AI sharing, baby information stays on this device and is not uploaded automatically. Separately enabling AI in personal mode shares only the age, time, sleep and feeding data listed above. Theme, language and view preferences always remain on-device.",
    "未啟用家庭共享或AI分享時，寶寶資料保存在這台裝置上，不會自動上傳。個人模式下單獨啟用AI後，僅會分享上文列出的日齡、時間與睡眠和餵奶資料。主題、語言和檢視偏好始終由本機儲存。",
  ],
  ["登录使用AI", "Sign in to use AI", "登入使用AI"],
  ["恢复AI连接", "Reconnect AI", "恢復AI連線"],
  [
    "AI连接尚未恢复，请检查网络并恢复连接。已保存的记录不受影响。",
    "AI is disconnected. Check your network and reconnect. Your saved records are unaffected.",
    "AI連線尚未恢復，請檢查網路並恢復連線。已儲存的紀錄不受影響。",
  ],
  ["重试保存关闭选择", "Retry saving the off setting", "重試儲存關閉選擇"],
  [
    "登录后可使用可选的AI睡眠建议，本机记录不受影响。",
    "Sign in to use optional AI sleep suggestions. Local recording is unaffected.",
    "登入後可使用可選的AI睡眠建議，本機紀錄不受影響。",
  ],
  [
    "AI睡眠建议暂未开放。已记录的睡眠仍可查看。",
    "AI sleep suggestions are not available yet. Your recorded sleep remains visible.",
    "AI睡眠建議暫未開放。已記錄的睡眠仍可查看。",
  ],
  [
    "请填写有效的出生日期，AI需要准确日龄。",
    "Enter a valid date of birth. AI needs the exact age in days.",
    "請填寫有效的出生日期，AI需要準確日齡。",
  ],
  [
    "记录或设备时间暂时无法用于AI建议，请检查后重试。",
    "The records or device time cannot be used for AI suggestions. Check them and try again.",
    "紀錄或裝置時間暫時無法用於AI建議，請檢查後重試。",
  ],
  ["正在获取AI睡眠时段…", "Getting AI sleep periods…", "正在取得AI睡眠時段…"],
  [
    "暂时无法获取AI建议，请稍后重试。不会用本机估算替代。",
    "AI suggestions are unavailable. Try again later. There is no on-device prediction fallback.",
    "暫時無法取得AI建議，請稍後重試。不會用本機估算替代。",
  ],
  [
    "AI暂时无法根据现有记录提供睡眠时段。继续记录后再试。",
    "AI cannot suggest sleep periods from these records yet. Keep recording and try again.",
    "AI暫時無法根據現有紀錄提供睡眠時段。繼續記錄後再試。",
  ],
  [
    "这次AI建议已过期，请刷新后查看。",
    "These AI suggestions have expired. Refresh to see an updated result.",
    "這次AI建議已過期，請重新整理後查看。",
  ],
  ["启用AI睡眠建议", "Enable AI sleep suggestions", "啟用AI睡眠建議"],
  [
    "启用后，准确日龄、时区、当前时间，以及不含今天的前7个完整本地日期和今天截至现在的睡眠、喂奶时间、类型及奶量，会发送到我们的服务器和{provider}，用于估计从现在到当地午夜的睡眠及开始哄睡的时间段。",
    "When enabled, the exact age in days, time zone, current time, and sleep and feeding times, types and milk amounts for the previous 7 complete local days excluding today, plus today up to now, are sent to our server and {provider} to estimate sleep periods and windows to begin settling from now until local midnight.",
    "啟用後，準確日齡、時區、目前時間，以及不含今天的前7個完整本地日期和今天截至現在的睡眠、餵奶時間、類型及奶量，會傳送到我們的伺服器和{provider}，用於估計從現在到當地午夜的睡眠及開始哄睡的時段。",
  ],
  [
    "不会发送姓名、出生日期、照片或备注。此功能可选；不启用也可继续记录。",
    "Names, dates of birth, photos and notes are not sent. This is optional; you can keep recording without enabling it.",
    "不會傳送姓名、出生日期、照片或備註。此功能可選；不啟用也可繼續記錄。",
  ],
  [
    "启用后，新增或修改记录会用于更新建议。可随时关闭并停止后续发送；关闭不会撤回已经发送的数据。",
    "New or edited records are used to update suggestions while enabled. Turn it off at any time to stop future sharing; this does not recall data already sent.",
    "啟用後，新增或修改紀錄會用於更新建議。可隨時關閉並停止後續傳送；關閉不會撤回已經傳送的資料。",
  ],
  ["启用AI", "Enable AI", "啟用AI"],
  [
    "无法在此设备保存AI设置，请重试。AI尚未启用。",
    "Could not save AI settings on this device. Try again. AI is still off.",
    "無法在此裝置儲存AI設定，請重試。AI尚未啟用。",
  ],
  [
    "AI服务暂时无法完成启用，请稍后重试。已保存的记录不受影响。",
    "The AI service could not finish enabling AI. Try again shortly. Your saved records are unaffected.",
    "AI服務暫時無法完成啟用，請稍後重試。已儲存的紀錄不受影響。",
  ],
  [
    "登录已过期，请重新登录后启用AI。",
    "Your sign-in has expired. Sign in again to enable AI.",
    "登入已過期，請重新登入後啟用AI。",
  ],
  [
    "账户或家庭共享状态已变化，请刷新状态后再启用AI。",
    "Your account or family sharing status has changed. Refresh its status before enabling AI.",
    "帳戶或家庭共享狀態已變更，請重新整理狀態後再啟用AI。",
  ],
  [
    "无法保存AI授权设置，请重试。建议已停止更新。",
    "Could not save the AI consent setting. Try again. Suggestions have stopped updating.",
    "無法儲存AI授權設定，請重試。建議已停止更新。",
  ],
  ["AI生成于{time}", "AI generated at {time}", "AI產生於{time}"],
  ["刷新AI建议", "Refresh AI suggestions", "重新整理AI建議"],
  [
    "AI时间段仅供参考，可能不准确。优先观察困倦和饥饿信号；不要为匹配时间而叫醒、延后喂养或强行保持清醒。",
    "AI times are estimates and may be inaccurate. Follow tired and hunger cues; do not wake your baby, delay feeds or keep them awake to match these times.",
    "AI時段僅供參考，可能不準確。優先觀察困倦和飢餓訊號；不要為配合時間而叫醒、延後餵養或強行保持清醒。",
  ],
  ["关闭AI", "Turn off AI", "關閉AI"],
  [
    "关闭后清除本机建议并停止后续发送，已保存的记录不受影响。",
    "Turning off clears predictions on this device and stops future sharing. Your saved records are unaffected.",
    "關閉後清除本機建議並停止後續傳送，已儲存的紀錄不受影響。",
  ],
  [
    "时间环显示{period}。实线为记录，虚线为AI预计睡眠，点线为建议开始哄睡。完整起止时间列在下方。",
    "The clock shows {period}. Solid lines are records, dashed lines are AI predicted sleep, and dotted lines are suggested settling-start windows. Full start and end times are listed below.",
    "時間環顯示{period}。實線為紀錄，虛線為AI預計睡眠，點線為建議開始哄睡。完整起止時間列在下方。",
  ],
  ["AI建议开始哄睡", "AI suggested settling-start window", "AI建議開始哄睡"],
  ["AI预计睡眠", "AI predicted sleep", "AI預計睡眠"],
  ["已记录睡眠", "Recorded sleep", "已記錄睡眠"],
  ["虚线：AI预计睡眠", "Dashed: AI predicted sleep", "虛線：AI預計睡眠"],
  [
    "点线：AI建议开始哄睡",
    "Dotted: AI suggested settling-start window",
    "點線：AI建議開始哄睡",
  ],
  [
    "哄睡时间段表示可开始安抚的范围，不是哄睡持续时长。",
    "A settling-start window is a range in which to begin soothing, not the duration of soothing.",
    "哄睡時段表示可開始安撫的範圍，不是哄睡持續時長。",
  ],
  [
    "本时段暂无睡眠记录或AI时段。",
    "No recorded sleep or AI periods in this half-day.",
    "本時段暫無睡眠紀錄或AI時段。",
  ],
  ["可开始哄睡：{time}", "Can begin settling: {time}", "可開始哄睡：{time}"],
  [
    "开始哄睡范围结束：{time}",
    "Settling-start window ends: {time}",
    "開始哄睡範圍結束：{time}",
  ],
] as const;

export const aiSleepEnglish: Readonly<Record<string, string>> =
  Object.fromEntries(messages.map(([source, english]) => [source, english]));

export function aiSleepEnglishOverride(
  locale: SupportedLocale,
  template: string,
): string | undefined {
  const message = messages.find(([, english]) => english === template);
  return message ? (locale === "zh-Hant" ? message[2] : message[1]) : undefined;
}
