# זיהוי מדינה ושוק יעד

נבדק לאחרונה: 2026-11

תגיות ביטחון בקובץ: `[V]` אושר במקור משני במחקר, `[M]` ידע רקע שלא נבדק מחדש, `[?]` סותר או לא מאומת, "לבדוק חי" = לחפש לפני שמשתמשים.

## תוכן

1. העיקרון
2. טבלת סימנים
3. פורמטים של מספרי חברה ומס
4. שמות דפים משפטיים לפי שפה
5. ניקוד וביטחון
6. בדיקת גרסאות לפי מדינה בלי VPN
7. מבחני "פנייה" במשפט: האיחוד מול ארה"ב
8. פורמט הפלט

## 1. העיקרון

- החוק חל לפי הקהל שהאתר **פונה אליו במכוון**, לא רק לפי מקום הרישום.
- עצם הנגישות של האתר ממדינה מסוימת היא **לא** פנייה (GDPR Recital 23; Pammer/Alpenhof). גם כתובת מייל או שפת מדינת הבית לבדן לא מספיקות.
- מדינת הבית חשובה בנפרד: חובות רבות חלות בגלל עצם המיקום (GDPR Art. 3(1) לעסק עם מושב באיחוד, חוק ישראלי לעסק ישראלי).
- מעקב אחרי גולשים (pixels, analytics, profiling) הוא מסלול נפרד: GDPR Art. 3(2)(b) "monitoring" יכול לחול גם בלי מכירה. מסמנים "ניטור בלבד" כשיש מעקבים אבל אין פנייה מסחרית.
- מספר חברה או מע"מ שנמצא מעיד על **מושב** העסק, לא על פנייה.

## 2. טבלת סימנים

| סימן | איך מחלצים | משקל |
|---|---|---|
| הצהרה מפורשת "שולחים ל..." / טבלת יעדי משלוח / רשימת מדינות בקופה | דפי משלוח, footer, אפשרויות `<select>` בקופה (לקרוא, לא לשלוח) | חזק |
| מחירים במטבע מקומי (לא ממיר), מחיר כולל מס מקומי | `priceCurrency` ב-JSON-LD, `product:price:currency`, השפעת בורר מטבע | חזק |
| ישות משפטית מקומית: כתובת, מספר חברה או מס | regex (סעיף 3) בדף הבית ובדפים המשפטיים | חזק |
| דף משפטי ייחודי למדינה (Impressum, 特定商取引法, ICP/備案, KVKK Aydınlatma, PAIA manual, הצהרת נגישות) | טבלת השמות (סעיף 4) | חזק |
| אמצעי תשלום מקומיים: Bit, PayBox, iDEAL, Bancontact, Bizum, Pix, Boleto, OXXO, UPI, Alipay, WeChat Pay, Konbini, PayPay, Kakao Pay, PayNow, FPX, GCash, Mada, Troy, M-Pesa, Przelewy24, Swish, Vipps, BLIK, SEPA, Klarna, Interac | לוגואים, שמות קבצים, `payment_method_types` | חזק (בינוני אם רק לוגו ב-footer) |
| סעיף "הדין החל" / סמכות שיפוט בתקנון | "governed by the laws of", "Gerichtsstand", "סמכות שיפוט" | בינוני (מעיד על מושב, לא על פנייה) |
| בורר מדינה או אזור | `[href*="/de/"]`, `select[name*=country]`, `data-country` | בינוני |
| hreflang עם אזור (`de-AT`, `pt-BR`, `he-IL`) | `<link rel="alternate" hreflang>`, sitemap, כותרת Link | בינוני (חזק אם יש חנות מקומית אמיתית) |
| תרגום מלא לשפה מקומית, כולל דפים משפטיים | `html lang`, יחס טקסט מתורגם | בינוני |
| schema.org: `areaServed`, `addressCountry`, `eligibleRegion`, `shippingDestination`, `hasMerchantReturnPolicy.applicableCountry` | כל ה-`application/ld+json` | בינוני-חזק (`areaServed` מפורש = חזק) |
| טלפון עם קידומת מקומית (+972, +49) או מספר חיוג חינם מקומי | regex `tel:` וטקסט | בינוני |
| המלצות, מקרי לקוח, "סניפים ב...", מפות | טקסט | בינוני |
| זמינות אפליקציה בחנות המקומית (`apps.apple.com/<cc>/app/...` מחזיר 200 מול 404) | בקשה לכל קוד מדינה, במתינות | בינוני |
| פרופילים בזירות מקומיות (Allegro, Mercado Libre, Trendyol, Rakuten) | קישורים יוצאים | בינוני |
| ccTLD או תת-דומיין מקומי | שם המארח | חלש-בינוני (חזק אם זו חנות מקומית) |
| `html lang`, `og:locale` לבד | DOM | חלש |
| `og:locale` שנוצר אוטומטית לכל גרסת שפה (Next.js, Yoast ועוד) ורק משקף את גרסאות השפה שבאתר | DOM | **אפס** כאות לפנייה למדינה. נחשב רק אם הוא מתייחס לשפה/אזור שאין לאתר גרסה שלו |
| WHOIS, מיקום שרת, CDN, DNS | rdap, ASN | חלש (אחסון ≠ פנייה) |
| מטבע דרך ממיר אוטומטי | JS | חלש |
| סימנים נגדיים: חסימה גיאוגרפית, "לא שולחים ל-EU/UK/קליפורניה", החרגה בתקנון | טקסט + בדיקה | שלילי (רק אם האתר באמת חוסם או מסרב) |

