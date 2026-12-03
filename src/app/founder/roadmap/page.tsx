import Link from "next/link";
import { protectFounderPage } from "@/lib/founder/auth";
import { founderQuery } from "@/lib/founder/db";
import type { RoadmapItem } from "@/lib/founder/roadmap-model";
import { ItemForm } from "./item-form";
import "../founder.css";
export const metadata = { title: "Product roadmap · Founder View", robots: { index: false, follow: false } };
type Assessment = { id: string; date: string; assessment_type: string; caveat: string; target: string; scores: Record<string, number> };
const date = (value: Date) => value.toLocaleDateString("en-GB", { timeZone:"UTC", day:"numeric", month:"short", year:"numeric" });

function Item({ item }: { item: RoadmapItem }) {
  return <details className="roadmap-item" id={item.area === "Social impact" && item.seed_key === "2-6" ? "social-impact" : undefined}><summary><b>{item.priority}</b><strong>{item.title}</strong><span>{item.status}</span></summary>
    <p>{item.area} · Added {date(item.added_at)} · Updated {date(item.updated_at)}{item.completed_at && " · Completed " + date(item.completed_at)}</p>
    {item.github_url && <a href={item.github_url}>Open GitHub record ↗</a>}
    <ItemForm item={item}/>
  </details>;
}
export default async function RoadmapPage() {
  await protectFounderPage("/founder/roadmap/");
  const [items, reviews] = await Promise.all([
    founderQuery<RoadmapItem>("SELECT * FROM research_console.roadmap_items ORDER BY priority, added_at, title"),
    founderQuery<Assessment>("SELECT id,assessed_on::text AS date,assessment_type,caveat,target,scores FROM research_console.product_assessments ORDER BY assessed_on DESC,review_key")
  ]);
  const active = items.filter(item => !item.archived), archived = items.filter(item => item.archived);
  const count = (status: string) => active.filter(item => item.status === status).length;
  return <main id="main" className="founder-page"><div className="founder-shell roadmap">
    <Link href="/founder/">← Founder View</Link><h1>Product roadmap</h1>
    <div className="founder-stats">{[[active.length-count("Completed"),"Outstanding"],[count("In progress"),"In progress"],[count("Awaiting verification"),"Awaiting verification"],[count("Blocked"),"Blocked"],[count("Completed"),"Verified and completed"]].map(([n,label]) =>
      <div className="founder-stat" key={label}><strong>{n}</strong><span>{label}</span></div>)}</div>
    <details className="roadmap-item"><summary><strong>Add an improvement</strong></summary><ItemForm/></details>
    <section><h2>Improvements</h2>{active.map(item => <Item key={item.id} item={item}/>)}</section>
    <details><summary>Archived ({archived.length})</summary>{archived.map(item => <Item key={item.id} item={item}/>)}</details>
    <section id="assessments"><h2>Product review history</h2>{reviews.map(r => <article key={r.id}><h3>{r.date} · {r.assessment_type}</h3>
      <p>{r.caveat} Aspirational overall score: {r.target}/10.</p><dl>{Object.entries(r.scores).map(([name,score]) => <div key={name}><dt>{name}</dt><dd>{score}/10</dd></div>)}</dl></article>)}</section>
  </div></main>;
}
