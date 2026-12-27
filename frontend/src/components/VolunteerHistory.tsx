import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import { db } from "../config/firebase";
import type { RequestStatus } from "../types/assistance";

type HistoryItem = {
  id: string;
  status: RequestStatus;
  createdAt: number;
  endedAt: number | null;
  durationSeconds: number;
};

function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0s";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export default function VolunteerHistory({ uid }: { uid: string }) {
  const [sessions, setSessions] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = query(
      collection(db, "assistanceRequests"),
      where("volunteerId", "==", uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: HistoryItem[] = snapshot.docs.map((doc) => {
          const data = doc.data();
          const createdAt =
            data.createdAt instanceof Timestamp
              ? data.createdAt.toMillis()
              : 0;
          const endedAt =
            data.endedAt instanceof Timestamp
              ? data.endedAt.toMillis()
              : null;
          const durationSeconds =
            typeof data.durationSeconds === "number"
              ? data.durationSeconds
              : 0;

          return {
            id: doc.id,
            status: data.status as RequestStatus,
            createdAt,
            endedAt,
            durationSeconds,
          };
        });

        // Sort newest first in memory (avoids needing a composite Firestore index)
        items.sort((a, b) => b.createdAt - a.createdAt);

        setSessions(items);
        setError("");
        setLoading(false);
      },
      (err) => {
        console.error("History listener error:", err);
        setError("Unable to load session history.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [uid]);

  const completedSessions = sessions.filter((s) => s.status === "completed");
  const totalSeconds = completedSessions.reduce(
    (sum, s) => sum + s.durationSeconds,
    0
  );

  return (
    <section className="dashboard-card" aria-labelledby="history-heading">
      <h2 id="history-heading">Session history &amp; statistics</h2>

      {loading && <p role="status">Loading session history...</p>}

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "12px",
              margin: "12px 0 20px",
            }}
          >
            <div>
              <strong>Completed calls:</strong> {completedSessions.length}
            </div>
            <div>
              <strong>Total time helped:</strong>{" "}
              {formatDuration(totalSeconds)}
            </div>
          </div>

          {sessions.length === 0 ? (
            <div className="empty-state">
              <p>You have not completed any assistance sessions yet.</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr>
                    <th scope="col" style={{ padding: "8px", borderBottom: "1px solid #ddd" }}>
                      Date
                    </th>
                    <th scope="col" style={{ padding: "8px", borderBottom: "1px solid #ddd" }}>
                      Status
                    </th>
                    <th scope="col" style={{ padding: "8px", borderBottom: "1px solid #ddd" }}>
                      Duration
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.slice(0, 10).map((session) => (
                    <tr key={session.id}>
                      <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                        {session.createdAt
                          ? new Date(session.createdAt).toLocaleString()
                          : "—"}
                      </td>
                      <td
                        style={{
                          padding: "8px",
                          borderBottom: "1px solid #eee",
                          textTransform: "capitalize",
                        }}
                      >
                        {session.status}
                      </td>
                      <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                        {session.status === "completed"
                          ? formatDuration(session.durationSeconds)
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}