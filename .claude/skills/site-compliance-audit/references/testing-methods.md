# שיטות בדיקה בפועל

נבדק לאחרונה: 2026-11

הקובץ מסביר **איך** בודקים, בלי קשר לכלי (הדפדפן המובנה, `playwright-cli`, Chrome, או curl). מה שהסקריפט `collect_signals.py` מוצא הוא רשימת לידים; כאן מאשרים אותם בדפדפן אמיתי.

תגיות: `[V]` אושר במקור משני, `[B]`/`[M]` ידע רקע, `[?]` לא מאומת.

## תוכן

1. כללי בטיחות בזמן הבדיקה
2. עוגיות ומעקבים: פרוטוקול ארבעת השלבים
3. טבלת מעקבים לפי דומיין
4. Google Consent Mode v2
5. TCF, GPP ו-USP
6. GPC
7. עיצוב הבאנר: רשימת בדיקה
8. נגישות: אוטומטי
9. נגישות: ידני, כולל RTL
10. וידג'טים של נגישות (overlays)
11. WCAG: מה השתנה בין הגרסאות
12. טפסים והסכמה
13. מסלול קנייה בלי לקנות
14. דפוסים מטעים
15. אבטחה עם משקל חוקי
16. תיעוד ראיות

## 1. כללי בטיחות בזמן הבדיקה

- קריאה בלבד, עד בקשה לשנייה, כיבוד `robots.txt` ו-`Crawl-delay`, עצירה ב-429 או בחסימה.
- הקשר דפדפן חדש ונקי לכל שלב, ומחיקתו בסוף.
- לא שולחים טפסים; לא קונים; עגלה רק ברשות, ומרוקנים.
- לא פותרים CAPTCHA, לא מזייפים מיקום, לא מנחשים סיסמאות, אין payloads.
- לחיצה על "אשר הכל" (שלב P2) מותרת בהקשר חד-פעמי; רושמים שעשינו אותה.
- לא שומרים מידע אישי של אנשים אמיתיים; מטשטשים בצילומי מסך.

## 2. עוגיות ומעקבים: פרוטוקול ארבעת השלבים

כל שלב בהקשר נקי (בלי cache), במחשב ובנייד:

| שלב | מה עושים | מה רושמים |
|---|---|---|
| **P0 לפני הכל** | טוענים את דף הבית ועוד שני עמודים פנימיים, **בלי לגעת בכלום**, מחכים לשקט ברשת + 10 שניות | כל העוגיות (כולל HttpOnly), localStorage, sessionStorage, IndexedDB, וכל מארח שקיבל בקשה (HAR). מסווגים כל אחד |
| **P1 אחרי דחייה** | לוחצים "דחה הכל" (או המקביל), עוברים לשני עמודים נוספים | אותו דבר |
| **P2 אחרי אישור** | הקשר חדש, "אשר הכל" | קו בסיס: מה האתר מפעיל כשמסכימים |
| **P3 עם GPC** | הקשר חדש עם כותרת `Sec-GPC: 1` ו-`navigator.globalPrivacyControl = true` | האם מעקבי פרסום נעצרים, מה הבאנר עושה |

בנוסף (P4): טוענים מחדש אחרי דחייה, ובודקים אם הבאנר חוזר מיד (נדנוד) או שהבחירה לא נשמרה.

**תוצאה**: עובר כש-P0 כולל רק עוגיות ובקשות הכרחיות, ו-P1 שווה ל-P0 + עוגיית ההסכמה. נכשל כשיש עוגיות או בקשות של ניתוח, פרסום או רשתות חברתיות ב-P0 או ב-P1. במשטרי opt-in (EU, UK עם החריגים, ברזיל, פרופיילינג בקוויבק) זה ממצא; בישראל בלבד זה המלצה (ראו `il.md`).

