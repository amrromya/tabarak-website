import { getSupabaseAdmin } from "./supabase";

export interface FeatureItem {
  icon: string;
  title: string;
  desc: string;
}

export interface PlanItem {
  name: string;
  price: string;
  unit: string;
  badge: string;
  badgeColor: string;
  color: string;
  features: string[];
}

export interface ScreenshotItem {
  title: string;
  src: string;
}

export interface SiteSettings {
  version: string;
  downloadUrl: string;
  downloadFileName: string;
  downloadSizeText: string;
  telegramBotToken: string;
  telegramChatId: string;
  siteName: string;
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  trialTitle: string;
  trialDescription: string;
  trialDays: string;
  trialButtonText: string;
  featuresTitle: string;
  featuresSubtitle: string;
  pricingTitle: string;
  pricingSubtitle: string;
  screenshotsTitle: string;
  screenshotsSubtitle: string;
  contactTitle: string;
  contactSubtitle: string;
  footerText: string;
  copyrightText: string;
  whatsappUrl: string;
  telegramContactUrl: string;
  logoUrl: string;
  faviconUrl: string;
  heroImageUrl: string;
  primaryColor: string;
  sidebarColor: string;
  showMacBanner: boolean;
  features: FeatureItem[];
  plans: PlanItem[];
  screenshots: ScreenshotItem[];
}

export type PublicSiteSettings = Omit<SiteSettings, "telegramBotToken" | "telegramChatId">;

