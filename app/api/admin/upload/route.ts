import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAdminSession } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

const ALLOWED: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Supabase غير مهيأ" }, { status: 500 });
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "لم يتم اختيار صورة" }, { status: 400 });
    }
    const ext = ALLOWED[file.type];
    if (!ext) {
      return NextResponse.json({ error: "نوع الملف غير مدعوم (PNG, JPG, WEBP, GIF, SVG فقط)" }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "الحد الأقصى لحجم الصورة 5 ميجابايت" }, { status: 400 });
    }
    const path = `uploads/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const bytes = await file.arrayBuffer();
    const { error: upErr } = await supabase.storage
      .from("site-assets")
      .upload(path, bytes, { contentType: file.type, upsert: false });
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    const { data: pub } = supabase.storage.from("site-assets").getPublicUrl(path);
    const { data: row, error: dbErr } = await supabase
      .from("site_assets")
      .insert({
        name: file.name.slice(0, 200),
        path,
        url: pub.publicUrl,
        mime_type: file.type,
        size: file.size,
      })
      .select()
      .single();
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });

    return NextResponse.json({ ok: true, asset: row });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "تعذر رفع الصورة" },
      { status: 500 }
    );
  }
}