**באנר הודעה בלבד** (רק "אישור" או X, בלי "דחה"): מריצים שלוש פאזות: **לפני אינטראקציה** (= P0), **אחרי סגירה** ב-X (בלי אישור), **אחרי "אישור"**. הודעה בלבד תקינה **רק אם** אין עוגיות או מעקבים לא הכרחיים באף פאזה. אם יש, זה ממצא במשטרי opt-in (אין ברירת "דחה", וההסכמה לא חופשית); בישראל המלצה.

**מעקב שקיים בקוד אבל כבוי בהגדרות** (אין מזהה: למשל `GA_ID` או `NEXT_PUBLIC_GTM_ID` ריק, הסקריפט לא נטען בפועל): מסווגים **"פער אפשרי" (סיכון רדום)**, לא הפרה חיה. רושמים: (1) תנאי ההפעלה (איזה משתנה סביבה או הגדרה); (2) ערך ברירת המחדל של ההסכמה בקוד (`denied` או `granted`, ב-Consent Mode או ב-CMP); (3) שהמעקב לא נצפה ברשת. אסור לדווח עליו כהפרה חיה; ממליצים לוודא ערך ברירת מחדל `denied` לפני שמזינים מזהה.

קוד עזר בדפדפן (להריץ בקונסולה או בכלי JavaScript):

```js
// עוגיות שנראות ל-JS ומשאבי צד שלישי שנטענו
({
  cookies: document.cookie.split('; ').map(c => c.split('=')[0]),
  localStorage: Object.keys(localStorage),
  thirdParty: [...new Set(performance.getEntriesByType('resource')
    .map(r => new URL(r.name).hostname)
    .filter(h => !h.endsWith(location.hostname.replace(/^www\./, ''))))]
})
```

עוגיות HttpOnly לא נראות ל-JS: לוקחים אותן מכלי הרשת או מ-`context.cookies()` ב-Playwright.

## 3. טבלת מעקבים לפי דומיין

| קטגוריה | מארחים וסימנים |
|---|---|
| Google Analytics GA4 | `google-analytics.com/g/collect`, `analytics.google.com`, `googletagmanager.com/gtag/js?id=G-`; עוגיות `_ga`, `_ga_<ID>`, `_gid` |
| Google Ads / DoubleClick | `googleadservices.com`, `googleads.g.doubleclick.net`, `stats.g.doubleclick.net`; `IDE`, `_gcl_au`, `_gcl_aw` |
| GTM (מכל, לא מעקב בעצמו) | `googletagmanager.com/gtm.js?id=GTM-`: לבדוק אילו תגים יורים |
| Meta Pixel | `connect.facebook.net/*/fbevents.js`, `facebook.com/tr?id=`; `_fbp`, `_fbc`, `fr` |
| TikTok | `analytics.tiktok.com`, `business-api.tiktok.com`; `_ttp`, `ttclid` |
| LinkedIn Insight | `snap.licdn.com`, `px.ads.linkedin.com`; `li_fat_id`, `bcookie` |
| Microsoft Clarity (הקלטת סשן) | `clarity.ms`; `_clck`, `_clsk` |
| Hotjar | `static.hotjar.com`, `script.hotjar.com`; `_hj*` |
| הקלטת סשן אחרת | FullStory, Mouseflow, Smartlook, LogRocket, Lucky Orange, Heap, Contentsquare, Yandex Metrica `mc.yandex.ru` |
| X/Twitter | `static.ads-twitter.com`, `analytics.twitter.com` |
| Pinterest, Snapchat | `s.pinimg.com/ct/core.js`, `ct.pinterest.com`; `sc-static.net`, `tr.snapchat.com` |
| רשתות פרסום | criteo, taboola, outbrain, adnxs, rubiconproject, pubmatic, casalemedia |
| YouTube | `youtube.com/embed` (`youtube-nocookie.com` מצמצם, אבל עדיין טוען סקריפטים של Google) |
| Vimeo | `player.vimeo.com` |
| Google Fonts מרחוק | `fonts.googleapis.com`, `fonts.gstatic.com`: סיכון בינוני ב-DE/AT (LG München I 2022) `[B]`; תיקון: אירוח מקומי |
| reCAPTCHA | `google.com/recaptcha`, `gstatic.com/recaptcha`; `_GRECAPTCHA`: חלק מהרשויות דורשות הסכמה אלא אם יש הצדקת אבטחה |
| Google Maps | `maps.googleapis.com`, `google.com/maps/embed` |
| צ'אט ותמיכה | Intercom, Drift, Zendesk, Tidio, tawk.to (לעתים קובעים עוגיות לפני הסכמה; גם טריגר CIPA) |
| תשלום | stripe, paypal: הכרחי בקופה; סקריפט הונאה בכל האתר = לסמן |
| CDN כלליים | cdnjs, jsdelivr, unpkg: חשיפת IP, סיכון נמוך |
| CMP | OneTrust (`cdn.cookielaw.org`), Cookiebot, Didomi, Usercentrics, Iubenda, CookieYes, Complianz |

