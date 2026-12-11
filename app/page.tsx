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
      <header className="brand"><span>OUTFIT CHECK</span><span className="stamp">Early preview</span></header>
      <h1>Does this outfit work?</h1>
      <p className="intro">A second opinion before you head out.</p>
      <p className="notice" id="preview-notice">This preview shows sample advice, not AI analysis. Your photo stays on this device.</p>

      <form onSubmit={submit}>
        <section className="step" aria-labelledby="photo-title">
          <h2 id="photo-title"><span>01</span> Your outfit</h2>
          {preview ? <img className="photo" src={preview} alt="Your selected outfit" onError={() => {
            setPhoto(null); setPreview(null); setShowResult(false);
            setError("This image couldn't be opened. Try a JPEG or PNG.");
          }} /> : <p className="photo-empty">A full-length photo works best. Include your shoes if you can.</p>}
          <div className="photo-actions">
            <label className="picker"><input className="visually-hidden" type="file" accept="image/*" onChange={(e) => { select(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />Choose photo</label>
            <label className="picker"><input className="visually-hidden" type="file" accept="image/*" capture="environment" onChange={(e) => { select(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />Use camera</label>
            {preview && <button type="button" onClick={clearPhoto}>Remove photo</button>}
          </div>
          {error && <p role="alert" className="error">{error}</p>}
        </section>
        <fieldset className="step">
          <legend><span>02</span> Where are you going?</legend>
          <div className="occasions">
            <label><input type="radio" name="occasion" checked={occasion === "date"} onChange={() => { setOccasion("date"); setShowResult(false); }} />Date</label>
            <label><input type="radio" name="occasion" checked={occasion === "night"} onChange={() => { setOccasion("night"); setShowResult(false); }} />Casual night out</label>
          </div>
          <label className="detail">Venue detail (optional)<input type="text" aria-describedby="venue-note" placeholder="e.g. coffee shop" maxLength={120} value={detail} onChange={(e) => { setDetail(e.target.value); setShowResult(false); }} /></label>
          <p id="venue-note" className="venue-note">Venue details don't affect the example verdict.</p>
        </fieldset>
        <button className="primary" aria-describedby="preview-notice" disabled={!preview}>See example verdict</button>
      </form>

      <div aria-live="polite" aria-atomic="true">
        {showResult && <section className="result" aria-labelledby="result-title">
          <p className="eyebrow">Example only · Your photo was not analyzed</p>
          <h2 id="result-title">{result.title}</h2>
          <p>{result.reason}</p>
          {"change" in result && <p><strong>{result.change}</strong></p>}
          <button className="secondary" onClick={reset}>Start over</button>
        </section>}
      </div>
    </main>
  );
}
