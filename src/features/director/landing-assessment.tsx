"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigationAccount } from "@/components/navigation-account";
import { registrationHref, signInHref } from "@/lib/account-navigation";
import { DirectorAssessment } from "./assessment";
import assessmentStyles from "./director.module.css";

const destination = "/my-impact-director/#ai-readiness";
const activeHash = "#ai-readiness";

export function LandingAssessment({ buttonClassName }: { buttonClassName: string }) {
  const { status } = useNavigationAccount();
  return <AssessmentEntry key={status} status={status} buttonClassName={buttonClassName}/>;
}

function AssessmentEntry({status, buttonClassName}: {status: ReturnType<typeof useNavigationAccount>["status"]; buttonClassName:string}) {
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);

  const open = useCallback(async (explicit: boolean) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/readiness-account/", { cache: "no-store", signal: controller.signal });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (response.ok && data.signedIn === true && typeof data.account?.id === "string" && data.account.id) {
        if (window.location.hash !== activeHash) window.history.replaceState(window.history.state, "", activeHash);
        setOwnerId(data.account.id);
      } else {
        setOwnerId(null);
        if (response.status === 401 || (response.ok && data.signedIn === false)) {
          if (explicit) window.location.assign(signInHref(destination));
        } else {
          throw new Error("Couldn’t verify your sign-in. Please try again.");
        }
      }
    } catch {
      if (!controller.signal.aborted) {
        setOwnerId(null);
        setError("Couldn’t verify your sign-in. Please try again.");
      }
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }, []);

  useEffect(() => {
    const followAnchor = () => { if (status === "signed-in" && window.location.hash === activeHash) void open(false); };
    followAnchor();
    window.addEventListener("hashchange", followAnchor);
    return () => { window.removeEventListener("hashchange", followAnchor); request.current?.abort(); };
  }, [open, status]);

  useEffect(() => {
    if (!ownerId) return;
    const recheck = () => { if (document.visibilityState === "visible") void open(false); };
    window.addEventListener("focus", recheck);
    document.addEventListener("visibilitychange", recheck);
    return () => {
      window.removeEventListener("focus", recheck);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [open, ownerId]);

  const verifiedOwner = status !== "signed-out" ? ownerId : null;
  return <>
    {!verifiedOwner && <div>
      <p id="ai-readiness-access">Free to use. Sign in or create a free account to start.</p>
      {status === "signed-out"
        ? <Link className={buttonClassName} href={signInHref(destination)} aria-describedby="ai-readiness-access">Sign in to start</Link>
        : <button className={buttonClassName} type="button" disabled={pending || status === "checking"} aria-describedby="ai-readiness-access" onClick={() => void open(true)}>
            {pending || status === "checking" ? "Checking sign-in…" : "Start AI Readiness"}
          </button>}
      <p><Link href={registrationHref(destination)}>Create a free account</Link></p>
      {error && <p role="alert">{error}</p>}
    </div>}
    {verifiedOwner && <div className={assessmentStyles.page}>
      <DirectorAssessment key={verifiedOwner} autoStart inlineOwnerId={verifiedOwner} />
    </div>}
  </>;
}
