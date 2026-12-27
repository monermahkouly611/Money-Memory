/** Text of the public pages: the three legal ones and how to delete an account. {name} style tokens are replaced with escaped business details in render.ts. */
export * from "./render.js";
export type Lang = "he" | "en";
export type DocKey = "privacy" | "terms" | "accessibility" | "delete-account";

export interface Block {
  heading: string;
  paragraphs?: string[];
  items?: string[];
}
export interface LegalDoc {
  title: string;
  blocks: Block[];
}

export const UI_TEXT: Record<Lang, { version: string; effective: string; updated: string; language: string; other: string; home: string; docs: Record<DocKey, string>; draftNote: string }> = {
  he: {
    version: "גרסה",
    effective: "תאריך תחילה",
    updated: "עודכן",
    language: "English",
    other: "en",
    home: "Money Memory",
    docs: { privacy: "מדיניות פרטיות", terms: "תנאי שימוש", accessibility: "הצהרת נגישות", "delete-account": "מחיקת חשבון" },
    draftNote: "מסמך זה עדיין לא נבדק על ידי עורך דין.",
  },
  en: {
    version: "Version",
    effective: "Effective date",
    updated: "Updated",
    language: "עברית",
    other: "he",
    home: "Money Memory",
    docs: { privacy: "Privacy Policy", terms: "Terms of Use", accessibility: "Accessibility Statement", "delete-account": "Delete account" },
    draftNote: "This document has not yet been reviewed by a lawyer.",
  },
};

const privacyEn: LegalDoc = {
  title: "Privacy Policy",
  blocks: [
    {
      heading: "1. Who we are",
      paragraphs: [
        "Money Memory (the \"App\") is operated by {legalName}, registration number {legalId}, address {legalAddress} (\"we\"). We control the personal data collected in the App.",
        "Privacy contact: {privacyEmail}.",
      ],
    },
    {
      heading: "2. Who the App is for",
      paragraphs: [
        "The App is for adults, 18 and over, in Israel. We do not knowingly collect data about minors. If we learn that a minor registered, we delete the account.",
      ],
    },
    {
      heading: "3. What we collect and why",
      items: [
        "Email address: to sign in and recognise you. Without it there is no account.",
        "App language: to show the App in your language. Your choice.",
        "Your confirmation that you are 18 or older, and your acceptance of the terms and this policy (version and time): required to register, and kept as proof of consent.",
        "Your separate consent to keep the financial data you enter (version and time), kept as proof of consent.",
        "One-time sign-in code and sign-in token: to verify your email and keep you signed in for up to 30 days. Both are stored hashed, never in plain text.",
        "Bills, debts, subscriptions and money owed to you: the name you type, amount, date, repeat, and for payment plans the instalment numbers. This is the purpose of the App. Entering them is your choice.",
        "Income and spending: the name you type, amount, date and category. Your choice.",
        "Budget limits per category and savings goals (name, target amount, saved amount, optional target date). Your choice.",
        "Server operation data: request type, general route, status code and duration. No names, amounts, emails, codes or tokens. Collected automatically to find faults.",
      ],
      paragraphs: [
        "Financial data. The spending, income, debts and goals you enter are personal financial data. We treat them as data of special sensitivity: only you can see them through your account, and they are protected at a higher level. At registration we ask for your separate, explicit consent (an unticked box) to keep this data in your account so the App can work. You can withdraw the consent at any time by deleting the account.",
        "What we do not collect: phone number, name, address, location, contacts, photos, bank or card details, advertising identifiers. The App does not connect to your bank, make payments or move money.",
        "Bank messages. If you paste a bank message into the App to fill in an entry, the message is read on your phone. It is not saved and not sent to us. Only the entry you confirm is saved.",
        "If you do not provide data: without an email and your consents you cannot use the App. If you enter nothing, the App stays empty.",
      ],
    },
    {
      heading: "4. How we use the data",
      items: [
        "To give you the service: sign-in, storing your entries, the monthly summary, budgets, goals and reminders.",
        "To protect security and prevent unauthorised sign-ins (for example, limits on codes).",
        "To meet legal duties.",
      ],
      paragraphs: [
        "We do not send marketing messages, sell data, show ads, profile you for advertising, or use artificial intelligence or automated decisions on your data. The quick answers in the Assistant tab are calculated on your phone from your own entries and are not sent anywhere.",
      ],
    },
    {
      heading: "5. Reminders",
      paragraphs: [
        "Payment reminders are scheduled on your phone as local notifications. They are not sent from our server or by email.",
      ],
    },
    {
      heading: "6. Who we share data with",
      items: [
        "Render hosts the server and the database, in Frankfurt, Germany.",
        "{emailProvider} sends the sign-in code to your address. It sees your email address and the code.",
      ],
      paragraphs: [
        "We share data only with providers needed to run the service, and only for that purpose. Beyond that, we disclose data only if a law or a court order requires it.",
      ],
    },
    {
      heading: "7. Transfers outside Israel",
      paragraphs: [
        "Data is stored in Germany (European Union). The email provider may process your email address and the sign-in code outside Israel. We pass it only those two items and require it to protect them and not use them for its own purposes.",
      ],
    },
    {
      heading: "8. How long we keep data",
      items: [
        "Entries, budgets, goals, email and consents: until you delete them or the account.",
        "Sign-in codes: valid for 10 minutes and deleted within 24 hours. Also deleted when the account is deleted.",
        "Sign-in tokens: 30 days or until you sign out, and deleted with the account.",
        "Server operation data: kept by our hosting provider for a limited period under its own settings.",
      ],
    },
    {
      heading: "9. Security",
      items: [
        "Sign-in without passwords, using a 6-digit one-time code that is valid for 10 minutes, used once, and limited in attempts.",
        "Codes and tokens are stored hashed.",
        "Traffic is encrypted (HTTPS). Every request for user data is limited to the signed-in user.",
        "If a security incident affects your data, we act as the law requires, including telling the Privacy Protection Authority and you when needed.",
      ],
    },
    {
      heading: "10. Your rights",
      items: [
        "Access the data we hold about you: your entries are shown in the App, and the Account screen can export a copy.",
        "Correct wrong data: edit your entries in the App.",
        "Delete: delete an entry, or the whole account from the Account screen. All data is deleted.",
        "Withdraw consent: delete the account.",
      ],
      paragraphs: [
        "You can also contact us at {privacyEmail}. We answer within 30 days. You can also complain to the Privacy Protection Authority.",
      ],
    },
    {
      heading: "11. Changes to this policy",
      paragraphs: [
        "If we change this policy in a significant way, we tell you in the App and ask for your consent again. The version and date always appear at the top of this page.",
      ],
    },
    {
      heading: "12. Language",
      paragraphs: ["If the English and Hebrew versions differ, the Hebrew version prevails."],
    },
  ],
};

