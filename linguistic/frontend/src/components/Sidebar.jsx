import React from "react";
import { BookOpen, Sparkles } from "lucide-react";

const ANALYSIS_MODULES = [
  { id: "tokenization", num: "01", label: "Tokenization" },
  { id: "stopwords", num: "02", label: "Stopword removal" },
  { id: "morphology", num: "03", label: "Morphology" },
  { id: "pos", num: "04", label: "Part of speech" },
  { id: "chunking", num: "05", label: "Chunking" },
  { id: "entities", num: "06", label: "Named entities" },
];

export default function Sidebar({ activeView, onSelectView, onJumpToModule }) {
  return (
    <aside className="sidebar">
      <button
        type="button"
        className="brand"
        onClick={() => onSelectView("analyzer")}
        aria-label="Linguistic Lab home"
      >
        <span className="brand-mark" aria-hidden="true">
          L<span>.</span>
        </span>
        <span className="brand-name">
          linguistic<span>lab</span>
        </span>
      </button>

      <div className="side-label">WORKSPACE</div>
      <div className="workspace-nav">
        <button
          type="button"
          className={`nav-item${activeView === "analyzer" ? " active" : ""}`}
          onClick={() => onSelectView("analyzer")}
        >
          <Sparkles size={15} className="nav-icon" />
          <span>Text analyzer</span>
        </button>
        <button
          type="button"
          className={`nav-item${activeView === "wordnet" ? " active" : ""}`}
          onClick={() => onSelectView("wordnet")}
        >
          <BookOpen size={15} className="nav-icon" />
          <span>WordNet dictionary</span>
          <span className="nav-badge">NEW</span>
        </button>
      </div>

      <div className="side-label side-label-lower">ANALYSIS MODULES</div>
      <nav className="module-nav" aria-label="Analysis modules">
        {ANALYSIS_MODULES.map((mod) => (
          <button
            key={mod.id}
            type="button"
            className="module-link"
            onClick={() => onJumpToModule(mod.id)}
          >
            <i>{mod.num}</i> {mod.label}
          </button>
        ))}
        <button
          type="button"
          className={`module-link${activeView === "wordnet" ? " active-module" : ""}`}
          onClick={() => onSelectView("wordnet")}
        >
          <i>07</i> WordNet senses
        </button>
      </nav>

      <div className="sidebar-note">
        <div className="note-symbol">✳</div>
        <p>
          One workspace.
          <br />
          <strong>Seven ways to read language.</strong>
        </p>
        <span>React + spaCy + NLTK WordNet</span>
      </div>

      <div className="sidebar-foot">
        <span className="status-dot" /> LOCAL WORKSPACE
      </div>
    </aside>
  );
}