export const DEFAULT_SETTINGS: SiteSettings = {
  version: "v0.9.5",
  downloadUrl: "https://github.com/amrromya/TABARAK/releases/download/v0.9.5/tabarak_0.9.5_x64-setup.exe",
  downloadFileName: "tabarak_0.9.5_x64-setup.exe",
  downloadSizeText: "27 MB تقريباً",
  telegramBotToken: "8945177893:AAHWkPp9fUGIMjXJeEhpGdzvLbK2n-Qhd0c",
  telegramChatId: "8044613120",
  siteName: "تبارك",
  heroTitle: "تبارك",
  heroSubtitle: "نظام الحسابات المتكامل",
  heroDescription: "إدارة المبيعات والمشتريات والمخزون والعملاء والمحاسبة والصيانة — كل ما تحتاجه في برنامج واحد",
  trialTitle: "نسخة تجريبية مجانية",
  trialDescription: "جرّب البرنامج لمدة 7 أيام مجاناً بدون بطاقة ائتمان. جميع المميزات متاحة في النسخة التجريبية.",
  trialDays: "7",
  trialButtonText: "تحميل النسخة التجريبية",
  featuresTitle: "مميزات البرنامج",
  featuresSubtitle: "برنامج شامل يغطي جميع احتياجات عملك",
  pricingTitle: "خطط الأسعار",
  pricingSubtitle: "اختر الخطة المناسبة لاحتياجات عملك — مع تحديثات مستمرة ودعم فني سريع",
  screenshotsTitle: "شوف البرنامج",
  screenshotsSubtitle: "واجهة عربية سهلة وبسيطة — مصممة لتسهيل العمل اليومي",
  contactTitle: "تواصل معنا",
  contactSubtitle: "عندك أي سؤال أو عايز تطلب البرنامج؟ تواصل معانا",
  footerText: "نظام الحسابات المتكامل للمحلات والشركات",
  copyrightText: "© 2026 تبارك — جميع الحقوق محفوظة — تصميم وتطوير المهندس عمرو روميه",
  whatsappUrl: "https://wa.me/201277772930",
  telegramContactUrl: "https://t.me/+201277772930",
  logoUrl: "/app.png",
  faviconUrl: "/favicon.png",
  heroImageUrl: "/watermark.png",
  primaryColor: "#0f8a5f",
  sidebarColor: "#12231f",
  showMacBanner: true,
  features: [
    { icon: "📊", title: "إدارة المبيعات والمشتريات", desc: "نقطة بيع احترافية مع فواتير مبيعات ومشتريات ومردودات وتقارير مفصلة" },
    { icon: "📦", title: "إدارة المخزون والمستودعات", desc: "تتبع الأصناف والكميات والتحويل بين المستودعات والجرد" },
    { icon: "🤝", title: "إدارة العملاء والموردين", desc: "كشف حساب تفصيلي وإجمالي مع سندات القبض والصرف" },
    { icon: "💰", title: "نظام المحاسبة", desc: "سندات قبض وصرف وديون وتقارير مالية شاملة" },
    { icon: "👥", title: "إدارة متعددة المستخدمين", desc: "حسابات مستخدمين بصلاحيات مخصصة لكل قسم" },
  ],
  plans: [
    {
      name: "اشتراك شهري",
      price: "150",
      unit: "جنيه/شهر",
      badge: "مرن",
      badgeColor: "bg-[#6366f1]",
      color: "border-[#6366f1]",
      features: ["جميع مميزات البرنامج الكاملة", "تحديثات مستمرة مجانية", "دعم فني سريع عبر واتساب", "لا يحتاج دفعة كبيرة"],
    },
    {
      name: "اشتراك 3 أشهر",
      price: "300",
      unit: "جنيه",
      badge: "خصم 33%",
      badgeColor: "bg-[#f59e0b]",
      color: "border-[#f59e0b]",
      features: ["جميع مميزات البرنامج الكاملة", "تحديثات مستمرة مجانية", "دعم فني سريع على مدار الساعة", "توفر 150 جنيه"],
    },
    {
      name: "اشتراك 6 أشهر",
      price: "550",
      unit: "جنيه",
      badge: "الأفضل",
      badgeColor: "bg-[#0f8a5f]",
      color: "border-[#0f8a5f]",
      features: ["جميع مميزات البرنامج الكاملة", "تحديثات مستمرة مجانية", "دعم فني سريع على مدار الساعة", "أولوية في الدعم", "توفر 350 جنيه"],
    },
    {
      name: "اشتراك سنوي",
      price: "1,000",
      unit: "جنيه",
      badge: "خصم 44%",
      badgeColor: "bg-[#12231f]",
      color: "border-[#12231f]",
      features: ["جميع مميزات البرنامج الكاملة", "تحديثات مستمرة مجانية", "دعم فني سريع على مدار الساعة", "أولوية قصوى في الدعم", "توفر 800 جنيه"],
    },
    {
      name: "اشتراك دائم",
      price: "2,000",
      unit: "جنيه",
      badge: "الأكثر وفوراً",
      badgeColor: "bg-[#dc2626]",
      color: "border-[#dc2626]",
      features: ["جميع مميزات البرنامج الكاملة", "تحديثات مستمرة مجانية للأبد", "دعم فني سريع مجاني للأبد", "أولوية قصوى في الدعم", "دفعة واحدة فقط", "وفور 1,000 جنيه"],
    },
  ],
  screenshots: [
    { title: "لوحة التحكم", src: "/screenshots/dashboard.png" },
    { title: "فاتورة مبيعات", src: "/screenshots/pos.png" },
    { title: "المخزون والمنتجات", src: "/screenshots/inventory.png" },
    { title: "العملاء والديون", src: "/screenshots/customers.png" },
    { title: "التقارير", src: "/screenshots/reports.png" },
    { title: "شاشة الدخول", src: "/screenshots/login.png" },
  ],
};

const ALLOWED_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[];

export async function getSettings(): Promise<SiteSettings> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return DEFAULT_SETTINGS;
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("data")
      .eq("id", 1)
      .maybeSingle();
    if (error || !data?.data) return DEFAULT_SETTINGS;
    const stored = data.data as Partial<SiteSettings>;
    const merged: SiteSettings = { ...DEFAULT_SETTINGS };
    for (const key of ALLOWED_KEYS) {
      if (stored[key] !== undefined && stored[key] !== null) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (merged as any)[key] = stored[key];
      }
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: SiteSettings): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase غير مهيأ");
  const clean: SiteSettings = { ...settings };
  for (const key of ALLOWED_KEYS) {
    if (clean[key] === undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (clean as any)[key] = DEFAULT_SETTINGS[key];
    }
  }
  const { error } = await supabase
    .from("site_settings")
    .upsert({ id: 1, data: clean, updated_at: new Date().toISOString() }, { onConflict: "id" });
  if (error) throw new Error(error.message);
}

/** لا يُرسل توكن التليجرام أو Chat ID إلى المتصفح مطلقاً */
export function toPublicSettings(settings: SiteSettings): PublicSiteSettings {
  const { telegramBotToken: _token, telegramChatId: _chatId, ...rest } = settings;
  void _token;
  void _chatId;
  return rest;
}