const privacyHe: LegalDoc = {
  title: "מדיניות פרטיות",
  blocks: [
    {
      heading: "1. מי אנחנו",
      paragraphs: [
        "האפליקציה Money Memory (להלן \"האפליקציה\") מופעלת על ידי {legalName}, מספר רישום {legalId}, כתובת {legalAddress} (להלן \"אנחנו\"). אנחנו בעלי השליטה במידע האישי שנאסף באפליקציה.",
        "לפניות בנושא פרטיות: {privacyEmail}.",
      ],
    },
    {
      heading: "2. למי האפליקציה מיועדת",
      paragraphs: [
        "האפליקציה מיועדת לאנשים בני 18 ומעלה בישראל. אנחנו לא אוספים ביודעין מידע על קטינים. אם נודע לנו שנרשם קטין, נמחק את החשבון.",
      ],
    },
    {
      heading: "3. איזה מידע אנחנו אוספים ולמה",
      items: [
        "כתובת אימייל: כדי להיכנס לחשבון ולזהות אותך. בלעדיה אי אפשר ליצור חשבון.",
        "שפת הממשק: כדי להציג את האפליקציה בשפה שבחרת. הבחירה שלך.",
        "אישור שאתה בן 18 ומעלה, והסכמה לתנאי השימוש ולמדיניות זו (גרסה ותאריך): תנאי להרשמה, ונשמר כהוכחה להסכמה.",
        "הסכמה נפרדת לשמירת המידע הפיננסי שאתה מזין (גרסה ותאריך): נשמרת כהוכחה להסכמה.",
        "קוד כניסה חד־פעמי ואסימון התחברות: כדי לאמת את האימייל שלך ולהשאיר אותך מחובר עד 30 יום. שניהם נשמרים מוצפנים (גיבוב), ולא כטקסט גלוי.",
        "חשבונות לתשלום, חובות, מנויים וכסף שחייבים לך: השם שאתה מקליד, הסכום, התאריך, חזרתיות, ובתשלומים גם מספרי התשלומים. זו מטרת האפליקציה. ההזנה היא בחירתך.",
        "הכנסות והוצאות: השם שאתה מקליד, הסכום, התאריך והקטגוריה. ההזנה היא בחירתך.",
        "מסגרות תקציב לפי קטגוריה ויעדי חיסכון (שם, סכום יעד, סכום שנחסך, תאריך יעד לא חובה). ההזנה היא בחירתך.",
        "נתוני תפעול של השרת: סוג הבקשה, הנתיב הכללי, קוד תשובה וזמן. בלי שמות, סכומים, אימיילים, קודים או אסימונים. נאסף אוטומטית כדי לאתר תקלות.",
      ],
      paragraphs: [
        "מידע פיננסי. ההוצאות, ההכנסות, החובות והיעדים שאתה מזין הם מידע אישי פיננסי. אנחנו מתייחסים אליו כמידע בעל רגישות מיוחדת: הוא נגיש רק לך דרך החשבון שלך, ונשמר ברמת אבטחה מוגברת. בהרשמה אנחנו מבקשים ממך הסכמה נפרדת ומפורשת (תיבה לא מסומנת מראש) לשמירת המידע הזה בחשבון שלך כדי שהאפליקציה תעבוד. אפשר לבטל את ההסכמה בכל עת על ידי מחיקת החשבון.",
        "מה אנחנו לא אוספים: מספר טלפון, שם, כתובת, מיקום, אנשי קשר, תמונות, פרטי חשבון בנק או כרטיס אשראי, מזהי פרסום. האפליקציה אינה מתחברת לבנק, אינה מבצעת תשלומים ואינה מעבירה כסף.",
        "הודעות בנק. אם תדביק באפליקציה הודעה מהבנק כדי למלא רשומה, ההודעה נקראת בטלפון שלך. היא לא נשמרת ולא נשלחת אלינו. נשמרת רק הרשומה שאישרת.",
        "אם לא תמסור מידע: בלי אימייל והסכמות לא ניתן להשתמש באפליקציה. אם לא תזין נתונים, האפליקציה תהיה ריקה.",
      ],
    },
    {
      heading: "4. איך אנחנו משתמשים במידע",
      items: [
        "כדי לתת לך את השירות: כניסה, שמירת הרשומות, סיכום חודשי, תקציב, יעדים ותזכורות.",
        "כדי לשמור על אבטחה ולמנוע כניסות לא מורשות (למשל הגבלת קודים).",
        "כדי לקיים חובות לפי דין.",
      ],
      paragraphs: [
        "אנחנו לא שולחים הודעות שיווק, לא מוכרים מידע, לא מציגים פרסומות, לא בונים עליך פרופיל פרסומי ולא משתמשים בבינה מלאכותית או בהחלטות אוטומטיות על המידע שלך. התשובות המהירות בלשונית העוזר מחושבות בטלפון שלך מתוך הרשומות שלך ולא נשלחות לשום מקום.",
      ],
    },
    {
      heading: "5. תזכורות",
      paragraphs: [
        "תזכורות תשלום נקבעות בטלפון שלך כהתראות מקומיות. הן לא נשלחות מהשרת שלנו ולא באימייל.",
      ],
    },
    {
      heading: "6. עם מי אנחנו משתפים מידע",
      items: [
        "Render מארחת את השרת ואת מסד הנתונים, בפרנקפורט שבגרמניה.",
        "{emailProvider} שולח את קוד הכניסה לכתובת שלך. הוא רואה את כתובת האימייל ואת הקוד.",
      ],
      paragraphs: [
        "אנחנו משתפים מידע רק עם ספקים הדרושים להפעלת השירות, ורק למטרה זו. מעבר לכך נמסור מידע רק אם חוק או צו בית משפט מחייבים אותנו.",
      ],
    },
    {
      heading: "7. העברת מידע מחוץ לישראל",
      paragraphs: [
        "המידע נשמר בגרמניה (האיחוד האירופי). ספק האימייל עשוי לעבד את כתובת האימייל שלך ואת קוד הכניסה מחוץ לישראל. אנחנו מעבירים לו רק שני פרטים אלה ומחייבים אותו להגן עליהם ולא להשתמש בהם לצרכיו שלו.",
      ],
    },
    {
      heading: "8. כמה זמן אנחנו שומרים מידע",
      items: [
        "רשומות, תקציבים, יעדים, אימייל והסכמות: עד שתמחק אותם או את החשבון.",
        "קודי כניסה: תקפים 10 דקות ונמחקים תוך 24 שעות. נמחקים גם עם מחיקת החשבון.",
        "אסימוני התחברות: 30 יום או עד שתתנתק, ונמחקים עם מחיקת החשבון.",
        "נתוני תפעול של השרת: נשמרים אצל ספק האחסון לתקופה מוגבלת לפי הגדרותיו.",
      ],
    },
    {
      heading: "9. אבטחה",
      items: [
        "כניסה בלי סיסמאות, באמצעות קוד חד־פעמי בן 6 ספרות שתקף 10 דקות, לשימוש אחד ובמספר ניסיונות מוגבל.",
        "קודים ואסימונים נשמרים מוצפנים (גיבוב).",
        "התעבורה מוצפנת (HTTPS). כל בקשה למידע של משתמש מוגבלת למשתמש המחובר.",
        "אם אירוע אבטחה יפגע במידע שלך, נפעל כנדרש בדין, כולל דיווח לרשות להגנת הפרטיות ולך כשנדרש.",
      ],
    },
    {
      heading: "10. הזכויות שלך",
      items: [
        "לעיין במידע שיש לנו עליך: הרשומות מוצגות באפליקציה, ובמסך החשבון אפשר לייצא עותק.",
        "לתקן מידע שגוי: עריכת הרשומות באפליקציה.",
        "למחוק: מחיקת רשומה, או מחיקת החשבון כולו ממסך החשבון. כל המידע נמחק.",
        "לבטל הסכמה: מחיקת החשבון.",
      ],
      paragraphs: [
        "אפשר גם לפנות אלינו ב-{privacyEmail}. אנחנו משיבים תוך 30 יום. אפשר גם להגיש תלונה לרשות להגנת הפרטיות.",
      ],
    },
    {
      heading: "11. שינויים במדיניות",
      paragraphs: [
        "אם נשנה את המדיניות באופן מהותי, נודיע לך באפליקציה ונבקש את הסכמתך מחדש. הגרסה והתאריך מופיעים תמיד בראש העמוד.",
      ],
    },
    {
      heading: "12. שפה",
      paragraphs: ["אם יש סתירה בין הגרסה העברית לגרסה האנגלית, הגרסה העברית גוברת."],
    },
  ],
};

