import type { SupportMessageKey } from "./messages";
import type { SupportedLocale } from "../locales";

type PurchaseAlias =
  | "support.purchase.pending"
  | "support.purchase.finalizing"
  | "support.purchase.success"
  | "support.purchase.error.ambiguous";
type Catalog = Record<Exclude<SupportMessageKey, PurchaseAlias>, string>;
type TranslatedLocale = Exclude<SupportedLocale, "en" | "zh-Hans">;

// Purchase notifications and the screen describe the same state. Keep their
// language identical instead of maintaining two subtly different translations.
function withPurchaseMessages(
  catalog: Catalog,
): Record<SupportMessageKey, string> {
  return {
    ...catalog,
    "support.purchase.pending": catalog["support.status.pending"],
    "support.purchase.finalizing": catalog["support.status.processing"],
    "support.purchase.success": catalog["support.status.success"],
    "support.purchase.error.ambiguous": catalog["support.status.uncertain"],
  };
}

export const localizedSupportMessages: Record<
  TranslatedLocale,
  Record<SupportMessageKey, string>
> = {
  "zh-Hant": withPurchaseMessages({
    "support.back": "返回「我的」",
    "support.title": "請我喝杯咖啡",
    "support.intro": "如果成長小記對你有幫助，可以留下一點心意。",
    "support.essential": "自願、單次支持，不會訂閱或解鎖額外功能。",
    "support.options.title": "選擇支持金額",
    "support.options.accessibilityLabel": "支持金額",
    "support.product.small": "小小心意",
    "support.product.coffee": "一杯咖啡",
    "support.product.generous": "多一份支持",
    "support.product.loading": "正在讀取價格",
    "support.product.unavailable": "暫時無法使用",
    "support.product.accessibilityLabel": "{name}，{price}",
    "support.product.selectHint": "選擇這個支持金額；此時不會開始付款。",
    "support.action.select": "請先選擇金額",
    "support.action.support": "支持 {price}",
    "support.action.loading": "正在讀取支持選項",
    "support.action.checkingPrice": "正在核對價格",
    "support.action.unavailable": "暫時無法支持",
    "support.action.purchasing": "正在開啟 Apple 付款",
    "support.action.pending": "等待批准",
    "support.action.purchaseHint": "開啟 Apple 的付款確認頁面。",
    "support.action.reload": "重新載入選項",
    "support.action.checkStatus": "檢查購買狀態",
    "support.link.errorTitle": "無法開啟 Apple 支援",
    "support.link.error": "請檢查網路連線後再試一次。",
    "support.status.loading": "正在讀取支持選項…",
    "support.status.checkingPrice": "正在向 Apple 核對最新價格…",
    "support.status.priceChanged":
      "價格或貨幣已變更。請先確認更新後的金額，再繼續。",
    "support.status.priceUnavailable":
      "無法確認最新價格。請重新載入選項後再試一次。付款尚未開始。",
    "support.status.unavailable": "目前無法使用支持購買。",
    "support.status.purchasing": "正在開啟 Apple 付款頁面…",
    "support.status.pending": "正在等待批准。你可以繼續使用 App。",
    "support.status.success": "謝謝你支持成長小記。",
    "support.status.error": "購買未完成。你可以重新選擇金額後再試。",
    "support.status.uncertain":
      "暫時無法確認結果。再次嘗試前，請先查看 Apple 購買記錄。",
    "support.status.verification": "無法驗證這筆購買，因此尚未確認為支持。",
    "support.status.processing":
      "購買已確認，但處理尚未完成。你不需要再次付款。",
    "support.about.title": "關於支持",
    "support.about.oneTime": "每次支持都是可重複選擇的單次付款，不是訂閱。",
    "support.about.appleBilling":
      "付款由 Apple 管理。成長小記不會收到你的銀行卡或 Apple 帳號詳細資訊。",
    "support.about.noBenefits": "支持不會解鎖功能，也不會改變 App 的使用方式。",
    "support.about.history": "你可以在 Apple 購買記錄中查看已完成的付款。",
    "support.about.historyAction": "查看 Apple 購買記錄",
    "support.about.refund":
      "你可以向 Apple 申請退款協助；是否符合退款條件由 Apple 決定。",
    "support.about.refundAction": "申請退款協助",
  }),
  fr: withPurchaseMessages({
    "support.back": "Retour à Plus",
    "support.title": "Offrez-moi un café",
    "support.intro":
      "My Little Days vous plaît ? Vous pouvez laisser un petit merci.",
    "support.essential":
      "Soutien facultatif et ponctuel. Sans abonnement ni fonctionnalité à débloquer.",
    "support.options.title": "Choisir un montant",
    "support.options.accessibilityLabel": "Montants de soutien",
    "support.product.small": "Un petit merci",
    "support.product.coffee": "Un café",
    "support.product.generous": "Un grand merci",
    "support.product.loading": "Chargement du prix",
    "support.product.unavailable": "Indisponible",
    "support.product.accessibilityLabel": "{name}, {price}",
    "support.product.selectHint":
      "Sélectionne ce montant. Le paiement ne commence pas encore.",
    "support.action.select": "Choisir un montant",
    "support.action.support": "Soutenir à hauteur de {price}",
    "support.action.loading": "Chargement des options",
    "support.action.checkingPrice": "Vérification du prix",
    "support.action.unavailable": "Soutien indisponible",
    "support.action.purchasing": "Ouverture du paiement Apple",
    "support.action.pending": "En attente d’approbation",
    "support.action.purchaseHint": "Ouvre la confirmation de paiement Apple.",
    "support.action.reload": "Recharger les options",
    "support.action.checkStatus": "Vérifier l’état de l’achat",
    "support.link.errorTitle": "Impossible d’ouvrir l’assistance Apple",
    "support.link.error": "Vérifiez votre connexion et réessayez.",
    "support.status.loading": "Chargement des options de soutien…",
    "support.status.checkingPrice":
      "Vérification du dernier prix auprès d’Apple…",
    "support.status.priceChanged":
      "Le prix ou la devise a changé. Vérifiez le nouveau montant avant de continuer.",
    "support.status.priceUnavailable":
      "Impossible de confirmer le dernier prix. Rechargez les options et réessayez. Le paiement n’a pas commencé.",
    "support.status.unavailable":
      "Les achats de soutien sont indisponibles pour le moment.",
    "support.status.purchasing": "Ouverture de la fenêtre de paiement Apple…",
    "support.status.pending":
      "En attente d’approbation. Vous pouvez continuer à utiliser l’app.",
    "support.status.success": "Merci de soutenir My Little Days.",
    "support.status.error":
      "L’achat n’a pas pu aboutir. Vous pouvez choisir un montant et réessayer.",
    "support.status.uncertain":
      "Le résultat n’a pas encore pu être confirmé. Consultez votre historique d’achats Apple avant de réessayer.",
    "support.status.verification":
      "Cet achat n’a pas pu être vérifié et n’a donc pas été reconnu comme soutien.",
    "support.status.processing":
      "Votre achat est confirmé, mais son traitement n’est pas terminé. Vous n’avez pas besoin de payer à nouveau.",
    "support.about.title": "À propos du soutien",
    "support.about.oneTime":
      "Chaque achat de soutien est un paiement ponctuel renouvelable. Ce n’est pas un abonnement.",
    "support.about.appleBilling":
      "Apple gère la facturation. My Little Days ne reçoit ni vos données de carte ni celles de votre compte Apple.",
    "support.about.noBenefits":
      "Le soutien ne débloque aucune fonctionnalité et ne change pas le fonctionnement de l’app.",
    "support.about.history":
      "Vous pouvez consulter les paiements effectués dans votre historique d’achats Apple.",
    "support.about.historyAction": "Voir les achats Apple",
    "support.about.refund":
      "Vous pouvez demander à Apple de l’aide pour un remboursement. Apple en détermine l’éligibilité.",
    "support.about.refundAction": "Aide au remboursement",
  }),
  de: withPurchaseMessages({
    "support.back": "Zurück zu Mehr",
    "support.title": "Spendier mir einen Kaffee",
    "support.intro":
      "Gefällt dir My Little Days? Du kannst ein kleines Dankeschön hinterlassen.",
    "support.essential":
      "Freiwillige, einmalige Unterstützung. Kein Abo und keine zusätzlichen Funktionen.",
    "support.options.title": "Betrag auswählen",
    "support.options.accessibilityLabel": "Unterstützungsbeträge",
    "support.product.small": "Kleines Dankeschön",
    "support.product.coffee": "Ein Kaffee",
    "support.product.generous": "Großes Dankeschön",
    "support.product.loading": "Preis wird geladen",
    "support.product.unavailable": "Nicht verfügbar",
    "support.product.accessibilityLabel": "{name}, {price}",
    "support.product.selectHint":
      "Wählt diesen Betrag aus. Die Zahlung beginnt noch nicht.",
    "support.action.select": "Betrag auswählen",
    "support.action.support": "Mit {price} unterstützen",
    "support.action.loading": "Optionen werden geladen",
    "support.action.checkingPrice": "Preis wird geprüft",
    "support.action.unavailable": "Unterstützung nicht verfügbar",
    "support.action.purchasing": "Apple-Zahlung wird geöffnet",
    "support.action.pending": "Genehmigung ausstehend",
    "support.action.purchaseHint": "Öffnet Apples Zahlungsbestätigung.",
    "support.action.reload": "Optionen neu laden",
    "support.action.checkStatus": "Kaufstatus prüfen",
    "support.link.errorTitle": "Apple Support konnte nicht geöffnet werden",
    "support.link.error": "Prüfe deine Verbindung und versuche es erneut.",
    "support.status.loading": "Optionen werden geladen…",
    "support.status.checkingPrice": "Aktueller Preis wird bei Apple geprüft…",
    "support.status.priceChanged":
      "Preis oder Währung hat sich geändert. Prüfe den aktualisierten Betrag, bevor du fortfährst.",
    "support.status.priceUnavailable":
      "Der aktuelle Preis konnte nicht bestätigt werden. Lade die Optionen neu und versuche es erneut. Die Zahlung wurde noch nicht gestartet.",
    "support.status.unavailable":
      "Unterstützungskäufe sind derzeit nicht verfügbar.",
    "support.status.purchasing": "Apples Zahlungsfenster wird geöffnet…",
    "support.status.pending":
      "Die Genehmigung steht aus. Du kannst die App weiter nutzen.",
    "support.status.success": "Danke, dass du My Little Days unterstützt.",
    "support.status.error":
      "Der Kauf konnte nicht abgeschlossen werden. Wähle einen Betrag und versuche es erneut.",
    "support.status.uncertain":
      "Das Ergebnis konnte noch nicht bestätigt werden. Prüfe vor einem erneuten Versuch deine Apple-Kaufhistorie.",
    "support.status.verification":
      "Dieser Kauf konnte nicht verifiziert werden und wurde daher noch nicht als Unterstützung bestätigt.",
    "support.status.processing":
      "Dein Kauf wurde bestätigt, aber noch nicht fertig verarbeitet. Du musst nicht erneut bezahlen.",
    "support.about.title": "Über die Unterstützung",
    "support.about.oneTime":
      "Jeder Unterstützungskauf ist eine einmalige Zahlung, die du wiederholen kannst. Es ist kein Abo.",
    "support.about.appleBilling":
      "Apple übernimmt die Abrechnung. My Little Days erhält keine Karten- oder Apple-Account-Daten.",
    "support.about.noBenefits":
      "Die Unterstützung schaltet keine Funktionen frei und ändert nichts an der Nutzung der App.",
    "support.about.history":
      "Abgeschlossene Zahlungen findest du in deiner Apple-Kaufhistorie.",
    "support.about.historyAction": "Apple-Kaufhistorie ansehen",
    "support.about.refund":
      "Du kannst Apple um Hilfe bei einer Rückerstattung bitten. Apple entscheidet, ob der Kauf dafür infrage kommt.",
    "support.about.refundAction": "Hilfe zur Rückerstattung",
  }),
  es: withPurchaseMessages({
    "support.back": "Volver a Más",
    "support.title": "Invítame a un café",
    "support.intro":
      "¿Te gusta My Little Days? Puedes dejar un pequeño agradecimiento.",
    "support.essential":
      "Apoyo opcional y puntual. Sin suscripción ni funciones adicionales.",
    "support.options.title": "Elige un importe",
    "support.options.accessibilityLabel": "Importes de apoyo",
    "support.product.small": "Un pequeño gracias",
    "support.product.coffee": "Un café",
    "support.product.generous": "Un gran gracias",
    "support.product.loading": "Cargando precio",
    "support.product.unavailable": "No disponible",
    "support.product.accessibilityLabel": "{name}, {price}",
    "support.product.selectHint":
      "Selecciona este importe. El pago aún no se inicia.",
    "support.action.select": "Elige un importe",
    "support.action.support": "Apoyar con {price}",
    "support.action.loading": "Cargando opciones",
    "support.action.checkingPrice": "Comprobando el precio",
    "support.action.unavailable": "Apoyo no disponible",
    "support.action.purchasing": "Abriendo el pago de Apple",
    "support.action.pending": "Pendiente de aprobación",
    "support.action.purchaseHint": "Abre la confirmación de pago de Apple.",
    "support.action.reload": "Recargar opciones",
    "support.action.checkStatus": "Comprobar la compra",
    "support.link.errorTitle": "No se pudo abrir el soporte de Apple",
    "support.link.error": "Comprueba tu conexión e inténtalo de nuevo.",
    "support.status.loading": "Cargando opciones de apoyo…",
    "support.status.checkingPrice": "Comprobando el precio actual con Apple…",
    "support.status.priceChanged":
      "El precio o la moneda ha cambiado. Revisa el importe actualizado antes de continuar.",
    "support.status.priceUnavailable":
      "No se pudo confirmar el precio actual. Recarga las opciones e inténtalo de nuevo. El pago no se ha iniciado.",
    "support.status.unavailable":
      "Las compras de apoyo no están disponibles en este momento.",
    "support.status.purchasing": "Abriendo la ventana de pago de Apple…",
    "support.status.pending":
      "Pendiente de aprobación. Puedes seguir usando la app.",
    "support.status.success": "Gracias por apoyar My Little Days.",
    "support.status.error":
      "No se pudo completar la compra. Puedes elegir un importe e intentarlo de nuevo.",
    "support.status.uncertain":
      "Aún no pudimos confirmar el resultado. Revisa tu historial de compras de Apple antes de volver a intentarlo.",
    "support.status.verification":
      "No pudimos verificar esta compra, por lo que aún no se ha reconocido como apoyo.",
    "support.status.processing":
      "La compra está confirmada, pero el procesamiento no ha terminado. No necesitas pagar de nuevo.",
    "support.about.title": "Acerca del apoyo",
    "support.about.oneTime":
      "Cada compra de apoyo es un pago único que puedes repetir. No es una suscripción.",
    "support.about.appleBilling":
      "Apple gestiona los pagos. My Little Days no recibe los datos de tu tarjeta ni de tu cuenta de Apple.",
    "support.about.noBenefits":
      "El apoyo no desbloquea funciones ni cambia el funcionamiento de la app.",
    "support.about.history":
      "Puedes consultar los pagos completados en tu historial de compras de Apple.",
    "support.about.historyAction": "Ver compras de Apple",
    "support.about.refund":
      "Puedes pedir ayuda a Apple para un reembolso. Apple decide si la compra cumple los requisitos.",
    "support.about.refundAction": "Ayuda con reembolsos",
  }),
  it: withPurchaseMessages({
    "support.back": "Torna ad Altro",
    "support.title": "Offrimi un caffè",
    "support.intro":
      "Ti piace My Little Days? Puoi lasciare un piccolo ringraziamento.",
    "support.essential":
      "Sostegno facoltativo e una tantum. Nessun abbonamento o funzione da sbloccare.",
    "support.options.title": "Scegli un importo",
    "support.options.accessibilityLabel": "Importi di sostegno",
    "support.product.small": "Un piccolo grazie",
    "support.product.coffee": "Un caffè",
    "support.product.generous": "Un grande grazie",
    "support.product.loading": "Caricamento del prezzo",
    "support.product.unavailable": "Non disponibile",
    "support.product.accessibilityLabel": "{name}, {price}",
    "support.product.selectHint":
      "Seleziona questo importo. Il pagamento non inizia ancora.",
    "support.action.select": "Scegli un importo",
    "support.action.support": "Sostieni con {price}",
    "support.action.loading": "Caricamento delle opzioni",
    "support.action.checkingPrice": "Verifica del prezzo",
    "support.action.unavailable": "Sostegno non disponibile",
    "support.action.purchasing": "Apertura del pagamento Apple",
    "support.action.pending": "In attesa di approvazione",
    "support.action.purchaseHint": "Apre la conferma di pagamento di Apple.",
    "support.action.reload": "Ricarica le opzioni",
    "support.action.checkStatus": "Verifica lo stato dell’acquisto",
    "support.link.errorTitle": "Impossibile aprire il supporto Apple",
    "support.link.error": "Controlla la connessione e riprova.",
    "support.status.loading": "Caricamento delle opzioni di sostegno…",
    "support.status.checkingPrice": "Verifica del prezzo aggiornato con Apple…",
    "support.status.priceChanged":
      "Il prezzo o la valuta sono cambiati. Controlla l’importo aggiornato prima di continuare.",
    "support.status.priceUnavailable":
      "Impossibile confermare il prezzo aggiornato. Ricarica le opzioni e riprova. Il pagamento non è iniziato.",
    "support.status.unavailable":
      "Gli acquisti di sostegno non sono disponibili al momento.",
    "support.status.purchasing":
      "Apertura della finestra di pagamento di Apple…",
    "support.status.pending":
      "In attesa di approvazione. Puoi continuare a usare l’app.",
    "support.status.success": "Grazie per il tuo sostegno a My Little Days.",
    "support.status.error":
      "Impossibile completare l’acquisto. Puoi scegliere un importo e riprovare.",
    "support.status.uncertain":
      "Non è stato ancora possibile confermare l’esito. Controlla la cronologia acquisti Apple prima di riprovare.",
    "support.status.verification":
      "Non è stato possibile verificare questo acquisto, quindi non è ancora stato riconosciuto come sostegno.",
    "support.status.processing":
      "L’acquisto è confermato, ma l’elaborazione non è terminata. Non devi pagare di nuovo.",
    "support.about.title": "Informazioni sul sostegno",
    "support.about.oneTime":
      "Ogni acquisto di sostegno è un pagamento una tantum che puoi ripetere. Non è un abbonamento.",
    "support.about.appleBilling":
      "Apple gestisce i pagamenti. My Little Days non riceve i dati della tua carta o del tuo Apple Account.",
    "support.about.noBenefits":
      "Il sostegno non sblocca funzioni né modifica il funzionamento dell’app.",
    "support.about.history":
      "Puoi consultare i pagamenti completati nella cronologia acquisti Apple.",
    "support.about.historyAction": "Vedi gli acquisti Apple",
    "support.about.refund":
      "Puoi chiedere assistenza ad Apple per un rimborso. Apple decide se l’acquisto è idoneo.",
    "support.about.refundAction": "Assistenza per un rimborso",
  }),
  ja: withPurchaseMessages({
    "support.back": "「その他」に戻る",
    "support.title": "コーヒーで応援",
    "support.intro":
      "My Little Daysがお役に立てたら、ちょっとした応援をいただけます。",
    "support.essential":
      "任意の1回ごとの応援です。サブスクリプションや機能の追加はありません。",
    "support.options.title": "金額を選ぶ",
    "support.options.accessibilityLabel": "応援の金額",
    "support.product.small": "小さなありがとう",
    "support.product.coffee": "コーヒー1杯",
    "support.product.generous": "大きなありがとう",
    "support.product.loading": "価格を読み込み中",
    "support.product.unavailable": "利用できません",
    "support.product.accessibilityLabel": "{name}、{price}",
    "support.product.selectHint":
      "この金額を選びます。まだ支払いは始まりません。",
    "support.action.select": "金額を選ぶ",
    "support.action.support": "{price}で応援する",
    "support.action.loading": "応援の選択肢を読み込み中",
    "support.action.checkingPrice": "価格を確認中",
    "support.action.unavailable": "現在は応援できません",
    "support.action.purchasing": "Appleの支払い画面を開いています",
    "support.action.pending": "承認待ち",
    "support.action.purchaseHint": "Appleの支払い確認画面を開きます。",
    "support.action.reload": "選択肢を再読み込み",
    "support.action.checkStatus": "購入状況を確認",
    "support.link.errorTitle": "Appleサポートを開けませんでした",
    "support.link.error": "接続を確認して、もう一度お試しください。",
    "support.status.loading": "応援の選択肢を読み込み中…",
    "support.status.checkingPrice": "Appleに最新の価格を確認しています…",
    "support.status.priceChanged":
      "価格または通貨が変わりました。更新された金額を確認してから続けてください。",
    "support.status.priceUnavailable":
      "最新の価格を確認できませんでした。選択肢を再読み込みして、もう一度お試しください。支払いはまだ始まっていません。",
    "support.status.unavailable": "現在、応援の購入は利用できません。",
    "support.status.purchasing": "Appleの支払い画面を開いています…",
    "support.status.pending": "承認を待っています。アプリは引き続き使えます。",
    "support.status.success":
      "My Little Daysを応援していただき、ありがとうございます。",
    "support.status.error":
      "購入を完了できませんでした。金額を選んで、もう一度お試しください。",
    "support.status.uncertain":
      "まだ結果を確認できません。再度試す前にAppleの購入履歴を確認してください。",
    "support.status.verification":
      "この購入を検証できなかったため、応援としてまだ確認されていません。",
    "support.status.processing":
      "購入は確認されましたが、処理はまだ完了していません。再度支払う必要はありません。",
    "support.about.title": "応援について",
    "support.about.oneTime":
      "応援はその都度行う1回限りの支払いで、繰り返し購入できます。サブスクリプションではありません。",
    "support.about.appleBilling":
      "支払いはAppleが管理します。My Little DaysがカードやApple Accountの詳細を受け取ることはありません。",
    "support.about.noBenefits":
      "応援によって機能が追加されたり、アプリの使い方が変わったりすることはありません。",
    "support.about.history": "完了した支払いはAppleの購入履歴で確認できます。",
    "support.about.historyAction": "Appleの購入履歴を見る",
    "support.about.refund":
      "返金についてAppleに相談できます。返金の対象になるかはAppleが判断します。",
    "support.about.refundAction": "返金について相談",
  }),
  ko: withPurchaseMessages({
    "support.back": "‘더 보기’로 돌아가기",
    "support.title": "커피 한 잔으로 응원하기",
    "support.intro":
      "My Little Days가 도움이 되셨나요? 작은 감사의 마음을 전할 수 있어요.",
    "support.essential":
      "선택 사항인 일회성 후원입니다. 구독이나 추가 기능은 없습니다.",
    "support.options.title": "금액 선택",
    "support.options.accessibilityLabel": "후원 금액",
    "support.product.small": "작은 감사",
    "support.product.coffee": "커피 한 잔",
    "support.product.generous": "큰 감사",
    "support.product.loading": "가격 불러오는 중",
    "support.product.unavailable": "이용 불가",
    "support.product.accessibilityLabel": "{name}, {price}",
    "support.product.selectHint":
      "이 후원 금액을 선택합니다. 아직 결제는 시작되지 않습니다.",
    "support.action.select": "금액 선택",
    "support.action.support": "{price} 후원하기",
    "support.action.loading": "후원 옵션 불러오는 중",
    "support.action.checkingPrice": "가격 확인 중",
    "support.action.unavailable": "후원 이용 불가",
    "support.action.purchasing": "Apple 결제 여는 중",
    "support.action.pending": "승인 대기 중",
    "support.action.purchaseHint": "Apple 결제 확인 화면을 엽니다.",
    "support.action.reload": "옵션 다시 불러오기",
    "support.action.checkStatus": "구매 상태 확인",
    "support.link.errorTitle": "Apple 지원을 열 수 없습니다",
    "support.link.error": "연결을 확인하고 다시 시도하세요.",
    "support.status.loading": "후원 옵션 불러오는 중…",
    "support.status.checkingPrice": "Apple에 최신 가격을 확인하는 중…",
    "support.status.priceChanged":
      "가격 또는 통화가 변경되었습니다. 변경된 금액을 확인한 후 계속하세요.",
    "support.status.priceUnavailable":
      "최신 가격을 확인하지 못했습니다. 옵션을 다시 불러온 후 다시 시도하세요. 결제는 아직 시작되지 않았습니다.",
    "support.status.unavailable": "지금은 후원 구매를 이용할 수 없습니다.",
    "support.status.purchasing": "Apple 결제 화면 여는 중…",
    "support.status.pending":
      "승인을 기다리고 있습니다. 앱은 계속 사용할 수 있습니다.",
    "support.status.success": "My Little Days를 후원해 주셔서 감사합니다.",
    "support.status.error":
      "구매를 완료하지 못했습니다. 금액을 선택하고 다시 시도할 수 있습니다.",
    "support.status.uncertain":
      "아직 결과를 확인하지 못했습니다. 다시 시도하기 전에 Apple 구입 내역을 확인하세요.",
    "support.status.verification":
      "이 구매를 검증하지 못해 아직 후원으로 확인되지 않았습니다.",
    "support.status.processing":
      "구매는 확인되었지만 처리가 아직 끝나지 않았습니다. 다시 결제할 필요는 없습니다.",
    "support.about.title": "후원 안내",
    "support.about.oneTime":
      "후원은 매번 한 번만 결제되며 반복 구매할 수 있습니다. 구독이 아닙니다.",
    "support.about.appleBilling":
      "결제는 Apple이 관리합니다. My Little Days는 카드나 Apple 계정의 상세 정보를 받지 않습니다.",
    "support.about.noBenefits":
      "후원으로 기능이 추가되거나 앱의 사용 방식이 달라지지 않습니다.",
    "support.about.history":
      "완료된 결제는 Apple 구입 내역에서 확인할 수 있습니다.",
    "support.about.historyAction": "Apple 구입 내역 보기",
    "support.about.refund":
      "Apple에 환불 도움을 요청할 수 있습니다. 환불 가능 여부는 Apple이 결정합니다.",
    "support.about.refundAction": "환불 도움 요청",
  }),
  hi: withPurchaseMessages({
    "support.back": "“अधिक” पर वापस जाएँ",
    "support.title": "एक कॉफ़ी से सहयोग करें",
    "support.intro":
      "My Little Days उपयोगी लग रहा है? आप एक छोटा-सा धन्यवाद दे सकते हैं।",
    "support.essential":
      "वैकल्पिक, एक बार का सहयोग। कोई सदस्यता या अतिरिक्त सुविधाएँ नहीं।",
    "support.options.title": "राशि चुनें",
    "support.options.accessibilityLabel": "सहयोग की राशियाँ",
    "support.product.small": "छोटा-सा धन्यवाद",
    "support.product.coffee": "एक कॉफ़ी",
    "support.product.generous": "बड़ा धन्यवाद",
    "support.product.loading": "कीमत लोड हो रही है",
    "support.product.unavailable": "उपलब्ध नहीं",
    "support.product.accessibilityLabel": "{name}, {price}",
    "support.product.selectHint":
      "सहयोग की यह राशि चुनता है। भुगतान अभी शुरू नहीं होगा।",
    "support.action.select": "राशि चुनें",
    "support.action.support": "{price} का सहयोग करें",
    "support.action.loading": "सहयोग के विकल्प लोड हो रहे हैं",
    "support.action.checkingPrice": "कीमत जाँची जा रही है",
    "support.action.unavailable": "सहयोग उपलब्ध नहीं",
    "support.action.purchasing": "Apple भुगतान खुल रहा है",
    "support.action.pending": "अनुमोदन की प्रतीक्षा है",
    "support.action.purchaseHint": "Apple की भुगतान पुष्टि खोलता है।",
    "support.action.reload": "विकल्प फिर लोड करें",
    "support.action.checkStatus": "खरीद की स्थिति जाँचें",
    "support.link.errorTitle": "Apple सहायता नहीं खुल सकी",
    "support.link.error": "कनेक्शन जाँचें और फिर कोशिश करें।",
    "support.status.loading": "सहयोग के विकल्प लोड हो रहे हैं…",
    "support.status.checkingPrice":
      "Apple से मौजूदा कीमत की पुष्टि की जा रही है…",
    "support.status.priceChanged":
      "कीमत या मुद्रा बदल गई है। आगे बढ़ने से पहले नई राशि जाँचें।",
    "support.status.priceUnavailable":
      "मौजूदा कीमत की पुष्टि नहीं हो सकी। विकल्प फिर लोड करें और दोबारा कोशिश करें। भुगतान अभी शुरू नहीं हुआ है।",
    "support.status.unavailable": "सहयोग के लिए खरीद अभी उपलब्ध नहीं है।",
    "support.status.purchasing": "Apple का भुगतान पृष्ठ खुल रहा है…",
    "support.status.pending":
      "अनुमोदन की प्रतीक्षा है। आप ऐप का उपयोग जारी रख सकते हैं।",
    "support.status.success": "My Little Days को सहयोग देने के लिए धन्यवाद।",
    "support.status.error":
      "खरीद पूरी नहीं हो सकी। आप राशि चुनकर फिर कोशिश कर सकते हैं।",
    "support.status.uncertain":
      "परिणाम की अभी पुष्टि नहीं हो सकी। दोबारा कोशिश करने से पहले Apple का खरीद इतिहास जाँचें।",
    "support.status.verification":
      "इस खरीद का सत्यापन नहीं हो सका, इसलिए इसे अभी सहयोग के रूप में स्वीकार नहीं किया गया है।",
    "support.status.processing":
      "खरीद की पुष्टि हो गई है, लेकिन प्रक्रिया अभी पूरी नहीं हुई है। आपको दोबारा भुगतान करने की जरूरत नहीं है।",
    "support.about.title": "सहयोग के बारे में",
    "support.about.oneTime":
      "हर सहयोग एक बार का भुगतान है, जिसे आप दोहरा सकते हैं। यह सदस्यता नहीं है।",
    "support.about.appleBilling":
      "भुगतान Apple संभालता है। My Little Days को आपके कार्ड या Apple खाते की जानकारी नहीं मिलती।",
    "support.about.noBenefits":
      "सहयोग से कोई सुविधा नहीं खुलती और ऐप के काम करने का तरीका नहीं बदलता।",
    "support.about.history":
      "पूरे हुए भुगतान आप Apple के खरीद इतिहास में देख सकते हैं।",
    "support.about.historyAction": "Apple खरीद इतिहास देखें",
    "support.about.refund":
      "रिफ़ंड के लिए आप Apple से मदद माँग सकते हैं। पात्रता का निर्णय Apple करता है।",
    "support.about.refundAction": "रिफ़ंड के लिए मदद माँगें",
  }),
  th: withPurchaseMessages({
    "support.back": "กลับไปที่เพิ่มเติม",
    "support.title": "เลี้ยงกาแฟสักแก้ว",
    "support.intro": "ชอบ My Little Days ไหม คุณส่งคำขอบคุณเล็ก ๆ น้อย ๆ ได้",
    "support.essential":
      "สนับสนุนครั้งเดียวตามความสมัครใจ ไม่ใช่การสมัครสมาชิกและไม่ปลดล็อกฟีเจอร์",
    "support.options.title": "เลือกจำนวนเงิน",
    "support.options.accessibilityLabel": "จำนวนเงินสนับสนุน",
    "support.product.small": "คำขอบคุณเล็ก ๆ",
    "support.product.coffee": "กาแฟหนึ่งแก้ว",
    "support.product.generous": "คำขอบคุณครั้งใหญ่",
    "support.product.loading": "กำลังโหลดราคา",
    "support.product.unavailable": "ไม่พร้อมใช้งาน",
    "support.product.accessibilityLabel": "{name}, {price}",
    "support.product.selectHint":
      "เลือกจำนวนเงินสนับสนุนนี้ ยังไม่เริ่มชำระเงิน",
    "support.action.select": "เลือกจำนวนเงิน",
    "support.action.support": "สนับสนุน {price}",
    "support.action.loading": "กำลังโหลดตัวเลือกสนับสนุน",
    "support.action.checkingPrice": "กำลังตรวจสอบราคา",
    "support.action.unavailable": "ยังสนับสนุนไม่ได้",
    "support.action.purchasing": "กำลังเปิดการชำระเงินของ Apple",
    "support.action.pending": "รอการอนุมัติ",
    "support.action.purchaseHint": "เปิดหน้าการยืนยันการชำระเงินของ Apple",
    "support.action.reload": "โหลดตัวเลือกอีกครั้ง",
    "support.action.checkStatus": "ตรวจสอบสถานะการซื้อ",
    "support.link.errorTitle": "เปิดฝ่ายบริการช่วยเหลือของ Apple ไม่ได้",
    "support.link.error": "ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง",
    "support.status.loading": "กำลังโหลดตัวเลือกสนับสนุน…",
    "support.status.checkingPrice": "กำลังตรวจสอบราคาล่าสุดกับ Apple…",
    "support.status.priceChanged":
      "ราคาหรือสกุลเงินเปลี่ยนไป โปรดตรวจสอบจำนวนเงินใหม่ก่อนดำเนินการต่อ",
    "support.status.priceUnavailable":
      "ยืนยันราคาล่าสุดไม่ได้ โปรดโหลดตัวเลือกอีกครั้งแล้วลองใหม่ ยังไม่ได้เริ่มชำระเงิน",
    "support.status.unavailable": "ยังไม่สามารถซื้อเพื่อสนับสนุนได้ในขณะนี้",
    "support.status.purchasing": "กำลังเปิดหน้าการชำระเงินของ Apple…",
    "support.status.pending": "กำลังรอการอนุมัติ คุณใช้แอปต่อได้",
    "support.status.success": "ขอบคุณที่สนับสนุน My Little Days",
    "support.status.error": "ซื้อไม่สำเร็จ คุณเลือกจำนวนเงินแล้วลองอีกครั้งได้",
    "support.status.uncertain":
      "ยังยืนยันผลไม่ได้ โปรดตรวจสอบประวัติการซื้อของ Apple ก่อนลองอีกครั้ง",
    "support.status.verification":
      "ตรวจสอบการซื้อนี้ไม่ได้ จึงยังไม่ได้ยืนยันว่าเป็นการสนับสนุน",
    "support.status.processing":
      "ยืนยันการซื้อแล้ว แต่ยังดำเนินการไม่เสร็จ คุณไม่ต้องชำระเงินซ้ำ",
    "support.about.title": "เกี่ยวกับการสนับสนุน",
    "support.about.oneTime":
      "การซื้อเพื่อสนับสนุนแต่ละครั้งเป็นการชำระเงินครั้งเดียวที่ซื้อซ้ำได้ ไม่ใช่การสมัครสมาชิก",
    "support.about.appleBilling":
      "Apple จัดการการชำระเงิน My Little Days ไม่ได้รับข้อมูลบัตรหรือบัญชี Apple ของคุณ",
    "support.about.noBenefits":
      "การสนับสนุนไม่ปลดล็อกฟีเจอร์หรือเปลี่ยนวิธีการใช้งานแอป",
    "support.about.history":
      "คุณดูการชำระเงินที่เสร็จสมบูรณ์ได้ในประวัติการซื้อของ Apple",
    "support.about.historyAction": "ดูประวัติการซื้อของ Apple",
    "support.about.refund":
      "คุณขอความช่วยเหลือเรื่องการคืนเงินจาก Apple ได้ โดย Apple จะพิจารณาสิทธิ์ในการคืนเงิน",
    "support.about.refundAction": "ขอความช่วยเหลือเรื่องคืนเงิน",
  }),
  vi: withPurchaseMessages({
    "support.back": "Quay lại Thêm",
    "support.title": "Mời tôi một ly cà phê",
    "support.intro":
      "Bạn thấy My Little Days hữu ích? Bạn có thể gửi một lời cảm ơn nho nhỏ.",
    "support.essential":
      "Ủng hộ một lần, hoàn toàn tự nguyện. Không đăng ký định kỳ hay mở khóa tính năng.",
    "support.options.title": "Chọn số tiền",
    "support.options.accessibilityLabel": "Các mức ủng hộ",
    "support.product.small": "Lời cảm ơn nhỏ",
    "support.product.coffee": "Một ly cà phê",
    "support.product.generous": "Lời cảm ơn lớn",
    "support.product.loading": "Đang tải giá",
    "support.product.unavailable": "Không khả dụng",
    "support.product.accessibilityLabel": "{name}, {price}",
    "support.product.selectHint":
      "Chọn mức ủng hộ này. Chưa bắt đầu thanh toán.",
    "support.action.select": "Chọn số tiền",
    "support.action.support": "Ủng hộ {price}",
    "support.action.loading": "Đang tải các mức ủng hộ",
    "support.action.checkingPrice": "Đang kiểm tra giá",
    "support.action.unavailable": "Chưa thể ủng hộ",
    "support.action.purchasing": "Đang mở thanh toán Apple",
    "support.action.pending": "Đang chờ phê duyệt",
    "support.action.purchaseHint": "Mở xác nhận thanh toán của Apple.",
    "support.action.reload": "Tải lại các mức ủng hộ",
    "support.action.checkStatus": "Kiểm tra trạng thái mua",
    "support.link.errorTitle": "Không thể mở hỗ trợ Apple",
    "support.link.error": "Kiểm tra kết nối rồi thử lại.",
    "support.status.loading": "Đang tải các mức ủng hộ…",
    "support.status.checkingPrice": "Đang kiểm tra giá mới nhất với Apple…",
    "support.status.priceChanged":
      "Giá hoặc đơn vị tiền tệ đã thay đổi. Hãy kiểm tra số tiền mới trước khi tiếp tục.",
    "support.status.priceUnavailable":
      "Không thể xác nhận giá mới nhất. Hãy tải lại các mức ủng hộ rồi thử lại. Thanh toán chưa bắt đầu.",
    "support.status.unavailable": "Hiện chưa thể mua để ủng hộ.",
    "support.status.purchasing": "Đang mở cửa sổ thanh toán của Apple…",
    "support.status.pending":
      "Đang chờ phê duyệt. Bạn vẫn có thể dùng ứng dụng.",
    "support.status.success": "Cảm ơn bạn đã ủng hộ My Little Days.",
    "support.status.error":
      "Không thể hoàn tất giao dịch. Bạn có thể chọn số tiền rồi thử lại.",
    "support.status.uncertain":
      "Chưa thể xác nhận kết quả. Hãy kiểm tra lịch sử mua hàng của Apple trước khi thử lại.",
    "support.status.verification":
      "Không thể xác minh giao dịch này nên chưa ghi nhận là khoản ủng hộ.",
    "support.status.processing":
      "Giao dịch đã được xác nhận nhưng chưa xử lý xong. Bạn không cần thanh toán lại.",
    "support.about.title": "Về việc ủng hộ",
    "support.about.oneTime":
      "Mỗi lần ủng hộ là một khoản thanh toán một lần và có thể mua lại. Đây không phải đăng ký định kỳ.",
    "support.about.appleBilling":
      "Apple xử lý thanh toán. My Little Days không nhận thông tin thẻ hay Tài khoản Apple của bạn.",
    "support.about.noBenefits":
      "Việc ủng hộ không mở khóa tính năng hay thay đổi cách ứng dụng hoạt động.",
    "support.about.history":
      "Bạn có thể xem các khoản thanh toán đã hoàn tất trong lịch sử mua hàng của Apple.",
    "support.about.historyAction": "Xem lịch sử mua hàng Apple",
    "support.about.refund":
      "Bạn có thể nhờ Apple hỗ trợ hoàn tiền. Apple quyết định giao dịch có đủ điều kiện hay không.",
    "support.about.refundAction": "Yêu cầu hỗ trợ hoàn tiền",
  }),
};
