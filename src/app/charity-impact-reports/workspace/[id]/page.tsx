import { notFound } from "next/navigation";
import { z } from "zod";
import { requireCharityWorkspace } from "@/lib/impact-review/mid/workspace-access";
import { SorpImpactWorkspace } from "@/components/sorp-impact-workspace";
export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  await requireCharityWorkspace(`/charity-impact-reports/workspace/${id}/`);
  return <SorpImpactWorkspace id={id} />;
}