const termsEn: LegalDoc = {
  title: "Terms of Use",
  blocks: [
    {
      heading: "1. About these terms",
      paragraphs: [
        "These terms are between you and {legalName}, registration number {legalId}, address {legalAddress} (\"we\"). They apply to the Money Memory app (the \"App\"). By registering you confirm that you read them and accept them. Please read our Privacy Policy as well.",
      ],
    },
    {
      heading: "2. Who can use the App",
      paragraphs: [
        "You must be 18 or older and use the App in Israel. You must give a real email address that you control. You are responsible for what happens under your account.",
      ],
    },
    {
      heading: "3. What the App does",
      paragraphs: [
        "The App helps you record spending, income, bills, debts, money owed to you and subscriptions, plan a budget and savings goals, and get reminders. The App does not connect to your bank, does not move money and does not make payments.",
        "The App is free. If we ever add a paid feature, we will tell you first, clearly show the price, and give you the cancellation rights the law requires.",
      ],
    },
    {
      heading: "4. Not financial advice",
      paragraphs: [
        "Summaries, tips and the quick answers in the Assistant tab are calculated from the entries you made. They are information only. They are not financial, tax, legal or investment advice. Decisions about your money are yours.",
      ],
    },
    {
      heading: "5. Your entries and reminders",
      items: [
        "The App is only as accurate as what you enter. Please check your entries.",
        "Reminders are local notifications on your phone. They depend on your phone settings, battery saver, permissions and system updates, so a reminder may be late or missing. Do not rely on the App as the only way to remember an important payment.",
      ],
    },
    {
      heading: "6. How you may use the App",
      items: [
        "Use it only for your own personal finance.",
        "Do not try to break into the service, read other people's data, overload it, or copy or reverse engineer it.",
        "Do not use it for anything illegal.",
      ],
    },
    {
      heading: "7. Your account and your data",
      paragraphs: [
        "You can delete your account at any time from the Account screen. All your data is then deleted. We may suspend or close an account that breaks these terms or puts the service or other users at risk, and we will tell you why when we can. You can export a copy of your data from the Account screen.",
      ],
    },
    {
      heading: "8. Availability and changes",
      paragraphs: [
        "We work to keep the App running, but we do not promise it will always be available or free of errors. We may improve, change or remove features. If we change these terms in a significant way, we tell you in the App and ask you to accept them again before you continue.",
      ],
    },
    {
      heading: "9. Our responsibility",
      paragraphs: [
        "The App is provided as it is. To the extent the law allows, we are not responsible for loss caused by wrong entries, late or missing reminders, or interruptions outside our control. Nothing in these terms limits a right that the law gives you and that cannot be waived, and nothing limits responsibility that the law does not allow us to limit.",
      ],
    },
    {
      heading: "10. Ownership",
      paragraphs: [
        "The App, its design and its text belong to us or our licensors. Your entries belong to you. You give us permission to store and process them only to run the service for you, as described in the Privacy Policy.",
      ],
    },
    {
      heading: "11. Law and courts",
      paragraphs: [
        "Israeli law applies. The competent courts in Israel have jurisdiction. This does not take away any right you have by law to bring a claim in the court that is competent for you.",
      ],
    },
    {
      heading: "12. Contact and language",
      paragraphs: [
        "Questions or complaints: {privacyEmail}. If the English and Hebrew versions differ, the Hebrew version prevails.",
      ],
    },
  ],
};

