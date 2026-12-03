"use client";

import Script from "next/script";
import { useRef, useState } from "react";

type GoogleId = {
  initialize(config: {
    client_id: string;
    nonce: string;
    login_hint: string;
    ux_mode: "popup";
    auto_select: false;
    button_auto_select: false;
    callback: (response: { credential?: string }) => void;
  }): void;
  renderButton(node: HTMLElement, options: Record<string, string>): void;
};

export function GoogleButton({ clientId, nonce, email, state }: {
  clientId: string; nonce: string; email: string; state: string;
}) {
  const button = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const credential = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("Loading Google sign-in…");

  function render() {
    const id = (window as Window & { google?: { accounts: { id: GoogleId } } }).google?.accounts.id;
    if (!id || !button.current) { setMessage("Google sign-in could not load. You can use email below."); return; }
    id.initialize({
      client_id: clientId, nonce, login_hint: email, ux_mode: "popup", auto_select: false, button_auto_select: false,
      callback(response) {
        if (!response.credential || !form.current || !credential.current) {
          setMessage("Google could not confirm your account. Please try again."); return;
        }
        credential.current.value = response.credential;
        setMessage("Opening your SORP account…");
        form.current.requestSubmit();
      }
    });
    id.renderButton(button.current, { type: "standard", size: "large", text: "continue_with" });
    setMessage("");
  }

  return <>
    <div ref={button}/>
    <p role="status">{message}</p>
    <form ref={form} action="/api/account-access/google/callback/" method="post" hidden>
      <input ref={credential} type="hidden" name="credential"/>
      <input type="hidden" name="state" value={state}/>
    </form>
    <Script src="https://accounts.google.com/gsi/client" onReady={render}
      onError={() => setMessage("Google sign-in could not load. You can use email below.")}/>
  </>;
}
