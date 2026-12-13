"use client";

import { useEffect, useRef, useState } from "react";
import { parseShoeVerdict, type ShoeVerdict } from "./analysis-contract";
import { preparePhoto } from "./prepare-photo";

const titles = { swap: "Swap to the new pair", keep: "Keep your current shoes", both_work: "Both pairs work", cannot_compare: "Can’t compare from these photos" };

type Props = { outfit: string; occasion: "date" | "night"; detail: string; onClose: () => void };

export default function ShoeCheck({ outfit, occasion, detail, onClose }: Props) {
  const [candidate, setCandidate] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ShoeVerdict | null>(null);
  const preparation = useRef(0);
  const active = useRef<AbortController | null>(null);

  useEffect(() => () => {
    preparation.current++;
    active.current?.abort();
    active.current = null;
  }, []);

  async function select(file: File | undefined) {
    if (!file) return;
    const version = ++preparation.current;
    setCandidate(null);
    setConsent(false);
    setResult(null);
    setError("");
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      setPreparing(false);
      setError("Choose a shoe photo smaller than 10 MB.");
      return;
    }
    setPreparing(true);
    try {
      const prepared = await preparePhoto(file, 0);
      if (version === preparation.current) setCandidate(prepared);
    } catch {
      if (version === preparation.current) setError("Couldn't open the shoe photo. Try a JPEG or PNG.");
    } finally {
      if (version === preparation.current) setPreparing(false);
    }
  }

  async function compare() {
    if (!candidate || !consent || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setConsent(false);
    setResult(null);
    setError("");
    try {
      const response = await fetch("/api/outfit-check", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ mode: "shoes", image: outfit, candidate, occasion, detail, consent: true }),
      });
      const data = await response.json();
      const verdict = response.ok && parseShoeVerdict(data);
      if (active.current !== controller) return;
      if (!verdict) {
        setError(typeof data?.error === "string" ? data.error : "No usable comparison came back. Try again.");
        return;
      }
      setResult(verdict);
    } catch {
      if (active.current === controller) setError("Couldn't finish the comparison. Your photos are still selected.");
    } finally {
      if (active.current === controller) { active.current = null; setPending(false); }
    }
  }

  return <section className="live-panel" aria-labelledby="shoe-title">
    <h2 id="shoe-title">Compare another pair</h2>
    <p className="venue-note">Use a photo of just the candidate shoes. Include no people or personal details.</p>
    <div className="photo-actions">
      <label className="picker"><input className="visually-hidden" type="file" accept="image/*" disabled={pending} onChange={(event) => {
        void select(event.currentTarget.files?.[0]);
        event.currentTarget.value = "";
      }} />Choose shoe photo</label>
      <button type="button" onClick={onClose}>Close comparison</button>
    </div>
    {preparing && <p role="status">Preparing shoe preview…</p>}
    {candidate && <div className="comparison-images">
      <figure><img className="crop-preview" src={outfit} alt="Outfit crop for comparison" /><figcaption>Current outfit</figcaption></figure>
      <figure><img className="crop-preview" src={candidate} alt="Candidate shoe photo that will be sent" /><figcaption>Candidate shoes</figcaption></figure>
    </div>}
    <p id="shoe-notice" className="notice">Both previews, the occasion, and any venue detail will be sent to OpenAI. This app doesn’t save them. <a href="https://developers.openai.com/api/docs/guides/your-data">OpenAI may retain request content</a>.</p>
    <label className="consent"><input type="checkbox" disabled={!candidate || pending} checked={consent} onChange={(event) => setConsent(event.target.checked)} />I agree to send both previews to OpenAI</label>
    <button type="button" className="primary" aria-describedby="shoe-notice" disabled={!candidate || !consent || pending} onClick={compare}>{pending ? "Comparing shoes…" : "Compare shoes with AI"}</button>
    {pending && <p role="status">Waiting for shoe advice…</p>}
    {error && <p className="error" role="alert">{error}</p>}
    <div aria-live="polite" aria-atomic="true">
      {result && <section className="result" aria-labelledby="shoe-result-title">
        <p className="eyebrow">AI shoe comparison · Styling only</p>
        <h2 id="shoe-result-title">{titles[result.verdict]}</h2>
        {!result.currentVisible && <p>Your current shoes aren’t clear enough to rank.</p>}
        {!result.candidateVisible && <p>Try a clearer photo of the candidate shoes.</p>}
        <p>{result.reason}</p>
      </section>}
    </div>
  </section>;
}