const termsHe: LegalDoc = {
  title: "תנאי שימוש",
  blocks: [
    {
      heading: "1. על התנאים",
      paragraphs: [
        "התנאים האלה הם בינך לבין {legalName}, מספר רישום {legalId}, כתובת {legalAddress} (להלן \"אנחנו\"). הם חלים על האפליקציה Money Memory (להלן \"האפליקציה\"). בהרשמה אתה מאשר שקראת אותם ומסכים להם. כדאי לקרוא גם את מדיניות הפרטיות שלנו.",
      ],
    },
    {
      heading: "2. מי יכול להשתמש באפליקציה",
      paragraphs: [
        "צריך להיות בן 18 ומעלה ולהשתמש באפליקציה בישראל. יש למסור כתובת אימייל אמיתית שבשליטתך. אתה אחראי למה שנעשה בחשבון שלך.",
      ],
    },
    {
      heading: "3. מה האפליקציה עושה",
      paragraphs: [
        "האפליקציה עוזרת לך לתעד הוצאות, הכנסות, חשבונות, חובות, כסף שחייבים לך ומנויים, לתכנן תקציב ויעדי חיסכון ולקבל תזכורות. האפליקציה אינה מתחברת לבנק שלך, אינה מעבירה כסף ואינה מבצעת תשלומים.",
        "האפליקציה חינמית. אם נוסיף אי פעם תכונה בתשלום, נודיע לך מראש, נציג את המחיר בבירור ונתן לך את זכויות הביטול שהחוק מחייב.",
      ],
    },
    {
      heading: "4. זה לא ייעוץ פיננסי",
      paragraphs: [
        "סיכומים, טיפים והתשובות המהירות בלשונית העוזר מחושבים מתוך הרשומות שהזנת. הם מידע בלבד. הם אינם ייעוץ פיננסי, מס, משפטי או השקעות. ההחלטות על הכסף שלך הן שלך.",
      ],
    },
    {
      heading: "5. הרשומות והתזכורות שלך",
      items: [
        "האפליקציה מדויקת רק כמו מה שאתה מזין. כדאי לבדוק את הרשומות.",
        "תזכורות הן התראות מקומיות בטלפון שלך. הן תלויות בהגדרות הטלפון, בחיסכון בסוללה, בהרשאות ובעדכוני מערכת, ולכן תזכורת עלולה להתאחר או לא להגיע. אל תסתמך על האפליקציה כדרך היחידה לזכור תשלום חשוב.",
      ],
    },
    {
      heading: "6. איך מותר להשתמש באפליקציה",
      items: [
        "רק לניהול הכסף האישי שלך.",
        "אסור לנסות לפרוץ לשירות, לקרוא מידע של אחרים, להעמיס עליו, או להעתיק אותו או לפרק אותו לגורמים.",
        "אסור להשתמש בו לשום מטרה בלתי חוקית.",
      ],
    },
    {
      heading: "7. החשבון והמידע שלך",
      paragraphs: [
        "אפשר למחוק את החשבון בכל עת ממסך החשבון. כל המידע שלך נמחק אז. אנחנו רשאים להשעות או לסגור חשבון שמפר את התנאים או שמסכן את השירות או משתמשים אחרים, ונסביר לך מדוע כשאפשר. אפשר לייצא עותק של המידע שלך ממסך החשבון.",
      ],
    },
    {
      heading: "8. זמינות ושינויים",
      paragraphs: [
        "אנחנו משתדלים שהאפליקציה תפעל, אבל לא מתחייבים שתהיה זמינה תמיד או נקייה מתקלות. אנחנו רשאים לשפר, לשנות או להסיר תכונות. אם נשנה את התנאים באופן מהותי, נודיע לך באפליקציה ונבקש שתאשר אותם שוב לפני שתמשיך.",
      ],
    },
    {
      heading: "9. האחריות שלנו",
      paragraphs: [
        "האפליקציה ניתנת כפי שהיא. במידה שהדין מתיר, איננו אחראים להפסד שנגרם בשל רשומות שגויות, תזכורות שאיחרו או לא הגיעו, או הפרעות שאינן בשליטתנו. שום דבר בתנאים אלה אינו מגביל זכות שהחוק נותן לך ושאי אפשר לוותר עליה, ואינו מגביל אחריות שהחוק אינו מתיר לנו להגביל.",
      ],
    },
    {
      heading: "10. בעלות",
      paragraphs: [
        "האפליקציה, העיצוב והטקסטים שלה שייכים לנו או למעניקי הרישיון שלנו. הרשומות שלך שייכות לך. אתה מתיר לנו לשמור ולעבד אותן רק כדי להפעיל עבורך את השירות, כמתואר במדיניות הפרטיות.",
      ],
    },
    {
      heading: "11. הדין ובתי המשפט",
      paragraphs: [
        "חל הדין הישראלי. לבתי המשפט המוסמכים בישראל סמכות שיפוט. אין בכך כדי לשלול זכות שיש לך על פי דין להגיש תביעה בבית המשפט המוסמך לגביך.",
      ],
    },
    {
      heading: "12. יצירת קשר ושפה",
      paragraphs: [
        "שאלות או תלונות: {privacyEmail}. אם יש סתירה בין הגרסה העברית לגרסה האנגלית, הגרסה העברית גוברת.",
      ],
    },
  ],
};

