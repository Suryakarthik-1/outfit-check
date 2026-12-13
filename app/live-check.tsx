"use client";

import { useEffect, useRef, useState } from "react";
import { parseVerdict, type Verdict } from "./analysis-contract";
import { preparePhoto } from "./prepare-photo";
import ShoeCheck from "./shoe-check";

const titles = { works: "Works for the occasion", adjust: "One change to try", unclear: "Can't tell from this photo" };

type Props = { photo: File; occasion: "date" | "night"; detail: string; version: number; onAnalyze: () => void; onReset: () => void };

export default function LiveCheck({ photo, occasion, detail, version, onAnalyze, onReset }: Props) {
  const [crop, setCrop] = useState(0);
  const [prepared, setPrepared] = useState<{ photo: File; crop: number; url: string | null } | null>(null);
  const [accepted, setAccepted] = useState<{ image: string; version: number } | null>(null);
  const [attempt, setAttempt] = useState<typeof accepted>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState("");
  const [pendingVersion, setPendingVersion] = useState<number | null>(null);
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    let current = true;
    preparePhoto(photo, crop).then(
      (url) => { if (current) setPrepared({ photo, crop, url }); },
      () => { if (current) setPrepared({ photo, crop, url: null }); },
    );
    return () => { current = false; };
  }, [photo, crop]);

  useEffect(() => {
    return () => { active.current?.abort(); active.current = null; };
  }, [version]);

  const preview = prepared?.photo === photo && prepared.crop === crop ? prepared : null;
  const image = preview?.url;
  const consent = Boolean(image && accepted?.image === image && accepted.version === version);
  const current = accepted && consent && attempt === accepted;
  const pending = pendingVersion === version;

  async function analyze() {
    if (!image || !consent || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setAttempt(accepted);
    onAnalyze();
    setPendingVersion(version);
    setVerdict(null);
    setComparing(false);
    setError("");
    try {
      const response = await fetch("/api/outfit-check", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ image, consent: true, occasion, detail }),
      });
      const data = await response.json();
      const answer = response.ok && parseVerdict(data);
      if (active.current !== controller) return;
      if (answer) setVerdict(answer);
      else setError(typeof data?.error === "string" ? data.error : "No usable advice came back. Try again.");
    } catch {
      if (active.current === controller) setError("Couldn't finish the check. Your photo is still selected; try again.");
    } finally {
      if (active.current === controller) { active.current = null; setPendingVersion(null); }
    }
  }

  return <section className="live-panel" aria-labelledby="live-title">
    <h2 id="live-title">Live outfit check</h2>
    <label className="crop-control">Crop from the top <span aria-hidden="true">{crop}%</span>
      <input type="range" min="0" max="45" value={crop} aria-valuetext={`${crop} percent`} disabled={pending}
        onChange={(event) => { setCrop(Number(event.target.value)); setAccepted(null); }} />
    </label>
    <p className="venue-note">Use the slider to leave your face out before sending.</p>
    {image ? <img className="crop-preview" src={image} alt="Photo crop that will be sent" />
      : <p role="status">{preview ? "Couldn't prepare this photo. Try a JPEG or PNG." : "Preparing preview…"}</p>}
    <p className="notice" id="provider-notice">We send this preview, your occasion, and any venue detail to OpenAI. This app doesn’t save them. OpenAI may retain request content for abuse monitoring; <a href="https://developers.openai.com/api/docs/guides/your-data">see OpenAI’s data policy</a>.</p>
    <label className="consent"><input type="checkbox" checked={consent} disabled={!image || pending}
      onChange={(event) => setAccepted(event.target.checked && image ? { image, version } : null)} />I agree to send this preview to OpenAI</label>
    <button type="button" className="primary" aria-describedby="provider-notice" disabled={!consent || pending} onClick={analyze}>{pending ? "Checking your outfit…" : "Analyze outfit with AI"}</button>
    {pending && <p role="status">Waiting for outfit advice…</p>}
    {current && error && <p className="error" role="alert">{error}</p>}
    <div aria-live="polite" aria-atomic="true">
      {current && verdict && <section className="result" aria-labelledby="analysis-title" data-enter>
        <p className="eyebrow">AI outfit check</p>
        <h2 id="analysis-title">{titles[verdict.verdict]}</h2>
        <p>{verdict.reason}</p>
        {verdict.change && <p><strong>{verdict.change}</strong></p>}
        <button className="secondary" type="button" onClick={onReset}>Start over</button>
      </section>}
    </div>
    {current && verdict && image && (comparing
      ? <ShoeCheck outfit={image} occasion={occasion} detail={detail} onClose={() => setComparing(false)} />
      : <button className="secondary" type="button" onClick={() => setComparing(true)}>Compare another pair</button>)}
  </section>;
}
