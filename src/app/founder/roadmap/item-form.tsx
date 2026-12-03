"use client";
import { useActionState } from "react";
import { priorities, statuses, type RoadmapItem } from "@/lib/founder/roadmap-model";
import { saveRoadmap } from "./actions";

export function ItemForm({ item }: { item?: RoadmapItem }) {
  const [message, submit, pending] = useActionState(saveRoadmap.bind(null, item?.id ?? null, item?.revision ?? 0), "");
  return <form action={submit} className="founder-form-grid roadmap-form">
    <label>Title<input name="title" defaultValue={item?.title} required maxLength={240}/></label>
    <label>Product area<input name="area" defaultValue={item?.area} required maxLength={120}/></label>
    <label>Priority<select name="priority" defaultValue={item?.priority ?? "P1"}>{priorities.map(p => <option key={p}>{p}</option>)}</select></label>
    <label>Status<select name="status" defaultValue={item?.status ?? "Backlog"}>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
    {([["description","Description"],["reason","Reason for improvement"],["criteria","Completion criteria"],["notes","Implementation notes"],["evidence","Verification evidence"]] as const).map(([key,label]) =>
      <label key={key}>{label}<textarea name={key} defaultValue={item?.[key]} maxLength={6000} required={["description","reason","criteria"].includes(key)}/></label>)}
    <label>GitHub issue or pull request<input type="url" name="github_url" defaultValue={item?.github_url} maxLength={500}/></label>
    {item && <label className="founder-check"><input type="checkbox" name="archived" defaultChecked={item.archived}/>Archive item</label>}
    <button disabled={pending}>{pending ? "Saving…" : "Save item"}</button><span role="status">{message}</span>
  </form>;
}