לסיווג מדויק: Open Cookie Database, Disconnect, DuckDuckGo Tracker Radar. רושמים אי-ודאות.

## 4. Google Consent Mode v2

- ברשת: בבקשות ל-`google-analytics.com/g/collect` ול-`googleadservices.com/pagead/...` יש `gcs=` ו-`gcd=`.
- `gcs` `[B]`: `G100` = פרסום וניתוח נדחו; `G111` = שניהם אושרו; `G110` פרסום כן, ניתוח לא; `G101` להפך. `gcd` מקודד ברירת מחדל ועדכון לארבעת האותות (פענוח ברמת האות `[?]`). `npa=1` = מודעות לא מותאמות.
- הערכה:
  - לפני אינטראקציה, יש pings עם `G100` (מצב "Advanced", בלי עוגיות)? נשלחים IP, דפדפן וכתובת ל-Google לפני הסכמה. לרשום כ"מצב מתקדם, עמדה משפטית שנויה במחלוקת".
  - אחרי דחייה: נשאר `G100`, בלי `_ga`.
  - אחרי אישור: `G111`.
  - `gcs=G111` לפני כל לחיצה = **כשל** (הסכמה כברירת מחדל).
  - אין `gcd` בכלל והתגים יורים = Consent Mode לא מוטמע.
- בדף: `window.dataLayer.filter(e => e[0] === 'consent')` מראה את פקודות `default` ו-`update`.

## 5. TCF, GPP ו-USP

- TCF: `__tcfapi('ping', 2, console.log)` מחזיר `gdprApplies`, `cmpStatus`; `__tcfapi('getTCData', 2, console.log)` מחזיר `tcString` והסכמות. עובר: אין ביטי הסכמה לספקים לפני פעולה. CJEU C-604/22 (2024): ה-TC string הוא מידע אישי `[B]`.
- GPP: `__gpp('ping', console.log)` מחזיר `applicableSections` (2 = TCF EU, 7 = US national, 8 CA ועוד `[B]`); המחרוזת כוללת ביט `Gpc`.
- USP (ישן): `__uspapi('getUSPData', 1, console.log)` למשל `1YNN`; אחרי GPC מצופה `1YYN`.

## 6. GPC

- שולחים `Sec-GPC: 1` ומגדירים `navigator.globalPrivacyControl = true` (ב-Playwright: `extraHTTPHeaders` + `addInitScript`).
- בודקים: (1) האם הבאנר משתנה; (2) מחרוזות GPP/USP מראות opt-out; (3) **מעקבי מכירה ושיתוף (pixels, retargeting) נעצרים**; (4) מצב "Do Not Sell or Share" משקף את ה-GPC.
- `/.well-known/gpc.json`: מצופה `{"gpc": true, "lastUpdate": "YYYY-MM-DD"}` באתר שתומך (אופציונלי) `[B]`. הסקריפט בודק אותו.
- משקל משפטי: חובה בקליפורניה ובמדינות שמחייבות UOOM (`us.md`); האיחוד לא מחייב GPC. כשל: GPC נשלח, מעקבי פרסום ממשיכים, ואין התייחסות במדיניות.
- הסקריפט שולח גם `Sec-GPC: 1` בבקשת HTML ומשווה. זה מראה רק שינוי בצד השרת; רוב האתרים מטפלים ב-GPC ב-JS, ולכן הבדיקה האמיתית היא בדפדפן.

