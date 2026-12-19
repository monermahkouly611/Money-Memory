# Company org file: <project name>

<!--
Copy this shape. Keep the table header exactly as written: the tree check looks for it.
parent: the key of the manager; "-" for the root only.
model: the family word (Opus, Sonnet or Haiku) or a full model id. CEO and managers are Opus; workers are Sonnet,
or Haiku only for items the architect's plan marks quick-worker.
Workers never sit directly under the CEO. The maximum number of concurrent workers per manager is not kept here: it
lives in the company brain state file (default docs/company/COMPANY-BRAIN.md), written only by the CEO.
session: "-" until the session is opened, then its id.
Keep the heading "Vacant roles": the tree check reads the bullets under it.
A role is in the table or in the vacant list, never both. A table row with session "-" is waiting to open, so it is
not vacant.
Replace the example rows with the real company. Delete this comment.
-->

## Org table

| key | role | parent | model | session |
|---|---|---|---|---|
| ceo | מנכ״ל | - | Opus | - |
| tech | טכנולוגיה | ceo | Opus | - |
| engineering | הנדסה | tech | Sonnet | - |

## Vacant roles

- product - מוצר
- marketing - שיווק
- business - עסקים
- sales - מכירות
- operations-hr - תפעול ומשאבי אנוש

## סיכום לבעלים

**בשורה התחתונה:** <משפט אחד: איזו חברה מוצעת, ומה צריך ממך עכשיו.>

**מי בחברה:** <שורה לכל תפקיד פתוח: מה הוא עושה, ואיזו עבודה אמיתית מחכה לו.>

**תפקידים פנויים:** <אילו תפקידים לא נפתחים עכשיו, ולמה.>

**עלות:** כל סשן צורך טוקנים משלו. הרבה סשנים צורכים הרבה, ולכן מתחילים קטן ומוסיפים רק כשיש עבודה שמחכה.

**כמה סשנים:** <N תפקידים = הסשן הזה (המנכ״ל, אם אישרת) ועוד N פחות 1 סשנים חדשים. החברה הקטנה ביותר: מנכ״ל, מנהל אחד ועובד אחד. שים לב: באפליקציה נראה שרצים לכל היותר 5 סשנים שהופעלו על ידה בו־זמנית.>

**תפקיד כל מנהל:** לכל מנהל מוצע תפקיד. אתה מחליט לכל אחד: לאשר, לשנות שם או לוותר. אתה גם מחליט כמה מנהלים יהיו. אני ממליץ לפי סריקה של הפרויקט, אבל לא מחליט לבד.

**כמה עובדים בו־זמנית:** לכל מנהל מומלץ מספר מרבי של עובדים שעובדים יחד, לפי כמות העבודה שמחכה בתחום שלו. אתה מאשר את המספר. עד המספר הזה המנהל פותח בעצמו עובד מתאים, בלי לבקש ממך אישור על כל עובד. כל עובד שנפתח נרשם בקובץ הארגון ומופיע בדוח הבא אליך, עם שורת העלות. כדי לעבור את המספר צריך לשאול אותך שוב, ורק אתה עונה.

**מודל לכל עובד:** המנכ״ל והמנהלים ב־Opus. עובד ב־Sonnet כברירת מחדל, ובעבודות קטנות וסגורות שהאדריכל (הבודק שמאשר כל תוכנית עבודה) סימן כמתאימות, ב־Haiku. כשיש ספק, Sonnet.

**מה צריך אישור שלך, לפי הסדר, כל דבר בנפרד (כל אישור ניתן בסשן שמבצע אותו; אישור המספר המרבי של עובדים ניתן בסשן של המנכ״ל, והמנהלים הם שפותחים את העובדים):**
1. לכתוב את קובץ הארגון, את קובץ מוח החברה (ברירת מחדל: docs/company/COMPANY-BRAIN.md, שבו נרשמים המספרים שאישרת, עם התאריך והמילים שלך) ואת יומן העבודה. האישור הזה כולל גם רישום של כל סשן שייפתח בקובץ הארגון (מספר הזיהוי שלו), בלי לשאול שוב.
2. רק אחרי זה: לפתוח את הסשנים של המנהלים (מהסשן של המנכ״ל). בלי אישור 1 לא נפתחים סשנים.
3. לפתוח עובדים: המנהלים פותחים עובדים עד המספר המרבי שאישרת. המנכ״ל רושם אותו במוח החברה, ושאלה חדשה נשאלת רק אם צריך לעבור אותו.
4. להוסיף ל־CLAUDE.md או ל־AGENTS.md שורה שמפנה לקובץ הארגון. <רק אם עוד אין הפניה; אחרת מחק.>

**ההמלצה שלי:** <מה לאשר, במשפט אחד.>
