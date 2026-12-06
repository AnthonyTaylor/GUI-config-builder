import React, { useState, useMemo } from "react";
import { uid } from "../utils";

/* ------------------------------------------------------------------ *
 *  DATA MODEL
 *
 *  doc = {
 *    fileName: ".gitignore",
 *    sections: [
 *      { id, label, enabled, patterns: [ { id, pattern, note, enabled } ] }
 *    ]
 *  }
 *
 *  A "section" becomes a commented block in the output file.
 *  A "note" is emitted as its own comment line — never inline — because
 *  Git only treats "#" as a comment at the start of a line.
 * ------------------------------------------------------------------ */

/** Safe accessor: never let a malformed section blow up a render. */
const patternsOf = (section) =>
  Array.isArray(section && section.patterns) ? section.patterns : [];

function makePattern(pattern, note = "", enabled = true) {
  return { id: uid("pat"), pattern, note, enabled };
}

/**
 * Accepts either:
 *   makeSection("Dependencies", [["node_modules/", "installed packages"]])
 *   makeSection("Imported", [ { id, pattern, ... }, ... ])
 */
function makeSection(label, patterns = [], enabled = true) {
  return {
    id: uid("sec"),
    label,
    enabled,
    patterns: patterns.map((entry) =>
      Array.isArray(entry) ? makePattern(entry[0], entry[1] || "") : entry
    ),
  };
}

/**
 * sections: [ [label, [ [pattern, note], ... ]], ... ]
 * This is the function that was previously returning the raw tuples, which
 * left `section.patterns` undefined and crashed SectionEditor.
 */
function makeDoc(sectionTuples = []) {
  return {
    fileName: ".gitignore",
    sections: sectionTuples.map(([label, patterns]) => makeSection(label, patterns)),
  };
}

/* ------------------------------------------------------------------ *
 *  TEMPLATES  ( [pattern, note] tuples keep these readable )
 * ------------------------------------------------------------------ */

