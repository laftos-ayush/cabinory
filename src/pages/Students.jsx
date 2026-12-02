
import { useEffect, useState } from "react";

import {
  collection,
  getDocs,
  getDoc,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";

import { sendPasswordResetEmail } from "firebase/auth";

import { db, auth } from "../firebase/config";

export default function Students() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [formData, setFormData] = useState({
    uid: "",
    name: "",
    email: "",
    rollNumber: "",
    department: "",
    semester: "",
    phoneNumber: "",
    status: "Active",
  });

  // Load students from Firestore
  async function loadStudents() {
    setLoading(true);
    setError("");

    try {
      const snapshot = await getDocs(collection(db, "users"));

      const studentList = snapshot.docs
        .map((item) => ({
          uid: item.id,
          ...item.data(),
        }))
        .filter((item) => item.role === "student");

      setStudents(studentList);
    } catch (err) {
      console.error(err);
      setError("Unable to load students. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  // Open Add Student popup
  function openAddForm() {
    setEditingStudent(null);

    setFormData({
      uid: "",
      name: "",
      email: "",
      rollNumber: "",
      department: "",
      semester: "",
      phoneNumber: "",
      status: "Active",
    });

    setError("");
    setMessage("");
    setShowForm(true);
  }

  // Open Edit Student popup
  function handleEditStudent(student) {
    setEditingStudent(student);

    setFormData({
      uid: student.uid || "",
      name: student.name || "",
      email: student.email || "",
      rollNumber: student.rollNumber || "",
      department: student.department || "",
      semester: student.semester || "",
      phoneNumber: student.phoneNumber || "",
      status: student.status || "Active",
    });

    setError("");
    setMessage("");
    setShowForm(true);
  }

  // Close popup
  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingStudent(null);
    setError("");
  }

  // Save new student or update existing student
  async function handleSaveStudent(e) {
    e.preventDefault();

    setError("");
    setMessage("");

    if (
      !formData.uid.trim() ||
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.rollNumber.trim() ||
      !formData.department.trim() ||
      !formData.semester.trim() ||
      !formData.phoneNumber.trim()
    ) {
      setError("Please complete all student details.");
      return;
    }

    const duplicateRoll = students.some(
      (student) =>
        student.rollNumber?.toLowerCase() ===
          formData.rollNumber.trim().toLowerCase() &&
        student.uid !== editingStudent?.uid
    );

    if (duplicateRoll) {
      setError("This roll number is already registered.");
      return;
    }

    const duplicateEmail = students.some(
      (student) =>
        student.email?.toLowerCase() ===
          formData.email.trim().toLowerCase() &&
        student.uid !== editingStudent?.uid
    );

    if (duplicateEmail) {
      setError("This email is already registered in Cabinory.");
      return;
    }

    setSaving(true);

    try {
      const profileRef = doc(db, "users", formData.uid.trim());
      const existingProfile = await getDoc(profileRef);

      if (!editingStudent && existingProfile.exists()) {
        setError(
          "A profile already exists for this Firebase UID. Please check the UID."
        );
        return;
      }

      if (
        editingStudent &&
        formData.uid.trim() !== editingStudent.uid
      ) {
        setError("The Firebase UID cannot be changed.");
        return;
      }

      const studentData = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        role: "student",
        rollNumber: formData.rollNumber.trim(),
        department: formData.department.trim(),
        semester: formData.semester.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        status: formData.status,
      };

      await setDoc(profileRef, studentData, { merge: true });

      setMessage(
        editingStudent
          ? "Student details updated successfully!"
          : "Student profile added successfully!"
      );

      setShowForm(false);
      setEditingStudent(null);

      setFormData({
        uid: "",
        name: "",
        email: "",
        rollNumber: "",
        department: "",
        semester: "",
        phoneNumber: "",
        status: "Active",
      });

      await loadStudents();
    } catch (err) {
      console.error("Save student error:", err);
      setError("Unable to save student details. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // Delete student Firestore profile
  async function handleDeleteStudent(student) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name}'s student profile?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "users", student.uid));

      setMessage("Student profile deleted successfully!");
      setError("");

      await loadStudents();
    } catch (err) {
      console.error(err);
      setError("Unable to delete student profile.");
    }
  }

  // Send password reset email
  async function handleSendResetEmail(student) {
    if (!student.email) {
      setError("This student does not have an email address.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, student.email);

      setMessage(`Password reset email sent to ${student.email}.`);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Unable to send password reset email.");
    }
  }

  // Activate or deactivate student
  async function handleToggleStatus(student) {
    const newStatus =
      student.status === "Inactive" ? "Active" : "Inactive";

    try {
      await updateDoc(doc(db, "users", student.uid), {
        status: newStatus,
      });

      setMessage(`Student status changed to ${newStatus}.`);
      setError("");

      await loadStudents();
    } catch (err) {
      console.error(err);
      setError("Unable to update student status.");
    }
  }

  // Search and status filtering
  const filteredStudents = students.filter((student) => {
    const matchesSearch = [
      student.name,
      student.email,
      student.rollNumber,
      student.department,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const studentStatus = student.status || "Active";

    const matchesStatus =
      statusFilter === "All" ||
      studentStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Export filtered student records to CSV
  function handleExportCSV() {
    if (filteredStudents.length === 0) {
      setError("There are no student records to export.");
      setMessage("");
      return;
    }

    const headers = [
      "Student Name",
      "Email",
      "Roll Number",
      "Department",
      "Semester",
      "Phone Number",
      "Account Status",
    ];

    const rows = filteredStudents.map((student) => [
      student.name || "",
      student.email || "",
      student.rollNumber || "",
      student.department || "",
      student.semester || "",
      student.phoneNumber || "",
      student.status || "Active",
    ]);

    // Protect spreadsheet cells from formula execution
    function escapeCSV(value) {
      let text = String(value);

      if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    }

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Cabinory_Student_Records.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    setMessage("Student records exported successfully!");
    setError("");
  }

  // Student counts
  const activeCount = students.filter(
    (student) => (student.status || "Active") === "Active"
  ).length;

  const inactiveCount = students.filter(
    (student) => student.status === "Inactive"
  ).length;

  return (
    <div>
      {/* Page heading */}
      <div style={styles.heading}>
        <div>
          <h2>Student Management</h2>
          <p>View and manage registered students.</p>
        </div>

        <div style={styles.headingButtons}>
          <button
            style={styles.refresh}
            onClick={loadStudents}
            disabled={loading}
          >
            ↻ Refresh
          </button>

          <button
            style={styles.exportButton}
            onClick={handleExportCSV}
            disabled={loading}
          >
            ↓ Export CSV
          </button>

          <button
            style={styles.addButton}
            onClick={openAddForm}
          >
            + Add New Student
          </button>
        </div>
      </div>

      {/* Success message */}
      {message && (
        <p style={styles.successMessage}>
          {message}
        </p>
      )}

      {/* Error message */}
      {error && !showForm && (
        <p style={styles.errorMessage}>
          {error}
        </p>
      )}

      {/* Student summary */}
      <div style={styles.summaryContainer}>
        <div style={styles.summary}>
          <h3>{students.length}</h3>
          <p>Total Student Profiles</p>
        </div>

        <div style={styles.summary}>
          <h3 style={{ color: "#16a34a" }}>
            {activeCount}
          </h3>
          <p>Active Students</p>
        </div>

        <div style={styles.summary}>
          <h3 style={{ color: "#dc2626" }}>
            {inactiveCount}
          </h3>
          <p>Inactive Students</p>
        </div>
      </div>

      {/* Add / Edit popup */}
      {showForm && (
        <div style={styles.modalOverlay}>
          <div
            style={styles.modalWindow}
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-form-title"
          >
            <div style={styles.modalHeader}>
              <div>
                <h3 id="student-form-title">
                  {editingStudent
                    ? "Edit Student Details"
                    : "Register New Student"}
                </h3>

                <p>
                  {editingStudent
                    ? "Update the student's information."
                    : "Enter the student's information below."}
                </p>
              </div>

              <button
                type="button"
                style={styles.closeButton}
                onClick={closeForm}
                disabled={saving}
                aria-label="Close popup"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleSaveStudent}
              style={styles.modalForm}
            >
              {error && (
                <p style={styles.errorMessage}>
                  {error}
                </p>
              )}

              <label style={styles.formLabel}>
                Firebase Authentication UID
              </label>

              <input
                style={styles.formInput}
                value={formData.uid}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    uid: e.target.value,
                  })
                }
                placeholder="Enter Firebase Authentication UID"
                disabled={!!editingStudent}
                required
              />

              <label style={styles.formLabel}>
                Student Name
              </label>

              <input
                style={styles.formInput}
                value={formData.name}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    name: e.target.value,
                  })
                }
                placeholder="Enter full name"
                required
              />

              <label style={styles.formLabel}>
                Email Address
              </label>

              <input
                style={styles.formInput}
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    email: e.target.value,
                  })
                }
                placeholder="Enter registered email"
                required
              />

              <label style={styles.formLabel}>
                Roll Number
              </label>

              <input
                style={styles.formInput}
                value={formData.rollNumber}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    rollNumber: e.target.value,
                  })
                }
                placeholder="Enter roll number"
                required
              />

              <label style={styles.formLabel}>
                Department
              </label>

              <input
                style={styles.formInput}
                value={formData.department}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    department: e.target.value,
                  })
                }
                placeholder="Enter department"
                required
              />

              <label style={styles.formLabel}>
                Semester
              </label>

              <input
                style={styles.formInput}
                value={formData.semester}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    semester: e.target.value,
                  })
                }
                placeholder="Enter semester"
                required
              />

              <label style={styles.formLabel}>
                Phone Number
              </label>

              <input
                style={styles.formInput}
                type="tel"
                value={formData.phoneNumber}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    phoneNumber: e.target.value,
                  })
                }
                placeholder="Enter phone number"
                required
              />

              <label style={styles.formLabel}>
                Account Status
              </label>

              <select
                style={styles.formInput}
                value={formData.status}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    status: e.target.value,
                  })
                }
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>

              <div style={styles.formButtons}>
                <button
                  type="submit"
                  style={styles.addButton}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingStudent
                      ? "Update Student"
                      : "Save Student"}
                </button>

                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search and filter */}
      <div style={styles.filterContainer}>
        <input
          style={styles.search}
          placeholder="Search by name, email, roll number or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          style={styles.filterSelect}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Students</option>
          <option value="Active">Active Students</option>
          <option value="Inactive">Inactive Students</option>
        </select>
      </div>

      {loading && <p>Loading students...</p>}

      {/* Students table */}
      {!loading && (
        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.cell}>Name</th>
                <th style={styles.cell}>Email</th>
                <th style={styles.cell}>Roll Number</th>
                <th style={styles.cell}>Department</th>
                <th style={styles.cell}>Semester</th>
                <th style={styles.cell}>Status</th>
                <th style={styles.cell}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student.uid}>
                  <td style={styles.cell}>
                    {student.name || "Not provided"}
                  </td>

                  <td style={styles.cell}>
                    {student.email || "—"}
                  </td>

                  <td style={styles.cell}>
                    {student.rollNumber || "—"}
                  </td>

                  <td style={styles.cell}>
                    {student.department || "—"}
                  </td>

                  <td style={styles.cell}>
                    {student.semester || "—"}
                  </td>

                  <td style={styles.cell}>
                    <span
                      style={
                        (student.status || "Active") === "Active"
                          ? styles.activeBadge
                          : styles.inactiveBadge
                      }
                    >
                      {student.status || "Active"}
                    </span>
                  </td>

                  <td style={styles.cell}>
                    <div style={styles.actionButtons}>
                      <button
                        style={styles.editButton}
                        onClick={() => handleEditStudent(student)}
                      >
                        Edit
                      </button>

                      <button
                        style={styles.resetButton}
                        onClick={() => handleSendResetEmail(student)}
                      >
                        Reset Password
                      </button>

                      <button
                        style={styles.statusButton}
                        onClick={() => handleToggleStatus(student)}
                      >
                        {student.status === "Inactive"
                          ? "Activate"
                          : "Deactivate"}
                      </button>

                      <button
                        style={styles.deleteButton}
                        onClick={() => handleDeleteStudent(student)}
                      >
                        Delete Profile
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan="7" style={styles.empty}>
                    No student profiles found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const styles = {
  heading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "20px",
  },

  headingButtons: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },

  summaryContainer: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
    gap: "15px",
    margin: "20px 0",
  },

  summary: {
    background: "white",
    padding: "20px",
    borderRadius: "12px",
  },

  filterContainer: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "20px",
  },

  search: {
    flex: "1",
    minWidth: "220px",
    padding: "13px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    boxSizing: "border-box",
  },

  filterSelect: {
    minWidth: "180px",
    padding: "13px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "white",
    cursor: "pointer",
  },

  refresh: {
    background: "#2563eb",
    color: "white",
    border: "none",
    padding: "12px 18px",
    borderRadius: "8px",
    cursor: "pointer",
  },

  exportButton: {
    background: "#7c3aed",
    color: "white",
    border: "none",
    padding: "12px 18px",
    borderRadius: "8px",
    cursor: "pointer",
  },

  addButton: {
    background: "#16a34a",
    color: "white",
    border: "none",
    padding: "12px 18px",
    borderRadius: "8px",
    cursor: "pointer",
  },

  cancelButton: {
    background: "#64748b",
    color: "white",
    border: "none",
    padding: "12px 18px",
    borderRadius: "8px",
    cursor: "pointer",
  },

  editButton: {
    background: "#2563eb",
    color: "white",
    border: "none",
    padding: "8px 12px",
    borderRadius: "6px",
    cursor: "pointer",
  },

  resetButton: {
    background: "#7c3aed",
    color: "white",
    border: "none",
    padding: "8px 12px",
    borderRadius: "6px",
    cursor: "pointer",
  },

  statusButton: {
    background: "#d97706",
    color: "white",
    border: "none",
    padding: "8px 12px",
    borderRadius: "6px",
    cursor: "pointer",
  },

  deleteButton: {
    background: "#dc2626",
    color: "white",
    border: "none",
    padding: "8px 12px",
    borderRadius: "6px",
    cursor: "pointer",
  },

  actionButtons: {
    display: "flex",
    flexWrap: "wrap",
    gap: "6px",
    minWidth: "180px",
  },

  activeBadge: {
    background: "#dcfce7",
    color: "#166534",
    padding: "5px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  },

  inactiveBadge: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "5px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  },

  successMessage: {
    background: "#dcfce7",
    color: "#166534",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "15px",
  },

  errorMessage: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "15px",
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    background: "rgba(15, 23, 42, 0.65)",
    backdropFilter: "blur(7px)",
    WebkitBackdropFilter: "blur(7px)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    boxSizing: "border-box",
  },

  modalWindow: {
    background: "#ffffff",
    width: "100%",
    maxWidth: "600px",
    maxHeight: "90vh",
    overflowY: "auto",
    borderRadius: "16px",
    padding: "26px",
    boxSizing: "border-box",
    boxShadow: "0 25px 60px rgba(0, 0, 0, 0.3)",
  },

  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "15px",
    borderBottom: "1px solid #e2e8f0",
    paddingBottom: "15px",
    marginBottom: "20px",
  },

  closeButton: {
    background: "#f1f5f9",
    color: "#334155",
    border: "none",
    width: "36px",
    height: "36px",
    borderRadius: "50%",
    fontSize: "24px",
    cursor: "pointer",
    flexShrink: 0,
  },

  modalForm: {
    width: "100%",
  },

  formLabel: {
    display: "block",
    fontSize: "14px",
    fontWeight: "600",
    color: "#334155",
    marginBottom: "7px",
  },

  formInput: {
    display: "block",
    width: "100%",
    padding: "12px",
    marginBottom: "17px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    boxSizing: "border-box",
    fontSize: "14px",
  },

  formButtons: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginTop: "15px",
    paddingTop: "15px",
    borderTop: "1px solid #e2e8f0",
  },

  tableContainer: {
    background: "white",
    borderRadius: "12px",
    overflowX: "auto",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
    minWidth: "850px",
  },

  cell: {
    padding: "15px",
    borderBottom: "1px solid #e2e8f0",
    fontSize: "13px",
  },

  empty: {
    padding: "25px",
    textAlign: "center",
    color: "#64748b",
  },
};