const accessibilityEn: LegalDoc = {
  title: "Accessibility Statement",
  blocks: [
    {
      heading: "Our commitment",
      paragraphs: [
        "We want everyone to be able to use Money Memory, including people with disabilities. We work to make the App usable with a screen reader, large text and the keyboard or switch devices of your phone, and we keep improving it.",
      ],
    },
    {
      heading: "What we have done",
      items: [
        "Every screen works right to left in Hebrew and Arabic and left to right in English.",
        "Text colours are chosen for strong contrast (at least 4.5:1) and information is never shown by colour alone.",
        "Buttons and tappable areas are at least 44 points high and wide.",
        "Buttons, tabs, fields and charts have text labels for screen readers.",
        "The App follows the text size you choose on your phone.",
      ],
    },
    {
      heading: "Known limits",
      items: [
        "In December 2026 we reviewed the code of every screen against IS 5568 level AA and fixed what we found. We have not yet completed a full test with screen readers on a phone, and we have not had an independent accessibility audit.",
        "Dates are typed as year-month-day. A calendar picker is planned.",
        "Some icons are emoji, which screen readers read in their own way. Their buttons have text labels.",
        "The Terms and Privacy Policy are available in Hebrew and English only. Arabic users are shown the Hebrew version, which prevails.",
      ],
      paragraphs: [
        "We aim to meet Israeli Standard 5568 (based on WCAG 2.0 level AA) and, where we can, WCAG 2.1 level AA. We have not yet verified that the App meets it, so we do not claim that it does. We will update this statement as we improve it.",
        "Last updated: {effectiveDate}.",
      ],
    },
    {
      heading: "Tell us about a problem",
      paragraphs: [
        "If something in the App is hard or impossible for you to use, please write to us at {privacyEmail} and say what you tried and which screen. We will answer and try to give you the service in another way while we fix it.",
        "Accessibility contact: {privacyEmail}. We have not yet named an accessibility coordinator or a phone line; this statement will be updated when we do.",
      ],
    },
  ],
};

