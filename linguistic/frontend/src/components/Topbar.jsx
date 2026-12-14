import React from "react";

export default function Topbar({ activeView }) {
  const pageTitle =
    activeView === "wordnet" ? "WordNet dictionary" : "Text analyzer";

  return (
    <header className="topbar">
      <div className="breadcrumb">
        Workspace <span>/</span> {pageTitle}
      </div>
      <div className="topbar-right">
        <span className="engine-dot" />
        <span>English · spaCy en_core_web_sm + WordNet</span>
        <span className="avatar">LL</span>
      </div>
    </header>
  );
}
