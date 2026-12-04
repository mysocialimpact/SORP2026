"use client";

import { useEffect, useRef, useState } from "react";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import { sorpReviewRequest } from "@/lib/charity-report-request";

export const tierNames = { advanced: "Advanced AI", ultimate: "Ultimate AI", human: "Human Intelligence" };
export type Offer = { tier: keyof typeof tierNames; suggestedPence: number; minimumPence: number };
type Session = {id: string; clientSecret?: string | null; publishableKey?: string};
type Quote = { tier:keyof typeof tierNames; depositPence?:number|null; due: number; credit: number; discount: number; list: number; packageTotal: number };
const money = (pence: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);

function EmbeddedPayment({session, onComplete}: {session:Session; onComplete:()=>void}) {
  const mount=useRef<HTMLDivElement>(null);
  const callback=useRef(onComplete);
  useEffect(()=>{callback.current=onComplete;},[onComplete]);
  const [error,setError]=useState("");
  useEffect(()=>{
    if(!session.publishableKey || !session.clientSecret) return;
    const key=session.publishableKey,secret=session.clientSecret;
    let active=true,instance: StripeEmbeddedCheckout|undefined;
    void (async()=>{
      try {
        const {loadStripe}=await import("@stripe/stripe-js/pure");
        const stripe=await loadStripe(key);
        if(!active || !mount.current) return;
        if(!stripe) throw new Error();
        const checkout=await stripe.initEmbeddedCheckout({clientSecret:secret,onComplete:()=>callback.current()});
        if(!active || !mount.current){checkout.destroy();return;}
        instance=checkout;
        checkout.mount(mount.current);
      } catch {if(active)setError("Secure checkout could not open. Reopen the saved order to try again.");}
    })();
    return ()=>{active=false;instance?.destroy();};
  },[session]);
  return <><div ref={mount}/>{error && <p role="alert">{error}</p>}</>;
}

