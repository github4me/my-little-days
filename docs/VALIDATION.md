# 验证记录

## 今天页下拉刷新 · 2026-10-29（内部 TestFlight 0.2.9／90 可更新）

- **11:31:42 墨尔本／00:31:42 UTC**：Apple 处理完成，准确 **0.2.9（90）
  VALID／IN_BETA_TESTING**，原有两个内部组已关联。发布冻结树
  `34c11bec6574ceb9aae96e634b2c97ec224e7b8f` 再次通过完整1,199项；实际构建钩子
  另通过35 Watch＋21 Widget／桥接测试，三个签名目标、实际 Hermes 刷新接线及
  符号均核对通过。没有替换正在审核的89或部署后端；真机手势仍待正常更新验收。
  详细回执见 [TestFlight90](TODAY-REFRESH-TESTFLIGHT-2026-10-29.md)。

- 用户要求「有时候更新很慢，要加一个下拉更新状态功能」。在主 ScrollView
  的「今天」页接入 React Native 原生 RefreshControl，iOS／Android 启用；
  web 保持原滚动结构，其 RefreshControl 不实现刷新手势。短内容也允许纵向下拉。
- 调用既有 `family.refresh()`，复用身份／家庭快照、持久同步队列与 AI 可用状态
  重查；不重读或覆盖本机记录，不添加按钮、提示文案或虚假的成功通知。
  独立下拉进度及同步 ref 防止重复触发，完成／失败均结束动画；自动后台同步
  不自行弹出下拉动画。AI 不增加强制重新生成入口，已同步的新记录仍沿用既有
  自动重新估算流程。
