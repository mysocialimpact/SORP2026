import { notFound } from "next/navigation";
import { z } from "zod";
import { SorpImpactWorkspace } from "@/components/sorp-impact-workspace";
export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return <SorpImpactWorkspace id={id} />;
}
