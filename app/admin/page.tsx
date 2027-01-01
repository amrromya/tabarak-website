"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { SiteSettings, FeatureItem, PlanItem, ScreenshotItem } from "@/lib/settings";

type Tab = "overview" | "download" | "images" | "telegram" | "content" | "leads" | "security";

interface Asset {
  id: string;
  name: string;
  path: string;
  url: string;
  size: number;
  created_at: string;
}

interface Lead {
  id: string;
  type: string;
  name: string;
  phone: string;
  email: string;
  activity: string;
  address: string;
  location: string;
  plan: string;
  created_at: string;
}

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "overview", label: "نظرة عامة", icon: "🏠" },
  { id: "download", label: "رابط التحميل", icon: "⬇️" },
  { id: "images", label: "الصور والوسائط", icon: "🖼️" },
  { id: "telegram", label: "إعدادات التليجرام", icon: "✈️" },
  { id: "content", label: "تخصيص المحتوى", icon: "✏️" },
  { id: "leads", label: "الطلبات والعملاء", icon: "📋" },
  { id: "security", label: "الأمان", icon: "🔐" },
];

const BADGE_COLORS = ["bg-[#0f8a5f]", "bg-[#6366f1]", "bg-[#f59e0b]", "bg-[#12231f]", "bg-[#dc2626]", "bg-[#2563eb]", "bg-[#7c3aed]"];
const BORDER_COLORS = BADGE_COLORS.map((c) => c.replace("bg-", "border-"));

