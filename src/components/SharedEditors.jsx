import React from "react";

export const KeyValueEditor = ({ items, onChange, keyPlaceholder, valuePlaceholder }) => {
  const update = (i, field, value) => {
    const next = items.map((it, idx) =>
      idx === i ? { ...it, [field]: value } : it
    );
    onChange(next);
  };
  return (
    <div className="kv-editor">
      {items.map((item, i) => (
        <div className="kv-row" key={i}>
          <input
            placeholder={keyPlaceholder || "key"}
            value={item.key || ""}
            onChange={(e) => update(i, "key", e.target.value)}
          />
          <input
            placeholder={valuePlaceholder || "value"}
            value={item.value ?? ""}
            onChange={(e) => update(i, "value", e.target.value)}
          />
          <button
            className="btn-danger"
            onClick={() => onChange(items.filter((_, idx) => idx !== i))}
          >
            ✕
          </button>
        </div>
      ))}
      <button
        className="btn-secondary"
        onClick={() =>
          onChange([...items, { key: "", value: "" }])
        }
      >
        + Add
      </button>
    </div>
  );
};


export const StringListEditor = ({ items, onChange, placeholder }) => (
  <div className="kv-editor">
    {items.map((item, i) => (
      <div className="kv-row" key={i}>
        <input
          placeholder={placeholder}
          value={item}
          onChange={(e) =>
            onChange(items.map((v, idx) => (idx === i ? e.target.value : v)))
          }
        />
        <button
          className="btn-danger"
          onClick={() => onChange(items.filter((_, idx) => idx !== i))}
        >
          ✕
        </button>
      </div>
    ))}
    <button className="btn-secondary" onClick={() => onChange([...items, ""])}>
      + Add
    </button>
  </div>
);