const accessibilityHe: LegalDoc = {
  title: "הצהרת נגישות",
  blocks: [
    {
      heading: "המחויבות שלנו",
      paragraphs: [
        "אנחנו רוצים שכל אחד יוכל להשתמש ב-Money Memory, כולל אנשים עם מוגבלות. אנחנו פועלים כדי שאפשר יהיה להשתמש באפליקציה עם קורא מסך, טקסט מוגדל ואמצעי הנגישות של הטלפון, וממשיכים לשפר אותה.",
      ],
    },
    {
      heading: "מה כבר עשינו",
      items: [
        "כל מסך עובד מימין לשמאל בעברית ובערבית, ומשמאל לימין באנגלית.",
        "צבעי הטקסט נבחרו בניגודיות חזקה (לפחות 4.5:1) ומידע אינו מוצג בצבע בלבד.",
        "כפתורים ואזורי לחיצה בגודל של לפחות 44 נקודות לרוחב ולגובה.",
        "לכפתורים, ללשוניות, לשדות ולתרשימים יש תוויות טקסט לקורא מסך.",
        "האפליקציה מכבדת את גודל הטקסט שבחרת בטלפון.",
      ],
    },
    {
      heading: "מגבלות ידועות",
      items: [
        "בדצמבר 2026 בדקנו את הקוד של כל מסך מול ת\"י 5568 ברמה AA ותיקנו את מה שמצאנו. עדיין לא סיימנו בדיקה מלאה עם קוראי מסך בטלפון, ולא עברנו בדיקת נגישות עצמאית.",
        "תאריכים מוקלדים כשנה-חודש-יום. בחירת תאריך מלוח שנה מתוכננת.",
        "חלק מהסמלים הם אימוג'י, שקוראי מסך מקריאים בדרכם. לכפתורים שלהם יש תוויות טקסט.",
        "תנאי השימוש ומדיניות הפרטיות זמינים בעברית ובאנגלית בלבד. משתמשי ערבית רואים את הגרסה העברית, והיא הגוברת.",
      ],
      paragraphs: [
        "אנחנו שואפים לעמוד בתקן הישראלי ת\"י 5568 (המבוסס על WCAG 2.0 ברמה AA) ובמידת האפשר גם ב-WCAG 2.1 ברמה AA. עדיין לא וידאנו שהאפליקציה עומדת בו, ולכן אנחנו לא טוענים שהיא עומדת. נעדכן הצהרה זו ככל שנשפר.",
        "עודכן לאחרונה: {effectiveDate}.",
      ],
    },
    {
      heading: "ספרו לנו על בעיה",
      paragraphs: [
        "אם משהו באפליקציה קשה או בלתי אפשרי לשימוש עבורך, כתבו לנו ל-{privacyEmail} וציינו מה ניסיתם ובאיזה מסך. נשיב ונשתדל לתת לך את השירות בדרך אחרת עד שנתקן.",
        "דרך ליצירת קשר בנושא נגישות: {privacyEmail}. עדיין לא מינינו רכז נגישות ואין קו טלפון ייעודי; נעדכן הצהרה זו כשיהיו.",
      ],
    },
  ],
};