const TEMPLATES = {
  node: () =>
    makeDoc([
      [
        "Dependencies",
        [
          ["node_modules/", "installed packages"],
          [".pnp.*", "yarn plug'n'play"],
          [".yarn/*", "uncomment the entries you actually want", false],
          ["!.yarn/patches", "keep yarn patches"],
          [".pnpm-store/", ""],
        ],
      ],
      [
        "Build output",
        [
          ["dist/", ""],
          ["build/", ""],
          ["*.tsbuildinfo", ""],
          [".cache/", ""],
        ],
      ],
      [
        "Testing & coverage",
        [
          ["coverage/", ""],
          [".nyc_output/", ""],
        ],
      ],
      [
        "Environment & secrets",
        [
          [".env", "never commit secrets"],
          [".env.*", ""],
          ["!.env.example", "template files are safe to commit"],
        ],
      ],
      [
        "Logs & runtime",
        [
          ["*.log", ""],
          ["logs/", ""],
          ["npm-debug.log*", ""],
          ["yarn-error.log*", ""],
        ],
      ],
    ]),

  python: () =>
    makeDoc([
      [
        "Bytecode",
        [
          ["__pycache__/", ""],
          ["*.py[cod]", ""],
          ["*$py.class", ""],
          [".Python", ""],
        ],
      ],
      [
        "Virtual environments",
        [
          [".venv/", ""],
          ["venv/", ""],
          ["env/", ""],
        ],
      ],
      [
        "Packaging & tooling caches",
        [
          ["build/", ""],
          ["dist/", ""],
          ["*.egg-info/", ""],
          [".eggs/", ""],
          [".pytest_cache/", ""],
          [".mypy_cache/", ""],
          [".ruff_cache/", ""],
        ],
      ],
      [
        "Testing",
        [
          [".coverage", ""],
          ["htmlcov/", ""],
          [".tox/", ""],
          [".nox/", ""],
        ],
      ],
      [
        "Environment & secrets",
        [
          [".env", ""],
          [".env.*", ""],
          ["!.env.example", ""],
        ],
      ],
      [
        "Notebooks",
        [
          [".ipynb_checkpoints/", ""],
        ],
      ],
    ]),

  react: () =>
    makeDoc([
      [
        "Dependencies",
        [
          ["node_modules/", ""],
        ],
      ],
      [
        "Bundler output",
        [
          ["dist/", "vite / webpack output"],
          ["build/", "CRA output"],
          [".next/", "Next.js"],
          ["out/", "Next.js static export"],
        ],
      ],
      [
        "Local dev caches",
        [
          [".vite/", ""],
          [".turbo/", ""],
          [".parcel-cache/", ""],
          [".eslintcache", ""],
        ],
      ],
      [
        "Testing & coverage",
        [
          ["coverage/", ""],
        ],
      ],
      [
        "Environment & secrets",
        [
          [".env", ""],
          [".env.local", ""],
          [".env*.local", ""],
        ],
      ],
      [
        "OS & editor cruft",
        [
          [".DS_Store", ""],
          ["Thumbs.db", ""],
          [".idea/", ""],
          [".vscode/*", "uncomment the settings you *do* want to share", false],
          ["!.vscode/extensions.json", "share recommended extensions"],
        ],
      ],
    ]),

  go: () =>
    makeDoc([
      [
        "Binaries",
        [
          ["bin/", ""],
          ["/server", "adjust to your binary name", false],
          ["*.exe", ""],
          ["*.test", ""],
          ["*.out", ""],
        ],
      ],
      [
        "Vendoring",
        [
          ["vendor/", "commit this if you vendor deliberately", false],
        ],
      ],
      [
        "Coverage",
        [
          ["coverage.out", ""],
          ["coverage.html", ""],
        ],
      ],
      [
        "Local config",
        [
          [".env", ""],
          ["*.pem", ""],
        ],
      ],
    ]),

  rust: () =>
    makeDoc([
      [
        "Cargo",
        [
          ["/target", "build artefacts"],
          ["**/*.rs.bk", ""],
        ],
      ],
      [
        "Lockfile",
        [
          ["Cargo.lock", "commit this for binaries, ignore it for libraries", false],
        ],
      ],
      [
        "Debug output",
        [
          [".cargo/", ""],
        ],
      ],
    ]),

  java: () =>
    makeDoc([
      [
        "Maven",
        [
          ["target/", ""],
          ["pom.xml.tag", "", false],
        ],
      ],
      [
        "Gradle",
        [
          [".gradle/", ""],
          ["/build", ""],
        ],
      ],
      [
        "Classes & jars",
        [
          ["*.class", ""],
          ["*.jar", ""],
          ["*.war", ""],
        ],
      ],
      [
        "IDE",
        [
          [".idea/", ""],
          ["*.iml", ""],
          [".settings/", ""],
          [".project", ""],
          [".classpath", ""],
        ],
      ],
    ]),

  os: () =>
    makeDoc([
      [
        "macOS",
        [
          [".DS_Store", ""],
          [".AppleDouble", ""],
          [".LSOverride", ""],
        ],
      ],
      [
        "Windows",
        [
          ["Thumbs.db", ""],
          ["ehthumbs.db", ""],
          ["Desktop.ini", ""],
          ["$RECYCLE.BIN/", ""],
        ],
      ],
      [
        "Linux",
        [
          [".directory", ""],
        ],
      ],
      [
        "Editors",
        [
          ["*.swp", ""],
          ["*.swo", ""],
          ["*~", ""],
        ],
      ],
    ]),

  blank: () =>
    makeDoc([
      ["Patterns", []],
    ]),
};

const TEMPLATE_LIST = [
  ["node", "Node.js"],
  ["python", "Python"],
  ["react", "React / Next"],
  ["go", "Go"],
  ["rust", "Rust"],
  ["java", "Java"],
  ["os", "OS / editor cruft"],
  ["blank", "Blank"],
];

