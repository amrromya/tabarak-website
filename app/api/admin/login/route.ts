import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAnon } from "@/lib/supabase";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  createSessionToken,
  isAllowedAdminEmail,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "الإيميل وكلمة المرور مطلوبان" }, { status: 400 });
    }
    const supabase = getSupabaseAnon();
    if (!supabase) {
      return NextResponse.json({ error: "Supabase غير مهيأ" }, { status: 500 });
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: String(email).trim(),
      password: String(password),
    });
    if (error || !data.user) {
      return NextResponse.json({ error: "بيانات الدخول غير صحيحة" }, { status: 401 });
    }
    if (!isAllowedAdminEmail(data.user.email || "")) {
      return NextResponse.json({ error: "هذا الحساب غير مصرح له بالدخول" }, { status: 403 });
    }
    const token = createSessionToken(data.user.email || "", data.user.id);
    const res = NextResponse.json({ ok: true, email: data.user.email });
    res.cookies.set(ADMIN_COOKIE, token, adminCookieOptions);
    return res;
  } catch {
    return NextResponse.json({ error: "خطأ في تسجيل الدخول" }, { status: 500 });
  }
}
