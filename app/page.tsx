"use client";

import { useEffect, useState, type FormEvent } from "react";

const examples = {
  date: { title: "Works for a casual date", reason: "In this example, the dark jeans and clean sneakers feel relaxed without looking too casual." },
  night: { title: "One change for a night out", reason: "In this example, bright trainers draw attention away from the darker outfit.", change: "Try a darker pair of shoes." },
};

export default function OutfitCheck() {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [occasion, setOccasion] = useState<keyof typeof examples>("date");
  const [detail, setDetail] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function select(file: File | undefined) {
    if (!file) return;
    setShowResult(false);
    setPreview(null);
    setPhoto(null);
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      setError("Choose an image smaller than 10 MB.");
      return;
    }
    setError("");
    setPhoto(file);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview) setShowResult(true);
  }

  function clearPhoto() {
    setPhoto(null);
    setPreview(null);
    setShowResult(false);
    setError("");
  }

  function reset() {
    clearPhoto();
    setOccasion("date");
    setDetail("");
  }

  const result = examples[occasion];

  return (
    <main>
      <header className="brand">
        <span className="wordmark"><span className="brand-mark" aria-hidden="true">O</span> Outfit Check</span>
        <span className="stamp">Early preview</span>
      </header>
      <div className="intro" data-enter>
        <h1>Does this outfit <em>work?</em></h1>
        <p>A second opinion before you head out.</p>
      </div>

      <form className="workspace" onSubmit={submit}>
        <section className="photo-panel" aria-labelledby="photo-title">
          <h2 id="photo-title"><span className="step-number">01</span> Your outfit</h2>
          <div className={`viewfinder${preview ? " has-photo" : ""}`}>
            {preview ? <img className="photo" src={preview} alt="Your selected outfit" onError={() => {
              clearPhoto();
              setError("This image couldn't be opened. Try a JPEG or PNG.");
            }} /> : <div className="photo-empty">
              <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <path d="M17 7H8v9m23-9h9v9M8 32v9h9m23-9v9h-9M24 15v18m-9-9h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <strong>Frame your full outfit</strong>
              <p>Include your shoes if you can.</p>
            </div>}
          </div>
          <div className="photo-actions">
            <label className="picker"><input className="visually-hidden" type="file" accept="image/*" onChange={(e) => { select(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />Choose photo</label>
            <label className="picker"><input className="visually-hidden" type="file" accept="image/*" capture="environment" onChange={(e) => { select(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />Use camera</label>
            {preview && <button className="secondary" type="button" onClick={clearPhoto}>Remove photo</button>}
          </div>
          {error && <p role="alert" className="error">{error}</p>}
        </section>
        <div className="occasion-panel">
          <fieldset>
            <legend><span className="step-number">02</span> Where are you going?</legend>
            <div className="occasions">
              <label><input type="radio" name="occasion" checked={occasion === "date"} onChange={() => { setOccasion("date"); setShowResult(false); }} />Date</label>
              <label><input type="radio" name="occasion" checked={occasion === "night"} onChange={() => { setOccasion("night"); setShowResult(false); }} />Casual night out</label>
            </div>
            <label className="detail">Venue detail (optional)<input type="text" aria-describedby="venue-note" placeholder="e.g. coffee shop" maxLength={120} value={detail} onChange={(e) => { setDetail(e.target.value); setShowResult(false); }} /></label>
            <p id="venue-note" className="venue-note">Venue details don't affect the example verdict.</p>
          </fieldset>
          <button className="primary" aria-describedby="preview-notice" disabled={!preview}>See example verdict <span aria-hidden="true">↗</span></button>
          <p className="notice" id="preview-notice">Sample advice only. Your photo stays on this device and is not analyzed.</p>

          <div aria-live="polite" aria-atomic="true">
            {showResult && <section className="result" aria-labelledby="result-title" data-enter>
              <p className="eyebrow">Example only · Your photo was not analyzed</p>
              <h2 id="result-title">{result.title}</h2>
              <p>{result.reason}</p>
              {"change" in result && <p><strong>{result.change}</strong></p>}
              <button className="secondary" type="button" onClick={reset}>Start over</button>
            </section>}
          </div>
        </div>
      </form>
    </main>
  );
}
