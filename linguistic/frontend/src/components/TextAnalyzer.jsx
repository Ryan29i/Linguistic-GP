import React, { useRef, useState } from "react";
import { ArrowUpRight, RotateCw } from "lucide-react";
import { TEXT_EXAMPLES } from "../data/examples.js";
import TokenizationCard from "./TokenizationCard.jsx";
import StopwordsCard from "./StopwordsCard.jsx";
import MorphologyCard from "./MorphologyCard.jsx";
import PosCard from "./PosCard.jsx";
import ChunkingCard from "./ChunkingCard.jsx";
import EntitiesCard from "./EntitiesCard.jsx";

export default function TextAnalyzer({
  text,
  setText,
  result,
  setResult,
  onLookupWord,
}) {
  const [exampleIndex, setExampleIndex] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const resultsHeadingRef = useRef(null);
  const textareaRef = useRef(null);

  const handleLoadNextExample = () => {
    const next = TEXT_EXAMPLES[exampleIndex % TEXT_EXAMPLES.length];
    setText(next.text);
    setExampleIndex((idx) => idx + 1);
    setError("");
    textareaRef.current?.focus();
  };

  const handleAnalyze = async (customText) => {
    const source = (typeof customText === "string" ? customText : text).trim();
    setError("");

    if (!source) {
      setError("Enter some text to analyze.");
      textareaRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: source }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Analysis could not be completed.");
      }
      setResult({ data, inputLength: source.length });
      requestAnimationFrame(() => {
        resultsHeadingRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    } catch (err) {
      setError(
        err.message || "Could not connect to the analyzer. Is the server running?"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleAnalyze();
    }
  };

  return (
    <>
      <section className="intro" id="input">
        <div className="eyebrow">
          <span /> NATURAL LANGUAGE PROCESSING
        </div>
        <h1>
          See what your text
          <br />
          <em>is made of.</em>
        </h1>
        <p className="intro-copy">
          Explore the structure beneath the words. Enter any English passage to
          run six core NLP analyses at once, or click any word to inspect its
          meanings and synonyms in WordNet.
        </p>
      </section>

      <section className="input-card" aria-labelledby="input-title">
        <div className="input-heading">
          <div>
            <span className="step-number">01</span>
            <h2 id="input-title">Your text</h2>
          </div>
          <button
            className="text-button"
            type="button"
            onClick={handleLoadNextExample}
          >
            <RotateCw size={13} />
            <span>Load example</span>
          </button>
        </div>

        <div className="example-pills" aria-label="Sample passages">
          {TEXT_EXAMPLES.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`example-pill${text === item.text ? " active" : ""}`}
              onClick={() => {
                setText(item.text);
                setError("");
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="sr-only" htmlFor="source-text">
          Text to analyze
        </label>
        <textarea
          ref={textareaRef}
          id="source-text"
          maxLength={5000}
          placeholder="Paste or write a passage here…"
          spellCheck={true}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
        />

        <div className="input-footer">
          <span className="char-counter">
            {text.length.toLocaleString()} / 5,000 characters · Ctrl+Enter to run
          </span>
          <button
            className="analyze-button"
            type="button"
            disabled={loading}
            onClick={() => handleAnalyze()}
          >
            <span className="button-label">
              {loading ? "Analyzing…" : "Analyze text"}
            </span>
            <ArrowUpRight size={16} />
          </button>
        </div>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}
      </section>

      {result && (
        <>
          <section
            className="results-heading"
            id="results-heading"
            ref={resultsHeadingRef}
          >
            <div>
              <div className="eyebrow">
                <span /> ANALYSIS RESULTS
              </div>
              <h2>Under the surface</h2>
            </div>
            <div className="results-meta">
              {result.inputLength.toLocaleString()} CHARACTERS · 6 MODULES
            </div>
          </section>

          <div className="wordnet-hint-banner">
            Click any highlighted word chip or table token below to inspect its
            dictionary meanings &amp; synonyms in <strong>WordNet</strong>.
          </div>

          <div className="results-grid" aria-live="polite">
            <TokenizationCard
              data={result.data.tokenization}
              onLookupWord={onLookupWord}
            />
            <StopwordsCard
              data={result.data.stopwords}
              onLookupWord={onLookupWord}
            />
            <MorphologyCard
              data={result.data.morphology}
              onLookupWord={onLookupWord}
            />
            <PosCard data={result.data.pos} onLookupWord={onLookupWord} />
            <ChunkingCard
              data={result.data.chunking}
              onLookupWord={onLookupWord}
            />
            <EntitiesCard
              text={result.data.text}
              entities={result.data.entities}
              onLookupWord={onLookupWord}
            />
          </div>
        </>
      )}
    </>
  );
}