## 3. פורמטים של מספרי חברה ומס

נקודת התחלה לחיפוש בלבד `[M]`. התאמה היא מועמד, לא הוכחה. אימות רק ברשם רשמי חינמי, בכמות קטנה.

| מדינה | מזהה | פורמט |
|---|---|---|
| ישראל | ח.פ. (רשם החברות) | 9 ספרות, לרוב מתחיל ב-51 (חברה פרטית), גם 52-58 |
| ישראל | ע.מ. / עוסק מורשה / ת.ז. | 9 ספרות עם ספרת ביקורת |
| EU VAT | קידומת + גוף | AT `ATU`+8; BE `BE0/1`+9; BG 9-10; HR 11; CY 8+אות; CZ 8-10; DK 8; EE 9; FI 8; FR 2 תווים+9; DE 9; EL 9; HU 8; IE 7+1-2 אותיות; IT 11; LV 11; LT 9/12; LU 8; MT 8; NL 9+`B`+2; PL 10; PT 9; RO 2-10; SK 10; SI 8; ES אות+7+אות/ספרה; SE 12; XI (צפון אירלנד) |
| רשמים באיחוד | | DE `HRB/HRA` + Amtsgericht; FR SIREN 9 / SIRET 14 / RCS; NL KvK 8; IT REA; ES CIF/NIF; PL KRS 10 / NIP |
| בריטניה | Company no. / VAT | 8 תווים (2 אותיות+6 ספרות או 8 ספרות), "Registered in England and Wales"; VAT `GB`+9 (או 12) |
| ארה"ב | EIN | `XX-XXXXXXX` |
| שווייץ | UID | `CHE-123.456.789` + MWST/TVA/IVA |
| קנדה | BN / GST-HST / NEQ | 9+`RT0001`; QST 10+`TQ0001`; NEQ 10 |
| אוסטרליה | ABN / ACN | 11 / 9 ספרות |
| ניו זילנד | NZBN | 13 ספרות |
| ברזיל | CNPJ / CPF | `XX.XXX.XXX/XXXX-XX` (CNPJ אלפאנומרי מיולי 2026 `[?]`); CPF 11 |
| מקסיקו | RFC | 12 (חברה) / 13 (אדם) |
| ארגנטינה | CUIT | `XX-XXXXXXXX-X` |
| צ'ילה | RUT | `XX.XXX.XXX-K` |
| קולומביה | NIT | 9 + ספרת ביקורת |
| הודו | GSTIN / CIN / PAN | 15 / 21 / 10 תווים |
| סין | USCC / ICP / PSB | 18 תווים; `京ICP备12345678号`; `京公网安备...号` |
| יפן | Corporate / Invoice | 13 ספרות; `T`+13 |
| קוריאה | רישום עסק / דיווח מכירה מרחוק | `XXX-XX-XXXXX`; `2024-서울강남-01234` |
| סינגפור | UEN | 9-10 תווים |
| הונג קונג | BR | 8 ספרות |
| טייוואן | UBN | 8 ספרות |
| תאילנד | Tax ID | 13 ספרות |
| וייטנאם | MST | 10 או 13 |
| אינדונזיה | NPWP / NIB | 15-16 / 13 |
| מלזיה | SSM | 12 (חדש) |
| איחוד האמירויות | TRN | 15 ספרות, מתחיל ב-100 |
| סעודיה | VAT / CR | 15 מתחיל ב-3 / 10 |
| טורקיה | VKN / MERSIS | 10 / 16, וכתובת KEP |
| דרום אפריקה | Co. reg. / VAT | `YYYY/NNNNNN/NN`; 10 מתחיל ב-4 |
| רוסיה | INN / OGRN | 10-12 / 13 |

