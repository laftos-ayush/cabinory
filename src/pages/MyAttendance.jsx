
import { useEffect, useMemo, useState } from "react";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "../firebase/config";

// ==========================================
// MY ATTENDANCE
// ==========================================

export default function MyAttendance({ uid }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [dateFilter, setDateFilter] = useState("");
  const [labFilter, setLabFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // ==========================================
  // FETCH STUDENT ATTENDANCE
  // ==========================================

  useEffect(() => {
    async function fetchAttendance() {
      if (!uid) {
        setRecords([]);
        setError("Student account information is unavailable.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const attendanceQuery = query(
          collection(db, "attendance"),
          where("studentId", "==", uid)
        );

        const snapshot = await getDocs(attendanceQuery);

        const attendanceRecords = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        // Sort newest attendance first.
        attendanceRecords.sort((a, b) => {
          return String(b.date || "").localeCompare(
            String(a.date || "")
          );
        });

        setRecords(attendanceRecords);
      } catch (err) {
        console.error("Attendance fetch error:", err);
        setError("Unable to load your attendance. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchAttendance();
  }, [uid]);

  // ==========================================
  // ATTENDANCE SUMMARY
  // ==========================================

  const total = records.length;

  const present = records.filter(
    (record) => record.status === "Present"
  ).length;

  const absent = records.filter(
    (record) => record.status === "Absent"
  ).length;

  const late = records.filter(
    (record) => record.status === "Late"
  ).length;

  // Late records are shown separately and are not
  // counted as Present in this percentage.
  const percentage =
    total > 0 ? Math.round((present / total) * 100) : 0;

  // ==========================================
  // AVAILABLE LABORATORIES
  // ==========================================

  const laboratories = useMemo(() => {
    return [
      ...new Set(
        records
          .map((record) => record.labName)
          .filter(Boolean)
      ),
    ].sort();
  }, [records]);

  // ==========================================
  // FILTER ATTENDANCE
  // ==========================================

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesDate =
        !dateFilter || record.date === dateFilter;

      const matchesLab =
        labFilter === "All" || record.labName === labFilter;

      const matchesStatus =
        statusFilter === "All" ||
        record.status === statusFilter;

      return matchesDate && matchesLab && matchesStatus;
    });
  }, [records, dateFilter, labFilter, statusFilter]);

  function clearFilters() {
    setDateFilter("");
    setLabFilter("All");
    setStatusFilter("All");
  }

  // ==========================================
  // FORMAT DATE
  // ==========================================

  function formatDate(dateString) {
    if (!dateString) return "—";

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (loading) {
    return (
      <div className="ma-container">
        <div className="ma-message">
          <div className="ma-spinner" />
          <h3>Loading your attendance...</h3>
          <p>Please wait while we retrieve your records.</p>
        </div>

        <AttendanceStyles />
      </div>
    );
  }

  // ==========================================
  // ERROR STATE
  // ==========================================

  if (error) {
    return (
      <div className="ma-container">
        <div className="ma-message ma-error">
          <div className="ma-message-icon">⚠️</div>
          <h3>Something went wrong</h3>
          <p>{error}</p>

          <button
            className="ma-button"
            type="button"
            onClick={() => window.location.reload()}
          >
            Reload Page
          </button>
        </div>

        <AttendanceStyles />
      </div>
    );
  }

  // ==========================================
  // MAIN ATTENDANCE PAGE
  // ==========================================

  return (
    <div className="ma-container">

      <AttendanceStyles />

      {/* PAGE INTRODUCTION */}

      <section className="ma-heading">
        <div>
          <span className="ma-eyebrow">
            STUDENT RECORDS
          </span>

          <h2>My Attendance</h2>

          <p>
            Track your laboratory attendance and monitor
            your attendance performance.
          </p>
        </div>

        <div className="ma-heading-icon">
          📊
        </div>
      </section>

      {/* ATTENDANCE PERCENTAGE */}

      <section className="ma-performance">

        <div className="ma-performance-info">
          <span>OVERALL PRESENT PERCENTAGE</span>

          <h2>{percentage}%</h2>

          <p>
            {present} present out of {total} total records
          </p>
        </div>

        <div className="ma-progress-area">
          <div className="ma-progress-track">
            <div
              className="ma-progress-fill"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <div className="ma-progress-labels">
            <span>0%</span>
            <span>100%</span>
          </div>
        </div>

        <div className="ma-performance-icon">
          🎓
        </div>

      </section>

      {/* SUMMARY CARDS */}

      <section className="ma-summary-grid">

        <div className="ma-summary-card ma-total">
          <div className="ma-summary-icon">📋</div>
          <span>Total Records</span>
          <h3>{total}</h3>
          <small>Attendance entries</small>
        </div>

        <div className="ma-summary-card ma-present">
          <div className="ma-summary-icon">✓</div>
          <span>Present</span>
          <h3>{present}</h3>
          <small>Present records</small>
        </div>

        <div className="ma-summary-card ma-absent">
          <div className="ma-summary-icon">✕</div>
          <span>Absent</span>
          <h3>{absent}</h3>
          <small>Absent records</small>
        </div>

        <div className="ma-summary-card ma-late">
          <div className="ma-summary-icon">◷</div>
          <span>Late</span>
          <h3>{late}</h3>
          <small>Late records</small>
        </div>

      </section>

      {/* ATTENDANCE HISTORY */}

      <section className="ma-history">

        <div className="ma-history-heading">
          <div>
            <span className="ma-eyebrow">
              ATTENDANCE ACTIVITY
            </span>

            <h3>Attendance History</h3>

            <p>
              View your recorded laboratory attendance.
            </p>
          </div>

          <div className="ma-record-count">
            {filteredRecords.length} Records
          </div>
        </div>

        {/* FILTERS */}

        <div className="ma-filters">

          <div className="ma-filter-field">
            <label htmlFor="ma-date">Date</label>

            <input
              id="ma-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>

          <div className="ma-filter-field">
            <label htmlFor="ma-lab">Laboratory</label>

            <select
              id="ma-lab"
              value={labFilter}
              onChange={(e) => setLabFilter(e.target.value)}
            >
              <option value="All">All Laboratories</option>

              {laboratories.map((lab) => (
                <option key={lab} value={lab}>
                  {lab}
                </option>
              ))}
            </select>
          </div>

          <div className="ma-filter-field">
            <label htmlFor="ma-status">Status</label>

            <select
              id="ma-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Late">Late</option>
            </select>
          </div>

          <button
            className="ma-clear-button"
            type="button"
            onClick={clearFilters}
          >
            ↻ Clear Filters
          </button>

        </div>

        {/* ATTENDANCE TABLE */}

        {filteredRecords.length > 0 ? (
          <div className="ma-table-wrapper">

            <table className="ma-table">

              <thead>
                <tr>
                  <th>Date</th>
                  <th>Laboratory</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>

                    <td className="ma-date-cell">
                      {formatDate(record.date)}
                    </td>

                    <td>
                      <div className="ma-lab-name">
                        <span>💻</span>
                        {record.labName || "Laboratory"}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`ma-status ma-status-${String(
                          record.status || ""
                        ).toLowerCase()}`}
                      >
                        <span className="ma-status-dot" />
                        {record.status || "Unknown"}
                      </span>
                    </td>

                    <td className="ma-remarks">
                      {record.remarks || "—"}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        ) : (
          <div className="ma-empty">
            <div>📭</div>

            <h3>
              {records.length === 0
                ? "No attendance records yet"
                : "No matching records found"}
            </h3>

            <p>
              {records.length === 0
                ? "Your attendance records will appear here once your administrator marks your attendance."
                : "Try changing your filters to see other attendance records."}
            </p>

            {records.length > 0 && (
              <button
                className="ma-button"
                type="button"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            )}
          </div>
        )}

      </section>

      {/* INFORMATION NOTE */}

      <div className="ma-note">
        <span>ℹ️</span>

        <p>
          Your attendance information is retrieved from
          CABINORY records. If you notice an incorrect entry,
          please contact your laboratory administrator.
        </p>
      </div>

    </div>
  );
}

