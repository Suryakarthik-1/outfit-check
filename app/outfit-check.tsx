"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import LiveCheck from "./live-check";

const examples = {
  date: { title: "Works for a casual date", reason: "In this example, the dark jeans and clean sneakers feel relaxed without looking too casual." },
  night: { title: "One change for a night out", reason: "In this example, bright trainers draw attention away from the darker outfit.", change: "Try a darker pair of shoes." },
};

const samples = [
  {
    label: "Overshirt and jeans",
    src: "/examples/overshirt.webp",
    alt: "Olive overshirt, cuffed blue jeans, and tan boots",
    date: { title: "Works for a casual date", reason: "The olive overshirt and tan boots make the cuffed jeans feel put together without looking formal." },
    night: { title: "Works for a relaxed night out", reason: "The lace-up boots make the jeans feel more deliberate than a pair of gym shoes would." },
  },
  {
    label: "Tee and boots",
    src: "/examples/boots.webp",
    alt: "White tee, denim shorts, and black boots",
    date: { title: "Works for a daytime date", reason: "The white tee and denim shorts suit a relaxed outdoor plan, and the black boots give the outfit a sharper finish." },
    night: { title: "One change for a dressier venue", reason: "The black boots add structure, but the denim shorts still read daytime casual.", change: "Swap the shorts for straight-leg dark jeans." },
  },
] as const;

