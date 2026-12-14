import React, { useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";
import TextAnalyzer from "./components/TextAnalyzer.jsx";
import WordNetExplorer from "./components/WordNetExplorer.jsx";
import { TEXT_EXAMPLES } from "./data/examples.js";

export default function App() {
  const [activeView, setActiveView] = useState("analyzer");
  const [text, setText] = useState(TEXT_EXAMPLES[0].text);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [pendingWordNetQuery, setPendingWordNetQuery] = useState(null);

  const handleLookupWord = (rawWord) => {
    const cleaned = rawWord.replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, "");
    if (!cleaned) return;
    setPendingWordNetQuery(cleaned);
    setActiveView("wordnet");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleJumpToModule = (moduleId) => {
    if (activeView !== "analyzer") {
      setActiveView("analyzer");
      setTimeout(() => {
        const el = document.getElementById(moduleId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }, 60);
    } else {
      const el = document.getElementById(moduleId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onJumpToModule={handleJumpToModule}
      />

      <main className="main-content">
        <Topbar activeView={activeView} />

        {activeView === "analyzer" ? (
          <TextAnalyzer
            text={text}
            setText={setText}
            result={analysisResult}
            setResult={setAnalysisResult}
            onLookupWord={handleLookupWord}
          />
        ) : (
          <WordNetExplorer
            initialWord={pendingWordNetQuery}
            onConsumedInitialWord={() => setPendingWordNetQuery(null)}
          />
        )}

        <footer className="page-footer">
          <span>LINGUISTIC LAB · REACT + SPACY + WORDNET</span>
          <span>
            Built for curious minds <b>✳</b>
          </span>
        </footer>
      </main>
    </div>
  );
}