// ==========================================
// ATTENDANCE STYLES
// ==========================================

function AttendanceStyles() {
  return (
    <style>{`

      .ma-container,
      .ma-container * {
        box-sizing: border-box;
      }

      .ma-container {
        width: 100%;
        min-width: 0;
        color: #172b4d;
        font-family: Inter, "Segoe UI", Arial, sans-serif;
        animation: ma-enter 0.35s ease both;
      }

      .ma-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 15px;
        margin-bottom: 23px;
      }

      .ma-eyebrow {
        display: block;
        margin-bottom: 7px;
        color: #3478f6;
        font-size: 9px;
        font-weight: 850;
        letter-spacing: 1.6px;
      }

      .ma-heading h2 {
        margin: 0;
        font-size: 23px;
        font-weight: 800;
      }

      .ma-heading p {
        margin: 7px 0 0;
        color: #8291a8;
        font-size: 12px;
        line-height: 1.6;
      }

      .ma-heading-icon {
        width: 54px;
        height: 54px;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        border: 1px solid #dceaff;
        border-radius: 15px;
        background: #eff6ff;
        font-size: 25px;
      }

      .ma-performance {
        position: relative;
        display: grid;
        grid-template-columns: minmax(160px, 0.8fr) minmax(150px, 1.2fr);
        align-items: center;
        gap: 25px;
        overflow: hidden;
        padding: 23px 25px;
        margin-bottom: 19px;
        border: 1px solid #d7e8ff;
        border-radius: 15px;
        background: linear-gradient(110deg, #ffffff, #eff7ff);
      }

      .ma-performance-info span {
        color: #718198;
        font-size: 9px;
        font-weight: 850;
        letter-spacing: 1px;
      }

      .ma-performance-info h2 {
        margin: 7px 0 4px;
        color: #3478f6;
        font-size: 36px;
        font-weight: 850;
      }

      .ma-performance-info p {
        margin: 0;
        color: #8291a8;
        font-size: 11px;
      }

      .ma-progress-area {
        min-width: 0;
      }

      .ma-progress-track {
        height: 12px;
        overflow: hidden;
        border-radius: 20px;
        background: #dfeafa;
      }

      .ma-progress-fill {
        height: 100%;
        border-radius: inherit;
        background: linear-gradient(90deg, #3478f6, #06b6d4);
        transition: width 0.5s ease;
      }

      .ma-progress-labels {
        display: flex;
        justify-content: space-between;
        margin-top: 9px;
        color: #93a1b5;
        font-size: 10px;
      }

      .ma-performance-icon {
        position: absolute;
        top: -18px;
        right: 12px;
        opacity: 0.08;
        font-size: 100px;
        pointer-events: none;
      }

      .ma-summary-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 24px;
      }

      .ma-summary-card {
        min-width: 0;
        padding: 17px;
        border: 1px solid #e6edf7;
        border-radius: 13px;
        background: white;
        box-shadow: 0 5px 18px rgba(31, 65, 114, 0.04);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }

      .ma-summary-card:hover {
        transform: translateY(-3px);
        box-shadow: 0 9px 22px rgba(31, 65, 114, 0.08);
      }

      .ma-summary-icon {
        width: 37px;
        height: 37px;
        display: grid;
        place-items: center;
        margin-bottom: 13px;
        border-radius: 10px;
        background: #eff6ff;
        color: #3478f6;
        font-size: 19px;
        font-weight: 800;
      }

      .ma-summary-card > span {
        display: block;
        color: #718198;
        font-size: 11px;
        font-weight: 650;
      }

      .ma-summary-card h3 {
        margin: 6px 0 3px;
        color: #172b4d;
        font-size: 25px;
        font-weight: 800;
      }

      .ma-summary-card small {
        color: #9aa8bb;
        font-size: 10px;
      }

      .ma-present .ma-summary-icon {
        background: #eafaf2;
        color: #16a36c;
      }

      .ma-absent .ma-summary-icon {
        background: #fff0f1;
        color: #e05269;
      }

      .ma-late .ma-summary-icon {
        background: #fff7e9;
        color: #d99022;
      }

      .ma-history {
        min-width: 0;
        padding: 22px;
        border: 1px solid #e6edf7;
        border-radius: 15px;
        background: white;
        box-shadow: 0 5px 20px rgba(31, 65, 114, 0.04);
      }

      .ma-history-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 20px;
      }

      .ma-history-heading h3 {
        margin: 0;
        color: #172b4d;
        font-size: 17px;
      }

      .ma-history-heading p {
        margin: 6px 0 0;
        color: #8291a8;
        font-size: 11px;
      }

      .ma-record-count {
        flex-shrink: 0;
        padding: 8px 11px;
        border: 1px solid #dceaff;
        border-radius: 30px;
        background: #f0f6ff;
        color: #3478f6;
        font-size: 10px;
        font-weight: 750;
      }

      .ma-filters {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
        align-items: end;
        gap: 11px;
        padding: 14px;
        margin-bottom: 18px;
        border: 1px solid #edf1f7;
        border-radius: 11px;
        background: #f8faff;
      }

      .ma-filter-field {
        min-width: 0;
      }

      .ma-filter-field label {
        display: block;
        margin-bottom: 7px;
        color: #718198;
        font-size: 10px;
        font-weight: 700;
      }

      .ma-filter-field input,
      .ma-filter-field select {
        width: 100%;
        min-width: 0;
        height: 39px;
        padding: 0 10px;
        border: 1px solid #dfe7f1;
        border-radius: 8px;
        outline: none;
        background: white;
        color: #334763;
        font-family: inherit;
        font-size: 11px;
      }

      .ma-filter-field input:focus,
      .ma-filter-field select:focus {
        border-color: #3478f6;
        box-shadow: 0 0 0 3px rgba(52, 120, 246, 0.09);
      }

      .ma-clear-button,
      .ma-button {
        min-height: 39px;
        padding: 9px 12px;
        border: 1px solid #dceaff;
        border-radius: 8px;
        background: #eff6ff;
        color: #3478f6;
        font-family: inherit;
        font-size: 10px;
        font-weight: 750;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .ma-clear-button:hover,
      .ma-button:hover {
        border-color: #3478f6;
        background: #3478f6;
        color: white;
      }

      .ma-table-wrapper {
        width: 100%;
        overflow-x: auto;
        border: 1px solid #edf1f7;
        border-radius: 10px;
      }

      .ma-table {
        width: 100%;
        min-width: 620px;
        border-collapse: collapse;
        text-align: left;
      }

      .ma-table th {
        padding: 14px 15px;
        border-bottom: 1px solid #e9eef6;
        background: #f8faff;
        color: #8291a8;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.5px;
      }

      .ma-table td {
        padding: 15px;
        border-bottom: 1px solid #edf1f7;
        color: #53647d;
        font-size: 11px;
        vertical-align: middle;
      }

      .ma-table tbody tr:last-child td {
        border-bottom: none;
      }

      .ma-table tbody tr:hover {
        background: #fbfdff;
      }

      .ma-date-cell {
        white-space: nowrap;
        font-weight: 650;
      }

      .ma-lab-name {
        display: flex;
        align-items: center;
        gap: 9px;
        color: #334763;
        font-weight: 650;
      }

      .ma-status {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 7px 10px;
        border-radius: 30px;
        font-size: 10px;
        font-weight: 750;
        white-space: nowrap;
      }

      .ma-status-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
      }

      .ma-status-present {
        background: #eafaf2;
        color: #159768;
      }

      .ma-status-absent {
        background: #fff0f1;
        color: #dc5268;
      }

      .ma-status-late {
        background: #fff7e9;
        color: #c8871b;
      }

      .ma-remarks {
        max-width: 220px;
        overflow-wrap: anywhere;
        line-height: 1.6;
      }

      .ma-empty,
      .ma-message {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 45px 20px;
        text-align: center;
      }

      .ma-empty > div,
      .ma-message-icon {
        margin-bottom: 13px;
        font-size: 36px;
      }

      .ma-empty h3,
      .ma-message h3 {
        margin: 0 0 8px;
        color: #334763;
        font-size: 15px;
      }

      .ma-empty p,
      .ma-message p {
        max-width: 390px;
        margin: 0 0 15px;
        color: #8291a8;
        font-size: 11px;
        line-height: 1.7;
      }

      .ma-note {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 14px;
        margin-top: 17px;
        border: 1px solid #dceaff;
        border-radius: 10px;
        background: #f2f8ff;
      }

      .ma-note > span {
        flex-shrink: 0;
      }

      .ma-note p {
        margin: 0;
        color: #647791;
        font-size: 10px;
        line-height: 1.7;
      }

      .ma-spinner {
        width: 35px;
        height: 35px;
        margin-bottom: 15px;
        border: 3px solid #dceaff;
        border-top-color: #3478f6;
        border-radius: 50%;
        animation: ma-spin 0.8s linear infinite;
      }

      .ma-error {
        min-height: 250px;
      }

      @keyframes ma-spin {
        to { transform: rotate(360deg); }
      }

      @keyframes ma-enter {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @media (max-width: 900px) {
        .ma-summary-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .ma-filters {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 520px) {
        .ma-heading h2 {
          font-size: 20px;
        }

        .ma-heading-icon {
          width: 44px;
          height: 44px;
          font-size: 21px;
        }

        .ma-performance {
          grid-template-columns: 1fr;
          gap: 17px;
          padding: 19px;
        }

        .ma-performance-info h2 {
          font-size: 31px;
        }

        .ma-summary-grid {
          gap: 9px;
        }

        .ma-summary-card {
          padding: 13px;
        }

        .ma-summary-card h3 {
          font-size: 22px;
        }

        .ma-history {
          padding: 14px;
        }

        .ma-history-heading {
          align-items: flex-start;
        }

        .ma-history-heading h3 {
          font-size: 15px;
        }

        .ma-record-count {
          font-size: 9px;
        }

        .ma-filters {
          grid-template-columns: 1fr;
        }

        .ma-clear-button {
          width: 100%;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .ma-container *,
        .ma-container *::before,
        .ma-container *::after {
          animation-duration: 0.01ms !important;
          transition-duration: 0.01ms !important;
        }
      }

    `}</style>
  );
}
