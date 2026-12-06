import React, { useState } from "react";
import GitHubWorkflowBuilder from "./components/GitHubWorkflowBuilder";
import SamTemplateBuilder from "./components/SamTemplateBuilder";
import GitignoreBuilder from "./components/GitignoreBuilder";
import "./App.css";

function NavBar({ page, setPage }) {
  return (
    <aside className="left-nav" aria-label="Builder navigation">
      <h2>Builders</h2>
      <button
        className={page === "workflow" ? "nav-link nav-link-active" : "nav-link"}
        onClick={() => setPage("workflow")}
      >
        GitHub Workflow
      </button>
      <button
        className={page === "sam" ? "nav-link nav-link-active" : "nav-link"}
        onClick={() => setPage("sam")}
      >
        AWS SAM Template
      </button>
      <button
        className={page === "gitignore" ? "nav-link nav-link-active" : "nav-link"}
        onClick={() => setPage("gitignore")}
      >
        .gitignore
      </button>
    </aside>
  );
}

export default function App() {
  const [page, setPage] = useState("workflow");

  return (
    <div className="app-shell">
      <NavBar page={page} setPage={setPage} />
      <div className="app-main">
        {page === "workflow" && <GitHubWorkflowBuilder />}
        {page === "sam" && <SamTemplateBuilder />}
        {page === "gitignore" && <GitignoreBuilder />}
      </div>
    </div>
  );
}