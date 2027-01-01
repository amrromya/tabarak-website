import LandingPage from "@/components/LandingPage";
import { getSettings, toPublicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Home() {
  const settings = await getSettings();
  return <LandingPage settings={toPublicSettings(settings)} />;
}
