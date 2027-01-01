import { NextRequest, NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, activity, phone, email, address, location, type, plan } = body;

    if (!name || !phone || !email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const settings = await getSettings();
    const botToken = settings.telegramBotToken;
    const chatId = settings.telegramChatId;

    const message = `📥 *طلب جديد من موقع تبارك* (${type === "subscription" ? "اشتراك" : "تحميل تجريبي"})

👤 *الاسم:* ${name}
💼 *${type === "subscription" ? "الخطة" : "نوع النشاط"}:* ${activity || plan || "—"}
📱 *الهاتف:* ${phone}
📧 *البريد:* ${email}
📍 *العنوان:* ${address || "—"}
${location && location !== "غير محدد" ? `🗺️ *الموقع:* ${location}\n` : ""}🕐 *التاريخ:* ${new Date().toLocaleString("ar-EG", { timeZone: "Africa/Cairo" })}`;

    // حفظ الطلب في Supabase لعرضه في لوحة التحكم
    const supabase = getSupabaseAdmin();
    if (supabase) {
      await supabase.from("leads").insert({
        type: type === "subscription" ? "subscription" : "trial",
        name: String(name).slice(0, 200),
        phone: String(phone).slice(0, 50),
        email: String(email).slice(0, 200),
        activity: String(activity || "").slice(0, 200),
        address: String(address || "").slice(0, 300),
        location: String(location || "").slice(0, 500),
        plan: String(plan || "").slice(0, 200),
      });
    }

    if (!botToken || !chatId) {
      return NextResponse.json({ ok: true, telegram: false });
    }

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "Markdown",
      }),
    });

    const data = await res.json();
    if (!data.ok) {
      return NextResponse.json({ error: "Telegram error", description: data.description }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
