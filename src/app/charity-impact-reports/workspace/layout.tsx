import styles from "@/components/sorp-impact-intake.module.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "My Charity Impact Reports", robots: { index: false, follow: false } };
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <main id="main" className="gateway"><div className={`gateway-width ${styles.saved}`}>{children}</div></main>;
}
