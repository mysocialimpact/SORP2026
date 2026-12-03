"use client";
import Script from "next/script";
import { useRef, useState } from "react";
type GoogleId = {initialize: (config: Record<string,string>) => void; renderButton: (node: HTMLElement,options: Record<string,string>) => void};
export function GoogleButton({clientId,nonce,callbackURL}:{clientId:string;nonce:string;callbackURL:string}) {
  const ref = useRef<HTMLDivElement>(null), [error,setError] = useState(false);
  function render() {
    const id = (window as Window & { google?: {accounts:{id:GoogleId}} }).google?.accounts.id;
    if (!id || !ref.current) { setError(true); return; }
    id.initialize({client_id:clientId, nonce, ux_mode:"redirect",login_uri:callbackURL});
    id.renderButton(ref.current,{type:"standard",size:"large",text:"continue_with"});
  }
  return <><div ref={ref}/><Script src="https://accounts.google.com/gsi/client" onReady={render} onError={() => setError(true)}/>
    {error && <p role="alert">Google sign-in could not load. Use email or try again.</p>}</>;
}