## 7. עיצוב הבאנר: רשימת בדיקה

| # | בדיקה | עובר כש- |
|---|---|---|
| 1 | "דחה הכל" בשכבה הראשונה, באותה רמה כמו "אשר הכל" | כן (CNIL, EDPB 2023, ICO) |
| 2 | בולטות שווה (גודל, צבע, ניגודיות, מיקום), דחייה לא אפורה | כן |
| 3 | תיבות או טוגלים מופעלים מראש | אין |
| 4 | Cookie wall | אין (חוץ מחלופה בתשלום סבירה; EDPB 08/2024 מסתייג) |
| 5 | X או ESC = אין הסכמה | כן |
| 6 | גלילה או המשך גלישה = הסכמה | לא תקף ב-EU/UK/BR |
| 7 | מידע בשכבות: מטרות, ספקים, שמירה, העברות | כן |
| 8 | בחירה לפי מטרה או ספק | כן |
| 9 | קישור קבוע "הגדרות עוגיות", ביטול קל כמו הסכמה | כן |
| 10 | חידוש הסכמה כל 6-12 חודשים | כן |
| 11 | באנר חוזר מיד אחרי דחייה | לא |
| 12 | שפת הבאנר = שפת הדף | כן |
| 13 | הבאנר מופיע בכל דף כניסה, לא רק בדף הבית | כן |
| 14 | "אינטרס לגיטימי" מופעל מראש לפרסום | לא |
| 15 | כללי מדינה (פרופיילינג כבוי בקוויבק) | כן |

## 8. נגישות: אוטומטי

- **axe-core** (`@axe-core/playwright`, או הזרקה של axe בדף): תגיות `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice`. רושמים `id`, `impact`, `nodes[].target`, `helpUrl`. "incomplete" = לבדיקה ידנית.
- Lighthouse: ציון ≠ עמידה. pa11y: `pa11y --runner axe --standard WCAG2AA URL`. WAVE (דורש מפתח).
- **כיסוי**: כלים אוטומטיים מוצאים בערך 30-40% מהבעיות `[B]`. הם לא שופטים משמעות (איכות alt, מטרת קישור, סדר לוגי). הדוח אומר זאת תמיד.
- מריצים לכל סוג תבנית (בית, רשימה, מוצר, עגלה, קופה, טופס, מאמר, התחברות, 404) ב-1280px וב-375px.

הזרקת axe בדף (כשאין חבילה מותקנת; בקשה אחת ל-CDN):

```js
await new Promise(r => { const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js'; s.onload = r; document.head.appendChild(s); });
const res = await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] });
res.violations.map(v => ({ id: v.id, impact: v.impact, count: v.nodes.length, sample: v.nodes[0]?.target }))
```

אם ה-CSP של האתר חוסם את ההזרקה, משתמשים ב-`playwright-cli` עם axe מקומי, או רושמים "לא נבדק אוטומטית".

הרצת Playwright מתוך `node_modules` של הפרויקט הנבדק (בלי התקנה גלובלית), לאיסוף עוגיות ובקשות לכל פאזה והזרקת axe:

