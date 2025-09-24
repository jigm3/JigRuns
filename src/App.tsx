import { useEffect, useState } from "react";

type Run = {
  id: string;
  date: string;       // yyyy-mm-dd
  distance: number;   // miles
  duration: number;   // minutes (e.g., 45.5 for 45:30)
  notes?: string;
};

const STORAGE_KEY = "runlog.v1";

function mmssToMinutes(s: string): number {
  const parts = s.split(":");
  if (parts.length === 1) return Number(parts[0] || 0);
  const m = Number(parts[0] || 0);
  const sec = Number(parts[1] || 0);
  return m + sec / 60;
}

function pace(distance: number, durationMin: number): string {
  if (!distance || !durationMin) return "-";
  const p = durationMin / distance; // min per mile
  const m = Math.floor(p);
  const s = Math.round((p - m) * 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function App() {
  // list of runs
  const [runs, setRuns] = useState<Run[]>([]);

  // form fields
  const [date, setDate] = useState("");
  const [distance, setDistance] = useState("");
  const [duration, setDuration] = useState(""); // "mm" or "mm:ss"
  const [notes, setNotes] = useState("");

  // load saved data once
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setRuns(JSON.parse(saved));
  }, []);

  // save whenever runs change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(runs));
  }, [runs]);

  function addRun() {
    if (!date || !distance || !duration) return;
    const dist = Number(distance);
    const durMin = mmssToMinutes(duration);
    if (dist <= 0 || durMin <= 0) return;

    const run: Run = {
      id: crypto.randomUUID(),
      date,
      distance: dist,
      duration: durMin,
      notes: notes.trim() || undefined,
    };
    setRuns(prev => [run, ...prev].sort((a, b) => b.date.localeCompare(a.date)));

    // reset form
    setDistance(""); setDuration(""); setNotes("");
  }

  function removeRun(id: string) {
    setRuns(prev => prev.filter(r => r.id !== id));
  }

  // simple weekly total (Mon–Sun) for current week
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - ((today.getDay() + 6) % 7)); // Monday
  const end = new Date(start);
  end.setDate(start.getDate() + 6); // Sunday

  const weekly = runs.filter(r => {
    const d = new Date(r.date + "T00:00:00");
    return d >= start && d <= end;
  });

  const weeklyMiles = weekly.reduce((s, r) => s + r.distance, 0);
  const weeklyMins  = weekly.reduce((s, r) => s + r.duration, 0);

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 24, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1>JigRuns</h1>
      <p style={{ color: "#555" }}>Add runs, see weekly totals. Data is saved in your browser (no login).</p>

      {/* form */}
      <div style={{ border: "1px solid #ddd", borderRadius: 10, padding: 16, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Add a run</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <label>
            Date<br />
            <input type="date" value={date} onChange={e => setDate(e.target.value)} />
          </label>
          <label>
            Distance (mi)<br />
            <input type="number" step="0.01" value={distance} onChange={e => setDistance(e.target.value)} placeholder="e.g., 3.10" />
          </label>
          <label>
            Duration (mm or mm:ss)<br />
            <input type="text" value={duration} onChange={e => setDuration(e.target.value)} placeholder="e.g., 25:30" />
          </label>
          <label>
            Notes (optional)<br />
            <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="tempo / easy / hills…" />
          </label>
        </div>
        <button style={{ marginTop: 12 }} onClick={addRun}>Add run</button>
      </div>

      {/* weekly stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
        <Stat title="This week miles" value={weeklyMiles.toFixed(2)} />
        <Stat title="This week time" value={`${Math.floor(weeklyMins)}m`} />
        <Stat title="Avg pace (week)" value={weeklyMiles ? `${pace(weeklyMiles, weeklyMins)} / mi` : "-"} />
      </div>

      {/* list */}
      <h3>All runs</h3>
      {runs.length === 0 ? (
        <p style={{ color: "#666" }}>No runs yet. Add your first above.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #ddd" }}>
              <th style={{ padding: 8 }}>Date</th>
              <th style={{ padding: 8 }}>Distance</th>
              <th style={{ padding: 8 }}>Duration</th>
              <th style={{ padding: 8 }}>Pace</th>
              <th style={{ padding: 8 }}>Notes</th>
              <th style={{ padding: 8 }} />
            </tr>
          </thead>
          <tbody>
            {runs.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid #f2f2f2" }}>
                <td style={{ padding: 8 }}>{r.date}</td>
                <td style={{ padding: 8 }}>{r.distance.toFixed(2)} mi</td>
                <td style={{ padding: 8 }}>{formatMinutes(r.duration)}</td>
                <td style={{ padding: 8 }}>{pace(r.distance, r.duration)} / mi</td>
                <td style={{ padding: 8 }}>{r.notes ?? ""}</td>
                <td style={{ padding: 8 }}><button onClick={() => removeRun(r.id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function formatMinutes(mins: number): string {
  const m = Math.floor(mins);
  const s = Math.round((mins - m) * 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function Stat({ title, value }: { title: string; value: string }) {
  return (
    <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
      <div style={{ color: "#666", fontSize: 12 }}>{title}</div>
      <div style={{ fontSize: 18, fontWeight: 600 }}>{value}</div>
    </div>
  );
}
