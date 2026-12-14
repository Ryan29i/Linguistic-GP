import React from "react";

function isLookupableWord(token) {
  return /[a-zA-Z]/.test(token);
}

export default function TokenizationCard({ data, onLookupWord }) {
  const { sentences, words, word_count, punctuation_count } = data;

  return (
    <section className="result-card" id="tokenization">
      <div className="card-top">
        <span className="card-number">01</span>
        <h3 className="card-title">Tokenization</h3>
        <span className="card-count">
          {word_count} words · {punctuation_count} punct
        </span>
      </div>

      <div className="mini-label">Sentences ({sentences.length})</div>
      <ol className="sentence-list">
        {sentences.map((sentence, idx) => (
          <li key={idx}>{sentence}</li>
        ))}
      </ol>

      <div className="mini-label">Tokens ({words.length})</div>
      <div className="chip-list">
        {words.length === 0 ? (
          <span className="empty-state">No tokens found.</span>
        ) : (
          words.map((token, idx) =>
            isLookupableWord(token) ? (
              <button
                key={`${token}-${idx}`}
                type="button"
                className="chip clickable-chip"
                title={`Look up "${token}" in WordNet`}
                onClick={() => onLookupWord(token)}
              >
                {token}
              </button>
            ) : (
              <span key={`${token}-${idx}`} className="chip punct-chip">
                {token}
              </span>
            )
          )
        )}
      </div>
    </section>
  );
}