/* ------------------------------------------------------------------ *
 *  PATTERN COMPILATION  (live "does this path match?" tester)
 * ------------------------------------------------------------------ */

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** `{a,b}` brace expansion → list of globs. */
function expandBraces(pattern) {
  const open = pattern.indexOf("{");
  if (open === -1) return [pattern];

  let depth = 0;
  let close = -1;
  for (let i = open; i < pattern.length; i++) {
    if (pattern[i] === "{") depth++;
    else if (pattern[i] === "}") {
      depth--;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  if (close === -1) return [pattern];

  const prefix = pattern.slice(0, open);
  const inner = pattern.slice(open + 1, close);
  const suffix = pattern.slice(close + 1);

  const parts = [];
  let buf = "";
  let d = 0;
  for (const ch of inner) {
    if (ch === "{") d++;
    if (ch === "}") d--;
    if (ch === "," && d === 0) {
      parts.push(buf);
      buf = "";
    } else {
      buf += ch;
    }
  }
  parts.push(buf);

  const out = [];
  parts.forEach((p) => out.push(...expandBraces(prefix + p + suffix)));
  return out;
}

/** gitignore-flavoured glob → RegExp source (unanchored). */
function globToRegExp(glob) {
  let out = "";
  let i = 0;
  const n = glob.length;

  while (i < n) {
    const c = glob[i];

    if (c === "*") {
      if (glob[i + 1] === "*") {
        i += 2;
        if (glob[i] === "/") {
          i += 1;
          out += "(?:[^/]*/)*";
        } else {
          out += ".*";
        }
      } else {
        out += "[^/]*";
        i += 1;
      }
    } else if (c === "?") {
      out += "[^/]";
      i += 1;
    } else if (c === "[") {
      let j = i + 1;
      let cls = "";
      if (glob[j] === "!" || glob[j] === "^") {
        cls = "^";
        j += 1;
      }
      if (glob[j] === "]") {
        cls += "\\]";
        j += 1;
      }
      while (j < n && glob[j] !== "]") {
        cls += glob[j] === "\\" ? "\\\\" : glob[j];
        j += 1;
      }
      out += `[${cls}]`;
      i = j + 1;
    } else if (c === "\\") {
      out += i + 1 < n ? escapeRe(glob[i + 1]) : "\\\\";
      i += i + 1 < n ? 2 : 1;
    } else {
      out += escapeRe(c);
      i += 1;
    }
  }

  return out;
}

/** Compile one .gitignore line into a matcher. Last matching rule wins. */
function compileRule(raw) {
  let body = raw.trim();
  const negated = body.startsWith("!");
  if (negated) body = body.slice(1).trim();

  const dirOnly = body.endsWith("/");
  if (dirOnly) body = body.slice(0, -1);
  body = body.replace(/^\//, "");

  // A separator at the start or middle anchors the pattern to this directory.
  const anchored = body.includes("/");
  const prefix = anchored ? "" : "(?:[^/]*/)?";

  const sources = expandBraces(body).map(
    (g) => `^${prefix}${globToRegExp(g)}(?:/.*)?$`
  );

  return {
    raw,
    negated,
    dirOnly,
    anchored,
    res: sources.map((s) => new RegExp(s)),
    match(path) {
      return this.res.some((re) => re.test(path));
    },
  };
}

/** Flatten every enabled pattern in the doc into compiled rules. */
function collectRules(doc) {
  const rules = [];
  const sections = Array.isArray(doc && doc.sections) ? doc.sections : [];

  sections.forEach((section) => {
    if (!section || section.enabled === false) return;
    patternsOf(section).forEach((p) => {
      const line = (p.pattern || "").trim();
      if (!p.enabled || !line || line.startsWith("#")) return;
      rules.push(compileRule(line));
    });
  });

  return rules;
}

/* ------------------------------------------------------------------ *
 *  OUTPUT + VALIDATION
 * ------------------------------------------------------------------ */

function buildGitignore(doc, opts = {}) {
  const { dedupe = true, includeComments = true } = opts;
  const sections = Array.isArray(doc && doc.sections) ? doc.sections : [];
  const seen = new Set();
  const lines = [`# ${doc.fileName} — generated with the Gitignore Builder`];

  sections.forEach((section) => {
    if (!section || section.enabled === false) return;

    const active = patternsOf(section).filter((p) => p.enabled && p.pattern.trim());
    if (!active.length) return;

    if (includeComments) {
      if (lines.length > 1) lines.push("");
      lines.push(`# ${section.label || "Patterns"}`);
    }

    active.forEach((p) => {
      const line = p.pattern.trim();
      if (dedupe) {
        if (seen.has(line)) return;
        seen.add(line);
      }
      if (includeComments && p.note) lines.push(`#   ${p.note}`);
      lines.push(line);
    });
  });

  if (lines.length === 1) lines.push("# (no patterns enabled yet)");
  return lines.join("\n") + "\n";
}

function analyze(doc) {
  const warnings = [];
  const seen = new Map(); // pattern -> section label
  let active = 0;

  const sections = Array.isArray(doc && doc.sections) ? doc.sections : [];

  sections.forEach((section) => {
    if (!section || section.enabled === false) return;

    const inSection = patternsOf(section).filter((p) => p.enabled && p.pattern.trim());
    if (!inSection.length) {
      warnings.push({
        level: "info",
        message: `Section “${section.label}” has no active patterns.`,
      });
    }

    inSection.forEach((p) => {
      const line = p.pattern.trim();
      active += 1;

      if (seen.has(line)) {
        warnings.push({
          level: "warn",
          message: `Duplicate pattern “${line}” (also in “${seen.get(line)}”).`,
        });
      } else {
        seen.set(line, section.label);
      }

      if (/\s$/.test(p.pattern)) {
        warnings.push({
          level: "warn",
          message: `“${line}” ends with whitespace — Git strips it unless escaped with “\\ “.`,
        });
      }

      if (line === "*" || line === "/") {
        warnings.push({
          level: "error",
          message: `“${line}” ignores the entire repository.`,
        });
      }

      if (line.startsWith("!")) {
        const parts = line.slice(1).split("/").filter(Boolean);
        for (let k = 1; k < parts.length; k++) {
          const ancestor = parts.slice(0, k).join("/");
          if (seen.has(ancestor) || seen.has(`${ancestor}/`)) {
            warnings.push({
              level: "warn",
              message: `Re-include “${line}” may never match — its parent “${ancestor}/” is already ignored (Git cannot re-include files under an ignored directory).`,
            });
            break;
          }
        }
      }
    });
  });

  return { warnings, active };
}

/** Paste an existing .gitignore and turn it into editable sections. */
function parseGitignore(text) {
  const sections = [];
  let current = makeSection("Imported", []);

  text.split(/\r?\n/).forEach((raw) => {
    const line = raw.trim();
    if (!line) return;

    if (line.startsWith("#")) {
      current = makeSection(line.replace(/^#+\s*/, ""), []);
      sections.push(current);
      return;
    }

    current.patterns.push(makePattern(line));
  });

  if (!sections.length) sections.push(makeSection("Patterns", []));

  return { fileName: ".gitignore", sections };
}

/* ------------------------------------------------------------------ *
 *  UI
 * ------------------------------------------------------------------ */

function PatternRow({ pattern, onChange, onRemove }) {
  return (
    <div className={`kv-row${pattern.enabled ? "" : " row-off"}`}>
      <input
        type="checkbox"
        title="Include this pattern in the output"
        checked={pattern.enabled}
        onChange={(e) => onChange({ ...pattern, enabled: e.target.checked })}
      />
      <input
        className="grow mono"
        placeholder="e.g.  dist/   *.log   !.env.example"
        value={pattern.pattern}
        onChange={(e) => onChange({ ...pattern, pattern: e.target.value })}
      />
      <input
        placeholder="note (rendered as a comment line)"
        value={pattern.note}
        onChange={(e) => onChange({ ...pattern, note: e.target.value })}
      />
      <button className="btn-danger" onClick={onRemove} aria-label="Remove pattern">
        ✕
      </button>
    </div>
  );
}

function SectionEditor({ section, index, sectionCount, query, onUpdate, onRemove, onMove }) {
  const [bulk, setBulk] = useState("");

  // Guard: never assume `section.patterns` exists.
  const patterns = patternsOf(section);

  const set = (patch) => onUpdate({ ...section, patterns, ...patch });

  const commitBulk = () => {
    const added = bulk
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!added.length) return;
    set({ patterns: [...patterns, ...added.map((p) => makePattern(p))] });
    setBulk("");
  };

  const q = query.toLowerCase();
  const matches = (p) => !q || (p.pattern || "").toLowerCase().includes(q);
  const visible = patterns.filter(matches);
  const activeCount = patterns.filter((p) => p.enabled && p.pattern.trim()).length;

  return (
    <div className={`card job-card${section.enabled === false ? " card-off" : ""}`}>
      <div className="card-header">
        <label className="chip-toggle">
          <input
            type="checkbox"
            checked={section.enabled !== false}
            onChange={(e) => set({ enabled: e.target.checked })}
            title="Include this whole section in the output"
          />{" "}
          {activeCount}/{patterns.length}
        </label>

        <input
          className="grow"
          placeholder="section header (becomes a # comment)"
          value={section.label || ""}
          onChange={(e) => set({ label: e.target.value })}
        />

        <button
          className="btn-secondary"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          aria-label="Move section up"
        >
          ↑
        </button>
        <button
          className="btn-secondary"
          onClick={() => onMove(1)}
          disabled={index === sectionCount - 1}
          aria-label="Move section down"
        >
          ↓
        </button>

        <button className="btn-danger" onClick={onRemove}>
          Remove section
        </button>
      </div>

      {visible.map((p) => {
        const i = patterns.indexOf(p);
        return (
          <PatternRow
            key={p.id}
            pattern={p}
            onChange={(updated) =>
              set({ patterns: patterns.map((x, idx) => (idx === i ? updated : x)) })
            }
            onRemove={() => set({ patterns: patterns.filter((_, idx) => idx !== i) })}
          />
        );
      })}

      <div className="inputs-editor">
        <textarea
          rows={2}
          className="mono"
          placeholder={"Bulk add — one pattern per line (commas also work):\nnode_modules/\n*.log"}
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              commitBulk();
            }
          }}
        />
        <button className="btn-secondary" onClick={commitBulk}>
          + Add patterns
        </button>
      </div>
    </div>
  );
}

function MatchTester({ doc }) {
  const [paths, setPaths] = useState("");
  const rules = useMemo(() => collectRules(doc), [doc]);

  const results = useMemo(
    () =>
      paths
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith("#"))
        .map((path) => {
          const clean = path.replace(/^\.\//, "");
          let ignored = false;
          let winner = null;
          let hits = 0;

          rules.forEach((rule) => {
            if (rule.match(clean)) {
              ignored = !rule.negated;
              winner = rule;
              hits += 1;
            }
          });

          return { path: clean, ignored, winner, hits };
        }),
    [paths, rules]
  );

  return (
    <main className="editor">
      <section className="card">
        <label>Paths to test (one per line, relative to the repo root)</label>
        <textarea
          rows={8}
          className="mono"
          placeholder={"node_modules/pkg/index.js\nsrc/App.jsx\ndist/bundle.js"}
          value={paths}
          onChange={(e) => setPaths(e.target.value)}
        />
        <p className="hint">
          Evaluating against <strong>{rules.length}</strong> active rule
          {rules.length === 1 ? "" : "s"} — last matching rule wins, exactly like Git.
        </p>
      </section>

      {results.length > 0 && (
        <div className="card job-card">
          {results.map((r, i) => (
            <div className="kv-row" key={`${r.path}-${i}`}>
              <span className={`chip ${r.ignored ? "chip-on chip-bad" : "chip-ok"}`}>
                {r.ignored ? "ignored" : "tracked"}
              </span>
              <code className="grow">{r.path}</code>
              <span className="hint">
                {r.winner ? `matched “${r.winner.raw}”` : "no rule matched"}
                {r.hits > 1 ? ` (${r.hits} rules)` : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default function GitignoreBuilder() {
  const [doc, setDoc] = useState(() => TEMPLATES.node());
  const [tab, setTab] = useState("edit");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [opts, setOpts] = useState({ dedupe: true, includeComments: true });
  const [importing, setImporting] = useState(false);
  const [importText, setImportText] = useState("");

  const output = useMemo(() => buildGitignore(doc, opts), [doc, opts]);
  const { warnings, active } = useMemo(() => analyze(doc), [doc]);
  const rules = useMemo(() => collectRules(doc), [doc]);

  const sections = patternsOf({ patterns: doc.sections }); // always an array
  const set = (patch) => setDoc((d) => ({ ...d, ...patch }));

  const updateSection = (i, updated) =>
    set({ sections: sections.map((s, idx) => (idx === i ? updated : s)) });

  const moveSection = (i, delta) =>
    set({
      sections: (() => {
        const next = sections.slice();
        const j = i + delta;
        if (j < 0 || j >= next.length) return next;
        [next[i], next[j]] = [next[j], next[i]];
        return next;
      })(),
    });

  const loadTemplate = (key) => {
    const fn = TEMPLATES[key];
    if (fn) {
      setDoc(fn());
      setQuery("");
    }
  };

  const copyOutput = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — the Preview tab still shows the text */
    }
  };

  const safeFileName = useMemo(() => {
    const name = (doc.fileName || ".gitignore").trim();
    return name.startsWith(".") ? name : `.${name}`;
  }, [doc.fileName]);

  const downloadFile = () => {
    const blob = new Blob([output], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = safeFileName;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>.gitignore Builder</h1>
        <div className="tabs">
          <button
            className={tab === "edit" ? "tab active" : "tab"}
            onClick={() => setTab("edit")}
          >
            Editor
          </button>
          <button
            className={tab === "preview" ? "tab active" : "tab"}
            onClick={() => setTab("preview")}
          >
            Preview
          </button>
          <button
            className={tab === "match" ? "tab active" : "tab"}
            onClick={() => setTab("match")}
          >
            Match test
          </button>
        </div>
      </header>

      {tab === "edit" && (
        <main className="editor">
          <section className="card">
            <div className="card-header">
              <input
                className="grow"
                value={doc.fileName}
                onChange={(e) => set({ fileName: e.target.value })}
                placeholder=".gitignore"
              />
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) loadTemplate(e.target.value);
                  e.target.value = "";
                }}
              >
                <option value="" disabled>
                  Load template…
                </option>
                {TEMPLATE_LIST.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <button className="btn-secondary" onClick={() => setImporting((v) => !v)}>
                Import existing
              </button>
            </div>

            <div className="job-meta">
              <div>
                <label>Search patterns</label>
                <input
                  placeholder="filter by text…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div>
                <label>Options</label>
                <div className="chips">
                  <button
                    className={`chip ${opts.dedupe ? "chip-on" : ""}`}
                    onClick={() => setOpts({ ...opts, dedupe: !opts.dedupe })}
                  >
                    Deduplicate
                  </button>
                  <button
                    className={`chip ${opts.includeComments ? "chip-on" : ""}`}
                    onClick={() => setOpts({ ...opts, includeComments: !opts.includeComments })}
                  >
                    Emit comments
                  </button>
                </div>
              </div>
            </div>

            <p className="hint">
              <strong>{active}</strong> active pattern{active === 1 ? "" : "s"} ·{" "}
              <strong>{rules.length}</strong> compiled rule{rules.length === 1 ? "" : "s"} ·{" "}
              <strong>{sections.length}</strong> section{sections.length === 1 ? "" : "s"}
            </p>

            {importing && (
              <div className="inputs-editor">
                <textarea
                  rows={6}
                  className="mono"
                  placeholder="Paste an existing .gitignore — comment headers become sections"
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                />
                <button
                  className="btn-primary"
                  onClick={() => {
                    if (importText.trim()) {
                      setDoc(parseGitignore(importText));
                      setQuery("");
                    }
                    setImportText("");
                    setImporting(false);
                  }}
                >
                  Import
                </button>
              </div>
            )}
          </section>

          {sections.map((section, i) => {
            const hasMatch =
              !query ||
              patternsOf(section).some((p) =>
                (p.pattern || "").toLowerCase().includes(query.toLowerCase())
              );
            if (!hasMatch) return null;

            return (
              <SectionEditor
                key={section.id}
                index={i}
                sectionCount={sections.length}
                section={section}
                query={query}
                onUpdate={(updated) => updateSection(i, updated)}
                onRemove={() => set({ sections: sections.filter((_, idx) => idx !== i) })}
                onMove={(delta) => moveSection(i, delta)}
              />
            );
          })}

          <button
            className="btn-secondary"
            onClick={() => set({ sections: [...sections, makeSection("New section", [])] })}
          >
            + Add section
          </button>
        </main>
      )}

      {tab === "preview" && (
        <main className="yaml-view">
          <div className="yaml-toolbar">
            <button className="btn-primary" onClick={copyOutput}>
              {copied ? "Copied" : "Copy"}
            </button>
            <button className="btn-primary" onClick={downloadFile}>
              Download {safeFileName}
            </button>
          </div>

          {warnings.length > 0 && (
            <div className="card">
              <h4>Lint ({warnings.length})</h4>
              {warnings.map((w, i) => (
                <p key={i} className={`hint hint-${w.level}`}>
                  {w.message}
                </p>
              ))}
            </div>
          )}

          <pre className="yaml-output">
            <code>{output}</code>
          </pre>

          <p className="hint">
            Place this file at the repository root as <code>{safeFileName}</code>. Add a{" "}
            <code>.github/gitignore/</code> collection or per-directory files if you need scoped
            rules.
          </p>
        </main>
      )}

      {tab === "match" && <MatchTester doc={doc} />}
    </div>
  );
}
