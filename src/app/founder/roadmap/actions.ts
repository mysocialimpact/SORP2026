"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { founderIdentity } from "@/lib/founder/auth";
import { founderQuery } from "@/lib/founder/db";
import { readRoadmapForm } from "@/lib/founder/roadmap-model";

export async function saveRoadmap(id: string | null, revision: number, _previous: string, form: FormData) {
  await founderIdentity((await cookies()).toString());
  let values;
  try { values = readRoadmapForm(form); }
  catch (error) { return error instanceof Error ? error.message : "Check the fields."; }
  if (id) {
    const rows = await founderQuery(`UPDATE research_console.roadmap_items SET
      title=$1,area=$2,priority=$3,status=$4,description=$5,reason=$6,criteria=$7,notes=$8,github_url=$9,evidence=$10,archived=$11,
      completed_at=CASE WHEN $4='Completed' THEN COALESCE(completed_at,now()) END,
      updated_at=now(),revision=revision+1 WHERE id=$12 AND revision=$13 RETURNING id`, [...values,id,revision]);
    if (!rows.length) return "This item changed in another window. Reload and review the latest version.";
  } else {
    await founderQuery(`INSERT INTO research_console.roadmap_items
      (title,area,priority,status,description,reason,criteria,notes,github_url,evidence,archived,completed_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,CASE WHEN $4='Completed' THEN now() END)`, values);
  }
  revalidatePath("/founder/roadmap/");
  return "Saved.";
}