## 4. שמות דפים משפטיים לפי שפה

בודקים גם טקסט קישור וגם נתיבים נפוצים. דף חסר נבדק בשפת האתר **וגם** בשפת החוק שנבדק.

| שפה | זהות / Imprint | פרטיות | תנאים | עוגיות | ביטול / החזרות | אחר |
|---|---|---|---|---|---|---|
| עברית | פרטי החברה / אודות / צור קשר | מדיניות פרטיות / הצהרת פרטיות | תקנון / תנאי שימוש | מדיניות עוגיות | ביטול עסקה / מדיניות החזרים / ביטול מנוי | הצהרת נגישות, מדיניות משלוחים |
| גרמנית | Impressum | Datenschutzerklärung | AGB | Cookie-Richtlinie | Widerrufsbelehrung / Widerrufsrecht | Verträge hier kündigen, Barrierefreiheit |
| צרפתית | Mentions légales | Politique de confidentialité | CGV / CGU | Politique de cookies | Droit de rétractation | Médiateur, Accessibilité |
| ספרדית | Aviso legal | Política de privacidad | Condiciones / Términos | Política de cookies | Desistimiento | Hojas de reclamaciones |
| פורטוגזית (BR) | Quem somos / CNPJ | Política de Privacidade | Termos de uso | Política de cookies | Direito de arrependimento | SAC |
| פורטוגזית (PT) | Aviso legal | Política de privacidade | Termos | Cookies | | Livro de reclamações |
| איטלקית | Note legali / P.IVA | Informativa privacy | Condizioni generali di vendita | Cookie policy | Diritto di recesso | |
| הולנדית | Colofon / KvK | Privacybeleid | Algemene voorwaarden | Cookiebeleid | Herroepingsrecht | |
| פולנית | Dane firmy | Polityka prywatności | Regulamin | Polityka cookies | Odstąpienie od umowy | |
| טורקית | Künye | Aydınlatma Metni / KVKK | Mesafeli Satış Sözleşmesi | Çerez politikası | Cayma hakkı / İade | Ön bilgilendirme formu |
| רוסית | Реквизиты | Политика конфиденциальности | Пользовательское соглашение / Публичная оферта | | Возврат | |
| ערבית | من نحن | سياسة الخصوصية | الشروط والأحكام | | سياسة الاسترجاع | |
| יפנית | 特定商取引法に基づく表記 / 運営会社 | プライバシーポリシー | 利用規約 | Cookieポリシー | 返品・キャンセル | |
| קוריאנית | 사업자 정보 | 개인정보처리방침 | 이용약관 | 쿠키 정책 | 청약철회 | 통신판매업 신고번호 |
| סינית | 关于我们 / 备案号 | 隐私政策 | 用户协议 / 服务条款 | Cookie政策 | 退换货政策 | ICP/PSB 备案 |
| אנגלית (US) | About / Contact | Privacy Policy | Terms of Use / Terms of Service | Cookie Policy | Returns / Refund Policy | Do Not Sell or Share My Personal Information, Your Privacy Choices, Accessibility, DMCA, Consumer Health Data Privacy Policy |
| אנגלית (UK) | Company information | Privacy Notice | Terms and Conditions | Cookie Policy | Cancellation rights | Accessibility statement |
| אינדונזית | Tentang kami | Kebijakan Privasi | Syarat & Ketentuan | | Pengembalian | |
| וייטנאמית | Giới thiệu | Chính sách bảo mật | Điều khoản | | Đổi trả | |
| תאית | เกี่ยวกับเรา | นโยบายความเป็นส่วนตัว | ข้อกำหนด | | การคืนสินค้า | |