```js
// audit.cjs: node audit.cjs https://localhost:3000
const { createRequire } = require('module');
const req = createRequire('C:/path/to/project/package.json'); // נתיב הפרויקט הנבדק
const { chromium } = (() => { try { return req('@playwright/test'); } catch { return req('playwright'); } })();
const fs = require('fs');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ locale: 'he-IL' }); // הקשר חדש לכל פאזה
  const page = await ctx.newPage(), hosts = new Set();
  page.on('request', r => hosts.add(new URL(r.url()).hostname));
  await page.goto(process.argv[2], { waitUntil: 'networkidle' });
  await page.waitForTimeout(10000);                       // P0: לפני אינטראקציה
  const p0 = { cookies: (await ctx.cookies()).map(c => c.name), hosts: [...hosts] };
  await page.addScriptTag({ path: req.resolve('axe-core/axe.min.js') }); // או content מ-CDN
  const axe = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a','wcag2aa'] })
    .then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length }))));
  console.log(JSON.stringify({ p0, axe }, null, 2));
  await browser.close();
})();
```

לפאזות P1/P2: אחרי לחיצה על הכפתור קוראים שוב `ctx.cookies()` ומשווים. אם `axe-core` לא מותקן בפרויקט, מזריקים מה-CDN כמו למעלה.

## 9. נגישות: ידני, כולל RTL

| בדיקה | איך | עובר כש- |
|---|---|---|
| מקלדת וסדר Tab | לוחצים Tab עד 200 פעם, רושמים `document.activeElement` | הכול נגיש, הסדר תואם לתצוגה, אין מלכודת (יוצאים ממודאל ב-Esc) |
| פוקוס נראה | `outline` או צל ב-`:focus-visible` | נראה, ניגודיות 3:1 לפחות (2.4.7, 1.4.11) |
| Skip link | הרכיב הראשון בפוקוס = "דלג לתוכן" אל `main` | קיים ועובד |
| Landmarks וכותרות | `header/nav/main/footer`, h1-h6 | h1 אחד, בלי דילוג רמות (ישראל מדגישה 2.4.10) |
| טקסט חלופי | לכל `img`: חסר = כשל; קישוטי `alt=""`; שמות קבצים או "image" = כשל; טקסט בתוך תמונה | משמעותי |
| תוויות ושגיאות | `label[for]` או `aria-label`; שגיאה מקושרת (`aria-describedby`, `role=alert`); שדות חובה מסומנים; `autocomplete` (1.3.5) | עובר |
| ניגודיות | axe + דגימה בצילום מסך לרקעים מורכבים | 4.5:1 טקסט, 3:1 גדול ורכיבים |
| זום ו-reflow | 1280→640 (200%) בלי אובדן; ב-320px בלי גלילה אופקית (1.4.10) | עובר |
| ריווח טקסט (1.4.12) | הזרקת CSS: line-height 1.5, letter-spacing .12em, word-spacing .16em | בלי חיתוך |
| `lang` | `html[lang]` תקין ותואם; `lang` על קטעים בשפה אחרת | עובר |
| **RTL (עברית, ערבית)** | `html[dir=rtl]`; `lang=he/ar`; מספרים, מיילים וכתובות בתוך RTL ב-`bdi` או `dir=auto`; CSS logical properties; אייקונים כיווניים הפוכים (חצים); קרוסלות וסליידרים בכיוון הנכון; פיסוק במקום; יישור שדות בטפסים; סדר הקריאה של קורא מסך תואם לסדר החזותי | עובר |
| וידאו ושמע | `<track kind=captions>` או כתוביות גלויות; אין שמע אוטומטי (1.4.2) | עובר |
| גודל מטרה (2.2, 2.5.8) | 24×24 פיקסלים לפחות או ריווח | עובר |
| התחברות נגישה (3.3.8) | אפשר להדביק סיסמה; CAPTCHA קוגניטיבי עם חלופה | עובר |
| תנועה | `prefers-reduced-motion` מכובד; אין תנועה אוטומטית מעל 5 שניות בלי עצירה (2.2.2); אין הבהוב מעל 3 בשנייה | עובר |
| פוקוס לא מוסתר (2.4.11) | header דביק או באנר עוגיות מכסים רכיב בפוקוס | עובר |
| הצהרת נגישות | עמוד + איש קשר + מה לא הונגש + תאריך | קיים (תוכן לפי מודול המדינה) |

