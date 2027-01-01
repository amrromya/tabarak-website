import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ assets: [] });
  const { data, error } = await supabase
    .from("site_assets")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ assets: data || [] });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Supabase غير مهيأ" }, { status: 500 });
  try {
    const { id, path } = await req.json();
    if (!id || !path || typeof path !== "string" || !path.startsWith("uploads/")) {
      return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
    }
    await supabase.storage.from("site-assets").remove([path]);
    await supabase.from("site_assets").delete().eq("id", id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "تعذر الحذف" }, { status: 500 });
  }
}
