import { StatusBanner } from "@/components/StatusBanner";
import { DataTable } from "@/components/DataTable";
import { ThisWeekCard } from "@/components/ThisWeekCard";
import { CopyToolkit } from "@/components/CopyToolkit";
import { TodoList } from "@/components/TodoList";
import { fetchSheetCsv, parseCsvToTable, pickUpcomingRow } from "@/lib/sheets";

// Avoid build-time pre-rendering that could fail if env is not present during `next build`.
export const dynamic = "force-dynamic";

type Payload = {
  headers: string[];
  rows: Record<string, string>[];
  fetchedAtIso: string;
  source: { sheetId: string; gid: string; url: string };
  notes?: string[];
};

function env(name: string, fallback?: string) {
  const v = process.env[name] ?? fallback;
  if (v == null || v === "") throw new Error(`Missing env: ${name}`);
  return v;
}

async function getRoster(): Promise<Payload> {
  const sheetId = env("SHEET_ID");
  const gid = env("SHEET_GID");
  const revalidateSeconds = Number(process.env.SHEET_REVALIDATE_SECONDS ?? "60") || 60;

  const { csvText, url, notes: fetchNotes } = await fetchSheetCsv({ sheetId, gid, revalidateSeconds });
  const { headers, rows, notes: parseNotes } = parseCsvToTable(csvText);

  return {
    headers,
    rows,
    fetchedAtIso: new Date().toISOString(),
    source: { sheetId, gid, url },
    notes: [...fetchNotes, ...parseNotes],
  };
}

export default async function Page() {
  const data = await getRoster();
  const sheetLink = `https://docs.google.com/spreadsheets/d/${data.source.sheetId}/edit?gid=${data.source.gid}#gid=${data.source.gid}`;
  const preferredDateColumn = process.env.DATE_COLUMN ?? "";

  // Build copy-friendly blocks based on the auto-picked meeting row.
  const upcoming = pickUpcomingRow({ headers: data.headers, rows: data.rows, preferredDateColumn });
  const dateCol = upcoming.dateColumnUsed;
  const meetingLabel = (dateCol && upcoming.row) ? (upcoming.row[dateCol] ?? "").trim() : "";
  const meetingRows = (dateCol && meetingLabel)
    ? data.rows.filter(r => (r[dateCol] ?? "").trim() === meetingLabel)
    : (upcoming.row ? [upcoming.row] : []);

  function guessCol(pattern: RegExp) {
    return data.headers.find(h => pattern.test(h)) ?? "";
  }
  const nameCol = guessCol(/^(name|presenter|speaker)$/i) || guessCol(/name/i);
  const titleCol = guessCol(/title/i);
  const venueCol = guessCol(/venue|conf|conference/i);
  const fromCol = guessCol(/from|affiliation|institution|university|org/i);

  const meetingRowsSummary = meetingRows.length === 0
    ? "(No meeting rows detected.)"
    : meetingRows.map((r, i) => {
        const name = (nameCol && r[nameCol]) ? r[nameCol].trim() : "";
        const title = (titleCol && r[titleCol]) ? r[titleCol].trim() : "";
        const venue = (venueCol && r[venueCol]) ? r[venueCol].trim() : "";
        const from = (fromCol && r[fromCol]) ? r[fromCol].trim() : "";
        const parts = [
          name ? `Name: ${name}` : "Name: (missing)",
          title ? `Title: ${title}` : "Title: (missing)",
          venue ? `Venue: ${venue}` : "Venue: (missing)",
          from ? `From: ${from}` : "From: (missing)",
        ];
        return `P${i + 1}\n${parts.map(p => `  ${p}`).join("\n")}`;
      }).join("\n\n");

  const reviewersMessage = [
    `【Group Meeting】Presenters (${meetingLabel || "TBD"})`,
    "",
    meetingRowsSummary,
    "",
    "请老师们认领点评：回复例如 ‘P1 main’, ‘P1 sub’（或 ‘P2 main’ 等）。",
  ].join("\n");

  const reminderMessage = [
    `【Reminder】(${meetingLabel || "TBD"}) presenters 的点评认领还没齐，麻烦老师们回复认领：`,
    "例如：P1 main / P1 sub / P2 main / P2 sub / P3 main / P3 sub",
  ].join("\n");

  const rawTsv = meetingRows.length === 0
    ? ""
    : [
        data.headers.join("\t"),
        ...meetingRows.map(r => data.headers.map(h => (r[h] ?? "").replace(/\s+/g, " ").trim()).join("\t"))
      ].join("\n");

  return (
    <main className="container viewport">
      <div className="pageHeader">
        <h1 className="h1">组会管理面板（Read-only）</h1>
        <p className="sub">
          数据源：Google Sheet（只读拉取，绝不会写回）。当前实现使用 Google 的 CSV export endpoint 在服务端读取并渲染。
        </p>
      </div>

      <div className="pageBody">
      <div className="row">
        <section className="colScroll" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="card">
            <h2>Status</h2>
            <StatusBanner notes={data.notes} />
            <hr />
            <div className="kv">
              <div className="k">Fetched at</div>
              <div className="v"><span className="code">{data.fetchedAtIso}</span></div>

              <div className="k">Sheet</div>
              <div className="v"><a href={sheetLink} target="_blank" rel="noreferrer">{sheetLink}</a></div>

              <div className="k">CSV endpoint</div>
              <div className="v"><a href={data.source.url} target="_blank" rel="noreferrer">{data.source.url}</a></div>

              <div className="k">Rows</div>
              <div className="v">{data.rows.length}</div>

              <div className="k">Hint</div>
              <div className="v" style={{ color: "var(--muted)" }}>
                想让 “Current/Upcoming Meeting” 更准，在 <span className="code">.env.local</span> 设置 <span className="code">DATE_COLUMN</span> 为你 sheet 里的日期列名（例如 date/week）。
              </div>
            </div>
          </div>

          <ThisWeekCard headers={data.headers} rows={data.rows} preferredDateColumn={preferredDateColumn} />

          <CopyToolkit
            sheetLink={sheetLink}
            csvUrl={data.source.url}
            meetingLabel={meetingLabel || (dateCol ? `col:${dateCol}` : "")}
            meetingRowsSummary={meetingRowsSummary}
            reviewersMessage={reviewersMessage}
            reminderMessage={reminderMessage}
            rawTsv={rawTsv}
          />

          <TodoList />

          <div className="card">
            <h2>Suggested Next Steps (Optional)</h2>
            <div className="small">
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                <li>把 roster、请假表单 responses、评委认领结果（可手动回填）放到同一个 spreadsheet 的不同 tab，然后扩展展示/联动。</li>
                <li>如果你担心 “export csv” 受权限影响，用 Sheets API + Service Account（README 有升级路线；依旧可只读）。</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="colRight">
          <DataTable headers={data.headers} rows={data.rows} />
        </section>
      </div>
      </div>
    </main>
  );
}
