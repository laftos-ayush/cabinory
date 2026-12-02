
import { useEffect, useState } from "react";

import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/config";

export default function Attendance() {
  const [students, setStudents] = useState([]);
  const [laboratories, setLaboratories] = useState([]);
  const [records, setRecords] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const today = new Date();

  const localDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const emptyForm = {
    studentId: "",
    labId: "",
    date: localDate,
    status: "Present",
    remarks: "",
  };

  const [form, setForm] = useState(emptyForm);

  const optionStyle = {
    color: "#1e293b",
    backgroundColor: "#ffffff",
  };

  // LOAD DATA
  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [
        studentSnapshot,
        labSnapshot,
        attendanceSnapshot,
      ] = await Promise.all([
        getDocs(collection(db, "users")),
        getDocs(collection(db, "labs")),
        getDocs(collection(db, "attendance")),
      ]);

      const studentList = studentSnapshot.docs
        .map((item) => ({
          id: item.id,
          ...item.data(),
        }))
        .filter(
          (student) =>
            student.role === "student" &&
            student.status !== "Inactive"
        );

      const labList = labSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      const attendanceList = attendanceSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      setStudents(studentList);
      setLaboratories(labList);
      setRecords(attendanceList);
    } catch (err) {
      console.error("Attendance loading error:", err);

      setError(
        "Unable to load attendance data. Please check your permissions."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // HANDLE FORM INPUTS
  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // OPEN ADD FORM
  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // OPEN EDIT FORM
  function handleEdit(record) {
    setEditingId(record.id);

    setForm({
      studentId: record.studentId || "",
      labId: record.labId || "",
      date: record.date || localDate,
      status: record.status || "Present",
      remarks: record.remarks || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // SAVE ATTENDANCE
  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.studentId || !form.labId || !form.date) {
      setError(
        "Please select a student, laboratory and date."
      );
      return;
    }

    const selectedStudent = students.find(
      (student) => student.id === form.studentId
    );

    const selectedLab = laboratories.find(
      (lab) => lab.id === form.labId
    );

    if (!selectedStudent || !selectedLab) {
      setError(
        "Selected student or laboratory could not be found."
      );
      return;
    }

    const duplicate = records.some(
      (record) =>
        record.studentId === form.studentId &&
        record.labId === form.labId &&
        record.date === form.date &&
        record.id !== editingId
    );

    if (duplicate) {
      setError(
        "Attendance for this student, laboratory and date already exists."
      );
      return;
    }

    const attendanceData = {
      studentId: selectedStudent.id,
      studentName: selectedStudent.name || "",
      rollNumber: selectedStudent.rollNumber || "",
      department: selectedStudent.department || "",

      labId: selectedLab.id,
      labName:
        selectedLab.labName ||
        selectedLab.name ||
        "Laboratory",

      date: form.date,
      status: form.status,
      remarks: form.remarks.trim(),

      updatedAt: serverTimestamp(),
    };

    try {
      setSaving(true);

      if (editingId) {
        await updateDoc(
          doc(db, "attendance", editingId),
          attendanceData
        );

        setSuccess("Attendance updated successfully.");
      } else {
        await addDoc(collection(db, "attendance"), {
          ...attendanceData,
          createdAt: serverTimestamp(),
        });

        setSuccess("Attendance added successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadData();
    } catch (err) {
      console.error("Attendance saving error:", err);

      setError(
        "Unable to save attendance. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  // DELETE ATTENDANCE
  async function handleDelete(recordId) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this attendance record?"
    );

    if (!confirmDelete) return;

    try {
      setError("");
      setSuccess("");

      await deleteDoc(doc(db, "attendance", recordId));

      setSuccess(
        "Attendance record deleted successfully."
      );

      await loadData();
    } catch (err) {
      console.error("Attendance deletion error:", err);

      setError(
        "Unable to delete attendance record."
      );
    }
  }

  // FILTER ATTENDANCE
  const filteredRecords = records
    .filter((record) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        (record.studentName || "")
          .toLowerCase()
          .includes(searchText) ||
        (record.rollNumber || "")
          .toLowerCase()
          .includes(searchText) ||
        (record.labName || "")
          .toLowerCase()
          .includes(searchText);

      const matchesStatus =
        statusFilter === "All" ||
        record.status === statusFilter;

      const matchesDate =
        !dateFilter || record.date === dateFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesDate
      );
    })
    .sort((a, b) =>
      (b.date || "").localeCompare(a.date || "")
    );

  // RESET FILTERS
  function resetFilters() {
    setSearch("");
    setStatusFilter("All");
    setDateFilter("");
  }

  // CSV EXPORT
  function exportCSV() {
    if (filteredRecords.length === 0) {
      setError("There are no attendance records to export.");
      return;
    }

    const headers = [
      "Student Name",
      "Roll Number",
      "Department",
      "Laboratory",
      "Date",
      "Status",
      "Remarks",
    ];

    const escapeCSV = (value) => {
      let text = String(value ?? "");

      // Prevent spreadsheet formula execution for text fields.
      if (/^[\s]*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = filteredRecords.map((record) => [
      record.studentName,
      record.rollNumber,
      record.department,
      record.labName,
      record.date,
      record.status,
      record.remarks,
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) =>
        row.map(escapeCSV).join(",")
      ),
    ].join("\r\n");

    // BOM helps Excel recognize UTF-8 correctly.
    const blob = new Blob(
      ["\uFEFF", csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const filename = dateFilter
      ? `CABINORY_Attendance_${dateFilter}.csv`
      : `CABINORY_Attendance_${localDate}.csv`;

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    setError("");
    setSuccess(
      `${filteredRecords.length} attendance record(s) exported successfully.`
    );
  }

  // SUMMARY
  const totalRecords = records.length;

  const presentCount = records.filter(
    (record) => record.status === "Present"
  ).length;

  const absentCount = records.filter(
    (record) => record.status === "Absent"
  ).length;

  const lateCount = records.filter(
    (record) => record.status === "Late"
  ).length;

  // STYLES
  const styles = {
    page: {
      width: "100%",
    },

    toolbar: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "12px",
      flexWrap: "wrap",
      marginBottom: "22px",
    },

    primaryButton: {
      background: "#2563eb",
      color: "#ffffff",
      border: "none",
      padding: "11px 18px",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "bold",
    },

    secondaryButton: {
      background: "#e2e8f0",
      color: "#334155",
      border: "none",
      padding: "10px 15px",
      borderRadius: "8px",
      cursor: "pointer",
    },

    exportButton: {
      background: "#15803d",
      color: "#ffffff",
      border: "none",
      padding: "10px 15px",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "bold",
    },

    statsGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
      gap: "15px",
      marginBottom: "25px",
    },

    statCard: {
      background: "#ffffff",
      padding: "20px",
      borderRadius: "12px",
      boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
    },

    statNumber: {
      fontSize: "27px",
      fontWeight: "bold",
      margin: "8px 0 0",
    },

    muted: {
      color: "#64748b",
      fontSize: "13px",
    },

    card: {
      background: "#ffffff",
      padding: "22px",
      borderRadius: "12px",
      boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
      marginBottom: "20px",
    },

    input: {
      width: "100%",
      padding: "11px",
      border: "1px solid #cbd5e1",
      borderRadius: "7px",
      boxSizing: "border-box",
      fontSize: "14px",
      background: "#ffffff",
      color: "#1e293b",
    },

    label: {
      display: "block",
      fontSize: "13px",
      fontWeight: "bold",
      marginBottom: "7px",
      color: "#334155",
    },

    formGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
      gap: "16px",
    },

    tableWrapper: {
      width: "100%",
      overflowX: "auto",
    },

    table: {
      width: "100%",
      borderCollapse: "collapse",
      minWidth: "750px",
    },

    th: {
      textAlign: "left",
      padding: "13px",
      background: "#f8fafc",
      color: "#475569",
      fontSize: "12px",
      borderBottom: "1px solid #e2e8f0",
    },

    td: {
      padding: "13px",
      borderBottom: "1px solid #e2e8f0",
      fontSize: "13px",
      color: "#334155",
    },

    error: {
      background: "#fee2e2",
      color: "#b91c1c",
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "15px",
      fontSize: "13px",
    },

    success: {
      background: "#dcfce7",
      color: "#166534",
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "15px",
      fontSize: "13px",
    },

    actionButton: {
      border: "none",
      padding: "7px 10px",
      borderRadius: "6px",
      cursor: "pointer",
      marginRight: "6px",
      fontSize: "12px",
    },
  };

  // STATUS BADGE
  function getStatusStyle(status) {
    const colors = {
      Present: {
        background: "#dcfce7",
        color: "#166534",
      },

      Absent: {
        background: "#fee2e2",
        color: "#b91c1c",
      },

      Late: {
        background: "#fef3c7",
        color: "#92400e",
      },
    };

    return {
      ...(colors[status] || {
        background: "#e2e8f0",
        color: "#334155",
      }),
      display: "inline-block",
      padding: "5px 10px",
      borderRadius: "20px",
      fontSize: "11px",
      fontWeight: "bold",
    };
  }

  return (
    <div style={styles.page}>
      {/* PAGE HEADER */}
      <div style={styles.toolbar}>
        <div>
          <h2 style={{ margin: "0 0 6px" }}>
            📋 Attendance Management
          </h2>

          <p style={styles.muted}>
            Record and manage student laboratory attendance.
          </p>
        </div>

        <button
          style={styles.primaryButton}
          onClick={openAddForm}
        >
          + Add Attendance
        </button>
      </div>

      {error && (
        <div style={styles.error}>
          {error}
        </div>
      )}

      {success && (
        <div style={styles.success}>
          {success}
        </div>
      )}

      {/* ATTENDANCE SUMMARY */}
      <section style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.muted}>Total Records</div>
          <p style={styles.statNumber}>{totalRecords}</p>
        </div>

        <div style={styles.statCard}>
          <div style={styles.muted}>Present</div>
          <p style={{ ...styles.statNumber, color: "#16a34a" }}>
            {presentCount}
          </p>
        </div>

        <div style={styles.statCard}>
          <div style={styles.muted}>Absent</div>
          <p style={{ ...styles.statNumber, color: "#dc2626" }}>
            {absentCount}
          </p>
        </div>

        <div style={styles.statCard}>
          <div style={styles.muted}>Late</div>
          <p style={{ ...styles.statNumber, color: "#d97706" }}>
            {lateCount}
          </p>
        </div>
      </section>

      {/* ADD / EDIT FORM */}
      {showForm && (
        <section style={styles.card}>
          <h3 style={{ marginTop: 0 }}>
            {editingId ? "Edit Attendance" : "Add Attendance"}
          </h3>

          <form onSubmit={handleSubmit}>
            <div style={styles.formGrid}>
              <div>
                <label style={styles.label}>Select Student *</label>

                <select
                  style={styles.input}
                  name="studentId"
                  value={form.studentId}
                  onChange={handleChange}
                  required
                >
                  <option value="" style={optionStyle}>
                    Choose Student
                  </option>

                  {students.map((student) => (
                    <option
                      key={student.id}
                      value={student.id}
                      style={optionStyle}
                    >
                      {student.name || "Unnamed Student"}
                      {student.rollNumber
                        ? ` (${student.rollNumber})`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={styles.label}>Select Laboratory *</label>

                <select
                  style={styles.input}
                  name="labId"
                  value={form.labId}
                  onChange={handleChange}
                  required
                >
                  <option value="" style={optionStyle}>
                    Choose Laboratory
                  </option>

                  {laboratories.map((lab) => (
                    <option
                      key={lab.id}
                      value={lab.id}
                      style={optionStyle}
                    >
                      {lab.labName || lab.name || "Laboratory"}
                      {lab.labNumber ? ` (${lab.labNumber})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={styles.label}>Attendance Date *</label>

                <input
                  style={styles.input}
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label style={styles.label}>Attendance Status *</label>

                <select
                  style={styles.input}
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  required
                >
                  <option value="Present" style={optionStyle}>Present</option>
                  <option value="Absent" style={optionStyle}>Absent</option>
                  <option value="Late" style={optionStyle}>Late</option>
                </select>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={styles.label}>Remarks</label>

                <textarea
                  style={{
                    ...styles.input,
                    minHeight: "85px",
                    resize: "vertical",
                  }}
                  name="remarks"
                  value={form.remarks}
                  onChange={handleChange}
                  placeholder="Enter optional remarks..."
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: "10px",
                marginTop: "20px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="submit"
                style={{
                  ...styles.primaryButton,
                  opacity: saving ? 0.7 : 1,
                  cursor: saving ? "not-allowed" : "pointer",
                }}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Attendance"
                  : "Save Attendance"}
              </button>

              <button
                type="button"
                style={styles.secondaryButton}
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(emptyForm);
                  setError("");
                }}
              >
                Cancel
              </button>
            </div>
          </form>

          {students.length === 0 && (
            <p style={{ color: "#b45309", fontSize: "13px" }}>
              No active students found. Add student profiles first.
            </p>
          )}

          {laboratories.length === 0 && (
            <p style={{ color: "#b45309", fontSize: "13px" }}>
              No laboratories found. Add a laboratory first.
            </p>
          )}
        </section>
      )}

      {/* ATTENDANCE RECORDS */}
      <section style={styles.card}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "18px",
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 5px" }}>
              Attendance Records
            </h3>

            <p style={styles.muted}>
              Showing {filteredRecords.length} of {totalRecords} records
            </p>
          </div>

          <button
            style={styles.exportButton}
            onClick={exportCSV}
            disabled={loading || filteredRecords.length === 0}
          >
            ↓ Export CSV ({filteredRecords.length})
          </button>
        </div>

        {/* SEARCH AND FILTERS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "12px",
            marginBottom: "15px",
          }}
        >
          <input
            style={styles.input}
            type="text"
            placeholder="Search student, roll number or lab..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            style={styles.input}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All" style={optionStyle}>All Statuses</option>
            <option value="Present" style={optionStyle}>Present</option>
            <option value="Absent" style={optionStyle}>Absent</option>
            <option value="Late" style={optionStyle}>Late</option>
          </select>

          <input
            style={styles.input}
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter attendance by date"
          />

          <button
            style={styles.secondaryButton}
            onClick={resetFilters}
            type="button"
          >
            ✕ Clear Filters
          </button>

          <button
            style={styles.secondaryButton}
            onClick={loadData}
            type="button"
            disabled={loading}
          >
            ↻ {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {dateFilter && (
          <p style={styles.muted}>
            Filtering attendance for: <strong>{dateFilter}</strong>
          </p>
        )}

        {/* RECORD TABLE */}
        {loading ? (
          <p style={styles.muted}>Loading attendance records...</p>
        ) : filteredRecords.length === 0 ? (
          <p style={styles.muted}>
            No attendance records match your filters.
          </p>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Student</th>
                  <th style={styles.th}>Roll Number</th>
                  <th style={styles.th}>Laboratory</th>
                  <th style={styles.th}>Date</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Remarks</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td style={styles.td}>
                      {record.studentName || "Unknown"}
                    </td>

                    <td style={styles.td}>
                      {record.rollNumber || "-"}
                    </td>

                    <td style={styles.td}>
                      {record.labName || "-"}
                    </td>

                    <td style={styles.td}>
                      {record.date || "-"}
                    </td>

                    <td style={styles.td}>
                      <span style={getStatusStyle(record.status)}>
                        {record.status || "Unknown"}
                      </span>
                    </td>

                    <td style={styles.td}>
                      {record.remarks || "-"}
                    </td>

                    <td style={styles.td}>
                      <button
                        style={{
                          ...styles.actionButton,
                          background: "#dbeafe",
                          color: "#1d4ed8",
                        }}
                        onClick={() => handleEdit(record)}
                      >
                        Edit
                      </button>

                      <button
                        style={{
                          ...styles.actionButton,
                          background: "#fee2e2",
                          color: "#b91c1c",
                        }}
                        onClick={() => handleDelete(record.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
