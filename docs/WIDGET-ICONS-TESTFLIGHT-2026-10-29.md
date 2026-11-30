# Home widget elapsed icons — TestFlight88

Owner requested TestFlight distribution of the two reviewed local changes:
Home elapsed phrases become bottle/moon icons plus hours/minutes, and Home
totals/elapsed values are no longer marked privacy-sensitive. Full accessible
descriptions, file protection, expiry/access guards, calculations, metric
headings, caption fonts and Lock Screen presentation remain unchanged. This
does not establish the cause or resolution of intermittent grey placeholders.

## Frozen candidate

- Version/runtime0.2.8, staged build87 increments locally to88; store distribution,
  production environment, OTAoff. No EAS cloud build is used.
- Base87 tree`2d2df195b8bb4684f9339b1fe3fd9c7cf6b94596`.
- New tree`9a72e0dcd2041bdcf211a4a2320454ee5ba63f20`,541 files.
- Exactly three changed paths: app.json, plugins/tests/today-widget.test.cjs,
  widgets/TodayWidget.swift. Other dirty checkout changes are not packaged.
- Source archive SHA256:
  `8a279f7f788d7161e9b7abb84bc1290c524c7c87dca416ec330b015db90c8358`.
- Widget SHA256:
  `d3dee14bda3b0c7fe8cfd27344020a2fc4edaa1f8e26672a0d255fb98b446259`.
- Helpers/receipts: `work/widget-icons-release-20261029/`.

Fresh Apple/Expo preflight confirms all five production public fields, latest87
and unused88. Public0.2.7(86) remains READY_FOR_SALE. Existing0.2.8(87) review
remains WAITING_FOR_REVIEW with AFTER_APPROVAL policy. Neither is replaced by
this TestFlight request. Only the existing Team (Expo) and Early Birds internal
group membership will be written if needed; externally managed groups are left
alone. No backend, privacy-disclosure, commerce, signing-credential or GitHub
publication change is part of this request.

## Verification and delivery

Local scoped widget checks pass13/13; iPhoneOS16.4 extension typecheck passes.
The no-privacy-marker preview was rendered on the connected physical iPhone;
normal and privacy-redacted PNGs are identical, while normal loading placeholders
still apply. Icon previews cover Chinese/English, Light/Dark, awake/asleep and
missing anchors. Physical icon-preview launch was refused after the phone locked,
so those renderings use the isolated native simulator host. Medium AX5 keeps
elapsed values visible; small extreme-Dynamic-Type clipping remains unverified/
unresolved. Actual WidgetKit hosting and grey-state recurrence are not proven fixed.

Source frozen23:14:44UTC28October /10:14:44Melbourne29October. Frozen npm
verification is running. Local production archive, artifact/source/signature/
configuration/Hermes/symbol inspection, direct Apple validation/upload,
processing and tester availability remain pending at this checkpoint.

23:16:35UTC28October: frozen npm verification passes1,195 checks, exit0.
Log SHA256 `b57ef419d9a4074de8402072162e09378632edbab2118281a61a348ee1549f92`.
All541 frozen blobs/source archive and all10 helper syntax checks pass. Exact
diff review confirms only the requested visual changes, their tests and build
number; the local production archive is starting with existing credentials.

23:23:57UTC28October: local archive completed. IPA SHA256
`26f9456f7ab3992e1f300f690828a2b8b0cbe20ebeb3dfaf48225870618d341e`.
The build hook passed21 widget/bridge and35 Watch Swift tests. Normalized Expo
Doctor19/21 diagnostics exactly match87 (existing splash schema field and patch
version recommendations); no unrelated dependency/config changes were made.

23:24:51UTC: signed-artifact inspection passes all three targets, existing
profiles/team/App Group,12 catalogs,0.2.8(88), runtime0.2.8/OTAoff, production
fields, source/generated-source parity, Home elapsed icons and absence of Home
privacy markers. Signed Hermes matches recompilation and retains AI/family
guards. Native symbols match; dSYM SHA256
`5a25fe8f8416fb772f124e0eb325e8a31593d57f50c879161593f0ca10fa0b8c`.
Only the three operation-owned temporary P12 copies were removed; EAS cleaned
the temporary keychain/profiles, and managed credentials remain unchanged.
Direct Apple validation is starting; upload/processing/availability are pending.

23:26:42UTC28October /10:26:42Melbourne29October: Apple archive validation
succeeded without errors for the inspected IPA hash. Direct upload is starting.
Delivery/processing/internal tester availability remain separate pending gates.

23:28:27UTC28October /10:28:27Melbourne29October: direct upload succeeded
without errors, delivery`fc246ded-6f2d-4aef-b14c-0faa31587027`, matching the
inspected IPA SHA256. Apple processing/internal availability remain pending.
Do not repeat this accepted upload while processing.

**Completed23:32:06UTC28October /10:32:06Melbourne29October:** delivery
COMPLETE with no errors/warnings; **0.2.8(88)** build
`fc246ded-6f2d-4aef-b14c-0faa31587027` is VALID/IN_BETA_TESTING in both
existing internal Team (Expo) and Early Birds groups. Both memberships were
already attached when processing completed; no group/tester write was needed.
External state is READY_FOR_BETA_SUBMISSION; no external review/group was added.
The previously externally managed87 membership was left alone.

Final readback confirms public0.2.7(86) remains READY_FOR_SALE and the existing
0.2.8(87) submission remains WAITING_FOR_REVIEW, with both build relationships
and AFTER_APPROVAL policies unchanged. No backend deployment, App Store review
replacement, GitHub publication or permanent credential change occurred.

Update normally through TestFlight and open the app once to publish the latest
widget snapshot. Upload, processing and internal distribution are complete;
actual-device WidgetKit hosting/layout and grey-placeholder recurrence remain
device-acceptance checks. This release is not a proven grey-placeholder remedy.