export function CharityReportUpgrades({id,offers,refresh}: {id:string;offers:Offer[];refresh:()=>void}) {
  const [offer,setOffer]=useState<Offer|null>(null),[amount,setAmount]=useState(""),
    [slots,setSlots]=useState<string[]>([]),[slot,setSlot]=useState(""),[quote,setQuote]=useState<Quote|null>(null),
    [session,setSession]=useState<Session|null>(null),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
  async function select(next:Offer){
    setOffer(next);setAmount((next.suggestedPence/100).toFixed(2));setQuote(null);setSession(null);setNotice("");setSlot("");setSlots([]);
    if(next.tier==="human"){
      setBusy(true);
      try{setSlots((await sorpReviewRequest<{slots:string[]}>("slots")).slots);}
      catch(e){setNotice(e instanceof Error ? e.message : "Meeting times are unavailable.");}
      finally{setBusy(false);}
    }
  }
  async function submit(action:"quote"|"checkout"){
    if(!offer || busy || (action==="checkout" && !quote))return;
    setBusy(true);setNotice("");
    try{
      const input={review:id,tier:offer.tier,chosenPence:Math.round(Number(amount)*100),...(slot?{slot}:{})};
      if(action==="quote"){
        const data=await sorpReviewRequest<{quote?:Quote;depositPence?:number|null;internal?:boolean;pending?:{slot?:string;promotion?:string}}>("quote",input);
        if(data.internal){setNotice("Founder accounts are exempt from payment.");return;}
        if(!data.quote)throw new Error("The service could not confirm the price.");
        if(data.pending?.slot)setSlot(data.pending.slot);
        const selected=offers.find(o=>o.tier===data.quote?.tier);
        if(selected)setOffer(selected);
        setAmount((data.quote.list/100).toFixed(2));
        setQuote({...data.quote,depositPence:data.depositPence});
      }else{
        const data=await sorpReviewRequest<Session & {internal?:boolean}>("checkout",{...input,due:quote!.due});
        if(data.internal){setNotice("Founder accounts are exempt from payment.");return;}
        setSession(data);
      }
    }catch(e){setNotice(e instanceof Error?e.message:"Your order could not be confirmed.");}
    finally{setBusy(false);}
  }
  async function verify(){
    if(!session)return;
    setBusy(true);
    try{
      const result=await sorpReviewRequest<{state:string}>("order",{id:session.id});
      if(result.state==="paid"){setSession(null);setOffer(null);setQuote(null);setNotice("Payment confirmed. Your purchased assessments are saved with this report.");refresh();}
      else setNotice(result.state==="expired"?"This checkout has expired. Close it to request a new price.":"Confirmation is pending. You can check your saved order again.");
    }catch(e){setNotice(e instanceof Error?e.message:"Your order status could not be checked.");}
    finally{setBusy(false);}
  }
  return <section aria-label="Current report pricing"><h2>Report upgrades</h2>
    {offers.map(item=><p key={item.tier}><button type="button" disabled={busy || !!session} onClick={()=>void select(item)}>{tierNames[item.tier]} · Suggested {money(item.suggestedPence)}</button></p>)}
    {offer && !session && <form onSubmit={e=>{e.preventDefault();void submit(quote?"checkout":"quote");}}>
      <h3>{tierNames[offer.tier]}</h3>
      {offer.tier==="human" && <p>Your assigned specialist will be able to read the uploaded report to prepare for your 30-minute consultation. Your written findings will be saved in My reports.</p>}
      <label>Package price in pounds <input type="number" step="0.01" min={offer.minimumPence/100} max={10000} required value={amount} disabled={busy} onChange={e=>{setAmount(e.target.value);setQuote(null);}}/></label>
      {offer.tier==="human" && <label>Meeting time <select required value={slot} disabled={busy} onChange={e=>{setSlot(e.target.value);setQuote(null);}}><option value="">Choose a time</option>{slots.map(s=><option key={s} value={s}>{new Date(s).toLocaleString("en-GB",{timeZoneName:"short"})}</option>)}</select></label>}
      {quote && <p>Package total {money(quote.packageTotal)}. Credit {money(quote.credit)}. Discount {money(quote.discount)}. {quote.depositPence ? <>Deposit due now {money(quote.depositPence)}. Remaining invoice after the consultation {money(quote.due-quote.depositPence)}.</> : <>Due now {money(quote.due)}.</>}</p>}
      <button disabled={busy || (offer.tier==="human" && !slot)}>{quote?"Open secure checkout":"Check my price"}</button>
    </form>}
    {session && <>{session.clientSecret && <EmbeddedPayment session={session} onComplete={()=>void verify()}/>}
      <button type="button" disabled={busy} onClick={()=>void verify()}>Check saved order</button>
      <button type="button" disabled={busy} onClick={()=>{setSession(null);setQuote(null);}}>Close checkout</button></>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export function ReportMailboxVerification({refresh}:{refresh:()=>void}) {
  const [sent,setSent]=useState(false),[code,setCode]=useState(""),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  async function verify(send:boolean) {
    setBusy(true);setNotice("");
    try {
      if(send){await sorpReviewRequest("send-code",{});setSent(true);setNotice("Check your account email for your verification code.");}
      else {await sorpReviewRequest("confirm-code",{code:code.trim().toLowerCase()});refresh();}
    } catch(e){setNotice(e instanceof Error?e.message:"Email verification could not finish.");}
    finally{setBusy(false);}
  }
  return <section aria-label="Verify your email"><h3>Verify your account email</h3>
    <p>Confirm your email to access purchased assessments and report upgrades.</p>
    <button type="button" disabled={busy} onClick={()=>void verify(true)}>{sent?"Send a new code":"Email me a verification code"}</button>
    {sent && <form onSubmit={e=>{e.preventDefault();void verify(false);}}><label>Verification code <input required autoComplete="one-time-code" maxLength={24} value={code} onChange={e=>setCode(e.target.value)}/></label><button disabled={busy}>Confirm email</button></form>}
    {notice && <p role="status">{notice}</p>}</section>;
}