## 10. וידג'טים של נגישות (overlays)

זיהוי לפי סקריפט או DOM: accessiBe (`acsbapp.com`, `acsbap.com`, `.acsb-trigger`), UserWay (`cdn.userway.org`), EqualWeb (`cdn.equalweb.com`, `nagich.co.il`), Negish (`negish.com`), Enable (`enable.co.il`), AudioEye, נגיש בקליק, Recite Me, Elementor One-Click Accessibility, Max Access.

כלל: overlay ≠ עמידה. הוא לא מתקן את הקוד ולפעמים מפריע לקוראי מסך; בארה"ב נתבעים גם אתרים עם overlay; FTC קנסה את accessiBe ב-$1M על טענות מטעות (2025) `[V]`; EAA ות"י 5568 דורשים עמידה בקוד. כשמוצאים overlay: מריצים את כל הבדיקות בכל זאת, ומוסיפים ממצא "הסתמכות על וידג'ט כפתרון יחיד" (מידע עד בינוני), במיוחד אם ההצהרה טוענת "נגיש לחלוטין".

## 11. WCAG: מה השתנה בין הגרסאות

| גרסה | תאריך | חדש ברמת AA | איפה מחייב |
|---|---|---|---|
| 2.0 | 2008 | הבסיס (1.1.1, 1.4.3, 2.4.7 ועוד) | ת"י 5568 (ישראל), AODA, Section 508 |
| 2.1 | 2018 | 1.3.4 כיוון מסך, 1.3.5 מטרת קלט, 1.4.10 Reflow, 1.4.11 ניגודיות לא-טקסט, 1.4.12 ריווח טקסט, 1.4.13 תוכן ב-hover/focus, 4.1.3 הודעות סטטוס; ב-A: 2.1.4, 2.5.1-2.5.4 | EN 301 549 v3.2.1 (EAA), ADA Title II, ברירת המחדל בתביעות בארה"ב |
| 2.2 | 10.2023 | 2.4.11 פוקוס לא מוסתר, 2.5.7 גרירה, 2.5.8 גודל מטרה 24px, 3.3.8 התחברות נגישה; ב-A: 3.2.6 עזרה עקבית, 3.3.7 קלט חוזר; הוסר 4.1.1 | ממשלת אוסטרליה; EN 301 549 לגרסה 2.2 `[?]` |
| 3.0 | טיוטה | | לא בשימוש |

## 12. טפסים והסכמה

| בדיקה | איך | עובר / נכשל |
|---|---|---|
| תיבת שיווק מסומנת מראש | `input[type=checkbox][checked]` ליד "newsletter", "עדכונים", "מבצעים", "partners" | אין (נכשל ב-EU/UK, Planet49; בישראל s.30A ועמדת הרשות) |
| הסכמה צרורה | תיבה אחת לתנאים + שיווק + שיתוף | נפרדות |
| קישור למדיניות בנקודת האיסוף | קישור או תקציר ליד הטופס | קיים |
| מטרה ליד השדה | למה אוספים | קיים |
| מזעור | שדות `required`: טלפון, תאריך לידה, מגדר, ת.ז. בלי צורך | לסמן |
| שער גיל | תאריך לידה או תיבה כשהשירות מיועד לקטינים | לפי הספים |
| Double opt-in | **אי אפשר לבדוק בלי לשלוח.** מחפשים ניסוח "נשלח אליך מייל אישור" | מידע |
| שדות רגישים | בריאות, מוצא, ביומטרי, עם הסכמה מפורשת | קיים |
| הסכמת טלפון נפרדת (SMS, שיחות) | | קיים |
| שדות נסתרים | `input[type=hidden]` עם gclid, fbp | מידע |
| דף "תודה" | Pixels שיורים לפני הסכמה | לבדוק ב-P0/P1 |

