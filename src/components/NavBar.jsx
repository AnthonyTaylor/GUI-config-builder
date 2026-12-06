import React from "react";

export default function NavBar({ page, setPage }) {
  return (
    <aside className="left-nav" aria-label="Builder navigation">
      <h2>Builders</h2>
      {PAGES.map(({ id, label }) => (
        <button
          key={id}
          className={page === id ? "nav-link nav-link-active" : "nav-link"}
          onClick={() => setPage(id)}
        >
          {label}
        </button>
      ))}
    </aside>
  );
}