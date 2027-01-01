import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { getSettings, saveSettings, type SiteSettings } from "@/lib/settings";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  return NextResponse.json({ settings: await getSettings() });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  try {
    const incoming = (await req.json()) as Partial<SiteSettings>;
    const current = await getSettings();
    const merged: SiteSettings = { ...current, ...incoming };

    if (merged.downloadUrl && !/^https?:\/\//i.test(merged.downloadUrl.trim())) {
      return NextResponse.json({ error: "رابط التحميل يجب أن يبدأ بـ https://" }, { status: 400 });
    }
    for (const key of ["primaryColor", "sidebarColor"] as const) {
      if (!/^#[0-9a-fA-F]{6}$/.test(merged[key] || "")) merged[key] = current[key];
    }
    if (Array.isArray(merged.screenshots)) {
      merged.screenshots = merged.screenshots.slice(0, 30).map((s) => ({
        title: String(s?.title || "").slice(0, 120),
        src: String(s?.src || "").slice(0, 1000),
      })).filter((s) => s.title || s.src);
    }
    if (Array.isArray(merged.features)) {
      merged.features = merged.features.slice(0, 30).map((f) => ({
        icon: String(f?.icon || "✨").slice(0, 20),
        title: String(f?.title || "").slice(0, 160),
        desc: String(f?.desc || "").slice(0, 400),
      })).filter((f) => f.title);
    }
    if (Array.isArray(merged.plans)) {
      merged.plans = merged.plans.slice(0, 12).map((p) => ({
        name: String(p?.name || "").slice(0, 120),
        price: String(p?.price || "").slice(0, 40),
        unit: String(p?.unit || "").slice(0, 60),
        badge: String(p?.badge || "").slice(0, 60),
        badgeColor: String(p?.badgeColor || "bg-[#0f8a5f]").slice(0, 60),
        color: String(p?.color || "border-[#0f8a5f]").slice(0, 60),
        features: Array.isArray(p?.features)
          ? p.features.slice(0, 20).map((x) => String(x).slice(0, 200))
          : [],
      })).filter((p) => p.name);
    }

    await saveSettings(merged);
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json({ ok: true, settings: merged });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "تعذر حفظ الإعدادات" },
      { status: 500 }
    );
  }
}
