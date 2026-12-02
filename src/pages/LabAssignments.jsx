
import { useEffect, useMemo, useState } from "react";

import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/config";

export default function LabAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [laboratories, setLaboratories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const initialForm = {
    title: "",
    topic: "",
    description: "",
    instructions: "",
    labId: "",
    targetType: "All Students",
    department: "",
    semester: "",
    assignedStudentIds: [],
    assignmentDate: new Date().toLocaleDateString("en-CA"),
    deadline: "",
    maxMarks: "100",
    status: "Draft",
  };

  const [form, setForm] = useState(initialForm);

  // LOAD ALL REQUIRED DATA
  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [
        assignmentSnapshot,
        studentSnapshot,
        labSnapshot,
      ] = await Promise.all([
        getDocs(collection(db, "assignments")),
        getDocs(collection(db, "users")),
        getDocs(collection(db, "labs")),
      ]);

      const assignmentList = assignmentSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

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

      setAssignments(assignmentList);
      setStudents(studentList);
      setLaboratories(labList);
    } catch (err) {
      console.error("Error loading assignments:", err);
      setError("Unable to load assignment data. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // FORM INPUT HANDLER
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // STUDENT SELECTION
  function handleStudentSelection(studentId) {
    setForm((previous) => {
      const alreadySelected =
        previous.assignedStudentIds.includes(studentId);

      return {
        ...previous,
        assignedStudentIds: alreadySelected
          ? previous.assignedStudentIds.filter(
              (id) => id !== studentId
            )
          : [...previous.assignedStudentIds, studentId],
      };
    });
  }

  // DETERMINE TARGET STUDENTS
  function getTargetStudents() {
    if (form.targetType === "All Students") {
      return students;
    }

    if (form.targetType === "Department") {
      if (!form.department) return [];

      return students.filter(
        (student) =>
          student.department === form.department
      );
    }

    if (form.targetType === "Semester") {
      if (!form.semester) return [];

      return students.filter(
        (student) =>
          student.semester === form.semester
      );
    }

    if (form.targetType === "Individual Students") {
      return students.filter((student) =>
        form.assignedStudentIds.includes(student.id)
      );
    }

    return [];
  }

  // OPEN ADD FORM
  function openAddForm() {
    setEditingId(null);

    setForm({
      ...initialForm,
      labId: laboratories[0]?.id || "",
    });

    setError("");
    setShowForm(true);
  }

  // OPEN EDIT FORM
  function openEditForm(assignment) {
    setEditingId(assignment.id);

    setForm({
      title: assignment.title || "",
      topic: assignment.topic || "",
      description: assignment.description || "",
      instructions: assignment.instructions || "",
      labId: assignment.labId || "",
      targetType: assignment.targetType || "All Students",
      department: assignment.department || "",
      semester: assignment.semester || "",
      assignedStudentIds: assignment.assignedStudentIds || [],
      assignmentDate: assignment.assignmentDate || "",
      deadline: assignment.deadline || "",
      maxMarks: String(assignment.maxMarks || 100),
      status: assignment.status || "Draft",
    });

    setError("");
    setShowForm(true);
  }

  // SAVE ASSIGNMENT
  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (!form.title.trim()) {
        setError("Please enter an assignment title.");
        return;
      }

      if (!form.labId) {
        setError("Please select a laboratory.");
        return;
      }

      if (!form.assignmentDate || !form.deadline) {
        setError("Please select the assignment date and deadline.");
        return;
      }

      if (form.deadline < form.assignmentDate) {
        setError("Deadline cannot be before the assignment date.");
        return;
      }

      if (
        !Number.isFinite(Number(form.maxMarks)) ||
        Number(form.maxMarks) <= 0
      ) {
        setError("Maximum marks must be greater than zero.");
        return;
      }

      const targetStudents = getTargetStudents();

      if (targetStudents.length === 0) {
        setError("Please select at least one active student.");
        return;
      }

      const selectedLab = laboratories.find(
        (lab) => lab.id === form.labId
      );

      if (!selectedLab) {
        setError("Selected laboratory could not be found.");
        return;
      }

      const assignmentData = {
        title: form.title.trim(),
        topic: form.topic.trim(),
        description: form.description.trim(),
        instructions: form.instructions.trim(),

        labId: selectedLab.id,
        labName: selectedLab.labName || "Laboratory",

        targetType: form.targetType,
        department:
          form.targetType === "Department"
            ? form.department
            : "",
        semester:
          form.targetType === "Semester"
            ? form.semester
            : "",

        assignedStudentIds: targetStudents.map(
          (student) => student.id
        ),

        assignmentDate: form.assignmentDate,
        deadline: form.deadline,
        maxMarks: Number(form.maxMarks),
        status: form.status,
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(
          doc(db, "assignments", editingId),
          assignmentData
        );
      } else {
        await addDoc(collection(db, "assignments"), {
          ...assignmentData,
          createdAt: serverTimestamp(),
        });
      }

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);

      await loadData();

      alert(
        editingId
          ? "Assignment updated successfully!"
          : "Assignment created successfully!"
      );
    } catch (err) {
      console.error("Error saving assignment:", err);
      setError(
        err.message || "Unable to save assignment."
      );
    } finally {
      setSaving(false);
    }
  }

  // DELETE ASSIGNMENT AND ITS SUBMISSIONS
  async function handleDelete(assignment) {
    const confirmed = window.confirm(
      `Delete "${assignment.title}" and all its submissions? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setError("");

      const submissionQuery = query(
        collection(db, "assignmentSubmissions"),
        where("assignmentId", "==", assignment.id)
      );

      const submissionSnapshot = await getDocs(
        submissionQuery
      );

      await Promise.all(
        submissionSnapshot.docs.map((submission) =>
          deleteDoc(
            doc(db, "assignmentSubmissions", submission.id)
          )
        )
      );

      await deleteDoc(
        doc(db, "assignments", assignment.id)
      );

      await loadData();

      alert("Assignment and its submissions deleted successfully.");
    } catch (err) {
      console.error("Error deleting assignment:", err);
      setError(
        err.message || "Unable to delete assignment."
      );
    }
  }

  // FILTER ASSIGNMENTS
  const filteredAssignments = useMemo(() => {
    return assignments.filter((assignment) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (assignment.title || "").toLowerCase().includes(searchText) ||
        (assignment.labName || "").toLowerCase().includes(searchText) ||
        (assignment.topic || "").toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" ||
        assignment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [assignments, search, statusFilter]);

  // STATISTICS
  const today = new Date().toLocaleDateString("en-CA");

  const totalAssignments = assignments.length;

  const publishedAssignments = assignments.filter(
    (item) => item.status === "Published"
  ).length;

  const draftAssignments = assignments.filter(
    (item) => item.status === "Draft"
  ).length;

  const overdueAssignments = assignments.filter(
    (item) =>
      item.status === "Published" &&
      item.deadline < today
  ).length;

  const departments = [
    ...new Set(
      students
        .map((student) => student.department)
        .filter(Boolean)
    ),
  ];

  const semesters = [
    ...new Set(
      students
        .map((student) => student.semester)
        .filter(Boolean)
    ),
  ];

  const selectedStudentCount = getTargetStudents().length;

  // DATE FORMAT
  function formatDate(date) {
    if (!date) return "-";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  }

  // TARGET LABEL
  function getTargetLabel(assignment) {
    if (assignment.targetType === "Department") {
      return assignment.department || "Department";
    }

    if (assignment.targetType === "Semester") {
      return `Semester ${assignment.semester}`;
    }

    if (assignment.targetType === "Individual Students") {
      return `${assignment.assignedStudentIds?.length || 0} selected students`;
    }

    return "All Students";
  }

  if (loading) {
    return (
      <div style={styles.loading}>
        Loading Lab Assignments...
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* PAGE HEADER */}
      <div style={styles.pageHeader}>
        <div>
          <h2 style={styles.heading}>
            Lab Assignments
          </h2>

          <p style={styles.subtitle}>
            Create, distribute and manage laboratory assignments.
          </p>
        </div>

        <button
          style={styles.primaryButton}
          onClick={openAddForm}
        >
          + Create Assignment
        </button>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div style={styles.errorBox}>
          {error}
        </div>
      )}

      {/* STATISTICS */}
      <div style={styles.statsGrid}>
        <StatCard
          title="Total Assignments"
          value={totalAssignments}
          icon="📝"
          color="#2563eb"
        />

        <StatCard
          title="Published"
          value={publishedAssignments}
          icon="📢"
          color="#059669"
        />

        <StatCard
          title="Drafts"
          value={draftAssignments}
          icon="📄"
          color="#d97706"
        />

        <StatCard
          title="Overdue"
          value={overdueAssignments}
          icon="⏰"
          color="#dc2626"
        />
      </div>

      {/* ASSIGNMENT TABLE */}
      <section style={styles.card}>
        <div style={styles.tableHeader}>
          <h3 style={styles.cardTitle}>
            Assignment List
          </h3>

          <div style={styles.filters}>
            <input
              type="text"
              placeholder="Search assignments..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={styles.searchInput}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={styles.select}
            >
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
            </select>
          </div>
        </div>

        {filteredAssignments.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={{ fontSize: "40px" }}>📝</div>
            <h3>No assignments found</h3>
            <p>
              Create your first lab assignment to get started.
            </p>
          </div>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Assignment</th>
                  <th style={styles.th}>Laboratory</th>
                  <th style={styles.th}>Assigned To</th>
                  <th style={styles.th}>Deadline</th>
                  <th style={styles.th}>Marks</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAssignments.map((assignment) => {
                  const isOverdue =
                    assignment.status === "Published" &&
                    assignment.deadline < today;

                  return (
                    <tr key={assignment.id}>
                      <td style={styles.td}>
                        <strong>{assignment.title}</strong>
                        <div style={styles.smallText}>
                          {assignment.topic || "No topic"}
                        </div>
                      </td>

                      <td style={styles.td}>
                        {assignment.labName}
                      </td>

                      <td style={styles.td}>
                        {getTargetLabel(assignment)}
                      </td>

                      <td style={styles.td}>
                        {formatDate(assignment.deadline)}
                      </td>

                      <td style={styles.td}>
                        {assignment.maxMarks}
                      </td>

                      <td style={styles.td}>
                        <span
                          style={{
                            ...styles.statusBadge,
                            ...(isOverdue
                              ? styles.overdueBadge
                              : assignment.status === "Published"
                              ? styles.publishedBadge
                              : styles.draftBadge),
                          }}
                        >
                          {isOverdue
                            ? "Overdue"
                            : assignment.status}
                        </span>
                      </td>

                      <td style={styles.td}>
                        <div style={styles.actionButtons}>
                          <button
                            style={styles.editButton}
                            onClick={() =>
                              openEditForm(assignment)
                            }
                          >
                            Edit
                          </button>

                          <button
                            style={styles.deleteButton}
                            onClick={() =>
                              handleDelete(assignment)
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* CREATE / EDIT FORM */}
      {showForm && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <div>
                <h2 style={styles.modalTitle}>
                  {editingId
                    ? "Edit Assignment"
                    : "Create New Assignment"}
                </h2>

                <p style={styles.subtitle}>
                  Enter assignment details and select students.
                </p>
              </div>

              <button
                style={styles.closeButton}
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={styles.formGrid}>
                {/* TITLE */}
                <FormField label="Assignment Title *">
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Example: Computer Networks Practical"
                    style={styles.input}
                    required
                  />
                </FormField>

                {/* TOPIC */}
                <FormField label="Topic / Subject">
                  <input
                    name="topic"
                    value={form.topic}
                    onChange={handleChange}
                    placeholder="Example: Network Configuration"
                    style={styles.input}
                  />
                </FormField>

                {/* LAB */}
                <FormField label="Select Laboratory *">
                  <select
                    name="labId"
                    value={form.labId}
                    onChange={handleChange}
                    style={styles.input}
                    required
                  >
                    <option value="">Select Laboratory</option>

                    {laboratories.map((lab) => (
                      <option key={lab.id} value={lab.id}>
                        {lab.labName} ({lab.labNumber || lab.id})
                      </option>
                    ))}
                  </select>
                </FormField>

                {/* MAX MARKS */}
                <FormField label="Maximum Marks *">
                  <input
                    type="number"
                    name="maxMarks"
                    value={form.maxMarks}
                    onChange={handleChange}
                    min="1"
                    style={styles.input}
                    required
                  />
                </FormField>

                {/* ASSIGNMENT DATE */}
                <FormField label="Assignment Date *">
                  <input
                    type="date"
                    name="assignmentDate"
                    value={form.assignmentDate}
                    onChange={handleChange}
                    style={styles.input}
                    required
                  />
                </FormField>

                {/* DEADLINE */}
                <FormField label="Submission Deadline *">
                  <input
                    type="date"
                    name="deadline"
                    value={form.deadline}
                    onChange={handleChange}
                    min={form.assignmentDate}
                    style={styles.input}
                    required
                  />
                </FormField>

                {/* DESCRIPTION */}
                <div style={styles.fullWidth}>
                  <FormField label="Assignment Description">
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Describe what students need to complete..."
                      style={styles.textarea}
                      rows="3"
                    />
                  </FormField>
                </div>

                {/* INSTRUCTIONS */}
                <div style={styles.fullWidth}>
                  <FormField label="Instructions">
                    <textarea
                      name="instructions"
                      value={form.instructions}
                      onChange={handleChange}
                      placeholder="Provide detailed instructions, requirements and submission guidelines..."
                      style={styles.textarea}
                      rows="4"
                    />
                  </FormField>
                </div>

                {/* TARGET TYPE */}
                <div style={styles.fullWidth}>
                  <FormField label="Assign To *">
                    <select
                      name="targetType"
                      value={form.targetType}
                      onChange={(e) => {
                        setForm((previous) => ({
                          ...previous,
                          targetType: e.target.value,
                          department: "",
                          semester: "",
                          assignedStudentIds: [],
                        }));
                      }}
                      style={styles.input}
                    >
                      <option value="All Students">
                        All Active Students
                      </option>

                      <option value="Department">
                        Specific Department
                      </option>

                      <option value="Semester">
                        Specific Semester
                      </option>

                      <option value="Individual Students">
                        Individual Students
                      </option>
                    </select>
                  </FormField>
                </div>

                {/* DEPARTMENT */}
                {form.targetType === "Department" && (
                  <div style={styles.fullWidth}>
                    <FormField label="Select Department *">
                      <select
                        name="department"
                        value={form.department}
                        onChange={handleChange}
                        style={styles.input}
                        required
                      >
                        <option value="">
                          Select Department
                        </option>

                        {departments.map((department) => (
                          <option
                            key={department}
                            value={department}
                          >
                            {department}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  </div>
                )}

                {/* SEMESTER */}
                {form.targetType === "Semester" && (
                  <div style={styles.fullWidth}>
                    <FormField label="Select Semester *">
                      <select
                        name="semester"
                        value={form.semester}
                        onChange={handleChange}
                        style={styles.input}
                        required
                      >
                        <option value="">
                          Select Semester
                        </option>

                        {semesters.map((semester) => (
                          <option
                            key={semester}
                            value={semester}
                          >
                            {semester}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  </div>
                )}

                {/* INDIVIDUAL STUDENTS */}
                {form.targetType === "Individual Students" && (
                  <div style={styles.fullWidth}>
                    <label style={styles.label}>
                      Select Students *
                    </label>

                    <div style={styles.studentSelection}>
                      {students.length === 0 ? (
                        <p>No active students available.</p>
                      ) : (
                        students.map((student) => (
                          <label
                            key={student.id}
                            style={styles.studentOption}
                          >
                            <input
                              type="checkbox"
                              checked={form.assignedStudentIds.includes(
                                student.id
                              )}
                              onChange={() =>
                                handleStudentSelection(student.id)
                              }
                            />

                            <span>
                              <strong>{student.name}</strong>
                              <small style={styles.studentDetails}>
                                {student.rollNumber || "No roll number"}
                                {" • "}
                                {student.department || "No department"}
                                {" • "}
                                Semester {student.semester || "-"}
                              </small>
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* STUDENT COUNT */}
                <div style={styles.fullWidth}>
                  <div style={styles.recipientInfo}>
                    <strong>
                      {selectedStudentCount} student(s) will receive this assignment
                    </strong>
                  </div>
                </div>

                {/* STATUS */}
                <div style={styles.fullWidth}>
                  <FormField label="Assignment Status">
                    <select
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                      style={styles.input}
                    >
                      <option value="Draft">Save as Draft</option>
                      <option value="Published">Publish Assignment</option>
                    </select>
                  </FormField>
                </div>
              </div>

              {error && (
                <div style={styles.errorBox}>
                  {error}
                </div>
              )}

              <div style={styles.modalActions}>
                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={() => {
                    setShowForm(false);
                    setError("");
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={styles.primaryButton}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Assignment"
                    : "Create Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// STATISTICS CARD
function StatCard({ title, value, icon, color }) {
  return (
    <div style={styles.statCard}>
      <div style={styles.statTop}>
        <span style={styles.statIcon}>{icon}</span>

        <span
          style={{
            ...styles.statIndicator,
            background: color,
          }}
        />
      </div>

      <p style={styles.statTitle}>{title}</p>

      <h2 style={styles.statValue}>{value}</h2>
    </div>
  );
}

// FORM FIELD
function FormField({ label, children }) {
  return (
    <div style={styles.formField}>
      <label style={styles.label}>{label}</label>
      {children}
    </div>
  );
}

// STYLES
const styles = {
  container: {
    width: "100%",
    color: "#0f172a",
  },

  loading: {
    padding: "40px",
    textAlign: "center",
    color: "#475569",
  },

  pageHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "25px",
  },

  heading: {
    margin: "0 0 7px",
    fontSize: "24px",
  },

  subtitle: {
    color: "#64748b",
    fontSize: "13px",
    margin: 0,
  },

  primaryButton: {
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "12px 18px",
    fontWeight: "bold",
    cursor: "pointer",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "16px",
    marginBottom: "25px",
  },

  statCard: {
    background: "white",
    padding: "20px",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
  },

  statTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  statIcon: {
    fontSize: "26px",
  },

  statIndicator: {
    width: "9px",
    height: "9px",
    borderRadius: "50%",
  },

  statTitle: {
    color: "#64748b",
    fontSize: "13px",
    margin: "15px 0 5px",
  },

  statValue: {
    fontSize: "28px",
    margin: 0,
  },

  card: {
    background: "white",
    padding: "22px",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
  },

  tableHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "20px",
  },

  cardTitle: {
    margin: 0,
    fontSize: "18px",
  },

  filters: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },

  searchInput: {
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "13px",
    color: "#1e293b",
    background: "white",
  },

  select: {
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "13px",
    color: "#1e293b",
    background: "white",
  },

  tableWrapper: {
    width: "100%",
    overflowX: "auto",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "850px",
    textAlign: "left",
  },

  th: {
    padding: "13px 12px",
    background: "#f8fafc",
    color: "#64748b",
    fontSize: "12px",
    borderBottom: "1px solid #e2e8f0",
    whiteSpace: "nowrap",
  },

  td: {
    padding: "14px 12px",
    fontSize: "13px",
    borderBottom: "1px solid #e2e8f0",
    verticalAlign: "middle",
  },

  smallText: {
    color: "#64748b",
    fontSize: "11px",
    marginTop: "5px",
  },

  statusBadge: {
    display: "inline-block",
    padding: "6px 9px",
    borderRadius: "20px",
    fontSize: "11px",
    fontWeight: "bold",
  },

  publishedBadge: {
    background: "#dcfce7",
    color: "#166534",
  },

  draftBadge: {
    background: "#fef3c7",
    color: "#92400e",
  },

  overdueBadge: {
    background: "#fee2e2",
    color: "#991b1b",
  },

  actionButtons: {
    display: "flex",
    gap: "7px",
  },

  editButton: {
    background: "#eff6ff",
    color: "#2563eb",
    border: "none",
    borderRadius: "5px",
    padding: "7px 10px",
    cursor: "pointer",
  },

  deleteButton: {
    background: "#fef2f2",
    color: "#dc2626",
    border: "none",
    borderRadius: "5px",
    padding: "7px 10px",
    cursor: "pointer",
  },

  emptyState: {
    padding: "45px 15px",
    textAlign: "center",
    color: "#64748b",
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,0.65)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "15px",
    zIndex: 1000,
  },

  modal: {
    width: "100%",
    maxWidth: "800px",
    maxHeight: "90vh",
    overflowY: "auto",
    background: "white",
    borderRadius: "14px",
    padding: "25px",
    boxSizing: "border-box",
  },

  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "15px",
    marginBottom: "25px",
  },

  modalTitle: {
    margin: "0 0 7px",
    fontSize: "21px",
  },

  closeButton: {
    border: "none",
    background: "#f1f5f9",
    borderRadius: "7px",
    padding: "9px 12px",
    cursor: "pointer",
    fontSize: "15px",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "18px",
  },

  formField: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },

  label: {
    fontSize: "13px",
    fontWeight: "bold",
    color: "#334155",
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "13px",
    color: "#1e293b",
    background: "white",
  },

  textarea: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "13px",
    color: "#1e293b",
    background: "white",
    resize: "vertical",
    fontFamily: "Arial, sans-serif",
  },

  fullWidth: {
    gridColumn: "1 / -1",
  },

  studentSelection: {
    maxHeight: "220px",
    overflowY: "auto",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    padding: "10px",
  },

  studentOption: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    padding: "10px 5px",
    borderBottom: "1px solid #f1f5f9",
    cursor: "pointer",
    fontSize: "13px",
  },

  studentDetails: {
    display: "block",
    color: "#64748b",
    fontSize: "11px",
    marginTop: "4px",
  },

  recipientInfo: {
    background: "#eff6ff",
    color: "#1d4ed8",
    padding: "13px",
    borderRadius: "7px",
    fontSize: "13px",
  },

  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "25px",
    paddingTop: "18px",
    borderTop: "1px solid #e2e8f0",
  },

  cancelButton: {
    background: "#f1f5f9",
    color: "#334155",
    border: "none",
    borderRadius: "7px",
    padding: "11px 17px",
    cursor: "pointer",
  },

  errorBox: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "12px",
    borderRadius: "7px",
    marginBottom: "15px",
    fontSize: "13px",
  },
};
