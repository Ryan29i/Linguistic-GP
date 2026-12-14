import React from "react";

export default function StopwordsCard({ data, onLookupWord }) {
  const { filtered, removed, removed_count, punctuation_count } = data;

  return (
    <section className="result-card" id="stopwords">
      <div className="card-top">
        <span className="card-number">02</span>
        <h3 className="card-title">Stopword removal</h3>
        <span className="card-count">{filtered.length} kept</span>
      </div>

      <div className="mini-label">Content words kept ({filtered.length})</div>
      <div className="chip-list">
        {filtered.length === 0 ? (
          <span className="empty-state">No content words kept.</span>
        ) : (
          filtered.map((word, idx) => (
            <button
              key={`${word}-${idx}`}
              type="button"
              className="chip emphasis clickable-chip"
              title={`Look up "${word}" in WordNet`}
              onClick={() => onLookupWord(word)}
            >
              {word}
            </button>
          ))
        )}
      </div>

      <div className="mini-label">
        Stopwords removed ({removed_count})
        {punctuation_count > 0 ? ` · ${punctuation_count} punctuation ignored` : ""}
      </div>
      <div className="chip-list">
        {removed.length === 0 ? (
          <span className="empty-state">No stopwords removed.</span>
        ) : (
          removed.map((word, idx) => (
            <span key={`${word}-${idx}`} className="chip removed-chip">
              {word}
            </span>
          ))
        )}
      </div>
    </section>
  );
}