לעולם לא שולחים טופס עם מידע אמיתי או מומצא, חוץ מעמוד בדיקה שהבעלים אישר במפורש.

## 13. מסלול קנייה בלי לקנות

| # | בדיקה | איך | עובר כש- |
|---|---|---|---|
| 1 | מחיר כולל מס (B2C ב-EU/UK/AU/NZ/JP/IL) | משווים רשימה, עגלה, קופה; מחפשים "+מע"מ", "excl. VAT" | כולל (ב-US מס בקופה מותר) |
| 2 | סה"כ לפני השלב האחרון | עגלה כאורח, עד העמוד שלפני התשלום | סכום כולל משלוח, מס ועמלות |
| 3 | נוסח כפתור ההזמנה | הטקסט על הכפתור האחרון | חובת תשלום ברורה; לא "המשך" |
| 4 | תוספות מסומנות מראש | DOM, אפשרויות ברירת מחדל | אין |
| 5 | Drip pricing | עמלות חובה שמופיעות בקופה | אין |
| 6 | דחיפות מזויפת | טיימר מתאפס ברענון או בהקשר חדש; "נשארו 2" משתנה אקראית | אמיתי |
| 7 | בסיס מחיר מחוק | השוואה ל-Wayback או היסטוריה; EU: הנמוך ב-30 יום | מבוסס |
| 8 | מסלול ביטול מנוי | ספירת לחיצות מהחשבון או ה-footer לביטול מול ההרשמה; "התקשרו כדי לבטל" | קל כמו ההרשמה |
| 9 | קנייה כאורח | חובת פתיחת חשבון? | קיים (לא חובה בכל מקום) |
| 10 | זמן ועלות משלוח | עמוד מוצר ועגלה | מוצג |
| 11 | עמוד ביטול והחזרות | קישור, 14 יום (EU/UK/IL), טופס לדוגמה (EU), מי משלם החזרה | קיים |
| 12 | זהות העסק | footer ודף פרטים | מלא |
| 13 | אבטחה בקופה | HTTPS, שדות כרטיס מתארחים | עובר |
| 14 | קישור ODR | אם קיים | מידע בלבד (נסגר 20.7.2025) |
| 15 | שפה ומטבע עקביים | מחירים ותנאים בשפת האתר | עובר |
| 16 | ביקורות | הצהרת אימות | קיים |
| 17 | מודעות ממומנות מסומנות | | קיים |

עוצרים לפני "שלם". אם האתר אוסר יצירת עגלה אוטומטית, מדלגים ורושמים למה.

## 14. דפוסים מטעים

| דפוס | דוגמאות שרואים | הפניה |
|---|---|---|
| עומס ונדנוד | חלונות חוזרים, שכבות הסכמה רבות | EDPB 03/2022; India 2023 |
| ברירות מחדל נסתרות | תיבות מסומנות | EDPB; FTC; CPPA |
| הכוונה רגשית, confirm-shaming | "לא תודה, אני לא אוהב לחסוך" | EDPB; India; FTC |
| הכבדה | ביטול או מחיקה קשים, דחייה מוסתרת | EDPB; ROSCA; §312k BGB |
| ממשק לא עקבי | כפתורים זזים, תוויות לא תואמות | EDPB |
| השארה בחושך | מידע חסר, תנאים קבורים | EDPB; DSA |
| בחירה לא סימטרית | "אשר" גדול מול "דחה" זעיר | CPPA; CNIL; EDPB |
| דחיפות ומחסור מזויפים | טיימרים, "רק 2 נשארו" | India; UCPD Annex I; IL s.2 |
| הגנבה לסל | פריטים שנוספים לבד | India; CRD Art. 22 |
| עמלות בטפטוף | | India; FTC; CA; AU ACL; IL s.17ב |
| פרסומת מוסווית | מודעה שנראית כתוכן | India; DSA Art. 26 |
| שאלות מכשילות | שלילה כפולה | India; EDPB |
| פיתיון והחלפה | | India |
| פעולה כפויה, הרשמה כפויה | | India |
| מלכודת מנוי | הרשמה קלה, ביטול קשה | ROSCA; India; §312k; IL s.14ט |

