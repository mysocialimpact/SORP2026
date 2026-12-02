import { requireCharityWorkspace } from "@/lib/impact-review/mid/workspace-access";
import { SorpImpactWorkspace } from "@/components/sorp-impact-workspace";
export default async function WorkspacePage() {
  await requireCharityWorkspace("/charity-impact-reports/workspace/");
  return <SorpImpactWorkspace />;
}
