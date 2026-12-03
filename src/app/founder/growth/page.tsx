import { GrowthWorkspace } from "@/components/founder/growth-workspace";
import { protectFounderPage } from "@/lib/founder/auth";
export default async function GrowthHome() { await protectFounderPage("/founder/growth/"); return <GrowthWorkspace view="overview"/>; }