## 5. ניקוד וביטחון

- ניקוד: חזק = 3, בינוני = 2, חלש = 1, חסימה הודעתית בלבד = 0, חסימה גיאוגרפית אמיתית + הצהרת אי-שירות = -3.
- כל משפחת סימנים נספרת פעם אחת למדינה (שלושה תגי hreflang = סימן אחד).
- ביטחון: 7 נקודות ומעלה, או שני סימנים חזקים ממשפחות שונות = **גבוה**; 4-6, או חזק אחד + בינוני אחד = **בינוני**; 1-3 = **נמוך**; 0 = אין.
- דגל "ניטור": אם מעקבים צד שלישי פועלים לגולש מהמדינה, מוסיפים דגל ניטור נפרד ל-EU/UK, ברזיל, סין, וייטנאם (הודו עוד לא בתוקף).
- תמיד רושמים גם את מדינת הבית (מקום הרישום).
- ביטחון נמוך או שוק מעורפל: שואלים את המשתמש שאלה אחת, לא מנחשים.

## 6. בדיקת גרסאות לפי מדינה בלי VPN

1. **בדיקת כותרות**: `curl -sI -H "Accept-Language: de-DE,de;q=0.9" URL`. משווים `Location`, `Content-Language`, `Vary: Accept-Language`, עוגיות. חוזרים עם `fr-FR`, `pt-BR`, `ja-JP`, `ar-SA`, `he-IL`, `en-GB`, `en-US`. הסקריפט עושה את זה אוטומטית.
2. **אמולציה בדפדפן**: Playwright עם `locale`, `timezoneId`, `geolocation`. זה לא משנה IP, ולכן זיהוי לפי IP (באנר לפי מדינה, מחיר מקומי) לא יופעל.
3. **לא מזייפים כותרות מיקום** (`X-Forwarded-For`, `CF-IPCountry`, `CloudFront-Viewer-Country`): זה יכול להיחשב עקיפה, וגם לא אמין.
4. **קוראים את הגדרות ה-CMP** (קבצים סטטיים, בלי VPN):
   - OneTrust: `cdn.cookielaw.org/consent/<UUID>/<UUID>.json` (או `data-domain-script` ב-`otSDKStub.js`). ב-`RuleSet[]`: `Countries`, `States`, `Type` (GDPR/CCPA/GENERIC), `ConsentModel` (opt-in / opt-out / notice only).
   - Cookiebot: `consent.cookiebot.com/<CBID>/cc.js`, `Cookiebot.regulations`.
   - Didomi: `window.didomiConfig`, `Didomi.getConfig()`, `Didomi.getRegulations()`.
   - Usercentrics: `v2/<settingsId>/settings.json` (`ruleSetId`, `geolocationRuleset`).
   - Iubenda: `_iub.csConfiguration` (`countryDetection`, `enableCcpa`, `enableLgpd`).
   - CookieYes / Complianz / Termly / Osano: `_ckyConfig`, `cmplz_*`.
   - פרשנות: CMP שמוגדר "GDPR בלבד" אומר שגולשים מברזיל, קוריאה, קוויבק, תאילנד ואחרים לא יראו באנר. מדווחים כ"פער בהגדרת האזורים של ה-CMP" עם הקובץ כראיה, לא כהפרה ודאית.
5. **סימני גאו בשרת**: `geoip`, `cf-ipcountry`, `maxmind`, `ipapi` בכתובות סקריפטים; עוגיות `country`, `geo`.
6. **בדיקה אזורית אמיתית**: רק אם הבעלים מאשר או נותן proxy באזור. מסמנים תוצאות "נבדק ב-VPN" מול "הוסק מההגדרות".

## 7. מבחני "פנייה" במשפט: האיחוד מול ארה"ב

### האיחוד האירופי ובריטניה