const deleteAccountEn: LegalDoc = {
  title: "Delete your Money Memory account",
  blocks: [
    {
      heading: "In the App",
      items: [
        "Open Money Memory and sign in.",
        "Tap the round person button at the top.",
        "At the bottom tap \"Delete my account\" and confirm with \"Delete everything\".",
      ],
      paragraphs: [
        "The account is deleted right away and this cannot be undone. To keep a copy, first use \"Export my data\" on the same screen.",
      ],
    },
    {
      heading: "By email, without the App",
      paragraphs: [
        "Write to {privacyEmail} from the email address of the account and ask us to delete it. You do not need to install the App. We may reply to that address to make sure the request is yours. We answer within 30 days.",
      ],
    },
    {
      heading: "What is deleted",
      items: [
        "Email address, language and consent records.",
        "Bills, debts, subscriptions, money owed to you, income and spending.",
        "Budget limits and savings goals.",
        "Sign-in codes and sign-in tokens on every device.",
      ],
    },
    {
      heading: "What is not deleted with the account",
      items: [
        "Messages you sent through the contact form are emails in our mailbox. You can ask us by email to delete them.",
        "Emails already sent to you, such as sign-in codes, may remain with {emailProvider}.",
        "Server operation data, without names, amounts, emails or codes, is kept by our hosting provider for a limited period.",
      ],
    },
    { heading: "Who runs the App", paragraphs: ["Money Memory is operated by {legalName}."] },
  ],
};