- Expo 原生界面技能用于选用系统刷新控件和现有主题色；测试技能用于待完成、
  重复手势、失败后重试及平台／页面门控的具体回归。
  已核对 [Apple 刷新控件指导](https://developer.apple.com/design/human-interface-guidelines/progress-indicators)
  与安装版本的 React Native ScrollView／RefreshControl 实现。
- `node --test tests/app-navigation.mjs` **13/13**；TypeScript、Prettier、
  `git diff --check` 均通过。完整 `npm run verify` **1,199/1,199**，零失败／
  跳过；清空 API／Entra 公共配置且禁用 dotenv 的全新 web 导出与
  `npm run test:browser` 均退出 0，涵盖现有记录、实时首页、明暗／窄屏、
  中英文设置和家庭页面。本轮测试无生产数据或服务写入。
- 本轮源码相对审核构建89只修改 `App.tsx` 与 `tests/app-navigation.mjs` 的
  刷新实现／测试，另补此验证记录；后续 TestFlight 发布只增加构建号覆盖层，
  营销版本仍为0.2.9。没有后端／依赖变动、Apple 审核替换或 GitHub 发布。
  已连接实体 iPhone，未覆盖
  安装其资料型 App、未使用模拟器；真机下拉手感、VoiceOver、后台返回和实际
  双设备同步仍待新安装包验收，浏览器结果不代表原生手势通过。
- 本地日志／隔离导出：`/tmp/little-days-today-refresh.iUFXPO/`。

| Requirement | Evidence |
| --- | --- |
| 「有时候更新很慢，要加一个下拉更新状态功能」 | `Today pull-to-refresh keeps its spinner active and ignores duplicate gestures until completion`；`native pull-to-refresh belongs only to Today and ignores automatic sync activity` |
| 失败结束与再次尝试 | `Today pull-to-refresh ends its spinner after failure and permits a fresh retry` |
| 保留缓存与既有错误反馈 | `Today pull-to-refresh delegates status and errors without cache reload or fake success` |

## 最新内部 TestFlight · 2026-10-12（0.2.3 / 63 可更新）

- 用户要求 `push to testflight`。本次包含下述奶瓶容量／完整奶量／更大双侧手柄、自动个体化睡眠窗口，以及带真实起止时间的十二小时时间环。正常 `index.ts` → App 入口，私人截图估读预览及 QA 壳均未进入源码快照或安装包。
- 冻结树 `613f1fa742fb0a2171178ee807e0e63de9f18d30`：506 文件，较 62 精确 27 修改／14 新增；独立逐文件核对通过。冻结副本再次 TypeScript＋完整验证 **983/983**，零失败／跳过；本地构建钩子 **35 Watch＋10 Widget／桥接** 通过。源码绑定的睡眠浏览器 **65** 场景、隔离原生 **3** 流程及奶瓶原生验收边界见下文，不冒充真实手机验收。
- EAS24.8.0／Xcode26.5 本地 Store 归档成功，无付费云构建。428 打包文件、三个 0.2.3（63）签名目标、原 Store profiles／权限、生产 Hermes／OTA 关闭、隐私和价格保护、功能标记及归档／IPA／压缩符号 UUID 均通过；独立最终核对 **PASS**。原 Expo Doctor 19/21 的 `splash` schema／SDK 补丁维护项保留，没有临时升级或压掉检查。
- Apple **07:12:05 UTC** 校验零错误；**07:15:49 UTC／18:15 墨尔本** 单次上传成功，delivery `e4fe458b-73cd-4d18-bd50-9cdbf898afff`。**07:19:18 UTC／18:19 墨尔本** 最终读回 **COMPLETE、VALID / IN_BETA_TESTING**，零问题；现有 Team (Expo) 和 Early Birds 内部组自动关联。可在 TestFlight 直接更新到 **0.2.3（63）**，不要卸载资料型 App。
- 公开 **0.2.2（58）READY_FOR_SALE** 不变；没有 App Store／外部 Beta 送审、商店元数据／隐私／定价／地区／测试组变更、GitHub 推送或后台部署。仅删除本操作临时签名和上传密钥副本，原始凭据保留。完整源码／安装包哈希、清理及 Apple 回执见运行手册 63 条目与 `work/testflight-20261012-63/`。
- 实体手机／Watch 及真实宝宝记录未被操作。签名包真实更新、保留数据、完整 Settings／SQLite／家庭集成、滑动手感与真实 VoiceOver 仍需安装后验收；不是临床有效性证明。

## 十二小时时间环及起止标注 · 2026-10-12（已包含于内部 TestFlight 63）

- 按设备当前本地时间自动选择 **00:00–12:00** 或 **12:00–24:00**；中午／午夜不刷新页面也切换，保持卡片展开。夏令时按本地日历边界计算，上午实际经过的时间可能是 11／13 小时，不用固定毫秒数伪造时钟。原有全天统计、预测公式、记录和计时不变。
- 实际睡眠用「开始／结束」，正在睡觉用「至今（进行中）」，预测用「最早／最晚入睡」，不把预测入睡窗口当成预计睡眠时长。跨中午／午夜只截取环上可见部分，文字保留真实日期和起止时间，边界箭头表示延续。时间稀疏时直接标在环旁；密集时编号对应始终可见的文字清单。编号也会碰撞或辅助字号过大时，保留完整原生文字而不压缩字号。18 条文案在全部 12 语言有覆盖。
- `npm run format` 和完整 `npm run verify` 退出 0：**983/983**，零失败／跳过，包含严格 TypeScript；日志 `/tmp/sleep-halfday-verify.log`。`git diff --check` 通过。Impeccable 限定范围布局扫描前后均无命中；保持既有 Theme、T、Card、语义颜色与披露控件，无新视觉体系或图像资产。
- 同一隔离离线 web 导出 `work/sleep-halfday-web-20261012`：新增 `tests/sleep-halfday-browser.mjs` **34/34**，原有 `tests/sleep-guidance-browser.mjs` **31/31**。新增矩阵含 320／390／768、英／简、明暗、大字号文字压力、短睡密集段、直接端点标注、实时跨中午／午夜与数据不变；原有矩阵另外涵盖繁中、年龄／历史回退。首次与唯一截图取景确认均通过；取景修正仅避免固定底栏覆盖证据长图，没有修改产品或弱化断言。证据 `.impeccable/review/sleep-halfday/`；浏览器 CSS 放大不等于原生 Dynamic Type。
- 独立测试质量检查未发现当前源码缺陷。补充窄屏／中等 Dynamic Type 字号定值断言：直径 300、缩放 1.25 对应 SVG 字号 16／实际 15 pt。静态测试配对因缺少可选 `tree-sitter-language-pack` 未运行，未装依赖、未替代手工配对或声称覆盖率。期间没有变异生产代码。
- 主审及独立有界视觉复核结论 **ship（限定组件范围）**，没有剩余实质问题；`.impeccable/review/sleep-halfday/finish-review.md`。已检查本次浏览器、原生手机／iPad 与 AX5 的实际截图和原生成功日志。Impeccable 影响的是拥挤标签回退与清晰的信息顺序；沿用原有设计，不把复核结果等同发布批准或全 App HIG 合规证明。
- 本次源码隔离原生组件 **3/3 流程、零失败**，首轮均退出 0：`testChinesePhoneHalfDayFlow`（手机简中浅色）、`testEnglishIPadHalfDayFlow`（iPad 英文浅色）、`testEnglishAX5HalfDayFlow`（手机英文夜间，实际最大辅助字号）。验证上午／下午、完整原始日期与端点、预测最早／最晚、跨中午延续、正在睡觉无伪造结束时间、44 pt 控件、收起再展开与大字号中心移到环下方。14 组 PNG／原生层次树位于 `work/sleep-halfday-native-20261012/screenshots-*`；日志为 `phone-light.log`、`ipad-light.log`、`phone-dark-ax5.log`。没有产品修复或失败后重试轮次。
- 所有检查使用离线虚构记录和独立包名原生组件壳。已终止 QA App；手机模拟器恢复并读回初始 Light／Large，保持原先 Booted；iPad 恢复 Shutdown。实体 iPhone 的正式版／宝宝数据未动。完整 App／SQLite／家庭原生集成、真实手机更新保留数据、VoiceOver 手势及其它原生语言／尺寸仍未验证；浏览器与组件壳不替代这些验收。
- 冻结源码：Ring `a236d17d9e300867022d7f3719dc22f6554d948c659bac20b8fce288771af77b`，timeline `4ccaabeceddb20942481cb72bbf9615083cc6bbe55a089a9dc6ac07e2f0ed752`。Section 与 predictor 哈希仍分别为 `c89c9f861d95db32e8e8a6848fbc752efeb69f4a1cf03bdf5929580208b97469`／`e8bff0fb93f8238badc3d684b39944264d4a6f8f1c481ce8ab239ccd1e1aa282`，确认未改变预测公式。此次没有构建号调整、TestFlight／Apple 上传、GitHub 推送、后台／隐私采集变化。

| Requirement | Evidence |
| --- | --- |
| “预测的窗口和睡眠时间段要标上起始，结束时间” | `forecast dial keeps true start-window bounds while clipping at noon and hiding other-half windows`；`afternoon dial clips a crossing sleep at noon without relabelling its actual start`；浏览器 `clean-labels`／AM／PM／dense 场景。 |
| “每个十二小时，根据现在时间决定显示哪个” | `dial switches local half-days immediately before at and after noon and midnight`；浏览器 `noon`／`midnight` 无刷新且保持展开。 |
| 正在睡觉不能伪造结束时间 | `dial unions connected recorded and ongoing intervals with a true start and unknown end`；浏览器 PM 的「至今」负向 End 断言。 |
| 不裁切／缩小起止标签 | `accepted dial labels preserve physical text size on narrower screens and moderate Dynamic Type`；`large text and narrow overflowing labels fall back instead of shrinking or clipping`。 |

## 自动个体化睡眠窗口 · 2026-10-12（已包含于内部 TestFlight 63）

- 最新要求取代此前确认开关和固定段序估算：展开睡眠建议后直接显示；使用宝宝档案的准确日龄、完整月龄及余天数，近 5 个完整本地日历日的真实清醒间隔，以及最近一次已结束睡眠的结束时间。原有卡片默认折叠行为不变，不再要求勾选「已核对」。历史记录、7 天统计、家庭／本机数据和正在进行的计时均不被修改。
- 至少 3 天有可用间隔才个体化，近日期权重更高；证据充足时优先相同时段。个体均值与月龄一般参考作轻量结合，月龄调整上限 15 分钟；所有权重、过滤和范围阈值明确为未经临床验证的产品估算规则。年龄一般参考来自 Cleveland Clinic，全天时长规范仍独立来自 AASM，不把记录偏少变成睡眠不足诊断。算法与来源见 [SLEEP-GUIDANCE.md](SLEEP-GUIDANCE.md)。
- 显示上次醒来、已清醒多久、最近喂奶、下一参考窗口、数据足够时的较晚历史范围及今晚入睡参考。正在睡觉只给醒后相对范围，不猜醒来时刻；窗口已过就明确标为已过，不滚动生成下一周期。喂奶和入睡的相关性仅作说明，不套用喂后 30–90 分钟、傍晚一定缩短或部分当天睡眠量的因果调整。困倦／饥饿优先、漏记与早产／个别医嘱提示保持可见。
- 新增 41 条文案，全部 12 语言覆盖占位符和数字。仅年龄／仅历史／综合来源分别说明；独立检查发现的「年龄单独参考却写 80/20 或本机统计」说明矛盾已修正，并有负向界面断言。Impeccable 用于保持现有 Apple-first 字体、语义颜色、时间环、披露控件和大字体重排，不新增视觉体系或图像。
- 最终源码严格类型检查及完整 `npm run verify` **963/963** 通过，零失败／跳过，日志 `/tmp/sleep-personalized-verify-final.log`；其中普通领域／数据单测 **511/511**。最终专项（领域／时间环／翻译／真实 i18n VM）**69/69** 通过。初次完整运行的 6 个失败是测试 VM 未注册新增 locale 模块；增加实际依赖映射后全部恢复，未移除断言。静态配对工具缺少 `tree-sitter-language-pack`，未安装、未改用手工配对或声称覆盖率。
- 正向 15 分钟上限的测试盲点在隔离复制文件中验证：移除正向上限后旧 26 测试仍通过；新增 `positive age blending is capped at fifteen minutes before forming the anchored next window` 后只该测试失败。复制的源码已逐字节恢复，实际生产预测模块从未变异。负向上限、权重、确切输出、跨日／夏令时、重叠、无效／未来／出生前数据、缺失生日、正在睡觉、已过窗口、喂奶关联和夜间证据均有定值或明确拒绝断言。
- 最终离线 App／Records 浏览器 **31/31** 场景通过：320／390／768、英／简／繁、浅色／夜间、大字号，以及记录不足、空记录、正在睡觉、刚开始计时、不同年龄／缺失／未来生日和已过窗口。核对自动展开／再次展开、数据依据、时间锚点、44 pt 操作区、无横向溢出、说明来源可达及虚构记录未变。日志 `/tmp/sleep-personalized-browser-final3.log`，截图 `.impeccable/review/sleep-personalized/`。
- 最终源码隔离原生组件流程 **3/3、零失败**：`testChinesePhoneFlow`（手机简中浅色）、`testEnglishIPadFlow`（iPad 英文浅色）、`testEnglishAX5PhoneFlow`（手机英文夜间、实际最大辅助字号）。验证无确认即显示、准确日龄／月龄、当前状态、窗口／今晚依据、收起再展开、来源可达、正在睡觉只显示醒后范围；大字体中心移到环下方，文字可滚动完整阅读。17 张最终 PNG 及对应原生层次树位于 `work/sleep-personalized-native-20261012/verified-screenshots-*`；证据 `evidence.md`。部分前置运行因 Fabric 无障碍层次、旧 XCTest 运行进程和非交互 View 的滚动定位失败；只修正测试定位并重跑，保留确切时间及状态断言，没有为通过测试修改生产组件。
- 主审和独立 Impeccable 对最终浏览器与原生截图复核结论 **ship（本范围）**，无剩余实质界面问题。保持既有视觉体系和明暗／大字体行为；这不是完整 App、真实手机、VoiceOver 手势或临床有效性的验收。最终源文件哈希与限定范围见 [SLEEP-GUIDANCE.md](SLEEP-GUIDANCE.md)；设计记录 `.impeccable/review/sleep-personalized/finish-review.md`。
- QA App 已终止；手机模拟器恢复并读回原有 Light／Large，保持原先 Booted 状态；本次 iPad 恢复 Shutdown。没有卸载资料型 App、抹除模拟器或删除既有证据。
- 所有测试使用离线虚构记录。实体 iPhone 正式版／数据未动；本次没有上传 TestFlight、改变构建号、提交 App Store／GitHub、调用家庭服务或改变后台／隐私采集。先前奶瓶容量改动保持原样。隔离组件壳使用独立包名，不加载正式 App／SQLite／家庭服务；不能代替真实手机更新与 VoiceOver／完整 App 原生集成验收。

| Requirement | Evidence |
| --- | --- |
| “这确认很多余，永远直接显示” | `automatic guidance anchors the next window to the last actual wake with no confirmation`；浏览器直接展开／再次展开无确认开关。 |
| “计算准确月龄” | `exact calendar age includes days months and residual days across DST leap and month-end anniversaries`。 |
| “越近的天数权重越高” | `personal windows weight the last five completed days toward recent records and exclude today`。 |
| “最近一次喂奶时间” | `feeding context is descriptive and never causally changes the personalized wake range`。 |
| “如果错过这个窗口，下一个备选窗口是什么” | `window status includes both boundaries and never rolls missed times forward`；`later alternatives use an observed upper tail anchored to the same wake and do not invent another sleep cycle`。 |
| “预计今晚主睡眠开始时间” | `bedtime needs at least three consistent substantial evening sleeps and preserves tonight's actual range`。 |

## 奶量完整显示、奶瓶容量与双侧手柄 · 2026-10-12（已包含于内部 TestFlight 63）

- 默认奶瓶容量为 **250 mL**；「我的 → 奶瓶容量」新增默认折叠的本机设置，可保存 1–2000 mL 的整数容量。普通瓶喂和结束喂养的选择器共用该设置；读取失败可重试，写入成功后才更新已保存值。设置独立于账号／家庭，不上传后台，不修改历史记录；家庭激活清理的原有偏好白名单仅增加此键。
- 选择器每次打开固定上限为 `max(设置容量, 原草稿中的有效奶量)`。新输入不能自动撑大刻度；滑动、±5 mL、手动输入与无障碍范围一致。超过容量的已有奶量／小数仍可原样确认，不被截小；领域记录的 0–2000 mL 校验不变。新建喂养时，已读取的小容量只缩小自动的 120 mL 初始值，不改已有或手动输入的草稿。读取尚未完成时仍允许普通表单输入，但不开启奶瓶选择器；此时已建立的表单草稿仍原样保留。
- 非编辑状态用自适应完整读数覆盖原生数字输入框；覆盖层不接收触摸也不产生重复无障碍焦点。点击仍进入原生数字键盘。最大辅助字号检查发现键盘编辑 `123.5` 时首位仍会横向滚出；已按输入框实际宽度、完整字符数和光标留白限制编辑字号放大，保留 Dynamic Type。拖动时先收起键盘、还原完整读数。
- 两侧圆形手柄由 44 增至 **60** 个 SVG 单位；实际触摸区由 80 × 240 增至 **88 × 260**。336 pt 图宽时圆圈为 60 pt，320 pt 浏览器窄屏实测约 50 pt，触摸区至少 73 × 216 pt。沿用既有 Apple 风格、语义颜色、取消／确认语义、直接输入及单一可调节无障碍值。没有扩展修改 Watch 控件。
- Impeccable harden／polish 用于限定范围的字号、触控和双外观检查；参考 [Apple UI Design Tips](https://developer.apple.com/design/tips/) 的触控尺寸／完整可读内容原则。测试技能的静态配对工具缺少 `tree-sitter-language-pack`，没有安装依赖或据此声称覆盖率。独立复核补上两种调用表单的读取失败／重试／解锁测试、覆盖层触摸／AX 隐藏断言和小容量自动初始值回归。
- 最终 TypeScript 和完整 `npm run verify` **946/946**，零失败／跳过；其中原生组件边界夹具 **37/37**。全局格式化、最终差异空白检查通过。最终离线 web 导出后的专项 **15 组**（12 组中英／明暗／320、390、768 布局，另含真实浏览器双侧触摸／多指、超过容量小数保护、设置保存重启及两种调用表单）通过，无外部请求；同一导出的完整 `npm run test:browser` 通过。新设置全部 12 语言解析与动态上限插值通过。
- 浏览器夹具曾因 49.999996 px 的 SVG 浮点测量、使用中文数字范围去定位英文错误、以及对确认按钮外层 View 而非真正 Button 断言禁用而失败；分别改为 0.01 px 几何容差、匹配实际英文提示、定位真实按钮，保留范围拒绝／禁止确认断言。最终干净重跑通过；日志 `work/milk-capacity-review-20261012/browser-confirm.log`、`verify-final.log` 和 `main-browser-final.log`。
- 隔离原生组件 QA 第一批 **3/3**（iPhone 简中浅色、iPad 英文浅色、iPhone 英文夜间最大辅助字号）行为测试通过，人工看图发现上文键盘首位截断后修正。在最终源码上，唯一一轮确认复测 **2/2**：中文普通字号 120／125／250、双侧拖动、自定义 180 及原有 300.5 保护；英文 Night／AX5 的完整 `123.5`、原值回填和键盘上方可操作确认。最终大字号截图、设置截图及正常字号矩阵经主审和独立复核，无本范围阻塞项。iPad 证据来自输入字号修正前一批，不冒充最终字节的完整 iPad 复测。
- 原生使用独立包名的兼容模拟器壳＋本次组件 JS、纯内存虚构数据，未加载完整 App／账号／同步／记录数据库。最终选择器 SHA-256 前缀 `44cca798`；证据 `work/milk-capacity-native-20261012/evidence.md`。恢复原模拟器外观／字号／开关状态，实体 iPhone 正式版与资料未动。完整原生设置／SQLite 集成、实体更新与资料保留、实际 VoiceOver、双指硬件操作及滑动手感仍待验收；不把模拟器／浏览器证据说成真实手机验收。
- **未发布**：没有更改构建号、上传 TestFlight、提交 App Store 或推送 GitHub；已有内部 TestFlight 0.2.3（62）与公开 0.2.2（58）不受本任务影响。没有新后端／数据库／依赖／权限／Apple 手动操作，因此未新增运行手册部署步骤。

| Requirement | Evidence |
| --- | --- |
| 数字奶量会显示不全 | `milk amount readout preserves every digit after repeated slider updates and editing`；`milk input keeps Dynamic Type within the measured space for every editing digit`。 |
| 默认最大奶量为250；设置奶瓶容量的选项 | `bottle capacity defaults to 250 and accepts only integer capacities from 1 through 2000`；`new feed default respects smaller bottle capacity without changing existing drafts or other entry kinds`；`bottle capacity changes only after durable save and rejects concurrent writes`。 |
| 滑动的圆圈大一点 | `milk slider circles and touch regions are enlarged on both sides`；`either milk rail updates one amount and both thumbs with upward and downward drag`。 |

## 睡眠参考时间取消年龄限制 · 2026-10-12（0.2.3 / 62 内部 TestFlight 可用）

- 用户确认“不管年龄”：历史参考窗口不再受月龄或是否填写生日限制；确认入口始终可见。月龄通用范围单独保留，缺少生日的档案入口只放在月龄参考内，不再作为时间估算的前置条件。
- 仍使用日历同一份睡眠记录；记录质量／适用条件确认、至少五个历史日、进行中睡眠、时间已过、作息分散和当天不匹配等保护保持不变。没有新增临床预测或固定作息目标。
- 完整 `npm run verify` **917/917**、专项领域测试 **28/28**；格式及差异空白检查通过。离线导出后浏览器 **29/29** 场景通过，涵盖英／简／繁、浅／深色、320／390／768、字号压力及三个月／较大年龄／无生日／未来生日等，合成记录未改变。独立有界源码和断言审查无阻塞项；完整测试名及初次夹具修正记录见 [SLEEP-GUIDANCE.md](SLEEP-GUIDANCE.md)。
- 当前源码、三个月合成样例的隔离原生流程 **3/3、零失败**：iPhone 简中浅色、iPad 英语浅色、iPhone 英语夜间最大无障碍字号。均验证核对后显示时间窗、单独保留不足四个月提示及关闭后清除估算；独立 Impeccable 界面复核 `ship`，无实质修改项。继承现有视觉体系，仅把生日恢复入口归入月龄参考。证据 `work/sleep-age-native-20261012/evidence.md`；实体手机／资料未动，完整原生 App／家庭同步／真实 VoiceOver／其他组合仍未验收，不声称临床有效。
- 用户随后授权 `testflight push`，本地冻结并构建 **0.2.3（62）**。冻结源码再次完整验证 **917/917**，实际构建钩子 **35 Watch + 10 Widget／桥接** 通过；492 冻结文件／414 打包文件、三个目标签名及归档／导出／dSYM UUID 均匹配。独立复核确认实际 Hermes 中没有旧年龄限制，生产配置、隐私链接、价格保护及已有奶量／Watch 功能保留。原有 Expo Doctor **19/21** 维护项仍记录，没有隐藏或临时升级依赖。
- Apple **05:38:52 UTC** 校验无错误，**05:43:28 UTC／16:43 墨尔本** 单次上传成功。delivery UUID `dbdc0e45-02ac-4a5c-ac90-1c932a683716`；工作区构建号基线升至 62。仅删除本次临时签名／上传密钥副本，原始凭据保留；未使用 EAS 云构建、未改测试组／商店元数据／隐私／价格／地区、未送审公开 App Store 或外部 Beta、未推送 GitHub 或部署后台。
- **最终读回 05:46:33 UTC／16:46 墨尔本**：delivery **COMPLETE**、零问题，准确 **0.2.3（62）VALID / IN_BETA_TESTING**；现有 **Team (Expo)** 和 **Early Birds** 内部组均已自动关联。可通过 TestFlight 直接更新，不必卸载；公开 **0.2.2（58）READY_FOR_SALE** 和选定 build 保持不变。回执 `work/testflight-20261012-62/apple-status-1791783993257.json`；完整哈希及发布证据见运行手册对应 62 条目。签名包的实体更新、资料保留和完整原生／跨设备验收仍待完成。

## 睡眠建议与时间环 · 2026-10-12（0.2.3 / 61 内部 TestFlight 可用）

- 记录页新增默认折叠的睡眠建议卡片：当天已记录睡眠实线环、预计入睡窗口虚线、下一窗口、今日摘要；月龄／趋势、精确时间、依据来源分别折叠。保留可见适用条件和安全限制，没有新增后台／数据采集／AI／提醒或原生依赖。
- 工作区完整 `npm run verify`、类型检查、格式化通过；27 项原有睡眠建议测试及 13 项新时间环测试通过。最终字号修正后的浏览器 **25** 场景通过；现有主浏览器回归通过，邻接作息规律 **12** 配置在未改断言的重跑中通过（第一次出现 8 秒点击超时）。另外 **35 Watch + 10 Widget／桥接 Swift** 通过。
- 时间环按实际日历日长度定位，重叠去重；未记录不是零睡眠，进行中明确标识。估算须确认适用条件；进行中、记录不足、节奏分散／不同、时间已过时不显示。大字号刻度同步放大并为圆环让出空间，中央文字移到下方。
- 冻结源码再次完整验证 **916/916**、零失败。最终隔离原生 QA **5 个流程／0 失败**：手机浅色英／简／繁、iPad 浅色英语、手机夜间英语最大无障碍字号。当前源码的 36 张最终截图与原生层次树保留；确认行分别为 364 × 48／694 × 48／364 × 195 pt。模拟器状态已恢复，真实手机及资料未动。
- 独立 Impeccable 复核结论 **`ship`**，无实质修复项；保留现有设计体系，没有新增全局设计文件或图片资产。签名发布结果另行记录；不将浏览器、隔离 QA 壳或旧版本设备证据称为本签名 IPA 的真实手机验收。真实 VoiceOver、完整原生 App／家庭集成、实体更新与资料保留仍待验收。详情见 [SLEEP-GUIDANCE.md](SLEEP-GUIDANCE.md) 与运行手册。
- 本地正式归档成功，实际构建钩子另跑 **35 Watch + 10 Widget／桥接** 全部通过。492 冻结文件、414 打包文件核对通过，三个目标准确为 **0.2.3（61）**；原 Store profiles、签名、12 语言、生产 API／Entra、OTA 关闭、隐私链接及价格保护保持一致。实际包内新睡眠功能、原双侧奶量和 Watch 操作均存在，归档／IPA／dSYM UUID 全部匹配。独立安装包核对通过；仅清理本次三份临时 p12，原始凭据未改动。
- Apple **04:53:55 UTC** 校验无错误，**04:56:15 UTC／15:56 墨尔本** 单次上传成功；delivery UUID `430a9bf0-d347-4f1d-8cbe-c0d803761f83`。上传的是经核对的 17,270,264-byte IPA，工作区构建号基线已升至 61。Apple 处理和内部测试可用状态另记，不能仅凭上传成功声称可更新。没有 App Store 送审／公开发布、元数据／隐私／地区／测试组更改、GitHub 推送或后台部署。
- **最终读回 04:59:51 UTC／15:59 墨尔本**：同一 delivery 为 **COMPLETE**、零错误／警告／提示；准确 **0.2.3（61）VALID / IN_BETA_TESTING**。现有 **Team (Expo)** 和 **Early Birds** 内部组均已自动关联，可直接通过 TestFlight 更新，不必卸载。外部仍为 READY_FOR_BETA_SUBMISSION，未送外部审核；公开 **0.2.2（58）READY_FOR_SALE** 和原选定 build 不变。回执 `work/testflight-20261012-61/apple-status-1791781191887.json`，完整哈希／签名／清理证据见运行手册。实体更新、资料保留与实际 VoiceOver／跨设备体验仍需验收。

## 双侧奶量与 Watch 喂奶操作 · 2026-10-11（0.2.3 / 60 内部 TestFlight 可用）

- 用户要求上传 TestFlight；包含下述双侧奶量滑动和 Watch 直接结束保存／独立调整奶量／放弃记录。正常结束无额外确认，放弃保留原生破坏性确认；没有服务端、数据库或依赖升级。
- 冻结树 `f7c3fe58d0bb7010b044663d4d46da5428281640` 共 482 文件，相对 59 是 34 修改、4 新增、0 删除；独立逐文件清单、压缩包与 Git blob 校验一致。工作区和冻结副本各自完整 TypeScript／`npm run verify` **875/875**，零失败、零跳过；实际构建钩子 **35 Watch + 10 Widget／桥接 Swift** 全部通过。
- Xcode 26.5／EAS 24.8.0 全程本地正式归档成功。三个目标准确为 **0.2.3（60）**，原 Store profiles、严格深签名、App Group、12 语言、正式推送及所有归档／导出／dSYM UUID 一致。404 打包源码与冻结输入匹配；实际 Hermes 生产 API／Entra、coffee=true、demo=false、OTA=false、隐私链接及价格保护均通过。双侧控件、Watch 直接保存／放弃的源码和实际二进制标记、12 奶量提示语言和 120 个 Watch 关键翻译值均匹配。
- 原有 Expo Doctor **19/21** 维护项（`splash` schema、SDK 补丁版本）仍记录，没有隐藏检查或发布时临时升级依赖。仅清理本操作三份临时 p12；临时 keychain／profiles 由 EAS 删除，原有凭据保持不变。源码、IPA、符号及脱敏记录保留在忽略的 `artifacts/` 和 `work/testflight-20261011-60/`。
- **Apple 07:22:29 UTC 校验无错误；07:25:02 UTC 单次上传成功**。delivery UUID `0496786c-f911-44b4-afa8-cd1667371243`；07:25:22 UTC 为 **PROCESSING**，无错误／警告，尚未宣称测试组可更新。工作区 build 基线已升至 60。公开 **0.2.2（58）READY_FOR_SALE** 不变，未改元数据／隐私／价格／地区／测试组、未送审 App Store 或外部 Beta、未提交 GitHub、未用 EAS 云构建。
- **最终读回 07:28:39 UTC／18:28 墨尔本**：同一 delivery 为 **COMPLETE** 且无任何问题，准确 **0.2.3（60）VALID / IN_BETA_TESTING**，现有 **Team (Expo)** 和 **Early Birds** 内部组已自动关联，可从 TestFlight 更新。外部仍为 READY_FOR_BETA_SUBMISSION，没有发起外部审核；公开 0.2.2（58）保持不变。最终回执 `work/testflight-20261011-60/apple-status-1791703719812.json`，完整哈希、验证及清理证据见运行手册。
- **原生验收边界**：此前隔离模拟器的双侧滑动和 Watch 中英文操作证据保留在下方，不等于本签名 IPA 已在实体设备验收。未覆盖真实 WatchConnectivity／家庭同步确认、实际 Crown／VoiceOver、多指触控与资料保留的 TestFlight 更新；没有覆盖安装或清空用户手机／手表。

## Watch 喂奶直接保存与放弃记录 · 2026-10-11（源码变更，未发布）

- Watch 进行中喂奶新增「结束并保存」，按点击时刻和首页显示的奶量直接保存，不再先进入奶量确认页；亲喂仍不填写奶量。瓶喂保留独立的「调整奶量」入口及 Crown／±5 mL／无障碍调整。
- 单独的「放弃记录」使用原生破坏性确认；取消不改计时。确认捕获原计时和工作区，不能因手机更新、账号／家庭切换、重复点击而删除另一条记录。本地保存失败保留计时和草稿；提示明确区分手表已保存与手机／家庭已同步。
- 手机个人记录在 SQLite 排他事务内核验完整记录的 SHA-256，Watch 仅收到摘要和去除备注的记录；家庭沿用原作者／管理员权限、精确版本、持久删除意图及同步回执。允许结束其他成员计时不等于允许删除。未确认的开始命令保持原字节及操作 ID，不通过移除开始操作或保存零奶量完成记录来伪装取消。旧手机未声明能力时不显示放弃操作。
- 复核补齐 Watch 删除写入与开始回执重叠的成功／回滚保护，以及已拒绝的本机开始依赖缺失时不应永久重试的问题。最终 `npm run format`、TypeScript 与完整 `npm run verify` **875/875** 通过，无失败／跳过；其中包含 182 项控制器测试与新增元数据／界面接线断言。另跑 35 项 Watch Swift、10 项 Widget／桥接 Swift、36 项手机命令／存储／家庭放弃专项测试，全部通过。日志：`work/watch-feed-cancel-20261011/verify.log`。
- SwiftUI 技能及 Apple 指导用于原生按钮、44 pt 点击范围、文字自然换行和仅针对不可撤销删除的确认。12 种 Watch 本地化键齐全且资源校验通过。测试技能静态配对工具缺少 `tree-sitter-language-pack`，未安装依赖；按实际命令、存储及界面边界进行行为测试与有界复核。
- 最终 Watch 源码在 Xcode 26.5、watchOS／watchsimulator SDK 26.5 下编译通过，部署目标为 watchOS 9.4。隔离、未配对的 40mm Watch 模拟器使用独立 QA 标识及虚构个人记录：英文 `testHomeDirectFinishSavesWithoutAmountConfirmation`、中文 `testDiscardConfirmationCancelPreservesTimerThenConfirmedDiscardHidesIt` 各 **1/1** 通过。英文实际点击一次完成 145 mL 保存且没有奶量确认页；中文实际点击取消保留计时，重新确认放弃后计时消失。此处不是物理手表或跨设备同步验收。
- 原生测试首次夹具漏填 Swift Codable 必需的 `note`，后续测试定位遇到小屏懒加载列表、watchOS 原生确认使用 Table 而非 Alert、底层及确认按钮同名等问题；依据实际 AX 树修正夹具／有界短拖动／Table 范围定位，未移除功能断言或放宽权限检查，保留失败与最终通过日志。证据目录：`work/watch-feed-cancel-20261011/native/`。
- 人工查看原生截图后，去除保存按钮内时长的次要灰色，让它继承按钮标签颜色以提高对比度。英文行为测试在这项单行颜色修正之前通过；中文行为测试、最终 watchOS／模拟器编译及新截图在修正之后完成。仅这一行原生样式发生变化，后续插件／接线 **8/8** 及补充颜色断言的接线 **2/2** 再次通过。没有将旧截图冒充最终字节的完整真机验证。
- 原生磁盘读回断言通过：结束仅产生一条 `finish-feed`（145 mL，点击时刻）；取消确认不产生任何命令且保留奶量草稿；确认放弃仅产生一条 `discard-feed`（无奶量／结束时间，保留精确目标和版本）。均未收到手机确认，界面准确提示等待同步。最终中英文、确认框、取消后计时、放弃后提示及对比度截图已查看；只关闭本操作新建的 Watch 模拟器，未擦除。完整哈希／回执／限制见 `work/watch-feed-cancel-20261011/native/evidence.md`。
- **未发布**：未更改版本号、未提交 GitHub、未归档／上传 TestFlight 或送审 Apple；没有修改服务端／数据库。未覆盖数据承载中的实体 iPhone 安装，没有连接到实体 Watch。真实双设备离线传输、Crown 手感、VoiceOver、真实 Watch 磁盘写入失败及完整字号／型号验收仍待完成；测试适配器不等于这些真机验收。

| Requirement | Evidence |
| --- | --- |
| watch上喂奶计时增加取消记录功能 | `testDiscardConfirmationCancelPreservesTimerThenConfirmedDiscardHidesIt`；`Watch feed discard one-shot disk failure cannot leak into an overlapping start receipt`。 |
| 不用确认即保存 | `testHomeDirectFinishSavesWithoutAmountConfirmation`；`testDirectFinishUsesSelectedDraftAndTapTimestampWithBottleBoundsAndBreastWithoutAmount`。 |

## 双侧奶量滑动 · 2026-10-11（源码变更，未发布）

- 按用户要求将 Impeccable 从 4.4.0 更新到 **4.5.2**（engine 0.1.14），更新现有用户级提供方目录，没有额外安装项目钩子。设计指导用于限定范围的交互与无障碍检查；保留项目既有 Apple 风格、取消／确认及数字输入，不重新设计其他页面。
- 奶瓶左右两侧均可上下滑动，两个手柄、液面和数字共用同一份奶量；不是两个独立数值或范围选择。保留直接输入、±5 mL、0–2000 mL 边界和小数。首指持续拥有拖动，第二指不能接管或提前结束；取消及响应中断释放拖动状态，确认仍只回填父表单草稿。两侧触摸区位于瓶外，原生正常宽度为 80 × 240 pt，窄屏仍不少于 44 pt。
- 左右仅保留一个可调节无障碍控件，避免重复焦点；12 种语言提示更新为「左右两侧均可上下滑动」。浏览器回归发现 RN Web 没有将原生 `accessibilityValue` 映射为 ARIA，已在 web 分支补齐当前值、范围、文字、方向和禁用状态，没有放宽断言。
- TypeScript 与完整 `npm run verify` **858/858** 通过（无跳过）；其中真实组件边界夹具 **30/30**，包含新增双侧同步、多指归属、终止／取消、单一无障碍值和响应尺寸测试。语言／纯函数专项另跑 **28/28** 通过。ARIA 增量之后 TypeScript 再次通过，完整验证中的组件套件也在该增量之后执行。
- 最终隔离 web 导出清空家庭 API／Entra 配置、关闭演示模式。针对性浏览器 **12 组**中英文明暗及 320／390／768 布局通过，另含真实双侧鼠标／触摸、多指、键盘、ARIA、小数和两种表单的取消／确认／最终保存；没有外部请求。双指夹具最初将首指而非第二指发送为释放点，通过独立浏览器事件探针定位，修正后额外断言实际 DOM 的 active/changed identifiers，再干净重跑通过。最终同一导出的完整 `npm run test:browser` 通过。
- 两项原生 XCTest 均退出 0、无失败：`ScreenshotCapture.testNativeDualSideGestureDecimalAndDraftOnly` 验证左侧上滑 120→185 mL、右侧下滑回到 120、小数、±5、键盘上方确认、仅回填草稿及取消；`ScreenshotCapture.testNativeDualSideAppearanceAndLargeText` 验证深色／无障碍 XXXL、滚动和键盘开启时可操作。已查看原生及浏览器截图；正常字号没有发现控件裁切或手柄／液面错位，XXXL 允许滚动而不压缩字号。
- 原生检查使用兼容的 **58 模拟器壳 + 当前 JS**、虚构个人资料和断开的家庭配置，不是新签名 IPA 或真机验收。原生导出后仅补入 web 分支 ARIA，未改变原生逻辑／样式。记录状态 SHA-256 前后相同；外观、语言、字号恢复，并只关闭该操作拥有的模拟器。实体 iPhone 的现有安装及资料未动。证据：`work/milk-selector-dual-native-20261011/evidence.md`；最终浏览器／完整验证日志：`work/milk-selector-dual-20261011/`。
- **未发布**：未更新版本号、未归档或上传 Apple、未提交 GitHub。上一任务已确认的内部 TestFlight **0.2.3（59）** 与公开 **0.2.2（58）**没有在本任务改动。仍需实体手机手感、实际 VoiceOver、多指硬件操作与原生结束喂养弹窗验收；浏览器／模拟器检查不代替这些验收。

| Requirement | Evidence |
| --- | --- |
| 更新impeccable | `npx --yes impeccable update` 退出 0，4.5.2；未安装新项目钩子。 |
| 左右均可滑动选择奶量 | `either milk rail updates one amount and both thumbs with upward and downward drag`；`ScreenshotCapture.testNativeDualSideGestureDecimalAndDraftOnly`。 |
| implement | `milk rails retain the first finger until it ends and ignore a second finger release`；`milk rail termination restores scrolling and cancel rejects stale drag and step callbacks`；完整 858/858、浏览器回归及两项原生检查通过。 |

## 左侧拖动奶瓶奶量选择器 · 2026-10-11（0.2.3 / 59 内部 TestFlight 可用）

- 新建／编辑瓶喂，以及结束喂养的实际奶量选择，复用当前弹窗中的单一选择页面。左侧手柄上下拖动，右侧刻度不被手指遮挡；保留直接数字输入和 ±5 mL。确认只修改原表单草稿，取消／返回不保存，最终仍须使用原有保存动作。
- 不把效果图 300 mL 当作领域上限；保持 0–2000 mL、原有小数与非 5 倍数值。刻度按较大值扩展，拖动按相对位移增减，避免 137 mL 首次上滑反而向下取整。全部 12 种应用语言补齐提示，沿用自适应／增强对比度配色。
- Apple slider/sheet/accessibility 指导用于保留单一弹窗、明确取消、数字与步进替代操作以及可调节的无障碍值。测试技能的静态配对工具因缺少 `tree-sitter-language-pack` 停止，未安装额外依赖；行为测试继续执行。
- 已通过针对性逻辑测试 6 项、原生边界夹具 25 项、语言测试 22 项及一次完整 `npm run verify`。后续边界／界面增量将在冻结源码中重新验证。浏览器、原生测试环境、签名构建和 Apple 接收状态会分别补记，不将这些阶段混同。
- 最终网页导出显式清空家庭 API／Entra 配置并关闭演示模式，针对性浏览器测试通过 12 组中英文明暗及 320／390／768 宽度场景，覆盖实际触摸／鼠标拖动、键盘、边界、小数、取消、确认与两种表单的最终保存；同一导出的完整 `npm run test:browser` 通过。此前一次完整回归使用了已配置家庭服务的导出，因其与「未配置账户」测试前提不符失败；改为正确的隔离导出后通过，未删除或放宽断言。
- 最终原生浅色 `ScreenshotCapture.testNativeGestureDecimalAndDraftOnly` 通过：真实上下拖动、±5、小数输入、键盘开启时确认可见、仅更新父表单草稿与取消保持原值。原生检查发现并修复 Yoga 中 `maxWidth` 与 `aspectRatio` 组合造成的绘图／手势高度不一致；改用实际宽度计算高度。复测的手势区域宽 102、高 259.33 pt，与 300 × 360 图形一致，确认按钮在键盘上方且高 48 pt。原生测试使用兼容的 58 壳与本次 JS，不等于最终 59 IPA 验收。
- 最终原生深色／无障碍 XXXL 的 `ScreenshotCapture.testNativeAppearanceAndLargeText` 也通过；允许内容滚动而不压缩字号，确认高 89 pt，取消为 143 × 65 pt，键盘开启时确认仍可操作。逐张查看最终明暗及键盘截图，没有该范围内的按钮裁切。两轮测试后 SQLite 状态 SHA-256 与测试前一致，未保存测试记录；原有外观／语言／字号已恢复。VoiceOver 实际读屏和真实手机触感尚未验收。
- 实体 iPhone 可连接，但保留其现有正式／TestFlight 安装，不用开发签名覆盖或重置其资料。隔离 iOS 测试环境只使用虚构个人数据；真实手机最终手感、VoiceOver 与最终 TestFlight 安装仍需验收。
- 本地正式归档使用第二次冻结树 `d0b73dfa56b6637451486b3d6b925cc0f66e9c2c`（478 文件），冻结源码的 TypeScript 与完整 **853/853** 测试通过；归档钩子另跑 **28 Watch + 10 Widget／桥接** Swift 测试，全部通过。Xcode 归档／IPA 导出成功；三目标准确为 **0.2.3（59）**，实际 Hermes 包含新选择器及已核对的生产配置，OTA／演示模式关闭，咖啡功能和原有价格保护保留。所有归档／导出二进制与 dSYM UUID 匹配，原始描述文件未更换；操作自有临时签名副本已清理。此条仅确认本地安装包，Apple 结果另记。
- **Apple 最终状态，06:01:36 UTC／17:01 墨尔本**：安装包验证、上传均无错误；准确 delivery/build ID `12a15df4-31f2-4875-80c8-58d51e033e25` 为 **COMPLETE**，**0.2.3（59）VALID / IN_BETA_TESTING**，现有内部组 **Team (Expo)** 与 **Early Birds** 已自动关联。上传只发生一次；未提交外部 Beta 审核或 App Store 审核，公开 **0.2.2（58）READY_FOR_SALE** 保持不变。工作区 iOS build 基线已更新为 59；手机可通过 TestFlight 更新，不需卸载。签名 59 的实际手机安装、触感和 VoiceOver 仍待用户验收。回执、哈希及完整操作记录见运行手册。

| Requirement | Evidence |
| --- | --- |
| 放左边拖动 | `left bottle drag increases upward, decreases downward and snaps to 5mL`; `dragging an existing non-step milk amount never reverses direction to round it` |
| implement并发布到testflight我测试 | 853/853 冻结测试、38/38 原生模型测试与两项原生 UI 检查通过；Apple 0.2.3（59）VALID / IN_BETA_TESTING，现有内部组可用；真实手机安装待用户验收。 |

## App Store 更新提交验证 · 2026-10-08（0.2.2 / build 58）

- 用户授权修改截图、隐私/支持文档和审核说明，并提交最新版审核发布。实时发现 0.2.1（55）已为 Ready for Distribution，因此以 **0.2.2（58）** 准备更新；没有操作旧版发布。新版设置为审核通过后自动发布。
- 冻结树 `6811b780d283cb9b0a9ea1513d65546cd5b6743d` 与 57 的功能代码、资源和依赖逐字节相同，仅三处版本元数据文件更新。冻结源码严格 TypeScript、**845/845** 测试，以及 **28 Watch + 10 Widget** 原生模型测试通过。
- 正式 IPA 三目标 0.2.2（58）、Store 签名、原有描述文件、实际 Hermes 正式配置、中文名称/资源、新界面标记、隐私链接与 dSYM UUID 核对通过。OTA 关闭，演示模式关闭，咖啡功能开启；未升级依赖或更改 API/数据库。
- 手机当前不可用，使用两台新建且隔离的模拟器拍摄真实原生截图；134 条虚构个人记录、无真实姓名/家庭资料。iPad 和 iPhone 最终捕获测试各 **1/1** 通过，包含概览标题与切换按钮同行的原生位置断言。首次 iPhone 捕获有辅助功能树更新时序问题，增加有界等待并干净重跑通过，未改产品源码或删断言。截图逐张查看并校验原始像素尺寸及哈希；5 张 iPhone + 6 张 iPad 已在 Apple 处理完成，保留 1 张准确的 Watch 图。仅替换新草稿旧截图，公开旧版的 16 张图未动。证据在 `work/app-store-submit57-20261008/capture-evidence.json`（文件夹保留旧编号，内容为 58）。
- 公开隐私标签 11 类数据/用途/关联状态及无跟踪类别核对一致，无需重新发布。公开隐私/支持 HTML 与经审阅的生成文件逐字节一致；新版草稿和公开版本的隐私链接都正确。审核说明已保存为 0.2.2（58），不含私人审核联系方式。
- **Apple 最终接受检查，11:29 UTC**：安装包验证和上传均成功，无错误；准确回执 COMPLETE，58 为 VALID / APP_STORE_ELIGIBLE，现有内部 TestFlight 组为 IN_BETA_TESTING。0.2.2 已选中准确的 58，在 11:28:58 UTC 正式提交；11:29:03 UTC 新版及提交单均为 **WAITING_FOR_REVIEW**，发布方式 **AFTER_APPROVAL**。提交不是审核通过或已上架；0.2.1（55）仍在线。完整版本、哈希、回执与送审读回见 [运行手册](AZURE-MANUAL-SETUP-RUNBOOK.md)。
- **未覆盖**：本次实体 iPhone/Watch 安装、完整明暗/中文/大字/VoiceOver、真实双设备家庭及购买流程没有重新验证。截图测试不是这些原生接受测试，也不是全应用 HIG 认证。继承的 Expo Doctor 19/21 提示保持记录，没有为发布绕过检查。

## 喂养放弃、中文标题与记录显示层级 · 2026-10-08（build 57 已上传，Apple 处理中）

- 结束喂养弹窗保留「确认并保存」和「取消，继续喂养」，新增单独的「放弃记录」。iOS/Android 使用系统破坏性确认，网页使用确认框；取消不改记录，确认后仅删除仍与弹窗快照相同的进行中喂养。保存失败保留弹窗和记录，重复点击、过期确认、页面卸载与账号/家庭切换不能误删其他记录。
- 家庭放弃沿用本机持久队列：已有记录使用捕获的版本删除；未确认的开始操作保留原始字节和操作 ID，仅附加独立持久删除意图，待原操作回执及精确匹配的权威快照后才生成版本化删除。成员只能删除自己的记录，管理员按既有权限；可结束其他成员计时器不等于可删除。服务端/API/数据库契约未改。
- 独立复核发现「放弃的本机写入失败，同时开始操作回包」可继承未落盘删除意图的竞态。新增回归先复现失败，再用仅在放弃写入期间生效的持久屏障修正；回包转换在写入提交或回滚后重新读取状态。失败/成功两种重叠均有直接控制器测试；后续只读复核未发现剩余具体竞态。
- 简体、繁体个性化首页标题改为「某某的每天」；无名称分别为「今天的成长小记／今天的成長小記」。用户输入的名称不被品牌替换，英文及其他语言保持原样。
- 日历与柱状图成为「概览」内部的两种显示方式，作息规律、今天及每日记录不随模式切换消失。切换控件为概览标题行中的独立同级控件，展开时显示、收起时隐藏；窄屏或大字号可换行左对齐。保留日历日期/周/筛选和图表范围；隐藏内容时关闭其日期选择器及详情浮层，保留正常 iOS 详情到编辑/删除的退出交接。
- 「记录默认视图」按概览、作息规律、每日图表分组：日历/柱状图单选仅属于概览；三项展开偏好独立保存，今天图表始终展开。保留原生开关尺寸与额外点击边距，整行 52 点标签区域可点按；没有通过拉高开关本身扩大点击区域。新提示和组名覆盖全部支持语言。
- 验证：一次完整 `npm run verify` **840/840** 通过；最终竞态修正后控制器 **180/180**、纯函数/品牌/语言/家庭放弃专项 **38/38**，最终标题行改动后 TypeScript 与相关原生边界组件 **51/51** 通过。完整验证后的增量并未伪称重跑全套。
- 隔离网页构建显式清空家庭 API、Entra 与演示配置。放弃流程浏览器 **4/4**（简体/繁体/英文、明暗、320/390/768）通过，覆盖保留/继续、实际持久失败、重试、只删目标及重载；Apple 指导页面 **6/6**、睡眠图 **12/12** 与既有本机流程回归通过。均使用虚构本地记录并阻断外部请求，实际外部请求 0。
- 最终记录偏好浏览器 **2/2** 通过：320 英文浅色／768 中文深色及增强对比度；概览标题行同排、280 窄宽换行左对齐、恢复宽度及折叠隐藏均断言通过。设置分组、独立默认值、24 次标签行／空格键／复选框／复原点击各仅保存一次、重载保留、52 点行目标与无额外键盘焦点通过。已查看最终同行/换行、放弃弹窗和中英文设置截图，无该范围内新增裁切或开关变形。一次窗口宽度恢复的测量竞态改为有界等待浏览器重排并原子读取矩形，保留原布局断言；最终既有浏览器流程再跑通过。
- Impeccable 的清晰文案与分组指导用于该范围内的改动；优先遵循 Apple 的确认、分段控件及设置惯例。浏览器与原生属性夹具不是整应用 HIG 认证。静态测试配对工具缺少 `tree-sitter-language-pack`，只尝试一次，未安装额外依赖。
- **后续发布验证**：按用户要求，以冻结树 `8b9c0a31880383c93e533b7db24ec4f935376a06` 本地构建 **0.2.1 (57)**；冻结源码的全套 `npm run verify` **845/845** 通过，另有 Watch **28** 与 Widget **10** 项原生模型测试通过。三目标签名、实际 Hermes 正式配置/新界面标记、中文资源及 dSYM UUID 核对通过。10:23:37 UTC Apple 接收上传无错误，最终 10:26:31 UTC 仍为 PROCESSING，尚未确认 TestFlight 可安装。完整哈希、回执与操作证据见 [运行手册](AZURE-MANUAL-SETUP-RUNBOOK.md)。上传后本地 build 基线更新为 57。
- **仍未验证**：当前物理 iPhone 不可用；需真机复核 iOS Alert、SQLite、VoiceOver、Dynamic Type、双设备离线删除/撤销权限及界面布局。没有安装真机、发布商店、发布 OTA、修改服务器或触碰真实家庭记录；正式版仍选择已批准的 **55 / PENDING_DEVELOPER_RELEASE / MANUAL**。

| Requirement | Evidence (exact regression name) |
| --- | --- |
| 增加取消，放弃记录选项 | `finish feed separates continue, save and destructive discard with confirmation`; `discard removes only the confirmed running feed without mutating other records`; `feed discard one-shot disk failure cannot leak into an overlapping start receipt` |
| 标题还是某某的小日子，改为和新程序名相关的，例如某某的每天 | `Chinese personalized Today headings use 每天 while preserving user names`; `Today headings remain unchanged in English and other locales` |
| 日历显示应该在概览中，不是单独的 | `calendar and bars share one stable Records page and a collapsed Overview hides only its own content`; `Overview mode switching preserves calendar week date filter and bar range without hiding Today` |
| 那个能和overview在同一行吗，如果展开便显示，否则隐藏。如不行，可以考虑左对齐。 | `Overview header keeps separate controls inline and reserves a left-aligned new row for large text` |
| 还有就是在设置那里，层次要重新考虑下 | `assertSettingsHierarchy`; `assertSwitchPointerAndKeyboardTargets` in `tests/record-preferences-browser.mjs`（最终 2/2 场景通过） |


## 咖啡付款前价格核对 · 2026-10-02（build 54 内部 TestFlight 可用）

- 保留 StoreKit 原始价格、币种、地区及本地化价格；界面补充实际币种代码，不推断 `$` 是 AUD。付款前重新读取；价格、币种、地区或显示文本改变时，仅更新界面并提示复核，必须再次点击才会重新检查并请求 Apple 付款。
- 15 秒目录读取超时、离线、缺失/不合法商品与币种均阻止付款并提供重新载入；不对付款请求本身设置可能导致重复付款的超时。原生读取串行化，过期响应不能覆盖新目录。页面退出/后台化取消付款前检查，返回后只刷新，不自动付款。
- 咖啡 provider/状态/语言专项 **46 项通过**（含子场景）：`node --import tsx --test src/supportProvider.test.ts src/supportPurchases.test.ts src/supportLocales.test.ts`。覆盖四类价格改变、六类失败、超时后晚到响应、退出/后台/卸载、返回自动刷新、重复点击、旧响应隔离、原生地区变化及恢复交易优先级。全部 12 语言新增提示已补齐。
- 用户截图证明 build 53 原生目录与 Apple 沙盒付款页存在金额不一致；不证明实际扣款、账号币种或单一根因。真实沙盒新流程、VoiceOver/Dynamic Type 与设备付款结果仍需 TestFlight 验收，不能由模拟 StoreKit 的测试或浏览器布局代替。发布检查点追加至运行手册。
- 完整 `npm run verify`：TypeScript + **776 项测试通过**；Watch Swift **28**、Widget/桥接 Swift **10** 项通过。首次全套验证发现三个旧测试夹具没有新纯函数依赖/页面激活接口，更新夹具并保留禁用状态、无 StoreKit 加载等断言后全套通过；没有跳过测试。
- Impeccable/Expo 指导用于保留既有界面、内联复核提示、明确重新载入及无障碍状态播报。补充 RN-web **108 个布局状态 + 1 个再次点击交互**通过，覆盖 EN/zh-Hans/DE × 明暗 × 320/390/768 × 100%/200% 字号。无页面横向溢出、小于 44×44 的控件或浏览器错误；6 个重复 DOM 文本边界警告属于既有英文简介（390/200%），截图复看没有裁切，新状态无发现。不把浏览器字体模拟当作原生 Dynamic Type。

| Requirement | Evidence (exact regression name) |
| --- | --- |
| Refresh before checkout; another tap after a changed price/currency | `price safeguard refreshes before checkout and requires another tap for price currency or storefront changes` |
| Block an unavailable price and allow retry | `price safeguard blocks failed missing and malformed quotes until reload succeeds` |
| Bounded check; late results cannot pay | `price safeguard times out without payment and ignores the late catalog result` |
| Page/foreground refresh must never start a purchase | `price safeguard refreshes on foreground only for the visible coffee page`; `price safeguard refreshes after an interrupted check returns without opening checkout` |
| Leaving cancels a check; simultaneous taps stay serialized | `price safeguard cancels a check when leaving the page backgrounding or unmounting`; `enabled provider blocks rapid repeat taps and quietly unlocks the originating cancellation` |
| Retain currency/storefront and prevent stale native reads | `iOS price reads retain currency reject storefront changes and serialize fresh native fetches`; `price safeguard ignores an older catalog refresh and blocks synchronous stale taps` |
| Preserve payment recovery truth | `price safeguard notice never masks recovered transaction finalizing or success` |

- **本地发布：** 冻结树 `854f73d593ad5c7b2106956654d7c1774808e9c2`，iPhone/Watch/Widget `0.2.1 (54)` 归档、原有签名、458 个冻结文件/380 个打包文件、生产配置、Hermes safeguard/coffee=true/demo=false 和三目标 dSYM UUID 全部验证。Apple `03:43:36Z` 校验通过，`03:45:44Z` 直接上传成功，delivery `81b0c399-9159-4cbe-93a6-e3ff290e5509`。`03:46:46Z` build 尚未列出，delivery 为 **PROCESSING**、无错误/警告；尚不宣称内部测试可用。未使用 EAS 云构建或提交公开审核，未改现有价格或家庭服务。临时签名副本已清理，IPA/归档/源码/dSYM 保留。

- **后续回读 `03:54:30Z`：** build 54 为 `VALID` / 内部 `IN_BETA_TESTING`，Team (Expo) 和 Early Birds 已关联。外部仍 `READY_FOR_BETA_SUBMISSION`，未提交公开/外部审核。检查图标请求时确认：上传包有真实 1024×1024、不透明的 AppIcon；Apple 已提取 Phone/Watch 图标。App Store 的 1.0 草稿未选构建；未擅自修改首发版本号或关联构建。真机付款等验收仍待完成。

## 咖啡澳元价格修正 · 2026-10-02（Apple 配置已回读，无新构建）

- 用户明确指定 AUD 后，将三档澳洲基准价改为 **A$1.99 / A$3.99 / A$5.99**。`03:08:25Z` 回读全部准确，175 地区/未来地区开关、36 条本地化保持一致；美国区自动等值为 US$0.99 / US$2.99 / US$3.99，不硬编码跨币种同价。
- 用户的 build 53 真机截图已显示三档商品，证明页面可加载目录；其旧价格匹配当时美国区等值，但不能仅凭 `$` 确定账号地区。尚无付款成功、取消或恢复的真机证据，也尚未收到新 AUD 价格的真机确认。
- 源码已核对从 StoreKit 使用 `displayPrice`，重新进入页面会重新加载产品。因此未改应用代码、未重新构建或上传；只更新 Apple 配置、操作辅助脚本与文档。相关源代码测试无需因配置改价重跑。详细前后对照见运行手册最新价格修正条目。

## 咖啡支持启用 · 2026-10-02（build 53 内部 TestFlight 可用，真实沙盒待验收）

- 修复延迟批准/历史同 SKU 回调关联、过期全局错误干扰、重复点击与完成交易重试；增加 5 项启用状态 provider 直接回归。使用每次购买独立的随机 UUID，未关联 App/家庭账号，不新增持久化或 Azure 接口。
- 咖啡页面、More 入口和隐私说明覆盖全部 12 语言；5 项语言测试覆盖完整键、占位符、StoreKit 动态价格、地区语言变体和状态一致性。支持入口仅在 iOS 启用，Android/web 不加载支付 hooks。
- `npm run verify` 的 TypeScript 和 **752 项测试**通过；Watch Swift **28** 项、Widget/桥接 Swift **10** 项通过。完整 Web 导出和 `npm run test:browser` 通过。首次浏览器运行误载本机生产 `.env.local`，在“家庭服务未配置”测试处失败；清缓存、禁用 dotenv 并清除导出进程中的五个公开配置变量后通过，未改真实服务或削弱断言。
- 按 Impeccable 做实际 SupportScreen 的隔离 RN-web 检查：EN/zh-Hans/DE，浅/深色，320/390/768 宽和两倍字号，合计 32 场景。修复德语加载提示长词溢出后一次确认批次无发现；核对默认不选金额、选择不触发付款、只有明确按钮触发，以及各状态返回操作。截图全部标记虚构价格，不是原生或 Apple 审核证据。
- App Store Connect 三档 Consumable 已创建，批准的澳洲基准价、全部 175 地区/未来地区及 36 条本地化均回读一致。Paid Apps/银行/税务由用户确认完成，未独立检查 Business。产品仍 `MISSING_METADATA`；审核截图、原生沙盒、VoiceOver/Dynamic Type 和公共审核尚未完成。构建、上传与 Apple 处理另行记录。
- 本机完成 `0.2.1 (53)` 归档，源码树 `63489c736e2987eb98a26d2023cd90882610c727`。三目标原有签名和 dSYM UUID、12 语言、内嵌配置及 Hermes 的 coffee=true/demo=false 验证通过；OTA 仍关闭。Apple 于 `02:43:52Z` 校验通过，`02:47:17Z` 上传成功，delivery `10679c82-afed-4a8f-942d-6e624f946b91`；`02:47:27Z` 尚未列出新 build，待处理状态回读，不重复上传。精确 SHA、归档、清理和未验收项见运行手册 build 53 条目；未 commit/push、正式上架或进行真实付款。
- **最终回读 `02:57:05Z`：** 同一 build 为 `VALID`，内部 `IN_BETA_TESTING`，现有 **Team (Expo)** 与 **Early Birds** 已关联、可更新；外部为 `READY_FOR_BETA_SUBMISSION`。未修改组成员、发起外部审核或重复上传。最终咖啡专项 27 项再次通过，`git diff --check` 通过。真实沙盒购买与原生可访问性仍未验证。

## 本地 TestFlight build 52 · 2026-10-02（Apple 已处理，内部测试可用）

- 在未修改用户工作区分支/索引的情况下，冻结当前源码树 `0495f955ecb15876cdf79b2d622768e75522d490`，包含作息规律等宽窄列及 Watch 喂奶按钮样式。相较 build 51 无 API、SQL、同步协议或依赖锁文件改动；这不是新 Git commit/push。
- 冻结源码的 TypeScript 与 741 项测试、Watch Swift 28 项、Widget/桥接 Swift 10 项通过；对应 UI 源码已通过完整浏览器回归和 12 场景作息图验证。Xcode 26.5/EAS CLI 24.8.0 全程本地构建，未用 EAS 云构建/云提交。
- Phone/Watch/Widget 均为 `0.2.1 (52)`：原有 Store profiles、深签名、12 语言资源、App Group、production push、生产连接配置、内嵌 Hermes、禁用 OTA/咖啡购买以及三目标 dSYM UUID 检查通过。IPA、源码压缩包、dSYM 和脱敏日志保存在忽略的 `artifacts/`，Xcode archive 保留。
- Apple 在 `2026-10-02T01:30:18Z` 校验通过，并在 `01:32:41Z` 返回上传成功，delivery UUID `fad162c6-d9db-47b9-96fa-8f66bdf136c9`。`01:38:47Z` 确认同一 build 为 `VALID`、`IN_BETA_TESTING`，现有 **Team (Expo)** 和 **Early Birds** 内部组可更新。外部状态 `READY_FOR_BETA_SUBMISSION`，本次未提交外部审核或修改测试组。临时签名和上传凭据已清理；仓库构建号已更新为 52，详见运行手册 build 52 条目。
- 仍需真机检查更新后启动、图表/大字号/VoiceOver、Watch 按钮与同步、Widget。本次未安装/卸载应用或改动真实家庭数据。既有 Expo Doctor 和构建工具依赖告警保留为维护项，不作无告警声明。

## 作息规律周视图 · 2026-10-02（源码变更，未发布）

- 记录页「概览」下新增默认收起的「作息规律 / Daily rhythm」：七个本地日期共用 00–24 时轴，睡眠为紫色时间块、喂奶为蓝色圆点，可按周翻页、返回今天及展开当天明细。跨午夜与夏令时保留实际时间和时长，重叠睡眠汇总去重；空白仅表示没有记录。沿用既有 Card、可缩放系统文字与明暗/增强对比度配色，不改原始记录、持久化、家庭同步或服务端。
- 根据「显示窄一点」反馈，日期列改为按当天圆点拥挤程度独立留宽，不再由最拥挤的一天撑宽整周。专项虚构样例在小屏上的七列总宽从 574 pt 缩至 346 pt，普通日期仍至少 44 pt；保留 9 pt 圆点、真实时间比例和大字号扩展。窄化后的完整 `npm run verify`、10 项原生属性模拟及 12 场景作息图浏览器测试通过；人工复看 390 px 英文浅色和 320 px 中文深色截图，独立只读复核未发现新增阻塞问题。小屏仍可横向滚动，不宣称所有设备均能同时容纳七天。
- 用户进一步说明正常时段只有一次喂奶，**最终改为七天统一等宽窄列**，不再根据喂奶数量扩展。圆点居中，纵坐标保持原始钟点；移除仅用于显示的喂奶分栏计算，保留睡眠重叠分栏。旧数据中同刻或夏令时重复钟点的记录不被合并、删减或移动时间，完整明细和计数仍保留。12 场景浏览器测试新增等宽、居中、原始时间及意外同刻记录明细完整断言；10 项原生属性模拟、完整 `npm run verify` 和 `npm run test:browser` 均通过。复看 390 px 英文浅色和 320 px 中文深色截图，独立复核未发现新增阻塞问题，布局检测与 `git diff --check` 无发现；仍未真机安装或发布。
- 完整 `npm run verify` 通过；最后一处日期列最小宽度 44 pt 修正后，TypeScript、10 项原生属性模拟及 19 项数据/语言专项测试重新通过。最终完整 `npm run test:browser` 和 `npm run test:routine-timeline` 均通过；后者覆盖 320/390/768 px × 中英文 × 明暗共 12 场景，检查默认位置、翻页、完整跨夜明细、收起重置、固定时轴、无页面横向溢出及虚构记录未变。外部请求受阻断保护，实际尝试数为 0。
- 最终 Web 与 iOS/Hermes 导出通过；清缓存隔离导出的 Web 配置初始化字段为空，Hermes 中未检出正式 API/tenant/client/scope 值，不是发布构建。浏览器测试修正了过期的固定出生日期样例，改为相对当前日期两个月；隔离导出使用 `--clear` 排除旧环境缓存，未改产品配置。`git diff --check` 通过，浏览器截图保存在忽略的 `work/routine-timeline-review/`。
- **仍需真机验收**：iPhone/iPad 原生截图、VoiceOver 焦点与播报、实际 Dynamic Type、横向滚动及触控；浏览器截图和原生属性模拟不能代替这些检查。本轮没有安装/卸载应用、原生签名归档、commit/push 或 TestFlight 提交，没有操作真实家庭数据。

## 本地 TestFlight build 46 · 2026-09-28（Apple 已处理，现有测试组可用）

- 将远端 `feature/family-invitations` 的 5 个提交与本机全部相关应用、Watch、测试和文档变更合并，发布源码提交 `dc15fb8cbbad78ba59ad2f8ea4781b840423a4c8`，Git tree `cce7be0a9ea60b8eef1d7e2243d2fdda9fde87d9`。保留本机 agent/Impeccable 配置，不作为产品源码发布。包含简化后的今日汇总标签、图表与录入改进、Watch 5 mL 档位及远端 Phone/Watch/Widget 语义图标；咖啡入口仍关闭。
- 合并后的 `npm run verify`、完整浏览器回归、Apple/UI 浏览器、睡眠图专项、Web 导出、Watch Swift 24 项与 Widget 模型 6 项通过。隔离源码 444 个文件逐一与提交 blob 对照，打包的 366 个文件与冻结源码一致，仅允许自动 build 号和原生生成脚本的已知改写。首次本地构建预检因归档缺少 `node_modules` 在 Xcode 前停止；在隔离源码 `npm ci` 后重新构建成功，未替换签名资源。
- 本机 EAS CLI 24.7.0 `--local --non-interactive --freeze-credentials --clear-cache` 使用生产环境、既有 Apple 团队与三个 Store profiles；没有 EAS 云构建或付费 Workflow。Xcode 26.5 归档、IPA 导出和 Phone/Watch/Widget 深签名通过；各目标 `0.2.1 (46)`，12 种语言、预期 App Group、production push、禁用 OTA 和 Apple Pay entitlement 状态正确。实际 Hermes 含已核对的 API/tenant/client/scope，demo `0`、咖啡关闭，三个目标的 dSYM UUID 均与导出二进制匹配。
- 2026-09-28 11:05:46 UTC，本机 `altool` 对 17,002,892 字节的 IPA 返回 **UPLOAD SUCCEEDED with no errors**，delivery UUID `99594bcc-404b-498f-b5e1-4c4ee5b99083`，SHA-256 `fa290558b3c42551f89cfe7a6a4c4c7be23ba669194b2074159f695652cf796c`。临时上传密钥与 EAS 临时签名 Keychain/导入 profiles 已删除，原有开发身份保留。11:06:55 UTC 的第一次 Apple readback 未列出 46；仍需核实处理状态和现有测试组，不能因此重复上传。
- 11:09:25 UTC 再次读取 Apple：应用 `6809826484` 的同一 build ID `99594bcc-404b-498f-b5e1-4c4ee5b99083` 为 `processingState=VALID`，内部与外部状态均为 `IN_BETA_TESTING`；现有 **Team (Expo)**、**Early Birds** 和 **Outside birds** 三组已关联 46。本轮未变更测试组或发起单独的外部审核，也没有重复上传。
- 保留 IPA、dSYM ZIP、检查、上传与构建日志于忽略的 `artifacts/`，Xcode Organizer 保留归档。iPhone 既有资料保留、真机 UI/VoiceOver/大字号、配对 Watch 5 mL 与同步、Widget 刷新均待独立验收；不能用签名或 Apple 上传结果代替。
- 校验保留的 IPA 哈希、dSYM、日志、源码清单、Xcode 归档和 Apple 状态后，仅删除了此次生成的隔离源码/构建及 IPA 解包临时目录，释放约 4.5 GB；未删除工作区原有文件或用户资料。仓库 build 号基线更新为 46，后续不得重用。

## 今日汇总标签简化 · 2026-09-27（源码变更，未发布）

- 根据真机截图反馈，去掉今日汇总中多余的「已记录／recorded」及「换／changes」措辞。保留三个数值和必要的单位/类别：中文「mL 奶量／小时 睡眠／次 尿布」，英文「mL milk／hours sleep／diapers」；全部 12 种语言同步简化。没有改变统计、原始记录、家庭同步、Watch/Widget 或按钮位置，也没有压缩字号或限制文字缩放。
- `npm run verify`、Web 导出、完整浏览器回归通过。专项浏览器检查确认 320 px 下全部 12 种语言标签单行且不裁切；另覆盖中文/英文明暗外观、768 px 德文及更高对比度，共 5 个完整 UI 场景。虚构数据不变、无外部请求；检查截图位于忽略的 `work/impeccable-fixes/`。
- 本轮未进行真机安装或原生 Dynamic Type/VoiceOver 验收，未 commit/push、新建签名构建或上传 TestFlight；已发布的 build 44 不包含这次简化。

## 本地 TestFlight build 44 · 2026-09-26（Apple 已处理，内部测试可用）

- 用户要求本次完成后上传 TestFlight。以基准提交 `38eeb4ee3cf83f63eb3396064ad6018faedb1e27` 加本次 UI/Watch 未提交修改，冻结 Git **tree** `11e68a7e3a9759436ef77f63a2ecc4fa1eaf947c`；443 个源码文件一致，未包含无关技能配置、工作目录、环境文件或密钥。它不是已提交/推送的 Git commit。本轮没有 GitHub 写入或新 CI 运行，也没有 API/SQL 部署。
- 隔离源码 `npm ci`、TypeScript 与 `npm run verify` 的 716 项测试通过；完整浏览器回归、Apple/UI 专项 10 场景及睡眠图 12 场景通过。Swift Watch 24 项、Widget 模型 6 项通过。只用虚构浏览器资料，不替代原生交互验收。
- Expo 生产配置和 Apple 现有应用确认无误：原项目、Store 分发、生产环境/频道、五项公共字段、demo `0`、OTA 关闭。Apple 最新已上传 build 43，选择新的 `0.2.1 (44)`；仅使用 EAS CLI 24.7.0 `--local --non-interactive --freeze-credentials --clear-cache`，未启动云构建、付费 Workflow 或云提交。归档输入 365 个打包源码文件与快照一致，只允许 build 号和 prebuild 两个启动脚本的预期变化。既有依赖维护告警仍在，未在冻结发布中升级依赖。
- 本地归档、导出及 IPA 深签名检查通过。Phone/Watch/Widget 各 `0.2.1 (44)`，原 Store profiles、团队、App Group、12 种语言、production push 和 Store/TestFlight entitlement 正确；没有 Apple Pay entitlement。实际 Hermes 内含正确 API/tenant/client/scope，咖啡关闭、OTA 关闭、runtime `0.2.1`。三个产品的 dSYM UUID 与导出二进制匹配。
- 2026-09-26 11:09:12 UTC，Apple 本地 `altool` 返回 **UPLOAD SUCCEEDED with no errors**，delivery UUID `b18e00e9-09e8-4577-a534-cd8954a45e11`，16,981,073 字节 IPA SHA-256 `3c59ebe9b96a1204166505f6d6ae6692e5af1022b96a23ba29403bbd0a824a96`。临时上传密钥文件已删除；EAS 已销毁临时签名 Keychain/导入的配置文件，现有开发身份保留。工作区 build 号基线更新为 44，避免下次误重用。
- 11:10:06 UTC 的首次 Apple readback 尚未列出 44；没有重复上传。11:12:11 UTC 再次确认同一 Apple build ID `b18e00e9-09e8-4577-a534-cd8954a45e11` 的 `processingState=VALID`、`internalBuildState=IN_BETA_TESTING`，现有内部组 **Team (Expo)** 和 **Early Birds** 可测试。外部状态 `READY_FOR_BETA_SUBMISSION`，未分配给 **Outside birds**，本轮没有提交外部 Beta App Review 或修改测试组。
- IPA、dSYM ZIP、检查、上传及 Apple 状态记录保存在忽略的 `artifacts/`；Xcode Organizer 保留对应 archive。真机加载/旧资料保留、原生草稿退出提示、键盘/VoiceOver/Dynamic Type、Watch 5 mL 与同步、Widget 刷新仍需独立确认；内部测试可用不等于这些交互已验收。

## 本地 Release 真机安装 · 2026-09-26（开发测试版，未发布）

- 用户解锁后，连接的 iPhone 11 / iOS 26.1、Developer Mode 和原有 Apple Development 签名可用。基于 `38eeb4ee3cf83f63eb3396064ad6018faedb1e27` 的当前未提交源码，非清空 prebuild 更新原生工程，`pod install --deployment` 及 Xcode 26.5 本地 Release 构建通过；Watch 的 5 mL 档位源码与生成副本一致。prebuild 自动改写的两个启动脚本已恢复，不影响此前测试脚本修改。
- Phone、嵌入的 Watch 和 Widget 均通过签名、原有 bundle ID、团队 `A9974KXQ4G`、版本 `0.2.1 (43)`、有效开发配置文件与当前设备、12 个语言资源检查。Phone/Widget 仍有原 App Group；没有 Apple Pay entitlement。内含 4,546,235 字节 Hermes JS，OTA 关闭；这是开发签名 `.app`，不是可上传 TestFlight 的 App Store IPA。
- 安装前拦截了错误构建：`CI=1` 下 Expo `export:embed` 跳过请求的缓存重置，复用了隔离导出时的空 API/认证转换。单独显式设置公共配置仍复用旧缓存。取消 `CI` 并显式注入既有五个公共字段、关闭 dotenv 和限定 2 个打包 worker 后重新构建，实际中间 JS 和签名 Hermes 包均包含预期 API URL、tenant/client/scope；错误产物没有安装。经验已补入 `PROJECT-LESSONS.md`，操作及证据见运行手册。
- `devicectl` 通过原 bundle ID 原地覆盖安装；未卸载、清空资料或读取家庭记录。2026-09-26 10:46:22 UTC 启动命令成功，设备报告 `0.2.1 (43)`，约 23 秒后相同应用进程仍在。没有启动此项目的 Metro，也未停止其他项目占用的 8081 服务。
- **尚需用户真机确认**：实际界面是否正确加载及旧资料是否保留；退出修改草稿的原生提示/VoiceOver 焦点、键盘、系统大字号、中文/英文、明暗图表；配对 Watch 的安装与 5 mL 选择、同步及 Widget 刷新。进程启动和嵌入目标签名不能代替这些验收。本轮未使用 Simulator、提交 Git、推送、上传 TestFlight 或使用 EAS 云构建。

## Impeccable 审查建议修复 · 2026-09-26（源码变更，未发布）

- 记录编辑器只在实际修改后询问「继续编辑／放弃修改」；iOS/Android 使用原生 alert，网页使用浏览器确认。奶量、备注、类型、起止时间、测量和里程碑字段都受保护，未完成或无效的输入也不会因退出检查而被解析或清空。未修改或完全还原的表单直接关闭；返回/读屏退出先取消顶层日期选择，保存期间不能退出，保存失败保留输入。重复退出和旧 alert 的延迟回调不会覆盖新的退出决定。没有新增草稿持久化或家庭资料副本。
- 奶种明确显示「瓶喂母乳／Expressed milk」，不再把它泛称为「瓶喂／Bottle」。今日汇总各语言明确是「已记录」的数据；说明字号由 10 提高至 11。新增或修订的退出提示、奶种、汇总和简短图例均覆盖全部 12 个语言。
- 汇总柱增加随增强对比度调整的轮廓；睡眠、汇总和成长 SVG 使用平台系统字体。汇总及成长标签按文字比例放大，画布同时扩展高度/宽度，必要时只让图表横向滚动，不能缩小或裁切标签。WHO 参考线保留实线/虚线区分并提高对比度。相邻喂奶数值标签错层并用引导线连接，柱的时间位置、实际奶量及所有统计值不变。
- 六种统计范围改成换行展示，长范围不再隐藏在没有提示的横向滚动区域。压缩睡眠图上方新增「断线＝高度压缩；以标签时长为准」的简短图例，下方详细说明、真实时长和时间锚点保留。记录及成长列表的编辑/删除读屏名称加入日期、时间，记录页有结束时间时也包含时间范围。紧凑卡片、原按钮位置、历史分页、隐藏咖啡入口与 Watch 5 mL 档位保持不变。
- `npm run verify`：716 项测试、TypeScript 检查通过；完整 `npm run test:browser` 通过。`npm run test:apple-browser` 的原有 6 场景及新增 4 场景通过，新增覆盖 320/375/390/768 px、简中/英文/德文、明暗及增强对比度；确认全部统计范围可见、SVG 系统字体/边界、相邻奶量标签不重叠、记录原值不变。`npm run test:sleep-chart` 12 场景通过。独立几何/组件测试覆盖 2/3/4 倍文字及原生 alert 的取消、放弃、重复退出、延迟回调与保存失败。浏览器仅用虚构本机数据，未尝试外部请求。
- Web、iOS/Hermes 导出及 `git diff --check` 通过；导出使用关闭 dotenv、空 API/认证公共配置的隔离验证环境，不是发布 IPA。Impeccable 对四个已修改主界面文件的检测退出 0，无主要告警；这不是原生可访问性认证。复核浏览器图保存在 `work/impeccable-fixes/`、`work/apple-guidance-review/` 与 `work/sleep-chart-review/`，不作为真机截图。
- **尚未完成**：原生 alert 的 VoiceOver/焦点、系统 Dynamic Type、键盘打开后的完整录入和图表字体度量仍需 iPhone/iPad 验收。配对 iPhone 11 的 lockState 检查显示仍锁定；本次没有使用 Simulator、安装/卸载应用、修改真实家庭数据、签名构建、提交 Git 或上传 TestFlight。

## 每日睡眠柱状图自适应 · 2026-09-26（源码变更，未发布）

- 只调整记录页展开后的每日睡眠图；喂奶、尿布、范围汇总及原始记录不变。至少有 3 个有效正时长时，超过中位数 2.5 倍的柱以其他非长柱时长的平均高度显示；用蓝色轮廓与断线明确标记，标签仍显示真实的当日片段时长。单条、两条及相近时长保持原比例。
- 相邻柱分别显示，交替使用睡眠色系，标签错层并用引导线连接。底部标记保留本日片段的实际时间位置；跨午夜记录的整段时长仍可在明细查看。密集记录与大字号扩展图表高度，必要时仅图表横向滚动，不缩小文字或合并记录。
- 两条显示说明已覆盖全部 12 个语言；深浅色及增强对比度的柱轮廓通过对比度检查。没有改动 API、SQL、Watch/Widget 数据或咖啡功能开关。
- `npm run verify`、`npm run test:browser`、`npm run test:sleep-chart` 通过。专用浏览器检查覆盖 320/390/768 px × 中英文 × 深浅色，共 12 组，仅使用虚构数据且拦截外部请求；确认标签与柱无重叠/裁切、9 条记录原值未变、重叠时间去重后的每日总量仍为 14 小时 44 分。几何测试另外覆盖 24/48/96 点标签、同起点、午夜边界、无效数字与冻结输入。
- web 与 iOS/Hermes 导出通过（关闭 dotenv、空 API/认证公共配置的隔离验证产物；不是发布候选 IPA）。浏览器图在 `work/sleep-chart-review/`，不作为 iOS 真机验收证据。
- **尚未完成**：iPhone 原生 SVG 字体度量、VoiceOver、实际系统大字号验收。已配对的 iPhone 11 当时锁定，未安装、卸载或清空应用；现有 8081 Metro 属于另一个项目，没有停止它。没有创建本地签名 IPA、提交 TestFlight 或发布 OTA；应用仍需新原生构建才能交付这些源码变更。

> 以下按日期保留各轮实际验证结果，不是当前功能或发布状态清单。2026-09-16 的头像、提醒、早教共享及五人名额范围见[共享资料说明](FAMILY-EXTRAS.md)，已完成的数据库/API 与 preview 发布见[运行手册证据](AZURE-MANUAL-SETUP-RUNBOOK.md#shared-extras-release-evidence-16-september-2026)。较早的本机准备、虚构数据试点及旧邀请上限描述只适用于当时版本。两部 iPhone 的激活/恢复、照片显示、实际通知、真实删除与恢复演练仍需独立验收，不能由这些本机测试或发布结果推定通过。

## 本次发布暂停咖啡购买 · 2026-09-22（源码变更，未发布）

- 用户决定先发布其他功能和修复。`src/support/release.ts` 的 `SUPPORT_PURCHASES_ENABLED` 固定为 `false`：所有语言隐藏咖啡入口及可选购买隐私段落；旧页面返回「我的」。普通隐私说明与联系支持保留。
- 关闭时不加载 StoreKit 适配器、不注册前台监听、不请求商品、不发起购买或处理交易；未完成交易不被删除，待未来启用版本恢复核对。保留商品 ID、翻译、依赖与购买源码，无服务端、签名或 Apple 商品配置变更。
- 自动验证覆盖关闭时的 iOS/Android/Web provider、无原生购买模块加载、无副作用的操作、旧页面返回与隐私文案隐藏；浏览器新增中英文入口缺失断言。`npm run verify` 类型检查及 686 项测试通过，完整浏览器回归、iOS Hermes 和 Web 导出通过；格式化及 `git diff --check` 通过。这些是源码/模拟依赖与浏览器验证，不代表真机 StoreKit 或签名发布验收。
- 仍需新本地签名构建及真机验收；本次未构建 IPA、安装或上传 TestFlight。后续步骤见运行手册的「Coffee deferred」条目。

## 自愿支持购买源码实现 · 2026-09-20（本机实现，未构建或发布）

- More 中新增 iOS/iPadOS 专用的「请我喝杯咖啡」入口和独立页面。三档均为可重复购买的单次 Consumable，不订阅、不解锁功能；价格仅使用 StoreKit 返回的本地化价格，初始不预选金额。Android 和 Web 不显示入口。
- 固定依赖 `expo-iap` 5.6.3（内含 OpenIAP Apple 3.4.0）。源码审计后未启用该版本会同时写入 Android Billing 配置的通用 Expo 插件；改为只让 Apple 自动链接，并用 `expo.autolinking.android.exclude` 排除 Android。`npx expo-modules-autolinking resolve --platform android --json` 未解析 `expo-iap`，Apple 同命令成功解析。
- 购买监听器先于连接注册；应用启动和回到前台时重放 StoreKit 未完成交易。仅接受产品白名单、Apple store、数量 1、已购买状态、同一原始/规范交易编号、有效日期、签名交易、匹配的可选 bundle/environment 且未撤销/升级的交易；完成操作只作用于该笔已验证的原始交易。取消保持安静，等待批准、结果不明、已确认但完成失败分别显示，后两者阻止重复付款直至状态核对。
- 不新增 Azure/API/SQL/Entra 依赖，不把支持与应用登录、家庭或宝宝资料关联，不保存银行卡、Apple 账户、收据/JWS 或购买历史，也不新增本机支付账本；StoreKit 未完成交易是恢复来源。隐私说明和 Apple 购买记录/退款帮助入口已加入。
- 支持页面的文字使用独立 locale catalog：当前提供英文和简体中文、缺失项明确回退英文，交易逻辑不含语言分支。扩展新语言仍须同步扩展全局 locale/语言选择、应用翻译和 App Store Connect 商品元数据；英文回退不代表该语言已完成发布本地化。
- 本机验证：`npm run verify` 全部配置套件通过；其中根级单元测试 244 项通过，原生安全套件 9 项通过。`npm audit --omit=dev` 为 0 个已知漏洞。`npx expo config --type public` 成功，仍仅包含原有 Watch、Today Widget 等插件/扩展，没有 Apple Pay entitlement。`npm run export:web` 和 `npm run export:ios` 成功；`npm run test:browser` 通过；`npm run test:apple-browser` 在 320/390/768px、中英文、浅/深色和更高对比度下通过 24 个隔离截图场景，外部请求为 0。
- **尚未验证**：干净 iOS prebuild/CocoaPods、Swift 原生编译、签名 archive、主应用 IAP capability/profile、Watch/Widget 嵌入保留、App Store Connect 商品/协议/税务/银行、StoreKit sandbox 的成功/取消/等待/重复/中断/完成重试、真机 VoiceOver/Dynamic Type/浅深色、App Privacy 声明、TestFlight 上传/处理/安装。本功能加入原生依赖，不能通过 OTA 交付。本轮没有修改 Apple/Azure/GitHub 远端状态，没有生成 IPA 或提交 TestFlight。

后续操作和验收门槛见[实现计划](BUY-ME-A-COFFEE-PLAN.md)及[手工设置运行手册](AZURE-MANUAL-SETUP-RUNBOOK.md#buy-me-a-coffee-iap-setup-client-implemented-apple-steps-not-executed)。

## 喂养保存、照护补充剂及导航 · 2026-09-19（本机实现，未发布）

- 喂养可只填开始时间后「保存记录」，不再自动开始计时；「开始计时」为独立次要操作，填写结束时间后隐藏。编辑正在计时的记录且未填结束时间时保留计时。
- 不足一分钟睡眠的误触提示 5 秒后消失；额温选项改为图标，保留辅助名称及选中后的文字说明。底栏顺序为今天、照护、记录、成长、我的。
- 日常照护加入补充剂多选：维生素 D（VD）、益生菌排前两项，其后为铁、复合维生素、其他；均不默认选中。其他需填写名称，记录可保存、编辑、重启恢复。建议、注意事项与来源位于历史下方的默认折叠区，不提供自动剂量或每日必服清单。医学内容依据 [RCH 维生素 D](https://www.rch.org.au/kidsinfo/fact_sheets/Vitamin_D/)、[NIH NCCIH 益生菌](https://www.nccih.nih.gov/health/probiotics-usefulness-and-safety)及 [Pregnancy, Birth and Baby](https://www.pregnancybirthbaby.org.au/children/feeding-and-nutrition/children-and-vitamins)，2026-09-19 查阅。
- `npm run verify`：类型检查及 581 项测试通过。最后的复选框 web ARIA 修正与按钮间距调整后，类型检查及 22 项表单/照护测试再次通过。保存数据与勾选状态分别验证；React Native Web 不转发旧 `accessibilityState.checked`，因此显式提供 `aria-checked`，未放宽测试。
- Web 导出、完整浏览器回归通过，包括新记录 ID 精确识别、开始时间单独保存、结束时间上限、5 秒提示、多选保存/编辑/重启与默认折叠。布局脚本覆盖 320/390/768px、中英、浅深色及更高对比度，生成 24 张隔离截图；人工检查了新多选、参考区、额温图标及喂养动作。未连接真实家庭或改写原有预览截图。
- .NET：API 155 项及 migrator 9 项通过；无隔离 SQL 测试连接，API 100 项与 migrator 23 项 SQL 测试跳过，包含新增的补充剂幂等写入、旧版投影与跨版本 ETag 集成场景。不是生产数据库验收。
- iOS Hermes JavaScript 导出通过（`work/care-refinements-ios`）；仅为资源包验证，不是签名构建或 TestFlight 提交。
- 家庭 API 增加 care schema 2 的协商及兼容投影。旧版客户端继续读取已支持的类别，不显示补充剂；新客户端对旧 API 禁用共享补充剂并说明原因。本机离线记录不受此限制。无需 SQL 迁移，必须先发布兼容 API，再发布 app；详见 [API 合约](FAMILY-API-CONTRACT.md#supplement-compatibility-19-september-2026-implementation-deployment-separate)与运行手册。
- **仍需真机**：iPhone 浅/深色、键盘打开时的完整表单、较大 Dynamic Type、VoiceOver 的额温名称与复选状态、通知/Watch/Widget 原有行为无回归、SQLite 重启恢复、两部授权测试设备的新旧版本兼容同步。本轮没有 commit、push、Azure 部署或 TestFlight 构建/提交。

## 冷启动验证与重连修复 · 2026-09-17

- `npm run verify` 通过：TypeScript 及 420 项测试，0 失败。包含 128 项实际控制器测试、19 项原生认证模拟和 13 项 API 边界测试；新增冷启动静默重试、到期/撤权立即保护、登出中止、401 正文卡住、已知 4xx 状态保留、内外认证超时竞态与迟到令牌隔离覆盖。
- Web 导出及完整浏览器回归通过（Node 时区设为 UTC）；最终 iOS Hermes 导出通过。界面清晰化检查未发现新增机械问题；原有样式保持不变，仅调整连接文案和重复提示。
- 独立复核发现并修复了 15 秒内外计时器竞争导致重试复用旧请求的问题；真实模块组合回归验证新的 20 秒外层保护与 15 秒原生网络超时。剩余复核范围未发现阻塞项。
- 新原生 preview 目标为 0.2.1 / build 21；本次未修改/部署 API、SQL 或 Azure。发布完成状态应以 Expo 构建页为准。真机长时间锁屏后的刷新、离线恢复与双机撤权仍需验收；测试通过不等于已证明截图事件的后端根因。
- 修复边界、无需额外云端设置的安装步骤与脱敏诊断说明见[响应性复核](API-RESPONSIVENESS-REVIEW.md#follow-up-cold-start-identity-check--17-september-2026-build-21)。

## 安全修复候选版 · 2026-09-17

- 修复范围、逐项状态及 Azure/GitHub 手工步骤见[安全修复与发布清单](SECURITY-REMEDIATION-2026-09-17.md)。SEC-03 的外部恢复证据与恢复演练仍未闭环，不以维护开关或构建成功代替。
- `npm run verify` 通过：TypeScript 及 384 项单元/实际控制器与界面/原生适配器模拟测试，0 失败。包含提醒独立清理与重启重试、头像重编码/元数据剥离、iOS 原生保护桥接失败关闭、数据库初始化失败后同进程重试和补丁依赖兼容性。
- 真实本机 SQL Server 隔离测试：API 183 项、DbUp 11 项通过，0 失败、0 跳过；使用自动生成并清理的测试数据库，未访问 Azure 数据。覆盖匿名/账户限流隔离、并发家庭锁、Unicode 响应容量、超限回滚、旧历史读取/编辑/删除、条件读取、限次创建和恢复门控。18 项工作流/action 固定版本检查通过；防火墙测试使用模拟，不访问 Azure。
- Web 导出与完整浏览器回归通过；iOS Hermes 导出通过。导出不等于 Swift 编译、签名安装或真机验证。
- `npm audit --json` 全部依赖为 0 项已知漏洞；仅定向修复 `xcode → uuid`，未强制降级 Expo。
- iOS 新原生候选版为 0.2.1 / build 19，禁用未签名 OTA；原生数据库备份排除及图像处理依赖不能通过旧 0.2.0 OTA 添加。已安装的旧版本必须升级，历史备份无法撤回。
- 尚未操作 Azure 生产数据/配置；实际系统备份、原生通知、照片方向及双机检查仍按清单单独验收。

## API 操作响应速度审查 · 2026-09-17

- 操作范围、改动及保留服务器确认的原因见 [API 响应速度审查](API-RESPONSIVENESS-REVIEW.md)。普通记录、头像、提醒和早教原本已先更新本机，再后台同步，未为优化延迟而取消持久化或权限检查。
- 喂奶开始待同步时保持计时可见、可打开停止/实际奶量确认；持久化后续完成意图，保留原始请求和操作编号，不覆盖弹窗打开后的并发修改。
- 空闲同步省去第二次完整快照；重叠刷新在工作已完成时合并，仍保留写入前核验和写入后结果核对。退出登录先取消后台请求，避免等待 API 超时；本机清理失败仍明确报告且可重新刷新。
- 档案保存、添加邀请、重新登录和删除状态查询在发起按钮显示进行中。创建/加入家庭、权限与删除等仍等待服务器确认。
- `npm run verify` 通过，含 108 项控制器及 41 项家庭界面测试。覆盖慢请求、离线重启、实际奶量、陈旧弹窗、本机保存失败、刷新合并、退出取消与失败恢复；独立复核未发现新增阻塞问题。真机与双机验证步骤见审查文档，尚未执行；没有改动 API/数据库，也没有发布。
- 完整浏览器回归、Web 与 iOS JavaScript/Hermes 导出通过；iOS 导出不是 IPA 签名或手机安装验收。

## 睡眠即时状态与今日汇总 · 2026-09-17

- 首页不再把等待同步的睡眠开始记录过滤掉；点击「睡了」立即显示「正在睡觉」，本机保存和家庭同步不再决定这个状态何时出现。本机保存失败会回退并显示错误。
- 点击「醒了」同样先更新本机状态。实时计时不足 60 秒会按误触取消，并在睡眠卡片内提示；恰好 60 秒或更长正常保存。手动补录不经过这个过滤，仍可保存短时睡眠。
- 如果开始请求已发出，保持原请求内容与操作编号不变，持久保存后续停止/删除意图。收到回执和核验后的快照再发送带版本的后续操作；不直接丢弃未知结果的请求，避免留下服务器上的进行中睡眠。慢网/离线期间另一设备可能暂时看到开始状态，恢复同步后才完成清理；并发修改会保留冲突供处理，不强行覆盖。
- 顶部奶量、睡眠、尿布空值统一显示 `0`，三项统一标注「今日数据 / Today's totals」。统计仍按本地当天计算，跨日睡眠只计入当天重叠部分。
- 本轮 `npm run verify`、新增实时计时/队列回归与完整浏览器回归通过，Web 和 iOS JavaScript/Hermes 导出成功。覆盖 59.999 秒取消、60 秒保存、补录例外、本机保存失败、离线重启、开始响应丢失后的原编号重试、延迟回执及其他成员并发修改。没有修改 API/数据库契约，也没有执行提交、远程推送或 Expo/TestFlight 发布。

待真机验证（仅用虚构测试记录）：

1. 在线点击「睡了」，确认马上显示「正在睡觉」和「醒了」；在一分钟内点击「醒了」，确认回到未计时状态且睡眠卡片显示取消说明，记录中不保留这段短时睡眠。
2. 用两台手机模拟慢网与断网，重复快速取消；恢复网络并等待同步后，确认两台手机都没有残留的进行中计时。不要以 API 健康检查代替此项。
3. 开始后关闭并重新打开应用，确认计时仍在；满一分钟后结束并确认保留准确开始/结束时间。另测停止后立刻关闭并重启，后续同步不能丢失停止意图。
4. 手动补录不足一分钟的睡眠，确认仍可保存。另一成员同时修改时，确认应用显示冲突而不是覆盖对方最新数据。
5. 新建空白虚构资料，确认今日三项都是 `0`，中英文标题清楚；只有昨天记录时，今天仍显示 `0`。

原生 SQLite 写入、实际网络与双机显示仍需以上独立验证；自动测试和 Hermes 导出不等同于安装验收。

## 完整家庭共享 · 2026-09-15

- 主界面接入家庭档案、喂养、尿布、睡眠、成长、旧里程碑及日常照护。首次创建上传已审核完整历史；接受邀请只下载家庭资料，不合并个人历史。只有核对创建回执的 seed digest、家庭/授权/历史和完整快照后才清理旧本机资料；未确认及清理失败的操作可重启恢复。
- `npm run verify` 通过：111 项单元测试、33 项实际控制器测试桩、8 项家庭界面测试、9 项首次设置测试及 TypeScript 检查。覆盖离线队列持久化、先提交获胜、错误家庭/授权与摘要、撤权后的存储失败/重启、19/20 邀请边界、本机数据及原生提醒的清理竞态。原生控件、身份与设备数据库边界为模拟，不等于 iPhone 验收。
- .NET 后端 **106 项真实本机 SQL Server 测试通过，0 跳过**。使用隔离的临时测试数据库，完成后已清理；没有改动 Azure 数据。覆盖迁移、全类型校验、原始 ID/数值、并发创建与版本冲突、作者与权限、记录重叠、撤权、删除及不可变种子回执。
- 8 项实际 Bicep 编译检查、60 项 Azure 部署脚本模拟测试、20 项 GitHub helper 模拟测试和 11 项工作流/权限契约检查通过。计划查询改为 ARM 的明确属性路径，并报告具体失败字段；保留 B1/区域/状态与成本安全检查，不推断之前实际失败字段，也未调整现有计划。
- Web 和 iOS JavaScript/Hermes 导出成功；本机并行默认 worker 首次失败后使用 `--max-workers 2` 成功。浏览器原有记录、日历、深色/窄屏、中英文及未配置家庭服务回归通过。导出不是 IPA 签名、安装或 TestFlight 发布。
- 独立开发样例的 9 种界面场景也通过浏览器回归：中文/英文、浅色/深色、390/320px。以 `EXPO_PUBLIC_FAMILY_UI_DEMO=1` 和 `--clear` 独立导出，样例不持久化、不调用账户/API，也不修改原有本机记录；此结果不是在线家庭功能验收。
- 独立复核发现并修复：激活目标未严格绑定、网络失败隐藏缓存、旧迁移草稿残留、原生提醒越过清理边界、档案保存后旧版本号、延迟启动读取恢复旧内存资料。复核范围未发现剩余阻塞。
- [完整 Azure 设置指南](AZURE-FAMILY-SETUP.md) 和 [v2 API 契约](FAMILY-API-CONTRACT.md) 是当前入口。客户租户/Graph、真实 SQL 托管身份、受保护 GitHub 部署、两部 iPhone、删除/备份保留与恢复演练仍未在此轮验收；没有执行 Azure 部署或 Expo/TestFlight 发布。

## GitHub 自动基础设施工作流 · 2026-09-14

- 新增 `Family infrastructure`：相关文件 push/PR 自动编译与测试；配置后，可信分支 push 自动使用独立只读 OIDC 身份进行 Azure 预览，受保护环境审批后由另一身份部署。PR 无 Azure 登录/OIDC 权限；默认云端步骤关闭，不创建 GitHub 环境、Azure 身份或权限。API 代码发布保持原有手动流程。
- 本机验证通过：8 项实际 Bicep 编译检查、58 项部署脚本模拟测试、20 项 GitHub helper 模拟测试、11 项解析实际 YAML/预览角色的契约检查。测试覆盖 `ProviderNoRbac` 仅用于预览、CLI 版本拦截、事件/分支隔离、身份分离、准确 SHA、跨 job 配置指纹、审批开关、JSON 转义、临时文件清理及不输出管理员详情/令牌。未执行 Azure 资源操作。
- 独立复核未发现阻塞问题。明确记录环境名称不等于审批保护、预览不等于不可变执行计划、旧审批和配置变化须重新预览。预览角色没有资源写入或数据平面权限；默认预览要求部署权限的问题通过 CLI 2.76+ `ProviderNoRbac` 解决，禁止降级回退。
- 更新中英文 README 与 [GitHub 设置指南](AZURE-GITHUB-INFRA.md)，保留本机执行作为备用。真实 OIDC 信任、环境审批、RBAC、免费 SQL 可用性及 Azure 部署尚待用户完成一次性设置后验收。本轮无手机/API 逻辑修改，也没有 Expo 或 TestFlight 发布。

## Bicep 基础设施与部署脚本 · 2026-09-14

- 新增订阅级 Bicep、独立资源组模块、精确出站 IP 的 SQL 防火墙模块，以及默认仅本机验证的 PowerShell 部署脚本。复用 `ProdRG/reticelASP`，不创建或调整计划；新增 Web App/托管身份与免费额度用尽即暂停的 SQL，不创建 Key Vault、付费网络或额外监控资源。
- `./infra/tests/bicep.Tests.ps1`：实际 Bicep 编译通过，8 项编译产物检查通过。检查资源范围、创建时父资源、托管身份、TLS、免费额度、备份保留、防火墙及无密钥输入输出。使用 Azure CLI 2.61.0 / Bicep 0.46.1，没有读取 Azure 账户或资源。
- `./infra/tests/deploy-pilot.Tests.ps1`：53 项模拟 Azure CLI 测试通过，覆盖默认不访问云端、显式审批、订阅/计划/归属校验、付费与宽泛防火墙拦截、配置漂移、Web App 或 SQL 单独创建后的重试、参数/模板快照、异常停止和清理失败时保留原始错误。测试不是实际 Azure 部署或权限验收。
- 独立复核发现普通 SQL server GET 不包含管理员子资源，已改为明确请求 `administrators/activedirectory` 扩展，并加入严格请求形状及缺失管理员拦截测试。重复部署不 PUT 已有 Web App/SQL server，不读取或重写手工配置的应用设置、密钥和 HistoryId。
- 更新中英文 README、[部署指南](AZURE-BICEP-DEPLOYMENT.md) 及原有 Azure 配置指南。未更改手机或 API 运行逻辑，未重跑无关的应用测试，未发布 Expo/TestFlight。真实免费资格、区域可用性、Azure RBAC、托管身份 SQL、Entra/Graph 和双机测试仍待部署后验证；当前清理任务每分钟访问 SQL 的行为仍须调整，避免耗尽免费额度。
- 一次早期模拟清理失败测试留下了仓库外的 GUID 临时目录，仅含测试脚本和虚构参数；宿主拒绝自动清理，未改用其他方式删除。其余本轮测试的临时快照正常清理，未触碰用户已有 `work/` 内容。

## 初版不依赖 Key Vault · 2026-09-14

- Azure 设置指南、试点契约和服务端/基础设施说明改为直接使用受限的 App Service 服务器设置保存目录删除凭据；初版不创建 Key Vault 或授予其访问角色。配置模板继续保留空密钥，不向 Git、手机/EAS、日志或部署产物加入真实凭据。SQL 托管身份、GitHub OIDC 与账户删除要求不变。
- 运行 `dotnet test server/LittleDays.FamilyApi.Tests/LittleDays.FamilyApi.Tests.csproj --configuration Release --filter FullyQualifiedName~AccountIdentityDeletionTests --no-restore`：12 项通过、0 跳过。新增测试通过实际配置/依赖注入注册目录删除提供程序并验证删除请求；HTTP 为测试桩。保留缺失配置、未解析引用、权限/网络错误不能误报删除完成的验证。
- 运行时代码仅更新注释，无逻辑或手机界面变更。未执行 Azure 部署、真实凭据配置/轮换、真实 Entra/Graph 删除或 SQL 集成测试；真实用户发布仍须完成这些适用的验收。下方较早记录中的 Key Vault 验收不再是初版前置条件。

## 首次邀请手机端准备 · 2026-09-14

- 实现完整本机 `State` 的严格快照验证、六类记录数量汇总、最多三位邮箱校验、确认前资料变化检测、进行中计时阻止、10 MiB UTF-8 限制。真实原生页面仅保存账户隔离的本机准备内容，不发送到 API；普通离线档案与记录不变。完整历史上传及主应用共享模式尚未实现，见 [Azure 交接说明](FAMILY-OWNER-ONBOARDING.md)。
- `npm run verify` 通过：TypeScript、100 项单元测试、26 项控制器/认证测试、6 项界面权限测试、9 项 owner setup / 原生持久化边界测试，共 141 项。SQLite 为实际模块配确定性测试边界，不是真机数据库验收。
- 独立复核发现并修正退出清理失败后准备内容可能恢复的问题：现在退出前的持久事务同时清空试点状态和准备内容，账户删除意图亦清理准备内容；覆盖事务回滚、重试、最终清理失败后重启登录及不同账户隔离。
- 九种 demo 场景在中文/英文、浅色/深色、320px/390px 下通过浏览器回归。新增首次邀请的邮箱规范化、取消、重新确认、创建后完整虚构历史保留和交接不更改作者；无认证/API 请求或家庭持久化，原有五类记录及照护数据逐字保持。已检查首次邀请及确认窗口截图，沿用现有蓝色主题和紧凑布局。
- 普通网页回归、网页及 iOS JavaScript/Hermes 导出通过。没有部署 Azure、操作真实家庭、发送邀请或提交 TestFlight。原生 iPhone 键盘、模态框滚动、SQLite、登录和双机共享仍需后续验证。

## 家庭界面预览 · 0.2.0 / build 18 · 2026-09-14

- 新增独立 `ui-preview` 模式，复用实际家庭界面，八种样例场景与全部操作仅在内存中模拟。独立复核确认不会挂载真实控制器，不访问认证、网络、SQLite、SecureStore 或原有宝宝资料；切换场景、重置、返回及退出均丢弃样例会话。
- `npm run verify` 通过：TypeScript、81 项单元测试（含 9 项 demo 测试）、26 项控制器/认证边界测试、6 项实际界面权限/确认流程测试。
- `npm run test:family-demo-browser` 通过：八场景 × 英文浅色 390px、英文深色 320px、中文深色 390px、中文浅色 320px；覆盖同意加入、角色权限、修改样例奶量、移除/退出、交接、关闭家庭、删除进度、重置和返回。没有非静态资源请求、账户/家庭持久化或页面异常；原有档案、喂养和照护数据保持不变。已查看窄屏深色和加入确认截图。
- 普通构建与 demo 切换曾命中 Metro 缓存；清缓存重新导出验证，文档及 CI 已要求 demo 导出使用 `--clear`。普通浏览器回归、demo 网页导出及 iOS JavaScript/Hermes 导出通过。iPhone 模态框、键盘、原生日历控件和真实安装仍需设备验收。
- 专用 EAS 原生安装包使用独立 `ui-preview` 频道；它不是 TestFlight 或生产发布，不依赖 Azure。[操作说明](FAMILY-UI-PREVIEW.md)。

## 家庭邀请流程修订 · 0.2.0 源码 · 2026-09-14

本节是按最新批准流程完成的验证；下方初始试点和 0.1.0 等结果均为历史记录。仅使用虚构数据；没有操作真实家庭、Azure 租户或用户账户。

- `npm run verify`：TypeScript、72 项单元测试、26 项控制器/原生认证边界测试、6 项中英文界面权限与确认流程测试全部通过。
- `dotnet test server/LittleDays.FamilyApi.Tests/LittleDays.FamilyApi.Tests.csproj --configuration Release`：41 项通过、0 跳过。使用本机真实 SQL Server，覆盖邮箱收件箱、接受/拒绝、作者与管理员权限、交接、退出/移除、关闭家庭、账户删除及 HTTP 授权。SQL 测试仅创建并删除工具自己的 GUID 命名数据库。Graph 测试为受控 HTTP 桩，不是实时目录删除。
- 独立复核后补充验证：旧家庭内容不能重新绑定新家庭；旧退出/移除请求不能影响新成员授权；不确定的提交结果跨重启重试仍幂等；退出清理在磁盘/凭据失败后不恢复旧队列；管理员降级及时限制写入；删除回执在退出后可查；某个目录删除失败不阻塞其他任务。空准入名单拒绝所有登录访问，但仍可查删除回执。
- EF 模型与迁移一致。v2 迁移撤销旧待接受链接邀请；禁止向下迁移删除安全屏障。数据库恢复必须先重放删除与权限撤销，再恢复服务。
- `npm run export:web`、`npm run export:ios` 通过，分别打包 376 / 911 个模块。iOS 为 JavaScript/Hermes 产物，不是 IPA 编译或签名。
- `npm run test:browser` 通过：既有本地流程、日历/历史、深色/窄屏、中英文未配置试点页，以及返回后原有本机历史保留。新增家庭交互通过控制器和界面测试桩验证；浏览器不能替代原生登录、SQLite、SecureStore 或双机验收。
- 未增加依赖；本轮未重新运行依赖漏洞审计。下方旧审计结果不能视为新的安全认证。
- **未执行 / 尚未开放**：Azure 部署、真实 Entra/Graph 登录及删除、Key Vault/托管身份、原生双机离线/退出/冲突测试、备份恢复演练、完整家庭数据同步、真实历史迁移/替换、共享照片和公开注册。原有离线数据未上传或删除。没有生成 IPA、发布 OTA 或提交 TestFlight。
- 下一步按 [Azure 设置指南](AZURE-FAMILY-PILOT-SETUP.md) 配置独立服务、更新迁移与最小运行权限、配置服务器目录删除应用，再用两个核验的虚构账户完成 iPhone 验收。真实用户发布还须落实配置/备份保留与删除、隐私披露和审核访问。

## 历史验证 · 初始家庭邀请试点 · 0.2.0 源码 · 2026-09-14

Windows、Node.js 24.19、.NET 10 和本机 SQL Server 环境；仅虚构数据。本节为本次执行结果，下方 0.1.0 等内容为历史结果，不代表本次原生设备验收。

- `npm run verify`：TypeScript、68 项单元测试、13 项试点控制器/原生认证边界测试通过。控制器测试执行实际 hook、存储与认证模块，使用确定性 React、SQLite、HTTP、SecureStore、AuthSession 测试桩，覆盖先持久保存再发送、导航恢复、退出清理失败与重试、重新认证和旧会话竞争。
- 设置 `FAMILY_TEST_SQL_CONNECTION` 后运行 `dotnet test server/LittleDays.FamilyApi.Tests`：15 项通过，使用真实 SQL Server 而非内存数据库，覆盖 JWT、邀请、并发写入、版本冲突、撤销权限、历史变更和迁移；仅创建并清理测试工具自己的 GUID 命名数据库。命令与权限见 [服务端说明](../server/README.md)。
- `npm run export:web` 和 `npm run export:ios` 通过。iOS 为 JavaScript/Hermes 导出，不是 IPA 编译、签名或真机验证。
- `npm run test:browser` 通过：既有本机流程、日历/历史、深色与窄屏，以及中英文未配置试点页面、禁止网页登录、返回后本机历史保留。浏览器未验证原生登录、分享或 SQLite。
- 依赖检查：`npm audit` 为 12 项 moderate、0 high、0 critical；来自既有 `uuid@7.0.3 → xcode@3.0.1 → Expo` 工具链，相关版本与本次改动前一致。未强制降级 Expo；兼容的依赖修复仍需跟进，不能将本次结果称为完整安全认证。服务端依赖审计未报告已知漏洞。
- **未执行**：Azure 资源创建/部署、真实 Entra 邮箱验证码登录、托管身份连接 Azure SQL、两部 iPhone 的原生离线/冲突/撤销验收，以及 Azure 数据库恢复演练。当前仍是独立、仅虚构数据的受控试点，原有宝宝资料不会上传。没有生成新 IPA、发布 OTA 或提交 TestFlight。
- 下一步按 [Azure 设置指南](AZURE-FAMILY-PILOT-SETUP.md) 配置服务与两个核验账户，安装新的 0.2.0 原生构建并完成双机检查。公开或外部 TestFlight 发布还需账户/家庭删除、保留策略、隐私披露和审核访问安排。

## 历史验证 · 0.1.0

执行环境：Linux、Node.js 24.19、Expo SDK 57。测试数据为虚构数据；docs 中预览图不包含用户真实记录。

## 已通过

- TypeScript：`npm run typecheck`。
- 21 项自动测试：`npm test`。包含备份往返、无效版本/字段/日期/数值、重复 ID、重复进行中睡眠、跨午夜、夏令时、重叠睡眠去重、尿布混合口径、日龄、随最新喂养开始时间计算提醒、提醒设置回填、WHO 六组数据与官方锚点。
- `expo export --platform ios`：838 个模块生成 Hermes 资源包。
- `expo export --platform web`：网页生产资源生成成功。
- Chromium 浏览器操作回归：档案填写，五类记录，重启后记录与睡眠计时恢复，错误输入拦截，编辑、删除/撤销，曲线，JSON 导出，损坏备份拦截，替换/恢复副本，深色模式，夏令时重复小时仅编辑备注不改变原时间戳，启动数据损坏后的恢复入口。
- 390×844 手机宽度无横向溢出、无页面运行时错误。已人工查看浅色首页、深色首页和成长页截图。

浏览器回归使用 `.web.ts` 存储/文件实现，不代表原生 SQLite 或系统通知测试。

## 重跑浏览器回归

```powershell
npm run export:web
npx playwright install chromium
node tests/browser.mjs
```

脚本拦截 `little-days.test` 并提供本地产物，不连接外部站点，不需要启动 HTTP 服务器。Linux 无中文字体时可设置 `SCREENSHOT_FONT_DIR` 为解压后的 `@fontsource/noto-sans-sc` 目录，仅供截图渲染。此字体不打入手机应用，iPhone 使用系统字体。

## iPhone 真机验收清单（尚未执行）

1. 安装签名构建；创建宝宝档案和每一种记录。
2. 启动睡眠，锁屏、结束进程、重开，确认开始时间未变；点击醒了后时长合理。
3. 飞行模式下新增、编辑、删除记录，重启后仍存在。
4. 验证日期选择器、跨午夜睡眠、错误结束时间、键盘遮挡和较大系统字体。
5. 设置一分钟后本地提醒，允许权限，前台/后台/锁屏分别验证；检查每日提醒、静音、取消和系统专注模式。为喂养设置“随最新喂养”提醒，新增、编辑、删除最新一条喂养记录后，确认计划时间始终为最新开始时间加上设定间隔；离开并重新进入“我的”，确认标题、方式、间隔和静音开关均回填。
6. 导出至“文件”，重新导入，确认条数/数据；导入损坏备份不覆盖原始数据；替换后可恢复上一份。
7. 比较测试日期上的 WHO 曲线与官方数据，检查 kg/cm 单位。
8. 独立安装包关闭 PC 后可启动、查看和记录；Expo Go 不作为独立安装验收。

## 明确的产品边界

- 本版本支持从现在开始的一次性提醒、每天固定时间提醒，以及随最新喂养开始时间自动重置的提醒；不包含免打扰时段自动顺延。
- 不含亲喂实时独立计时器（可填写开始/结束时间）、白天/夜间睡眠分组、每日与每月自动报告。
- 手机本地 SQLite 的事务行为依据 Expo API 实现，尚未在原生运行时验证。
- 本交付未签名，没有生成 IPA，也没有在用户 PC 安装任何程序。

## 界面修订回归

新浏览器脚本验证首页没有最近记录、记录页没有打叉控件、每日250mL/21分钟与3小时1分间隔、单位切换、编辑、删除撤销、睡眠/尿布汇总、里程碑隐藏且旧数据保留、成长测量入口和340px宽度无横向溢出。17项数据单元测试继续通过。iPhone真机验收状态不变。

## Baby Blue 视觉更新

TypeScript 检查、网页操作回归通过；已检查390px实际渲染首页。主卡片使用浅蓝配深蓝文字，辅助卡片为白底柔和分类色，表单/统计及夜间模式同步改色。iOS资源包重新导出，原生真机验收状态不变。
