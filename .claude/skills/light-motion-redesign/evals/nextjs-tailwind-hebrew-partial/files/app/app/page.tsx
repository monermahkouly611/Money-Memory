import Link from "next/link";

const FEATURES = [
  { title: "סידור משמרות בגרירה", body: "בונים את השבוע בכמה דקות, והעובדים מקבלים הודעה בטלפון." },
  { title: "החלפות בין עובדים", body: "עובד מבקש החלפה, עובד אחר מאשר, ואתם מאשרים בלחיצה." },
  { title: "שעון נוכחות", body: "כניסה ויציאה מהטלפון, עם דוח חודשי מוכן לרואה החשבון." },
];

const STEPS = ["מוסיפים את העובדים", "בונים את סידור השבוע", "מפרסמים בלחיצה"];

export default function Home() {
  return (
    <main>
      <header className="flex items-center justify-between bg-white px-6 py-4 shadow">
        <Link href="/" className="text-xl font-bold text-brand">שומר</Link>
        <nav className="flex gap-4">
          <a href="#features">יכולות</a>
          <a href="#steps">איך מתחילים</a>
          <a href="#faq">שאלות</a>
        </nav>
      </header>

      <section className="bg-brand px-6 py-20 text-center text-white">
        <h1 className="text-4xl font-bold">סידור משמרות בלי אקסל ובלי וואטסאפ</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg">שומר מרכז את המשמרות, ההחלפות והנוכחות של העסק במקום אחד.</p>
        <a href="/signup" className="mt-8 inline-block rounded bg-white px-6 py-3 font-bold text-brand">לנסות 30 יום בחינם</a>
      </section>

      <section id="features" className="grid gap-6 px-6 py-16 md:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded border bg-white p-6">
            <h2 className="text-xl font-bold">{f.title}</h2>
            <p className="mt-2 text-slate-600">{f.body}</p>
          </div>
        ))}
      </section>

      <section id="steps" className="bg-white px-6 py-16">
        <h2 className="text-2xl font-bold">איך מתחילים</h2>
        <ol className="mt-6 list-decimal space-y-2 ps-6">
          {STEPS.map((s) => <li key={s}>{s}</li>)}
        </ol>
      </section>

      <section id="faq" className="px-6 py-16">
        <h2 className="text-2xl font-bold">שאלות נפוצות</h2>
        <details className="mt-4"><summary>כמה זה עולה?</summary><p>79 ₪ לחודש לעסק עד 20 עובדים, כולל מע״מ.</p></details>
        <details className="mt-2"><summary>אפשר לבטל?</summary><p>כן, בכל רגע מעמוד ההגדרות.</p></details>
      </section>

      <footer className="bg-slate-900 px-6 py-8 text-slate-300">
        <p>© 2026 שומר</p>
        <a href="/privacy">מדיניות פרטיות</a> · <a href="/terms">תנאי שימוש</a>
      </footer>
    </main>
  );
}