export default function OutfitCheck({ live }: { live: boolean }) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sample, setSample] = useState<(typeof samples)[number] | null>(null);
  const [occasion, setOccasion] = useState<keyof typeof examples>("date");
  const [detail, setDetail] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [error, setError] = useState("");
  const [inputVersion, setInputVersion] = useState(0);
  const [source, setSource] = useState<"camera" | "file" | null>(null);
  const [framing, setFraming] = useState<"wide" | "tall" | null>(null);
  const dateChoice = useRef<HTMLInputElement>(null);
  const nightChoice = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function select(file: File | undefined, source: "camera" | "file") {
    if (!file) return;
    clearPhoto();
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      setError("Choose an image smaller than 10 MB.");
      return;
    }
    setPhoto(file);
    setSource(source);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ready) setShowResult(true);
  }

  function clearPhoto() {
    setInputVersion((version) => version + 1);
    setPhoto(null);
    setPreview(null);
    setSource(null);
    setFraming(null);
    setSample(null);
    setShowResult(false);
    setError("");
  }

  function reset() {
    clearPhoto();
    setOccasion("date");
    setDetail("");
  }

  const imageSrc = sample?.src ?? preview;
  const ready = Boolean(sample || framing);
  const result = (sample ?? examples)[occasion];
  const alternate = sample === samples[0] ? samples[1] : samples[0];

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
          <div className={`viewfinder${imageSrc ? " has-photo" : ""}${framing === "wide" ? " wide-photo" : ""}`}>
            {imageSrc ? <img key={imageSrc} className="photo" src={imageSrc} alt={sample?.alt ?? "Your selected outfit"}
              onLoad={({ currentTarget: image }) => {
                if (!sample) setFraming(image.naturalWidth > image.naturalHeight ? "wide" : "tall");
              }} onError={() => {
              clearPhoto();
              setError("This image couldn't be opened. Retake it or choose a JPEG or PNG.");
            }} /> : <div className="photo-empty">
              <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <path d="M17 7H8v9m23-9h9v9M8 32v9h9m23-9v9h-9M24 15v18m-9-9h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <strong>Frame your full outfit</strong>
              <p>Hold your phone upright and include your shoes if you can.</p>
            </div>}
          </div>
          {photo && <div className="capture-status" role="status">
            <strong>{framing ? (source === "camera" ? "Camera photo ready" : "Photo ready") : "Opening your photo…"}</strong>
            {framing && <><p>{framing === "wide" ? "A wide photo is fine if it shows your outfit and shoes. If either is cut off, hold your phone upright and retake it." : "Check that your outfit and shoes are visible."}</p><p className="venue-note">Your photo hasn’t been uploaded.</p></>}
          </div>}
          <div className="photo-actions">
            <label className="picker"><input className="visually-hidden" type="file" accept="image/*" onChange={(e) => { select(e.currentTarget.files?.[0], "file"); e.currentTarget.value = ""; }} />Choose photo</label>
            <label className="picker"><input className="visually-hidden" type="file" accept="image/*" capture="environment" onChange={(e) => { select(e.currentTarget.files?.[0], "camera"); e.currentTarget.value = ""; }} />{source === "camera" && framing ? "Retake photo" : "Use camera"}</label>
            {imageSrc && <button className="secondary" type="button" onClick={clearPhoto}>Remove photo</button>}
          </div>
          {photo && framing && <button className="primary" type="button" onClick={() => (occasion === "date" ? dateChoice : nightChoice).current?.focus()}>Continue to occasion <span aria-hidden="true">↗</span></button>}
          <div className="samples" role="group" aria-labelledby="samples-title">
            <p id="samples-title">Or try a sample outfit</p>
            <div className="sample-options">
              {samples.map((option) => <button className="sample" key={option.src} type="button"
                aria-label={`Try ${option.label.toLowerCase()}`} aria-pressed={sample === option}
                onClick={() => { clearPhoto(); setSample(option); }}>
                <img src={option.src} alt="" width="36" height="46" />
                {option.label}
              </button>)}
            </div>
          </div>
          {error && <p role="alert" className="error">{error}</p>}
        </section>
        <div className="occasion-panel">
          <fieldset>
            <legend><span className="step-number">02</span> Where are you going?</legend>
            <div className="occasions">
              <label><input ref={dateChoice} type="radio" name="occasion" checked={occasion === "date"} onChange={() => { setOccasion("date"); setShowResult(false); setInputVersion((version) => version + 1); }} />Date</label>
              <label><input ref={nightChoice} type="radio" name="occasion" checked={occasion === "night"} onChange={() => { setOccasion("night"); setShowResult(false); setInputVersion((version) => version + 1); }} />Casual night out</label>
            </div>
            <label className="detail">Venue detail (optional)<input type="text" aria-describedby="venue-note" placeholder="e.g. coffee shop" maxLength={120} value={detail} onChange={(e) => { setDetail(e.target.value); setShowResult(false); setInputVersion((version) => version + 1); }} /></label>
            <p id="venue-note" className="venue-note">{live ? "Used for live advice only. Keep personal details out." : "Venue details don’t affect the example verdict."}</p>
          </fieldset>
          <button className="primary" aria-describedby="preview-notice" disabled={!ready}>See example verdict <span aria-hidden="true">↗</span></button>
          <p className="notice" id="preview-notice">The example doesn’t upload or analyze your photo.</p>

          {live && photo && framing && <LiveCheck photo={photo} occasion={occasion} detail={detail} version={inputVersion} onAnalyze={() => setShowResult(false)} onReset={reset} />}

          <div aria-live="polite" aria-atomic="true">
            {showResult && <section className="result" aria-labelledby="result-title" data-enter>
              <p className="eyebrow">{sample ? "Sample outfit · Written example, not AI analysis" : "Example only · Your photo was not analyzed"}</p>
              <h2 id="result-title">{result.title}</h2>
              <p>{result.reason}</p>
              {"change" in result && <p><strong>{result.change}</strong></p>}
              <button className="secondary" type="button" onClick={reset}>Start over</button>
            </section>}
          </div>
          {showResult && sample && <details className="result shoe-example">
            <summary>Try a shoe comparison example</summary>
            <figure>
              <img className="crop-preview" src={alternate.src} alt={alternate.alt} />
              <figcaption>Candidate: {sample === samples[0] ? "black boots" : "tan desert boots"} shown in the other sample outfit.</figcaption>
            </figure>
            <p className="eyebrow">Written example · No AI analysis</p>
            <h2>{occasion === "date" ? "Both pairs can work" : sample === samples[0] ? "Swap to the black boots" : "Keep the black boots"}</h2>
            <p>{occasion === "date" ? "The tan boots feel more relaxed; the black boots add contrast. Either can work for an informal date." : "The black boots make the outfit feel sharper for an evening venue, while the tan pair reads more casual."}</p>
          </details>}
        </div>
      </form>
      <footer className="photo-credits">
        Sample photos: <a href="https://commons.wikimedia.org/wiki/File:Man_wearing_green_shirt-jacket,_blue_jeans_and_desert_boots_01.jpg">May Lee</a> (<a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>, cropped and resized) and <a href="https://commons.wikimedia.org/wiki/File:Brisbane,_winter_female_street_fashion_in_2019;_t-shirt,_shorts_and_boots.jpg">Chris Olszewski</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, resized).
      </footer>
    </main>
  );
}
