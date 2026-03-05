"use client";

import { useMemo, useState } from "react";

type Props = {
  headers: string[];
  rows: Record<string, string>[];
};

export function DataTable({ headers, rows }: Props) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((r) =>
      headers.some((h) => (r[h] ?? "").toLowerCase().includes(query))
    );
  }, [q, rows, headers]);

  return (
    <div className="card dtCard">
      <h2>Roster Table</h2>
      <input
        className="input"
        placeholder="Search anything…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div style={{ height: 10 }} />
      <div className="tableWrap dtTableWrap">
        <table>
          <thead>
            <tr>
              {headers.map((h) => <th key={h}>{h || "(blank)"}</th>)}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r, idx) => (
              <tr key={idx}>
                {headers.map((h) => <td key={h}>{r[h]}</td>)}
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={Math.max(headers.length, 1)} className="small">
                  No rows match the current search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="small" style={{ marginTop: 10 }}>
        Showing {filtered.length} / {rows.length} rows.
      </div>
    </div>
  );
}
