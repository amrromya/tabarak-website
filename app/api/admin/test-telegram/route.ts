import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getSettings } from "@/lib/settings";

export async function POST() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const settings = await getSettings();
  if (!settings.telegramBotToken || !settings.telegramChatId) {
    return NextResponse.json({ error: "أدخل توكن البوت و Chat ID أولاً واحفظ الإعدادات" }, { status: 400 });
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${settings.telegramBotToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: settings.telegramChatId,
        text: "✅ رسالة اختبار من لوحة تحكم موقع تبارك — إعدادات التليجرام تعمل بنجاح.",
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      return NextResponse.json({ error: data.description || "فشل الإرسال" }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "تعذر الاتصال بتليجرام" }, { status: 500 });
  }
}
