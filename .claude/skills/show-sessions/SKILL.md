---
name: show-sessions
description: >-
  מתקין במחשב Windows תיקייה עם כפתור "הצג שיחות" (קובץ הפעלה, קובץ ביטול, מדריך וסקריפט), שמציג באפליקציית Claude
  את רשימת השיחות מחשבון קודם אחרי מעבר חשבון. להשתמש כשבעל המחשב כותב: «הצג שיחות», «החלפתי חשבון והשיחות נעלמו»,
  «עברתי חשבון קלוד», «התקן את כפתור הצגת השיחות», או מבקש להחזיר לסרגל הצד שיחות מחשבון אחר.
---

# show-sessions

Installs a folder with four files: the run file («הצג שיחות»), the undo file («בטל הצגה»), the guide and the script.
Windows only. Talk to the owner in simple Hebrew.

## Hard limits

- This skill installs and explains. It never runs the real copy or the real undo: never run `show-sessions.ps1`
  without `-DryRun`, and never run either `.cmd` file. Only the owner double-clicks them.
- It never closes the app and never stops a process.
- It never deletes, renames or overwrites a file to get past a refusal of the install script.

## Steps

1. **Folder.** Tell the owner which folder will be used, and wait for a clear yes before creating anything:
   - a folder the owner names; otherwise
   - `D:\softwares\show-sessions` when drive D exists; otherwise
   - `%USERPROFILE%\show-sessions`.
2. **Install.** After the yes, run the script that sits in `scripts\` beside this file, with the full path of the
   approved folder:

   `powershell -NoProfile -ExecutionPolicy Bypass -File "<skill folder>\scripts\install-button.ps1" -Target "<approved folder>"`

   `-DryRun` added to this command only shows what would happen. Report the result as the script printed it.
   If it refuses, nothing is to be forced: tell the owner the reason, and use another folder only after a new yes.
3. **Optional check.** Offer the tool's own dry run and say first that it prints session titles into this chat.
   Run it only if the owner agrees:

   `powershell -NoProfile -ExecutionPolicy Bypass -File "<approved folder>\show-sessions.ps1" -DryRun`

   Add no other parameter.
4. **Explain.** Read `assets\guide.md` and explain its steps and how to undo, in simple Hebrew. The same guide is in
   the installed folder.

## Say these plainly

- הסקיל לא מריץ בעצמו את ההעתקה או את הביטול, ולא סוגר את האפליקציה. את זה עושים אתם, בלחיצה כפולה.
- זו התנהגות פנימית של האפליקציה שאינה נתמכת רשמית. היא נראתה עובדת פעם אחת, ב-1.12.2026, ועדכון יכול לבטל אותה.
- כשהמכסה של המנוי נגמרה, אף סקיל לא יכול לרוץ. לכן כדאי ליצור את התיקייה כל עוד Claude עובד. אחרי שנוצרה,
  קבצי הלחיצה הכפולה עובדים בלי Claude.
