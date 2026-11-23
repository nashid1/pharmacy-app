"use client";

import { useRef, useState } from "react";
import type { FormEvent, PointerEvent } from "react";
import "./login.css";
import { useRouter } from "next/navigation";
import { createClient } from "../utils/supabase/client";
/* public/ folder এ রাখো:
   login-bg.mp4, poster.jpg, logo-stacked.png */

export default function LoginPage() {
  const router = useRouter();
  const rootRef = useRef<HTMLElement>(null);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean }>({ text: "", ok: false });

  // mouse এর সাথে 3D tilt (re-render ছাড়াই)
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || !rootRef.current) return;
    rootRef.current.style.setProperty("--mx", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
    rootRef.current.style.setProperty("--my", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
  };
  const onLeave = () => {
    rootRef.current?.style.setProperty("--mx", "0");
    rootRef.current?.style.setProperty("--my", "0");
  };

  const onSubmit = async (e: FormEvent) => {
  e.preventDefault();
  setMsg({ text: "", ok: false });
  if (!email.trim() || !pass) {
    setMsg({ text: "Please enter your email and password", ok: false });
    return;
  }
  setLoading(true);
  try {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: pass,
    });
    if (error || !data.user) {
      setMsg({ text: "Wrong email or password", ok: false });
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();
    if (!profile) {
      await supabase.auth.signOut();
      setMsg({ text: "This account has no role yet. Contact the admin.", ok: false });
      return;
    }
    setMsg({ text: "Login successful!", ok: true });
  setLeaving(true);
await new Promise((r) => setTimeout(r, 600));
router.push("/dashboard");
  } catch {
    setMsg({ text: "Login failed. Please try again.", ok: false });
  } finally {
    setLoading(false);
  }
};

  return (
    <main className={`lp${leaving ? " leaving" : ""}`}
     ref={rootRef} onPointerMove={onMove} onPointerLeave={onLeave}>
      <video className="lp-video" src="/login-bg.mp4" poster="/poster.jpg" autoPlay muted loop playsInline preload="auto" />
      <div className="lp-wash" />

      {/* সাজসজ্জা: নরম আলো, ঢেউ, ভাসমান বুদবুদ */}
      <div className="lp-deco" aria-hidden="true">
        <span className="lp-glow g1" />
        <span className="lp-glow g2" />
        
        <span className="lp-bub b1" />
        <span className="lp-bub b2" />
        <span className="lp-bub b3" />
        <span className="lp-bub b4" />
        <span className="lp-bub b5" />
        <span className="lp-bub b6" />
        <span className="lp-bub b7" />
        <span className="lp-bub b8" />
        <span className="lp-bub b9" />
        <span className="lp-bub b10" />
      </div>

      {/* 3D login card (মাঝখানে) */}
      <div className="lp-stage">
        <div className="lp-card">
          <div className="lp-glass" />
          <div className="lp-glare" />
          <div className="lp-content">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="lp-logo-stack" src="/logo-stacked.png" alt="Pharmacy Management Software" />
            <h1>Welcome Back</h1>
            <p className="lp-sub">Log in to your account to continue</p>

            <form className="lp-form" onSubmit={onSubmit} noValidate>
              <div className="lp-field">
                <svg className="ic" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
                <input type="email" placeholder="Email Address" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>

              <div className="lp-field">
                <svg className="ic" viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4M12 15v2" /></svg>
                <input type={show ? "text" : "password"} placeholder="Password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />
                <button type="button" className="lp-eye" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((s) => !s)}>
                  <svg viewBox="0 0 24 24">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    {show && <path d="M3 3l18 18" />}
                  </svg>
                </button>
              </div>

              <div className="lp-row">
                <label>
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me
                </label>
                <button type="button">Forgot password?</button>
              </div>

              <p className={`lp-msg${msg.ok ? " ok" : ""}`} role="alert">{msg.text}</p>

              <button className="lp-go" type="submit" disabled={loading}>
                <svg viewBox="0 0 24 24"><path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4" /></svg>
                {loading ? "Please wait..." : "Login"}
              </button>
            </form>

            <div className="lp-or">or</div>
            <div className="lp-foot">
              <span>
                <svg viewBox="0 0 24 24"><path d="M6 10V8a6 6 0 0112 0v2h1a1 1 0 011 1v10a1 1 0 01-1 1H5a1 1 0 01-1-1V11a1 1 0 011-1zm2 0h8V8a4 4 0 00-8 0z" /></svg>
                Secure Login
              </span>
              <i />
              <span>Pharmacy Management System</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}