מקורות `[B]`: EDPB Guidelines 03/2022 (סופי פברואר 2023); FTC "Bringing Dark Patterns to Light" (2022); CPPA regs; DSA Art. 25; India Dark Patterns Guidelines 2023; UK DMCC (מ-4.2025).

## 15. אבטחה עם משקל חוקי

בדיקות פסיביות בלבד. לעומק: `security-deep-scan`.

| בדיקה | איך | עובר כש- / הוק משפטי |
|---|---|---|
| HTTPS בכל מקום | `curl -sIL http://host`: יעד סופי https, 301 | אין טפסים או קישורי http; GDPR Art. 32; תקנות אבטחת מידע (IL); FTC |
| HSTS | `Strict-Transport-Security: max-age>=31536000` | קיים |
| תוכן מעורב | אזהרות קונסולה; משאבי `http://` | אין |
| טופס שנשלח ל-http | `form[action^="http:"]`, התחברות או תשלום ב-http | אין (קריטי) |
| TLS | 1.2+, תעודה תקינה, תוקף מעל 14 יום | עובר |
| כותרות | CSP, nosniff, Referrer-Policy, Permissions-Policy, frame-ancestors | CSP קיים (חשוב ל-PCI 6.4.3) |
| דגלי עוגיות | `Secure`, `HttpOnly` ל-session, `SameSite` | עובר |
| `security.txt` | `/.well-known/security.txt` (RFC 9116) | נוהג טוב; היעדר = נמוך |
| קבצים חשופים | `/.git/`, `/.env`, `/backup.zip`: **רק HEAD, בקשה אחת לנתיב**, עצירה ב-200, לא מורידים תוכן | אם חשוף: קריטי, מדווחים בפרטיות לבעלים |
| PCI DSS 4.0.1 | 6.4.3 (רשימה, הרשאה ושלמות של כל הסקריפטים בעמוד תשלום) ו-11.6.1 (זיהוי שינויים) חובה מ-31.3.2025 `[V]` | שדות כרטיס ב-iframe מאושר (Stripe Elements, Adyen) ולא `<input name=card>`; מעט סקריפטים צד שלישי בעמוד התשלום; SRI |
| SRI | `integrity="sha384-..."` על סקריפטים מ-CDN | קיים לנכסים סטטיים |

ברירת חומרה: טופס http או סוד חשוף = קריטי/גבוה; חסר HSTS או CSP = נמוך-בינוני, ובעמוד תשלום בינוני-גבוה.

## 16. תיעוד ראיות

לכל ממצא:

```
מזהה | מדינה וחוק | חומרה | כתובת | זמן UTC | דפדפן, שפה ומצב הסכמה (P0/P1/P2/GPC) |
ראיה (בקשה ברשת + כותרות; שם עוגייה, דומיין ותוקף; סלקטור DOM + קטע HTML; ציטוט מדויק עם כתובת; שם צילום מסך) |
כלי וגרסה | ביטחון | הערות על אזעקת שווא | תיקון מומלץ
```

- מבדילים בין **נצפה** (נבדק במכונה), **הוסק** (לפי כלל) ו**לא ניתן לאמת** (דורש בדיקה ידנית או משפטית).
- לא כותבים "מפר את חוק X". כותבים "נראה לא עקבי עם דרישה R בחוק X, לפי מה שנצפה: Y".
- לא שומרים מידע אישי של אנשים אמיתיים בראיות.