const deleteAccountHe: LegalDoc = {
  title: "מחיקת החשבון ב-Money Memory",
  blocks: [
    {
      heading: "באפליקציה",
      items: [
        "פתחו את Money Memory והיכנסו.",
        "לחצו על הכפתור העגול עם סמל האדם למעלה.",
        "בתחתית המסך לחצו «מחיקת החשבון שלי» ואשרו ב«מחיקת הכול».",
      ],
      paragraphs: ["החשבון נמחק מיד ואי אפשר לבטל. כדי לשמור עותק, השתמשו קודם ב«ייצוא הנתונים שלי» באותו מסך."],
    },
    {
      heading: "במייל, בלי האפליקציה",
      paragraphs: [
        "כתבו ל-{privacyEmail} מכתובת האימייל של החשבון ובקשו למחוק אותו. אין צורך להתקין את האפליקציה. ייתכן שנשיב לכתובת הזאת כדי לוודא שהבקשה שלכם. אנחנו משיבים תוך 30 יום.",
      ],
    },
    {
      heading: "מה נמחק",
      items: [
        "כתובת האימייל, השפה ורישומי ההסכמה.",
        "חשבונות, חובות, מנויים, כסף שחייבים לכם, הכנסות והוצאות.",
        "מסגרות תקציב ויעדי חיסכון.",
        "קודי כניסה ואסימוני התחברות בכל המכשירים.",
      ],
    },
    {
      heading: "מה לא נמחק יחד עם החשבון",
      items: [
        "הודעות ששלחתם בטופס יצירת הקשר הן מיילים בתיבה שלנו. אפשר לבקש מאיתנו במייל למחוק אותן.",
        "מיילים שכבר נשלחו אליכם, כמו קודי כניסה, עשויים להישאר אצל {emailProvider}.",
        "נתוני תפעול של השרת, בלי שמות, סכומים, אימיילים או קודים, נשמרים אצל ספק האחסון לתקופה מוגבלת.",
      ],
    },
    { heading: "מי מפעיל את האפליקציה", paragraphs: ["Money Memory מופעלת על ידי {legalName}."] },
  ],
};

export const DOCS: Record<DocKey, Record<Lang, LegalDoc>> = {
  privacy: { en: privacyEn, he: privacyHe },
  terms: { en: termsEn, he: termsHe },
  accessibility: { en: accessibilityEn, he: accessibilityHe },
  "delete-account": { en: deleteAccountEn, he: deleteAccountHe },
};
