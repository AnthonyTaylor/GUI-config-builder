import React, { useState, useMemo } from "react";
import { uid, indent } from "../utils";
import { KeyValueEditor, StringListEditor } from "./SharedEditors";

function buildYaml(wf) {
  const lines = [];
  const push = (lvl, text) => lines.push(indent(lvl) + text);

  push(0, `name: ${wf.name}`);

  /* ---------- Triggers ---------- */
  const onLines = [];
  wf.triggers.forEach((t) => {
    if (t.type === "push") {
      onLines.push({ lvl: 1, text: "push:" });
      if (t.branches.length) {
        push(2, "branches:");
        t.branches.forEach((b) => push(3, `- ${b}`));
      }
      if (t.tags.length) {
        push(2, "tags:");
        t.tags.forEach((b) => push(3, `- ${b}`));
      }
      if (t.paths.length) {
        push(2, "paths:");
        t.paths.forEach((b) => push(3, `- ${b}`));
      }
    } else if (t.type === "pull_request") {
      onLines.push({ lvl: 1, text: "pull_request:" });
      if (t.branches.length) {
        push(2, "branches:");
        t.branches.forEach((b) => push(3, `- ${b}`));
      }
      if (t.types.length) {
        push(2, "types:");
        t.types.forEach((b) => push(3, `- ${b}`));
      }
    } else if (t.type === "workflow_dispatch") {
      onLines.push({ lvl: 1, text: "workflow_dispatch:" });
      if (t.inputs.length) {
        push(2, "inputs:");
        t.inputs.forEach((inp) => {
          push(3, `${inp.name}:`);
          push(4, `description: ${inp.description || ""}`);
          push(4, `required: ${inp.required}`);
          if (inp.type === "choice") {
            push(4, `options: [${inp.options.map((o) => `"${o}"`).join(", ")}]`);
          }
        });
      }
    } else if (t.type === "schedule") {
      onLines.push({ lvl: 1, text: "schedule:" });
      t.crons.forEach((c) => {
        push(2, `- cron: "${c.cron}"`);
        push(2, `  timezone: ${c.timezone}`);
      });
    } else if (t.type === "manual") {
      onLines.push({ lvl: 1, text: `${t.event}:` });
    }
  });

  if (onLines.length === 0) {
    push(1, "workflow_dispatch:");
  } else {
    // dedupe simple event keys
    const seen = new Set();
    onLines
      .filter((l) => {
        const key = l.text.split(":")[0];
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .forEach((l) => {
        push(l.lvl, l.text);
        // sub-lines already emitted via push()
      });
  }

  /* ---------- Top-level settings ---------- */
  if (wf.concurrency) {
    push(1, `concurrency: ${wf.concurrency}`);
  }
  if (wf.permissions && wf.permissions.length) {
    push(1, "permissions:");
    wf.permissions.forEach((p) => push(2, `${p.key}: ${p.value}`));
  }
  if (wf.topEnv.length) {
    push(1, "env:");
    wf.topEnv.forEach((e) => push(2, `${e.key}: ${e.value}`));
  }

  /* ---------- Jobs ---------- */
  push(1, "jobs:");
  wf.jobs.forEach((job) => {
    push(2, `${job.id}:`);
    if (job.name) push(3, `name: ${job.name}`);
    if (job.needs.length)
      push(3, `needs: [${job.needs.join(", ")}]`);
    if (job.ifCondition) push(3, `if: ${job.ifCondition}`);
    push(3, "runs-on: " + job.runsOn);
    if (job.timeoutMinutes) push(3, `timeout-minutes: ${job.timeoutMinutes}`);

    if (job.matrix.enabled && job.matrix.dimensions.length) {
      push(3, "strategy:");
      push(4, "matrix:");
      job.matrix.dimensions.forEach((dim) => {
        if (!dim.key) return;
        push(5, `${dim.key}: [${dim.values.join(", ")}]`);
      });
    }

    if (job.container) {
      push(3, "container:");
      push(4, `image: ${job.container}`);
    }

    if (job.services.length) {
      push(3, "services:");
      job.services.forEach((svc) => {
        push(4, `${svc.id}:`);
        push(5, `image: ${svc.image}`);
        if (svc.ports) {
          push(5, "ports:");
          svc.ports.forEach((p) => push(6, `- ${p}`));
        }
      });
    }

    if (job.env.length) {
      push(3, "env:");
      job.env.forEach((e) => push(4, `${e.key}: ${e.value}`));
    }

    push(3, "steps:");
    job.steps.forEach((step) => {
      let first = true;
      const add = (lvl, text) => {
        push(first ? 4 : lvl, first ? text : text);
        first = false;
      };
      // step name
      if (step.name) push(4, `- name: ${step.name}`);
      else push(4, "- name: " + (step.run ? "Run step" : step.uses));

      if (step.ifCondition) push(5, `if: ${step.ifCondition}`);
      if (step.uses) push(5, `uses: ${step.uses}`);
      if (step.run) {
        push(5, "run: |");
        step.run
          .split("\n")
          .forEach((l) => push(6, l));
      }
      if (step.with && Object.keys(step.with).length) {
        push(5, "with:");
        Object.entries(step.with).forEach(([k, v]) => push(6, `${k}: ${v}`));
      }
      if (step.workingDirectory)
        push(5, `working-directory: ${step.workingDirectory}`);
    });
  });

  return lines.join("\n") + "\n";
}

const TRIGGER_TYPES = [
  { value: "push", label: "push" },
  { value: "pull_request", label: "pull_request" },
  { value: "workflow_dispatch", label: "workflow_dispatch" },
  { value: "schedule", label: "schedule (cron)" },
];

function TriggerEditor({ trigger, onChange, onRemove }) {
  const set = (patch) => onChange({ ...trigger, ...patch });

  return (
    <div className="card trigger-card">
      <div className="card-header">
        <select
          value={trigger.type}
          onChange={(e) => onChange({ ...trigger, type: e.target.value })}
        >
          {TRIGGER_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <button className="btn-danger" onClick={onRemove}>
          Remove
        </button>
      </div>

      {trigger.type === "push" && (
        <>
          <label>Branches</label>
          <StringListEditor
            items={trigger.branches}
            onChange={(v) => set({ branches: v })}
            placeholder="main"
          />
          <label>Tags</label>
          <StringListEditor
            items={trigger.tags}
            onChange={(v) => set({ tags: v })}
            placeholder="v1.*"
          />
          <label>Paths</label>
          <StringListEditor
            items={trigger.paths}
            onChange={(v) => set({ paths: v })}
            placeholder="src/**"
          />
        </>
      )}

      {trigger.type === "pull_request" && (
        <>
          <label>Target branches</label>
          <StringListEditor
            items={trigger.branches}
            onChange={(v) => set({ branches: v })}
            placeholder="main"
          />
          <label>Event types</label>
          <StringListEditor
            items={trigger.types}
            onChange={(v) => set({ types: v })}
            placeholder="opened"
          />
        </>
      )}

      {trigger.type === "workflow_dispatch" && (
        <div className="inputs-editor">
          <label>Manual inputs</label>
          {trigger.inputs.map((inp, i) => (
            <div className="input-row" key={i}>
              <input
                placeholder="input name"
                value={inp.name}
                onChange={(e) =>
                  set({
                    inputs: trigger.inputs.map((v, idx) =>
                      idx === i ? { ...v, name: e.target.value } : v
                    ),
                  })
                }
              />
              <input
                placeholder="description"
                value={inp.description}
                onChange={(e) =>
                  set({
                    inputs: trigger.inputs.map((v, idx) =>
                      idx === i ? { ...v, description: e.target.value } : v
                    ),
                  })
                }
              />
              <select
                value={inp.type}
                onChange={(e) =>
                  set({
                    inputs: trigger.inputs.map((v, idx) =>
                      idx === i ? { ...v, type: e.target.value } : v
                    ),
                  })
                }
              >
                <option value="boolean">boolean</option>
                <option value="string">string</option>
                <option value="choice">choice</option>
              </select>
              {inp.type === "choice" && (
                <input
                  placeholder="options, comma separated"
                  value={inp.options.join(", ")}
                  onChange={(e) =>
                    set({
                      inputs: trigger.inputs.map((v, idx) =>
                        idx === i
                          ? {
                              ...v,
                              options: e.target.value
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }
                          : v
                      ),
                    })
                  }
                />
              )}
              <button
                className="btn-danger"
                onClick={() =>
                  set({ inputs: trigger.inputs.filter((_, idx) => idx !== i) })
                }
              >
                ✕
              </button>
            </div>
          ))}
          <button
            className="btn-secondary"
            onClick={() =>
              set({
                inputs: [
                  ...trigger.inputs,
                  { name: "", description: "", type: "string", options: [], required: true },
                ],
              })
            }
          >
            + Add input
          </button>
        </div>
      )}

      {trigger.type === "schedule" && (
        <div className="inputs-editor">
          <label>Cron schedules</label>
          {trigger.crons.map((c, i) => (
            <div className="input-row" key={i}>
              <input
                placeholder="0 6 * * 1-5"
                value={c.cron}
                onChange={(e) =>
                  set({
                    crons: trigger.crons.map((v, idx) =>
                      idx === i ? { ...v, cron: e.target.value } : v
                    ),
                  })
                }
              />
              <input
                placeholder="timezone (UTC)"
                value={c.timezone}
                onChange={(e) =>
                  set({
                    crons: trigger.crons.map((v, idx) =>
                      idx === i ? { ...v, timezone: e.target.value } : v
                    ),
                  })
                }
              />
              <button
                className="btn-danger"
                onClick={() =>
                  set({ crons: trigger.crons.filter((_, idx) => idx !== i) })
                }
              >
                ✕
              </button>
            </div>
          ))}
          <button
            className="btn-secondary"
            onClick={() =>
              set({
                crons: [...trigger.crons, { cron: "", timezone: "UTC" }],
              })
            }
          >
            + Add schedule
          </button>
        </div>
      )}
    </div>
  );
}

const COMMON_ACTIONS = [
  "actions/checkout@v4",
  "actions/setup-node@v4",
  "actions/setup-python@v5",
  "actions/cache@v4",
  "actions/upload-artifact@v4",
  "actions/download-artifact@v4",
  "actions/upload-pages-artifact@v3",
  "actions/deploy-pages@v4",
  "docker/login-action@v3",
  "docker/build-push-action@v5",
];

function StepEditor({ step, onChange, onRemove }) {
  const set = (patch) => onChange({ ...step, ...patch });

  return (
    <div className="step-card">
      <div className="card-header">
        <input
          className="grow"
          placeholder="Step name (optional)"
          value={step.name}
          onChange={(e) => set({ name: e.target.value })}
        />
        <select
          value={step.mode}
          onChange={(e) =>
            set({
              mode: e.target.value,
              ...(e.target.value === "run" ? { uses: "" } : { run: "" }),
            })
          }
        >
          <option value="run">run (shell)</option>
          <option value="uses">uses (action)</option>
        </select>
        <button className="btn-danger" onClick={onRemove}>
          ✕
        </button>
      </div>

      {step.mode === "uses" ? (
        <>
          <label>Action</label>
          <input
            list="action-suggestions"
            placeholder="actions/checkout@v4"
            value={step.uses}
            onChange={(e) => set({ uses: e.target.value })}
          />
          <datalist id="action-suggestions">
            {COMMON_ACTIONS.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
          <label>with:</label>
          <KeyValueEditor
            items={Object.entries(step.with).map(([key, value]) => ({ key, value }))}
            onChange={(pairs) =>
              set({
                with: Object.fromEntries(pairs.map((p) => [p.key, p.value])),
              })
            }
            keyPlaceholder="input name"
            valuePlaceholder="value"
          />
        </>
      ) : (
        <>
          <label>Shell commands</label>
          <textarea
            rows={4}
            placeholder={"npm ci\nnpm test"}
            value={step.run}
            onChange={(e) => set({ run: e.target.value })}
          />
        </>
      )}

      <div className="step-optional">
        <input
          placeholder="if condition (e.g. github.ref == 'refs/heads/main')"
          value={step.ifCondition}
          onChange={(e) => set({ ifCondition: e.target.value })}
        />
      </div>
    </div>
  );
}

const RUNNERS = [
  "ubuntu-latest",
  "ubuntu-22.04",
  "ubuntu-20.04",
  "windows-latest",
  "macos-latest",
  "self-hosted",
];

function JobEditor({ job, allJobIds, onUpdate, onRemove }) {
  const set = (patch) => onUpdate({ ...job, ...patch });

  const toggleNeed = (id) => {
    set({
      needs: job.needs.includes(id)
        ? job.needs.filter((n) => n !== id)
        : [...job.needs, id],
    });
  };

  return (
    <div className="card job-card">
      <div className="card-header">
        <input
          className="grow"
          placeholder="job id (no spaces)"
          value={job.id}
          onChange={(e) => set({ id: e.target.value.replace(/\s+/g, "-") })}
        />
        <input
          placeholder="Display name (optional)"
          value={job.name}
          onChange={(e) => set({ name: e.target.value })}
        />
        <select value={job.runsOn} onChange={(e) => set({ runsOn: e.target.value })}>
          {RUNNERS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button className="btn-danger" onClick={onRemove}>
          Remove job
        </button>
      </div>

      <div className="job-meta">
        <div>
          <label>Runs on (advanced)</label>
          <input
            placeholder="e.g. [self-hosted, linux, x64]"
            value={job.runsOnAdvanced}
            onChange={(e) => set({ runsOnAdvanced: e.target.value })}
          />
        </div>
        <div>
          <label>Timeout (minutes)</label>
          <input
            type="number"
            min="0"
            value={job.timeoutMinutes}
            onChange={(e) => set({ timeoutMinutes: e.target.value })}
          />
        </div>
        <div>
          <label>if condition</label>
          <input
            placeholder="e.g. github.event_name == 'push'"
            value={job.ifCondition}
            onChange={(e) => set({ ifCondition: e.target.value })}
          />
        </div>
      </div>

      {allJobIds.filter((id) => id !== job.id).length > 0 && (
        <div>
          <label>Depends on (needs)</label>
          <div className="chips">
            {allJobIds
              .filter((id) => id && id !== job.id)
              .map((id) => (
                <button
                  key={id}
                  className={`chip ${job.needs.includes(id) ? "chip-on" : ""}`}
                  onClick={() => toggleNeed(id)}
                >
                  {id}
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Matrix */}
      <div className="matrix-section">
        <label>
          <input
            type="checkbox"
            checked={job.matrix.enabled}
            onChange={(e) =>
              set({
                matrix: { ...job.matrix, enabled: e.target.checked },
              })
            }
          />{" "}
          Matrix strategy
        </label>
        {job.matrix.enabled && (
          <div className="kv-editor">
            {job.matrix.dimensions.map((dim, i) => (
              <div className="kv-row" key={i}>
                <input
                  placeholder="dimension (node-version)"
                  value={dim.key}
                  onChange={(e) =>
                    set({
                      matrix: {
                        ...job.matrix,
                        dimensions: job.matrix.dimensions.map((d, idx) =>
                          idx === i ? { ...d, key: e.target.value } : d
                        ),
                      },
                    })
                  }
                />
                <input
                  placeholder="values, comma separated (18, 20, 22)"
                  value={dim.values.join(", ")}
                  onChange={(e) =>
                    set({
                      matrix: {
                        ...job.matrix,
                        dimensions: job.matrix.dimensions.map((d, idx) =>
                          idx === i
                            ? {
                                ...d,
                                values: e.target.value
                                  .split(",")
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              }
                            : d
                        ),
                      },
                    })
                  }
                />
                <button
                  className="btn-danger"
                  onClick={() =>
                    set({
                      matrix: {
                        ...job.matrix,
                        dimensions: job.matrix.dimensions.filter(
                          (_, idx) => idx !== i
                        ),
                      },
                    })
                  }
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              className="btn-secondary"
              onClick={() =>
                set({
                  matrix: {
                    ...job.matrix,
                    dimensions: [...job.matrix.dimensions, { key: "", values: [] }],
                  },
                })
              }
            >
              + Add dimension
            </button>
          </div>
        )}
      </div>

      {/* Job env */}
      <label>Job environment variables</label>
      <KeyValueEditor
        items={job.env}
        onChange={(v) => set({ env: v })}
      />

      {/* Container */}
      <label>Container image (optional)</label>
      <input
        placeholder="e.g. node:20"
        value={job.container}
        onChange={(e) => set({ container: e.target.value })}
      />

      {/* Services */}
      <label>Service containers</label>
      {job.services.map((svc, i) => (
        <div className="kv-row" key={i}>
          <input
            placeholder="service id"
            value={svc.id}
            onChange={(e) =>
              set({
                services: job.services.map((s, idx) =>
                  idx === i ? { ...s, id: e.target.value } : s
                ),
              })
            }
          />
          <input
            placeholder="image"
            value={svc.image}
            onChange={(e) =>
              set({
                services: job.services.map((s, idx) =>
                  idx === i ? { ...s, image: e.target.value } : s
                ),
              })
            }
          />
          <button
            className="btn-danger"
            onClick={() =>
              set({ services: job.services.filter((_, idx) => idx !== i) })
            }
          >
            ✕
          </button>
        </div>
      ))}
      <button
        className="btn-secondary"
        onClick={() =>
          set({
            services: [
              ...job.services,
              { id: "", image: "", ports: [] },
            ],
          })
        }
      >
        + Add service
      </button>

      {/* Steps */}
      <h4>Steps</h4>
      {job.steps.map((step, i) => (
        <StepEditor
          key={i}
          step={step}
          onChange={(updated) =>
            set({
              steps: job.steps.map((s, idx) =>
                idx === i ? updated : s
              ),
            })
          }
          onRemove={() =>
            set({ steps: job.steps.filter((_, idx) => idx !== i) })
          }
        />
      ))}
      <button
        className="btn-secondary"
        onClick={() =>
          set({
            steps: [
              ...job.steps,
              {
                id: uid("step"),
                name: "",
                mode: "run",
                run: "",
                uses: "",
                with: {},
                ifCondition: "",
              },
            ],
          })
        }
      >
        + Add step
      </button>
    </div>
  );
}

const TEMPLATES = {
  blank: () => makeBlankWorkflow(),
  node: () => ({
    ...makeBlankWorkflow(),
    name: "Node.js CI",
    triggers: [makeTrigger("push", { branches: ["main"] }), makeTrigger("pull_request", { branches: ["main"] })],
    jobs: [
      makeJob("build", {
        steps: [
          makeStep({ name: "Checkout", uses: "actions/checkout@v4", mode: "uses" }),
          makeStep({
            name: "Setup Node",
            uses: "actions/setup-node@v4",
            mode: "uses",
            with: { "node-version": "20", cache: "npm" },
          }),
          makeStep({ name: "Install", run: "npm ci" }),
          makeStep({ name: "Test", run: "npm test" }),
          makeStep({ name: "Build", run: "npm run build" }),
        ],
      }),
    ],
  }),
};

function makeTrigger(type, extra = {}) {
  return {
    type,
    branches: [],
    tags: [],
    paths: [],
    types: [],
    inputs: [],
    crons: [],
    ...extra,
  };
}

function makeStep(extra = {}) {
  return {
    id: uid("step"),
    name: "",
    mode: "run",
    run: "",
    uses: "",
    with: {},
    ifCondition: "",
    ...extra,
  };
}

function makeJob(id, extra = {}) {
  return {
    id,
    name: "",
    runsOn: "ubuntu-latest",
    runsOnAdvanced: "",
    needs: [],
    ifCondition: "",
    timeoutMinutes: "",
    matrix: { enabled: false, dimensions: [] },
    env: [],
    container: "",
    services: [],
    steps: [makeStep({ name: "Checkout", uses: "actions/checkout@v4", mode: "uses" })],
    ...extra,
  };
}

function makeBlankWorkflow() {
  return {
    name: "My Workflow",
    concurrency: "",
    permissions: [{ key: "contents", value: "read" }],
    topEnv: [],
    triggers: [makeTrigger("push", { branches: ["main"] })],
    jobs: [makeJob("build")],
  };
}

export default function GitHubWorkflowBuilder() {
  const [wf, setWf] = useState(() => TEMPLATES.node());
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState("edit");

  const yaml = useMemo(() => buildYaml(wf), [wf]);

  const set = (patch) => setWf((w) => ({ ...w, ...patch }));

  const updateJob = (i, updated) =>
    set({ jobs: wf.jobs.map((j, idx) => (idx === i ? updated : j)) });

  const copyYaml = async () => {
    await navigator.clipboard.writeText(yaml);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const downloadYaml = () => {
    const blob = new Blob([yaml], { type: "text/yaml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${wf.name.toLowerCase().replace(/\s+/g, "-") || "workflow"}.yml`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const jobIds = wf.jobs.map((j) => j.id);

  return (
    <div className="app">
      <header className="app-header">
        <h1>GitHub Workflow Builder</h1>
        <div className="tabs">
          <button
            className={tab === "edit" ? "tab active" : "tab"}
            onClick={() => setTab("edit")}
          >
            Editor
          </button>
          <button
            className={tab === "yaml" ? "tab active" : "tab"}
            onClick={() => setTab("yaml")}
          >
            YAML
          </button>
        </div>
      </header>

      {tab === "edit" ? (
        <main className="editor">
          <section className="card">
            <div className="card-header">
              <input
                className="grow"
                value={wf.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="Workflow name"
              />
              <select
                onChange={(e) => {
                  const fn = TEMPLATES[e.target.value];
                  if (fn) setWf(fn());
                }}
                defaultValue=""
              >
                <option value="" disabled>
                  Load template...
                </option>
                <option value="blank">Blank</option>
                <option value="node">Node.js CI</option>
              </select>
            </div>

            <div className="job-meta">
              <div>
                <label>Concurrency group</label>
                <input
                  placeholder="e.g. ${{ github.ref }}"
                  value={wf.concurrency}
                  onChange={(e) => set({ concurrency: e.target.value })}
                />
              </div>
            </div>

            <label>Workflow permissions</label>
            <KeyValueEditor
              items={wf.permissions}
              onChange={(v) => set({ permissions: v })}
            />
            <label>Global environment variables</label>
            <KeyValueEditor items={wf.topEnv} onChange={(v) => set({ topEnv: v })} />
          </section>

          <h3>Triggers (on:)</h3>
          {wf.triggers.map((t, i) => (
            <TriggerEditor
              key={i}
              trigger={t}
              onChange={(updated) =>
                set({ triggers: wf.triggers.map((x, idx) => (idx === i ? updated : x)) })
              }
              onRemove={() =>
                set({ triggers: wf.triggers.filter((_, idx) => idx !== i) })
              }
            />
          ))}
          <button
            className="btn-secondary"
            onClick={() => set({ triggers: [...wf.triggers, makeTrigger("push")] })}
          >
            + Add trigger
          </button>

          <h3>Jobs</h3>
          {wf.jobs.map((job, i) => (
            <JobEditor
              key={job.id}
              job={job}
              allJobIds={jobIds}
              onUpdate={(updated) => updateJob(i, updated)}
              onRemove={() => set({ jobs: wf.jobs.filter((_, idx) => idx !== i) })}
            />
          ))}
          <button
            className="btn-secondary"
            onClick={() => {
              let id = "job";
              const existing = new Set(jobIds);
              let n = 1;
              while (existing.has(id)) id = `job-${n++}`;
              set({ jobs: [...wf.jobs, makeJob(id)] });
            }}
          >
            + Add job
          </button>
        </main>
      ) : (
        <main className="yaml-view">
          <div className="yaml-toolbar">
            <button className="btn-primary" onClick={copyYaml}>
              {copied ? "Copied" : "Copy"}
            </button>
            <button className="btn-primary" onClick={downloadYaml}>
              Download .yml
            </button>
          </div>
          <pre className="yaml-output">
            <code>{yaml}</code>
          </pre>
          <p className="hint">
            Save this file to <code>.github/workflows/{yaml ? wf.name.toLowerCase().replace(/\s+/g, "-") : "workflow"}.yml</code>{" "}
            in your repository.
          </p>
        </main>
      )}
    </div>
  );
}
