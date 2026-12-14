import React, { useMemo, useState } from "react";

function getTagTone(pos) {
  switch (pos) {
    case "NOUN":
    case "PROPN":
      return "tone-noun";
    case "ADJ":
      return "tone-adj";
    case "VERB":
    case "AUX":
      return "tone-verb";
    case "ADV":
      return "tone-adv";
    case "DET":
    case "PRON":
      return "tone-det";
    case "ADP":
    case "CCONJ":
    case "SCONJ":
      return "tone-prep";
    default:
      return "tone-neutral";
  }
}

export default function PosCard({ data, onLookupWord }) {
  const [selectedPos, setSelectedPos] = useState("ALL");
  const [showPunct, setShowPunct] = useState(false);

  const availablePos = useMemo(() => {
    const counts = {};
    data.forEach((row) => {
      if (!showPunct && row.is_punct) return;
      counts[row.pos] = (counts[row.pos] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [data, showPunct]);

  const visibleRows = useMemo(() => {
    return data.filter((row) => {
      if (!showPunct && row.is_punct) return false;
      if (selectedPos !== "ALL" && row.pos !== selectedPos) return false;
      return true;
    });
  }, [data, showPunct, selectedPos]);

  return (
    <section className="result-card wide" id="pos">
      <div className="card-top">
        <span className="card-number">04</span>
        <h3 className="card-title">Part of speech</h3>
        <label className="card-toggle">
          <input
            type="checkbox"
            checked={showPunct}
            onChange={(e) => {
              setShowPunct(e.target.checked);
              if (!e.target.checked && selectedPos === "PUNCT") {
                setSelectedPos("ALL");
              }
            }}
          />
          <span>Punctuation</span>
        </label>
        <span className="card-count">{visibleRows.length} tags</span>
      </div>

      <div className="filter-row" role="group" aria-label="Filter by POS">
        <button
          type="button"
          className={`filter-pill${selectedPos === "ALL" ? " active" : ""}`}
          onClick={() => setSelectedPos("ALL")}
        >
          All
        </button>
        {availablePos.map(([pos, count]) => (
          <button
            key={pos}
            type="button"
            className={`filter-pill${selectedPos === pos ? " active" : ""}`}
            onClick={() => setSelectedPos(pos)}
          >
            {pos} <span>{count}</span>
          </button>
        ))}
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Word</th>
              <th>Penn tag</th>
              <th>Universal POS</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, idx) => (
              <tr key={`${row.word}-${idx}`}>
                <td className="word-cell">
                  {!row.is_punct && /[a-zA-Z]/.test(row.word) ? (
                    <button
                      type="button"
                      className="word-link"
                      title={`Look up "${row.word}" in WordNet`}
                      onClick={() => onLookupWord(row.word)}
                    >
                      {row.word}
                    </button>
                  ) : (
                    row.word
                  )}
                </td>
                <td>
                  <span className={`tag-badge ${getTagTone(row.pos)}`}>
                    {row.tag}
                  </span>
                </td>
                <td>
                  <span className="pos-mini-pill">{row.pos}</span>
                </td>
                <td className="feature-cell">{row.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