function Card({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
      <h3 className="text-lg font-extrabold text-[#12231f] mb-1">{title}</h3>
      {desc && <p className="text-sm text-[#6b7280] mb-5">{desc}</p>}
      <div className={desc ? "" : "mt-5"}>{children}</div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  dir,
  hint,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  dir?: "ltr" | "rtl";
  hint?: string;
  multiline?: boolean;
}) {
  const cls = "w-full px-4 py-2.5 rounded-xl border-2 border-gray-200 focus:border-[#0f8a5f] outline-none text-sm bg-white";
  return (
    <div>
      <label className="block text-sm font-bold text-[#374151] mb-1.5">{label}</label>
      {multiline ? (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          dir={dir}
          className={cls}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          dir={dir}
          className={cls}
        />
      )}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [adminEmail, setAdminEmail] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [leadSearch, setLeadSearch] = useState("");
  const [assetPickerFor, setAssetPickerFor] = useState<{ kind: "image" | "screenshot"; index?: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const notify = (msg: string, type: "ok" | "err" = "ok") => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
    setDirty(true);
  };

  const loadAssets = async () => {
    try {
      const r = await fetch("/api/admin/assets");
      if (r.ok) setAssets((await r.json()).assets || []);
    } catch {}
  };

  const loadLeads = async () => {
    try {
      const r = await fetch("/api/admin/leads");
      if (r.ok) setLeads((await r.json()).leads || []);
    } catch {}
  };

  useEffect(() => {
    (async () => {
      try {
        const s = await fetch("/api/admin/session");
        if (!s.ok) { router.replace("/admin/login"); return; }
        setAdminEmail((await s.json()).email || "");
        const r = await fetch("/api/admin/settings");
        if (!r.ok) throw new Error("تعذر تحميل الإعدادات");
        setSettings((await r.json()).settings);
        await Promise.all([loadAssets(), loadLeads()]);
      } catch (e) {
        notify(e instanceof Error ? e.message : "تعذر التحميل", "err");
      }
      setChecking(false);
    })();
  }, [router]);

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const r = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "تعذر الحفظ");
      setSettings(data.settings);
      setDirty(false);
      notify("تم حفظ التغييرات وتحديث الموقع بنجاح ✅");
    } catch (e) {
      notify(e instanceof Error ? e.message : "تعذر الحفظ", "err");
    }
    setSaving(false);
  };

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "تعذر رفع الصورة");
      await loadAssets();
      notify("تم رفع الصورة إلى Supabase Storage ✅");
    } catch (e) {
      notify(e instanceof Error ? e.message : "تعذر الرفع", "err");
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const deleteAsset = async (asset: Asset) => {
    if (!confirm(`حذف الصورة "${asset.name}"؟`)) return;
    try {
      const r = await fetch("/api/admin/assets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: asset.id, path: asset.path }),
      });
      if (!r.ok) throw new Error("تعذر الحذف");
      await loadAssets();
      notify("تم حذف الصورة");
    } catch (e) {
      notify(e instanceof Error ? e.message : "تعذر الحذف", "err");
    }
  };

  const deleteLead = async (id: string) => {
    if (!confirm("حذف هذا الطلب؟")) return;
    const r = await fetch("/api/admin/leads", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (r.ok) { setLeads((p) => p.filter((x) => x.id !== id)); notify("تم الحذف"); }
  };

  const testTelegram = async () => {
    if (dirty) { notify("احفظ الإعدادات أولاً قبل الاختبار", "err"); return; }
    const r = await fetch("/api/admin/test-telegram", { method: "POST" });
    const data = await r.json();
    notify(data.ok ? "تم إرسال رسالة اختبار لتليجرام ✅" : data.error || "فشل الاختبار", data.ok ? "ok" : "err");
  };

  const changePassword = async () => {
    const r = await fetch("/api/admin/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    const data = await r.json();
    if (r.ok) { setNewPassword(""); notify("تم تغيير كلمة المرور بنجاح ✅"); }
    else notify(data.error || "تعذر التغيير", "err");
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  };

  if (checking || !settings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f6fa]">
        <div className="text-center">
          <div className="text-4xl mb-3 animate-pulse">⚙️</div>
          <p className="font-bold text-[#12231f]">جاري تحميل لوحة التحكم...</p>
        </div>
      </div>
    );
  }

  const updateFeature = (i: number, patch: Partial<FeatureItem>) =>
    set("features", settings.features.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));
  const updatePlan = (i: number, patch: Partial<PlanItem>) =>
    set("plans", settings.plans.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  const updateScreenshot = (i: number, patch: Partial<ScreenshotItem>) =>
    set("screenshots", settings.screenshots.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));

  const filteredLeads = leads.filter((l) =>
    !leadSearch.trim() ||
    [l.name, l.phone, l.email, l.activity, l.plan].some((v) => (v || "").toLowerCase().includes(leadSearch.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex">
      {/* الشريط الجانبي */}
      <aside className="w-64 bg-[#12231f] text-white flex-shrink-0 min-h-screen sticky top-0 h-screen overflow-y-auto">
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          <img src={settings.logoUrl} alt="تبارك" className="w-10 h-10 rounded-lg object-cover" />
          <div>
            <div className="font-extrabold text-lg">لوحة تبارك</div>
            <div className="text-xs text-white/50">{settings.version}</div>
          </div>
        </div>
        <nav className="p-3 space-y-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`w-full text-right px-4 py-3 rounded-xl font-bold text-sm flex items-center gap-3 transition-colors cursor-pointer ${
                tab === t.id ? "bg-[#0f8a5f] text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span>{t.icon}</span>
              <span className="flex-1">{t.label}</span>
              {t.id === "leads" && leads.length > 0 && (
                <span className="bg-white/20 text-xs px-2 py-0.5 rounded-full">{leads.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="p-4 mt-auto border-t border-white/10 text-xs text-white/50 space-y-2">
          <div className="truncate" dir="ltr">{adminEmail}</div>
          <a href="/" target="_blank" className="block hover:text-white">↗ معاينة الموقع</a>
          <button onClick={logout} className="text-red-300 hover:text-red-200 cursor-pointer">تسجيل الخروج</button>
        </div>
      </aside>

      {/* المحتوى */}
      <div className="flex-1 min-w-0">
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
          <div>
            <h1 className="text-xl font-extrabold text-[#12231f]">{TABS.find((t) => t.id === tab)?.label}</h1>
            <p className="text-xs text-[#6b7280]">تحكم كامل في محتوى الموقع ووسائطه وإعداداته</p>
          </div>
          <div className="flex items-center gap-3">
            {dirty && <span className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full">تغييرات غير محفوظة</span>}
            <a href="/" target="_blank" className="text-sm font-bold text-[#374151] border-2 border-gray-200 px-4 py-2 rounded-xl hover:bg-gray-50">
              معاينة الموقع ↗
            </a>
            <button
              onClick={save}
              disabled={saving}
              className="bg-[#0f8a5f] text-white font-bold text-sm px-5 py-2 rounded-xl hover:bg-[#0b6e4b] disabled:opacity-60 cursor-pointer"
            >
              {saving ? "جاري الحفظ..." : "💾 حفظ التغييرات"}
            </button>
          </div>
        </header>

        <main className="p-6 max-w-5xl mx-auto">
          {tab === "overview" && (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-2xl border border-gray-200 p-5">
                  <div className="text-2xl mb-2">📦</div>
                  <div className="text-xs text-[#6b7280]">الإصدار الحالي</div>
                  <div className="text-xl font-extrabold text-[#0f8a5f] mt-1">{settings.version}</div>
                </div>
                <div className="bg-white rounded-2xl border border-gray-200 p-5">
                  <div className="text-2xl mb-2">📋</div>
                  <div className="text-xs text-[#6b7280]">إجمالي الطلبات</div>
                  <div className="text-xl font-extrabold text-[#12231f] mt-1">{leads.length}</div>
                </div>
                <div className="bg-white rounded-2xl border border-gray-200 p-5">
                  <div className="text-2xl mb-2">🖼️</div>
                  <div className="text-xs text-[#6b7280]">صور مرفوعة على Supabase</div>
                  <div className="text-xl font-extrabold text-[#12231f] mt-1">{assets.length}</div>
                </div>
                <div className="bg-white rounded-2xl border border-gray-200 p-5">
                  <div className="text-2xl mb-2">✈️</div>
                  <div className="text-xs text-[#6b7280]">بوت التليجرام</div>
                  <div className="text-sm font-extrabold text-[#0f8a5f] mt-2">{settings.telegramBotToken ? "متصل ✓" : "غير مضبوط"}</div>
                </div>
              </div>

              <Card title="اختصارات سريعة">
                <div className="grid sm:grid-cols-2 gap-3">
                  <button onClick={() => setTab("download")} className="text-right bg-[#f0fdf4] border border-emerald-200 rounded-xl p-4 hover:border-[#0f8a5f] cursor-pointer">
                    <div className="font-bold text-[#12231f]">⬇️ تحديث رابط التحميل</div>
                    <div className="text-xs text-[#6b7280] mt-1">غيّر الإصدار أو رابط exe بدون تعديل الكود</div>
                  </button>
                  <button onClick={() => setTab("images")} className="text-right bg-blue-50 border border-blue-200 rounded-xl p-4 hover:border-blue-500 cursor-pointer">
                    <div className="font-bold text-[#12231f]">🖼️ إدارة الصور</div>
                    <div className="text-xs text-[#6b7280] mt-1">ارفع صور جديدة وعدّل صور البرنامج</div>
                  </button>
                  <button onClick={() => setTab("telegram")} className="text-right bg-sky-50 border border-sky-200 rounded-xl p-4 hover:border-sky-500 cursor-pointer">
                    <div className="font-bold text-[#12231f]">✈️ توكن التليجرام</div>
                    <div className="text-xs text-[#6b7280] mt-1">غيّر التوكن أو Chat ID واختبر الإرسال</div>
                  </button>
                  <button onClick={() => setTab("content")} className="text-right bg-purple-50 border border-purple-200 rounded-xl p-4 hover:border-purple-500 cursor-pointer">
                    <div className="font-bold text-[#12231f]">✏️ تخصيص كامل للموقع</div>
                    <div className="text-xs text-[#6b7280] mt-1">النصوص، الألوان، المميزات، وخطط الأسعار</div>
                  </button>
                </div>
              </Card>

              <Card title="آخر الطلبات" desc="طلبات التحميل والاشتراك المسجلة من الموقع">
                {leads.length === 0 ? (
                  <p className="text-sm text-[#6b7280]">لا توجد طلبات بعد.</p>
                ) : (
                  <div className="space-y-2">
                    {leads.slice(0, 5).map((l) => (
                      <div key={l.id} className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 text-sm">
                        <div>
                          <span className="font-bold">{l.name}</span>
                          <span className="text-xs text-[#6b7280] mr-3" dir="ltr">{l.phone}</span>
                          <span className="text-xs text-[#6b7280] mr-3">{l.type === "subscription" ? "اشتراك" : "تحميل"}</span>
                        </div>
                        <span className="text-xs text-gray-400">{new Date(l.created_at).toLocaleDateString("ar-EG")}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}

          {tab === "download" && (
            <Card title="إعدادات التحميل" desc="أي تعديل هنا ينعكس فوراً على زر تحميل النسخة التجريبية في الموقع">
              <div className="grid sm:grid-cols-2 gap-5">
                <Field label="رقم الإصدار الظاهر" value={settings.version} onChange={(v) => set("version", v)} placeholder="v0.9.5" dir="ltr" />
                <Field label="اسم ملف التحميل" value={settings.downloadFileName} onChange={(v) => set("downloadFileName", v)} placeholder="tabarak_0.9.5_x64-setup.exe" dir="ltr" />
              </div>
              <div className="mt-5">
                <Field label="رابط التحميل المباشر" value={settings.downloadUrl} onChange={(v) => set("downloadUrl", v)} placeholder="https://github.com/..." dir="ltr" hint="يفضل رابط ملف الـ exe المباشر من GitHub Releases" />
              </div>
              <div className="mt-5">
                <Field label="نص حجم التحميل" value={settings.downloadSizeText} onChange={(v) => set("downloadSizeText", v)} placeholder="27 MB تقريباً" />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a href={settings.downloadUrl} target="_blank" rel="noopener noreferrer" className="bg-[#12231f] text-white font-bold text-sm px-5 py-2.5 rounded-xl hover:opacity-90">
                  🔗 اختبار فتح الرابط
                </a>
                <span className="text-xs text-[#6b7280]">تأكد من حفظ التغييرات قبل الاختبار</span>
              </div>
            </Card>
          )}

          {tab === "images" && (
            <>
              <Card title="رفع صور جديدة إلى Supabase Storage" desc="PNG, JPG, WEBP, GIF, SVG — بحد أقصى 5 ميجابايت للصورة">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }}
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="w-full border-2 border-dashed border-[#0f8a5f]/40 bg-[#f0fdf4] rounded-2xl p-8 text-center hover:border-[#0f8a5f] transition-colors cursor-pointer"
                >
                  <div className="text-4xl mb-2">{uploading ? "⏳" : "📤"}</div>
                  <div className="font-bold text-[#12231f]">{uploading ? "جاري الرفع..." : "اضغط لاختيار صورة ورفعها"}</div>
                  <div className="text-xs text-[#6b7280] mt-1">تُحفظ الصور في bucket باسم site-assets على Supabase</div>
                </button>

                {assets.length > 0 && (
                  <div className="mt-6">
                    <h4 className="font-bold text-sm text-[#374151] mb-3">مكتبة الصور المرفوعة ({assets.length})</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {assets.map((a) => (
                        <div key={a.id} className="border border-gray-200 rounded-xl overflow-hidden bg-white">
                          <img src={a.url} alt={a.name} className="w-full h-28 object-cover bg-gray-50" />
                          <div className="p-2">
                            <div className="text-xs font-bold truncate" title={a.name}>{a.name}</div>
                            <div className="flex gap-1 mt-2">
                              <button onClick={() => setAssetPickerFor({ kind: "image" })} className="flex-1 text-[11px] bg-[#e6f4ee] text-[#0f8a5f] font-bold py-1 rounded-lg cursor-pointer">اختيار</button>
                              <button onClick={() => deleteAsset(a)} className="text-[11px] bg-red-50 text-red-600 font-bold px-2 py-1 rounded-lg cursor-pointer">✕</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>

              <Card title="صور الموقع الأساسية" desc="اختر من مكتبة الصور المرفوعة أو الصق رابط مباشر">
                <div className="grid sm:grid-cols-3 gap-5">
                  {([
                    ["logoUrl", "شعار الموقع والنافبار"],
                    ["heroImageUrl", "صورة الواجهة الرئيسية"],
                    ["faviconUrl", "أيقونة التبويب (Favicon)"],
                  ] as const).map(([key, label]) => (
                    <div key={key} className="border border-gray-200 rounded-xl p-3">
                      <div className="h-28 bg-gray-50 rounded-lg flex items-center justify-center overflow-hidden mb-2">
                        <img src={settings[key]} alt={label} className="max-h-full max-w-full object-contain" />
                      </div>
                      <div className="text-xs font-bold text-[#374151] mb-2">{label}</div>
                      <input
                        value={settings[key]}
                        onChange={(e) => set(key, e.target.value)}
                        dir="ltr"
                        className="w-full px-2 py-1.5 rounded-lg border border-gray-200 text-xs"
                      />
                      <button onClick={() => setAssetPickerFor({ kind: "image", index: key === "logoUrl" ? 0 : key === "heroImageUrl" ? 1 : 2 })} className="mt-2 w-full text-xs font-bold bg-[#0f8a5f] text-white py-1.5 rounded-lg cursor-pointer">
                        اختيار من المكتبة
                      </button>
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="صور قسم «شوف البرنامج»" desc="أضف، عدّل، احذف، أو أعد ترتيب صور لقطات البرنامج">
                <div className="space-y-3">
                  {settings.screenshots.map((s, i) => (
                    <div key={i} className="flex flex-wrap sm:flex-nowrap items-center gap-3 bg-gray-50 rounded-xl p-3">
                      <img src={s.src} alt={s.title} className="w-20 h-14 object-cover rounded-lg bg-white border border-gray-200" />
                      <div className="flex-1 min-w-[160px] space-y-2">
                        <input value={s.title} onChange={(e) => updateScreenshot(i, { title: e.target.value })} placeholder="عنوان الصورة" className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-sm" />
                        <input value={s.src} onChange={(e) => updateScreenshot(i, { src: e.target.value })} placeholder="/screenshots/..." dir="ltr" className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-xs" />
                      </div>
                      <div className="flex flex-col gap-1">
                        <button onClick={() => setAssetPickerFor({ kind: "screenshot", index: i })} className="text-xs font-bold bg-[#e6f4ee] text-[#0f8a5f] px-3 py-1.5 rounded-lg cursor-pointer">مكتبة</button>
                        <div className="flex gap-1">
                          <button disabled={i === 0} onClick={() => { const arr = [...settings.screenshots]; [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; set("screenshots", arr); }} className="text-xs bg-white border border-gray-200 px-2 py-1 rounded-lg disabled:opacity-40 cursor-pointer">↑</button>
                          <button disabled={i === settings.screenshots.length - 1} onClick={() => { const arr = [...settings.screenshots]; [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; set("screenshots", arr); }} className="text-xs bg-white border border-gray-200 px-2 py-1 rounded-lg disabled:opacity-40 cursor-pointer">↓</button>
                          <button onClick={() => set("screenshots", settings.screenshots.filter((_, idx) => idx !== i))} className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded-lg cursor-pointer">✕</button>
                        </div>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => set("screenshots", [...settings.screenshots, { title: "صورة جديدة", src: "" }])}
                    className="w-full border-2 border-dashed border-gray-300 rounded-xl py-3 text-sm font-bold text-[#6b7280] hover:border-[#0f8a5f] hover:text-[#0f8a5f] cursor-pointer"
                  >
                    + إضافة صورة جديدة
                  </button>
                </div>
              </Card>
            </>
          )}

          {tab === "telegram" && (
            <Card title="إعدادات بوت التليجرام" desc="تُستخدم لإرسال إشعارات طلبات التحميل والاشتراك — التوكن لا يظهر للزوار أبداً">
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-[#374151] mb-1.5">Bot Token</label>
                  <div className="relative">
                    <input
                      type={showToken ? "text" : "password"}
                      value={settings.telegramBotToken}
                      onChange={(e) => set("telegramBotToken", e.target.value)}
                      dir="ltr"
                      placeholder="123456789:AA..."
                      className="w-full px-4 py-2.5 rounded-xl border-2 border-gray-200 focus:border-[#0f8a5f] outline-none text-sm"
                    />
                    <button type="button" onClick={() => setShowToken(!showToken)} className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#6b7280] cursor-pointer">
                      {showToken ? "إخفاء" : "إظهار"}
                    </button>
                  </div>
                </div>
                <Field label="Chat ID" value={settings.telegramChatId} onChange={(v) => set("telegramChatId", v)} dir="ltr" placeholder="8044613120" />
                <button onClick={testTelegram} className="bg-[#0088cc] text-white font-bold text-sm px-5 py-2.5 rounded-xl hover:opacity-90 cursor-pointer">
                  ✈️ إرسال رسالة اختبار
                </button>
              </div>
            </Card>
          )}

          {tab === "content" && (
            <>
              <Card title="النصوص الأساسية والألوان">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="اسم الموقع" value={settings.siteName} onChange={(v) => set("siteName", v)} />
                  <Field label="رقم أيام التجربة" value={settings.trialDays} onChange={(v) => set("trialDays", v)} />
                  <Field label="عنوان الواجهة" value={settings.heroTitle} onChange={(v) => set("heroTitle", v)} />
                  <Field label="العنوان الفرعي" value={settings.heroSubtitle} onChange={(v) => set("heroSubtitle", v)} />
                  <div className="sm:col-span-2"><Field label="وصف الواجهة" value={settings.heroDescription} onChange={(v) => set("heroDescription", v)} multiline /></div>
                  <Field label="عنوان قسم التجربة" value={settings.trialTitle} onChange={(v) => set("trialTitle", v)} />
                  <Field label="زر التحميل" value={settings.trialButtonText} onChange={(v) => set("trialButtonText", v)} />
                  <div className="sm:col-span-2"><Field label="وصف قسم التجربة" value={settings.trialDescription} onChange={(v) => set("trialDescription", v)} multiline /></div>
                  <Field label="عنوان المميزات" value={settings.featuresTitle} onChange={(v) => set("featuresTitle", v)} />
                  <Field label="وصف المميزات" value={settings.featuresSubtitle} onChange={(v) => set("featuresSubtitle", v)} />
                  <Field label="عنوان الأسعار" value={settings.pricingTitle} onChange={(v) => set("pricingTitle", v)} />
                  <Field label="وصف الأسعار" value={settings.pricingSubtitle} onChange={(v) => set("pricingSubtitle", v)} />
                  <Field label="عنوان الصور" value={settings.screenshotsTitle} onChange={(v) => set("screenshotsTitle", v)} />
                  <Field label="وصف الصور" value={settings.screenshotsSubtitle} onChange={(v) => set("screenshotsSubtitle", v)} />
                  <Field label="عنوان التواصل" value={settings.contactTitle} onChange={(v) => set("contactTitle", v)} />
                  <Field label="وصف التواصل" value={settings.contactSubtitle} onChange={(v) => set("contactSubtitle", v)} />
                  <Field label="وصف الفوتر" value={settings.footerText} onChange={(v) => set("footerText", v)} />
                  <Field label="حقوق النشر" value={settings.copyrightText} onChange={(v) => set("copyrightText", v)} />
                  <Field label="رابط واتساب" value={settings.whatsappUrl} onChange={(v) => set("whatsappUrl", v)} dir="ltr" />
                  <Field label="رابط تليجرام" value={settings.telegramContactUrl} onChange={(v) => set("telegramContactUrl", v)} dir="ltr" />
                  <div>
                    <label className="block text-sm font-bold text-[#374151] mb-1.5">اللون الأساسي</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={settings.primaryColor} onChange={(e) => set("primaryColor", e.target.value)} className="w-12 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                      <input value={settings.primaryColor} onChange={(e) => set("primaryColor", e.target.value)} dir="ltr" className="flex-1 px-3 py-2 rounded-xl border-2 border-gray-200 text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#374151] mb-1.5">لون الشريط والخلفية الداكنة</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={settings.sidebarColor} onChange={(e) => set("sidebarColor", e.target.value)} className="w-12 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                      <input value={settings.sidebarColor} onChange={(e) => set("sidebarColor", e.target.value)} dir="ltr" className="flex-1 px-3 py-2 rounded-xl border-2 border-gray-200 text-sm" />
                    </div>
                  </div>
                </div>
                <label className="flex items-center gap-3 mt-5 text-sm font-bold text-[#374151] cursor-pointer">
                  <input type="checkbox" checked={settings.showMacBanner} onChange={(e) => set("showMacBanner", e.target.checked)} className="w-5 h-5 accent-[#0f8a5f]" />
                  إظهار قسم «نسخة Mac قريباً»
                </label>
              </Card>

              <Card title="المميزات" desc="العناصر الظاهرة في قسم مميزات البرنامج">
                <div className="space-y-3">
                  {settings.features.map((f, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2 bg-gray-50 p-3 rounded-xl">
                      <input value={f.icon} onChange={(e) => updateFeature(i, { icon: e.target.value })} className="w-14 text-center px-2 py-2 rounded-lg border border-gray-200 text-lg" />
                      <input value={f.title} onChange={(e) => updateFeature(i, { title: e.target.value })} placeholder="العنوان" className="flex-1 min-w-[140px] px-3 py-2 rounded-lg border border-gray-200 text-sm font-bold" />
                      <input value={f.desc} onChange={(e) => updateFeature(i, { desc: e.target.value })} placeholder="الوصف" className="flex-[2] min-w-[200px] px-3 py-2 rounded-lg border border-gray-200 text-sm" />
                      <button onClick={() => set("features", settings.features.filter((_, idx) => idx !== i))} className="text-red-600 bg-red-50 px-3 py-2 rounded-lg text-sm cursor-pointer">✕</button>
                    </div>
                  ))}
                  <button onClick={() => set("features", [...settings.features, { icon: "✨", title: "ميزة جديدة", desc: "وصف الميزة" }])} className="text-sm font-bold text-[#0f8a5f] border-2 border-dashed border-[#0f8a5f]/40 w-full py-2.5 rounded-xl cursor-pointer">+ إضافة ميزة</button>
                </div>
              </Card>

              <Card title="خطط الأسعار" desc="عدّل الأسعار والشروط أو أضف خططاً جديدة">
                <div className="space-y-4">
                  {settings.plans.map((p, i) => (
                    <div key={i} className="bg-gray-50 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-[#12231f]">الخطة {i + 1}</span>
                        <button onClick={() => set("plans", settings.plans.filter((_, idx) => idx !== i))} className="text-xs text-red-600 bg-red-50 px-3 py-1 rounded-lg cursor-pointer">حذف الخطة</button>
                      </div>
                      <div className="grid sm:grid-cols-4 gap-2">
                        <input value={p.name} onChange={(e) => updatePlan(i, { name: e.target.value })} placeholder="اسم الخطة" className="px-3 py-2 rounded-lg border border-gray-200 text-sm font-bold" />
                        <input value={p.price} onChange={(e) => updatePlan(i, { price: e.target.value })} placeholder="السعر" className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
                        <input value={p.unit} onChange={(e) => updatePlan(i, { unit: e.target.value })} placeholder="الوحدة" className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
                        <input value={p.badge} onChange={(e) => updatePlan(i, { badge: e.target.value })} placeholder="الشارة" className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        <select value={p.badgeColor} onChange={(e) => updatePlan(i, { badgeColor: e.target.value, color: e.target.value.replace("bg-", "border-") })} className="px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white">
                          {BADGE_COLORS.map((c, idx) => <option key={c} value={c}>لون الشارة {idx + 1}</option>)}
                        </select>
                        <select value={p.color} onChange={(e) => updatePlan(i, { color: e.target.value })} className="px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white">
                          {BORDER_COLORS.map((c, idx) => <option key={c} value={c}>لون الإطار {idx + 1}</option>)}
                        </select>
                      </div>
                      <textarea
                        rows={4}
                        value={p.features.join("\n")}
                        onChange={(e) => updatePlan(i, { features: e.target.value.split("\n").filter((x) => x.trim() !== "") })}
                        placeholder="ميزة في كل سطر"
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                      />
                    </div>
                  ))}
                  <button onClick={() => set("plans", [...settings.plans, { name: "خطة جديدة", price: "0", unit: "جنيه", badge: "جديدة", badgeColor: "bg-[#0f8a5f]", color: "border-[#0f8a5f]", features: ["ميزة"] }])} className="text-sm font-bold text-[#0f8a5f] border-2 border-dashed border-[#0f8a5f]/40 w-full py-2.5 rounded-xl cursor-pointer">+ إضافة خطة</button>
                </div>
              </Card>
            </>
          )}

          {tab === "leads" && (
            <Card title="طلبات التحميل والاشتراك" desc={`إجمالي ${leads.length} طلب — تُحفظ تلقائياً في Supabase`}>
              <input
                value={leadSearch}
                onChange={(e) => setLeadSearch(e.target.value)}
                placeholder="بحث بالاسم أو الهاتف أو البريد..."
                className="w-full px-4 py-2.5 rounded-xl border-2 border-gray-200 focus:border-[#0f8a5f] outline-none text-sm mb-4"
              />
              {filteredLeads.length === 0 ? (
                <p className="text-sm text-[#6b7280] text-center py-8">لا توجد طلبات مطابقة</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-right">
                    <thead>
                      <tr className="border-b border-gray-200 text-xs text-[#6b7280]">
                        <th className="py-2 px-2">الاسم</th>
                        <th className="py-2 px-2">الهاتف</th>
                        <th className="py-2 px-2">البريد</th>
                        <th className="py-2 px-2">النوع / الخطة</th>
                        <th className="py-2 px-2">التاريخ</th>
                        <th className="py-2 px-2"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLeads.map((l) => (
                        <tr key={l.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-2.5 px-2 font-bold">{l.name}</td>
                          <td className="py-2.5 px-2" dir="ltr">{l.phone}</td>
                          <td className="py-2.5 px-2" dir="ltr">{l.email}</td>
                          <td className="py-2.5 px-2">{l.type === "subscription" ? `اشتراك: ${l.plan || l.activity}` : l.activity || "تحميل تجريبي"}</td>
                          <td className="py-2.5 px-2 text-xs text-gray-500">{new Date(l.created_at).toLocaleString("ar-EG")}</td>
                          <td className="py-2.5 px-2">
                            <button onClick={() => deleteLead(l.id)} className="text-xs text-red-600 hover:underline cursor-pointer">حذف</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {tab === "security" && (
            <Card title="تغيير كلمة مرور الأدمن" desc="تُحدَّث كلمة المرور مباشرة في Supabase Auth">
              <div className="max-w-md space-y-4">
                <Field label="كلمة المرور الجديدة" value={newPassword} onChange={setNewPassword} type="password" dir="ltr" placeholder="8 أحرف على الأقل" />
                <button onClick={changePassword} disabled={newPassword.length < 8} className="bg-[#0f8a5f] text-white font-bold text-sm px-5 py-2.5 rounded-xl hover:bg-[#0b6e4b] disabled:opacity-50 cursor-pointer">
                  تحديث كلمة المرور
                </button>
              </div>
            </Card>
          )}
        </main>
      </div>

      {/* نافذة اختيار صورة من المكتبة */}
      {assetPickerFor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAssetPickerFor(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#12231f]">اختر صورة من مكتبة Supabase</h3>
              <button onClick={() => setAssetPickerFor(null)} className="text-gray-500 hover:text-gray-800 cursor-pointer">✕</button>
            </div>
            {assets.length === 0 ? (
              <p className="text-sm text-[#6b7280]">لا توجد صور مرفوعة بعد. ارفع صورة من تبويب «الصور والوسائط» أولاً.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {assets.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      const p = assetPickerFor;
                      if (p.kind === "image") {
                        const idx = p.index ?? 0;
                        if (idx === 0) set("logoUrl", a.url);
                        else if (idx === 1) set("heroImageUrl", a.url);
                        else set("faviconUrl", a.url);
                      } else if (p.kind === "screenshot" && p.index !== undefined) {
                        updateScreenshot(p.index, { src: a.url });
                      }
                      setAssetPickerFor(null);
                    }}
                    className="border border-gray-200 rounded-xl overflow-hidden hover:border-[#0f8a5f] cursor-pointer text-right"
                  >
                    <img src={a.url} alt={a.name} className="w-full h-24 object-cover bg-gray-50" />
                    <div className="text-xs font-bold p-2 truncate">{a.name}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-5 left-5 z-50 px-5 py-3 rounded-xl font-bold text-sm shadow-xl ${
          toast.type === "ok" ? "bg-[#0f8a5f] text-white" : "bg-red-600 text-white"
        }`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