- **Pammer / Alpenhof** (CJEU C-585/08, C-144/09), לסמכות בחוזה צרכני `[M]`. ראיות ל"הכוונת פעילות": אופי בינלאומי; הוראות הגעה ממדינות אחרות; טלפון עם קידומת בינלאומית; סיומת אחרת מזו של מדינת הסוחר או ניטרלית (.com/.eu); שפה או מטבע שונים ממדינת הסוחר; אזכור לקוחות בינלאומיים. **לא מספיק**: נגישות האתר, כתובת מייל, שפת מדינת הבית. מבחן כולל, אין סימן אחד מכריע.
- **EDPB Guidelines 3/2018** (Art. 3(2)) `[M]`: (a) הצעת סחורות או שירותים לאנשים באיחוד: שפה או מטבע שונים, משלוח לאיחוד, אזכור לקוחות אירופיים, טלפונים אירופיים, פרסום ממוקד; (b) ניטור התנהגות באיחוד: מעקב, פרופיילינג, פרסום התנהגותי. (b) חל גם בלי פנייה מסחרית.
- **DSA**: "קשר מהותי לאיחוד" = מספר משמעותי של משתמשים או פעילות מכוונת (Art. 3(e)) `[M]`.
- UK GDPR מקביל.
- בפועל: רשימת Pammer היא מחוון "פנייה"; Art. 3(2)(b) נבדק בנפרד בכל פעם שמעקבים צד שלישי נטענים לגולש אירופי.

### ארה"ב

- אין מבחן אחד. סמכות שיפוט: "purposeful availment", סולם Zippo, Calder, *Ford v. Montana* (2021); *Briskin v. Shopify* (9th Cir. en banc, 2025) מצא סמכות כשפלטפורמה עקבה אחרי מכשירים בקליפורניה ביודעין `[M, לבדוק חי]`.
- **חוקי פרטיות של מדינות פועלים לפי ספים** (מחזור, מספר תושבים, אחוז הכנסה ממכירת מידע). טבלת הספים ב-`us.md`. כשאי אפשר לראות את הספים מבחוץ, מסמנים "פער אפשרי, תלוי בספים" ושואלים.
- **לא תלויים בגודל**: FTC Act s.5, CAN-SPAM, TCPA, ADA, CIPA ותביעות האזנה, ROSCA וחוקי חידוש אוטומטי, COPPA. אלה פוגעים בפועל גם באתרים קטנים.
- COPPA: אתר שמכוון לילדים או ידיעה בפועל. TCPA/CAN-SPAM: לפי מקבל ההודעה.

### ישראל

- חוק הנגישות חל על אתרים שנותנים שירות לציבור בישראל גם כשהמפעיל זר; אתר שמשרת רק קהל מחוץ לישראל לא חייב `[V]`.
- פסיקה כבר החילה דיני צרכנות ישראליים על אתרים זרים שפונים לישראלים `[V]`. הצעת חוק ל"עוסק זר המכוון פעילות" `[P]`, ראו `il.md`.

### ניסוח בדוח

לא כותבים "GDPR חל". כותבים: "יש סימנים שמתאימים לפנייה ללקוחות באיחוד: X, Y, Z. ביטחון בינוני. ההכרעה המשפטית שמורה לעורך דין".

## 8. פורמט הפלט

```
| מדינה | תפקיד | ביטחון | סימנים מרכזיים (עם כתובות) | חוקים לבדיקה | סימנים נגדיים |
|---|---|---|---|---|---|
| ישראל | בית ויעד | גבוה | ח.פ. 51-... בתחתית הדף; מחירים ב-₪; hreflang he-IL | il.md | אין |
| גרמניה | יעד | בינוני | תת-תיקייה /de/ מתורגמת; משלוח ל-DE בטבלה | eu-uk.md + DE | אין Impressum |
| ארה"ב | ניטור בלבד | נמוך | Meta Pixel נטען; מחירים בדולר דרך ממיר | לשאול את המשתמש | "Shipping: Israel only" |
```

אחרי הטבלה: סיווג (שוק יחיד / אזורי / גלובלי), ושאלה אחת למשתמש אם יש שוק לא ברור.
