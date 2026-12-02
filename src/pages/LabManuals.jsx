
import { useEffect, useMemo, useState } from "react";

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

const categories = [
  "Lab Manuals",
  "Practical Files",
  "Lecture Notes",
  "Assignments",
  "Tutorials",
  "Reference Books",
  "Question Banks",
  "Other Materials",
];

const initialForm = {
  title: "",
  description: "",
  category: "Lab Manuals",
  labId: "",
  subject: "",
  targetType: "All Students",
  department: "",
  semester: "",
  assignedStudentIds: [],
  publicationDate: new Date().toLocaleDateString("en-CA"),
  expiryDate: "",
  status: "Draft",
};

function formatDate(value) {
  if (!value) return "—";

  return new Date(value + "T00:00:00").toLocaleDateString();
}

export default function LabManuals() {
  const [materials, setMaterials] = useState([]);
  const [students, setStudents] = useState([]);
  const [labs, setLabs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [form, setForm] = useState(initialForm);

  // ==========================================
  // LOAD DATA
  // ==========================================

  const loadData = async () => {
    try {
      setLoading(true);

      const [materialSnapshot, studentSnapshot, labSnapshot] =
        await Promise.all([
          getDocs(collection(db, "labMaterials")),
          getDocs(collection(db, "users")),
          getDocs(collection(db, "labs")),
        ]);

      const materialList = materialSnapshot.docs.map((item) => ({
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

      setMaterials(materialList);
      setStudents(studentList);
      setLabs(labList);
    } catch (error) {
      console.error("Error loading lab materials:", error);
      alert("Unable to load lab materials. Please check Firestore permissions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ==========================================
  // FORM HANDLING
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openAddModal = () => {
    setEditingId(null);

    setForm({
      ...initialForm,
      publicationDate: new Date().toLocaleDateString("en-CA"),
    });

    setShowModal(true);
  };

  const openEditModal = (material) => {
    setEditingId(material.id);

    setForm({
      title: material.title || "",
      description: material.description || "",
      category: material.category || "Lab Manuals",
      labId: material.labId || "",
      subject: material.subject || "",
      targetType: material.targetType || "All Students",
      department: material.department || "",
      semester: material.semester || "",
      assignedStudentIds: material.assignedStudentIds || [],
      publicationDate:
        material.publicationDate ||
        new Date().toLocaleDateString("en-CA"),
      expiryDate: material.expiryDate || "",
      status: material.status || "Draft",
    });

    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
  };

  // ==========================================
  // TARGET STUDENT SELECTION
  // ==========================================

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

  const eligibleStudents = students.filter((student) => {
    if (form.targetType === "All Students") {
      return true;
    }

    if (form.targetType === "Department") {
      return (
        form.department &&
        student.department === form.department
      );
    }

    if (form.targetType === "Semester") {
      return (
        form.semester &&
        student.semester === form.semester
      );
    }

    if (form.targetType === "Individual Students") {
      return true;
    }

    return false;
  });

  const handleTargetChange = (value) => {
    setForm((previous) => ({
      ...previous,
      targetType: value,
      department: "",
      semester: "",
      assignedStudentIds: [],
    }));
  };

  const handleStudentSelection = (studentId) => {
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
  };

  // ==========================================
  // GET TARGET STUDENTS
  // ==========================================

  const getAssignedStudentIds = () => {
    if (form.targetType === "All Students") {
      return students.map((student) => student.id);
    }

    if (form.targetType === "Department") {
      return students
        .filter(
          (student) =>
            student.department === form.department
        )
        .map((student) => student.id);
    }

    if (form.targetType === "Semester") {
      return students
        .filter(
          (student) =>
            student.semester === form.semester
        )
        .map((student) => student.id);
    }

    return form.assignedStudentIds;
  };

  // ==========================================
  // SAVE MATERIAL
  // ==========================================

  const handleSave = async (e) => {
    e.preventDefault();

    if (
      !form.title.trim() ||
      !form.labId ||
      !form.category ||
      !form.publicationDate
    ) {
      alert("Please fill in all required fields.");
      return;
    }

    if (
      form.expiryDate &&
      form.expiryDate < form.publicationDate
    ) {
      alert("Expiry date cannot be before publication date.");
      return;
    }

    if (
      form.targetType === "Department" &&
      !form.department
    ) {
      alert("Please select a department.");
      return;
    }

    if (
      form.targetType === "Semester" &&
      !form.semester
    ) {
      alert("Please select a semester.");
      return;
    }

    const assignedStudentIds = getAssignedStudentIds();

    if (assignedStudentIds.length === 0) {
      alert("No active students found for the selected target.");
      return;
    }

    const selectedLab = labs.find(
      (lab) => lab.id === form.labId
    );

    if (!selectedLab) {
      alert("Please select a valid laboratory.");
      return;
    }

    try {
      setSaving(true);

      const materialData = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        labId: form.labId,
        labName: selectedLab.labName || "",
        subject: form.subject.trim(),

        targetType: form.targetType,
        department:
          form.targetType === "Department"
            ? form.department
            : "",
        semester:
          form.targetType === "Semester"
            ? form.semester
            : "",

        assignedStudentIds,

        publicationDate: form.publicationDate,
        expiryDate: form.expiryDate,

        // File information will be added
        // when Drive and OneDrive integration is built.
        fileName: "",
        fileType: "",
        storageProvider: "",
        providerFileId: "",
        fileUrl: "",

        status: form.status,
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(
          doc(db, "labMaterials", editingId),
          materialData
        );
      } else {
        await addDoc(
          collection(db, "labMaterials"),
          {
            ...materialData,
            createdAt: serverTimestamp(),
          }
        );
      }

      closeModal();
      await loadData();

      alert(
        editingId
          ? "Lab material updated successfully!"
          : "Lab material created successfully!"
      );
    } catch (error) {
      console.error("Error saving lab material:", error);
      alert("Unable to save material: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // DELETE MATERIAL
  // ==========================================

  const handleDelete = async (material) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${material.title}"?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(
        doc(db, "labMaterials", material.id)
      );

      await loadData();

      alert("Lab material deleted successfully!");
    } catch (error) {
      console.error("Error deleting material:", error);
      alert("Unable to delete material: " + error.message);
    }
  };

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredMaterials = useMemo(() => {
    return materials.filter((material) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (material.title || "")
          .toLowerCase()
          .includes(searchText) ||
        (material.category || "")
          .toLowerCase()
          .includes(searchText) ||
        (material.labName || "")
          .toLowerCase()
          .includes(searchText) ||
        (material.subject || "")
          .toLowerCase()
          .includes(searchText);

      const matchesStatus =
        statusFilter === "All" ||
        material.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [materials, search, statusFilter]);

  const publishedCount = materials.filter(
    (item) => item.status === "Published"
  ).length;

  const draftCount = materials.filter(
    (item) => item.status === "Draft"
  ).length;

  const expiredCount = materials.filter(
    (item) =>
      item.expiryDate &&
      item.expiryDate < new Date().toLocaleDateString("en-CA")
  ).length;

  // ==========================================
  // STYLES
  // ==========================================

  const styles = {
    page: {
      padding: "24px",
      color: "#1e293b",
      background: "#f8fafc",
      minHeight: "100vh",
    },
    heading: {
      fontSize: "26px",
      fontWeight: "700",
      marginBottom: "6px",
    },
    subtitle: {
      color: "#64748b",
      marginBottom: "24px",
    },
    stats: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
      gap: "16px",
      marginBottom: "24px",
    },
    card: {
      background: "#ffffff",
      padding: "18px",
      borderRadius: "12px",
      border: "1px solid #e2e8f0",
    },
    statNumber: {
      fontSize: "27px",
      fontWeight: "700",
      marginTop: "8px",
    },
    toolbar: {
      display: "flex",
      gap: "12px",
      flexWrap: "wrap",
      marginBottom: "18px",
    },
    input: {
      padding: "11px 12px",
      border: "1px solid #cbd5e1",
      borderRadius: "7px",
      background: "#ffffff",
      color: "#1e293b",
      fontSize: "14px",
      width: "100%",
      boxSizing: "border-box",
    },
    button: {
      padding: "11px 16px",
      border: "none",
      borderRadius: "7px",
      background: "#2563eb",
      color: "#ffffff",
      fontWeight: "600",
      cursor: "pointer",
    },
    secondaryButton: {
      padding: "8px 12px",
      border: "1px solid #cbd5e1",
      borderRadius: "6px",
      background: "#ffffff",
      color: "#334155",
      cursor: "pointer",
    },
    tableWrapper: {
      background: "#ffffff",
      border: "1px solid #e2e8f0",
      borderRadius: "12px",
      overflowX: "auto",
    },
    table: {
      width: "100%",
      borderCollapse: "collapse",
      minWidth: "850px",
    },
    th: {
      textAlign: "left",
      padding: "14px",
      background: "#f1f5f9",
      color: "#475569",
      fontSize: "13px",
      whiteSpace: "nowrap",
    },
    td: {
      padding: "14px",
      borderTop: "1px solid #e2e8f0",
      fontSize: "13px",
    },
    modalOverlay: {
      position: "fixed",
      inset: 0,
      background: "rgba(15,23,42,0.55)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "16px",
      zIndex: 1000,
    },
    modal: {
      background: "#ffffff",
      borderRadius: "14px",
      padding: "24px",
      width: "100%",
      maxWidth: "700px",
      maxHeight: "90vh",
      overflowY: "auto",
      color: "#1e293b",
    },
    label: {
      display: "block",
      fontSize: "13px",
      fontWeight: "600",
      marginBottom: "7px",
      color: "#334155",
    },
    field: {
      marginBottom: "16px",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
      gap: "14px",
    },
  };

  return (
    <div style={styles.page}>
      <h2 style={styles.heading}>Lab Manual Management</h2>

      <p style={styles.subtitle}>
        Manage laboratory manuals, practical files and study materials.
      </p>

      {/* DASHBOARD STATISTICS */}

      <div style={styles.stats}>
        <div style={styles.card}>
          <div>Total Materials</div>
          <div style={styles.statNumber}>{materials.length}</div>
        </div>

        <div style={styles.card}>
          <div>Published</div>
          <div style={{ ...styles.statNumber, color: "#16a34a" }}>
            {publishedCount}
          </div>
        </div>

        <div style={styles.card}>
          <div>Drafts</div>
          <div style={{ ...styles.statNumber, color: "#d97706" }}>
            {draftCount}
          </div>
        </div>

        <div style={styles.card}>
          <div>Expired</div>
          <div style={{ ...styles.statNumber, color: "#dc2626" }}>
            {expiredCount}
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTER */}

      <div style={styles.toolbar}>
        <input
          style={{ ...styles.input, flex: 1, minWidth: "200px" }}
          placeholder="Search title, category, lab or subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          style={{ ...styles.input, width: "160px" }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Status</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
          <option value="Archived">Archived</option>
        </select>

        <button style={styles.button} onClick={openAddModal}>
          + Add Material
        </button>
      </div>

      {/* MATERIAL TABLE */}

      <div style={styles.tableWrapper}>
        {loading ? (
          <p style={{ padding: "24px" }}>Loading materials...</p>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Material</th>
                <th style={styles.th}>Category</th>
                <th style={styles.th}>Laboratory</th>
                <th style={styles.th}>Target</th>
                <th style={styles.th}>Publication Date</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredMaterials.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ ...styles.td, textAlign: "center" }}>
                    No lab materials found.
                  </td>
                </tr>
              ) : (
                filteredMaterials.map((material) => (
                  <tr key={material.id}>
                    <td style={styles.td}>
                      <strong>{material.title}</strong>
                      <div style={{ color: "#64748b", marginTop: "4px" }}>
                        {material.subject || "No subject"}
                      </div>
                    </td>

                    <td style={styles.td}>{material.category}</td>

                    <td style={styles.td}>{material.labName}</td>

                    <td style={styles.td}>{material.targetType}</td>

                    <td style={styles.td}>
                      {formatDate(material.publicationDate)}
                    </td>

                    <td style={styles.td}>
                      <span
                        style={{
                          padding: "5px 9px",
                          borderRadius: "20px",
                          fontSize: "12px",
                          fontWeight: "600",
                          background:
                            material.status === "Published"
                              ? "#dcfce7"
                              : material.status === "Archived"
                              ? "#e2e8f0"
                              : "#fef3c7",
                          color:
                            material.status === "Published"
                              ? "#166534"
                              : material.status === "Archived"
                              ? "#475569"
                              : "#92400e",
                        }}
                      >
                        {material.status}
                      </span>
                    </td>

                    <td style={styles.td}>
                      <div style={{ display: "flex", gap: "7px" }}>
                        <button
                          style={styles.secondaryButton}
                          onClick={() => openEditModal(material)}
                        >
                          Edit
                        </button>

                        <button
                          style={{
                            ...styles.secondaryButton,
                            color: "#dc2626",
                          }}
                          onClick={() => handleDelete(material)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* ADD / EDIT MODAL */}

      {showModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h2 style={{ marginTop: 0 }}>
              {editingId ? "Edit Lab Material" : "Add New Lab Material"}
            </h2>

            <form onSubmit={handleSave}>
              <div style={styles.field}>
                <label style={styles.label}>Material Title *</label>
                <input
                  style={styles.input}
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Enter material title"
                  required
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Description</label>
                <textarea
                  style={{ ...styles.input, minHeight: "85px" }}
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe this study material"
                />
              </div>

              <div style={styles.grid}>
                <div style={styles.field}>
                  <label style={styles.label}>Category *</label>
                  <select
                    style={styles.input}
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>Laboratory *</label>
                  <select
                    style={styles.input}
                    name="labId"
                    value={form.labId}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Laboratory</option>
                    {labs.map((lab) => (
                      <option key={lab.id} value={lab.id}>
                        {lab.labName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Subject / Topic</label>
                <input
                  style={styles.input}
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  placeholder="e.g. Computer Hardware"
                />
              </div>

              <h3>Student Access</h3>

              <div style={styles.field}>
                <label style={styles.label}>Assign To *</label>
                <select
                  style={styles.input}
                  value={form.targetType}
                  onChange={(e) => handleTargetChange(e.target.value)}
                >
                  <option value="All Students">All Active Students</option>
                  <option value="Department">Specific Department</option>
                  <option value="Semester">Specific Semester</option>
                  <option value="Individual Students">Individual Students</option>
                </select>
              </div>

              {form.targetType === "Department" && (
                <div style={styles.field}>
                  <label style={styles.label}>Select Department *</label>
                  <select
                    style={styles.input}
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Department</option>
                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {form.targetType === "Semester" && (
                <div style={styles.field}>
                  <label style={styles.label}>Select Semester *</label>
                  <select
                    style={styles.input}
                    name="semester"
                    value={form.semester}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Semester</option>
                    {semesters.map((semester) => (
                      <option key={semester} value={semester}>
                        {semester}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {form.targetType === "Individual Students" && (
                <div style={styles.field}>
                  <label style={styles.label}>
                    Select Students * ({form.assignedStudentIds.length} selected)
                  </label>

                  <div
                    style={{
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      padding: "10px",
                      maxHeight: "180px",
                      overflowY: "auto",
                    }}
                  >
                    {eligibleStudents.length === 0 ? (
                      <p>No active students available.</p>
                    ) : (
                      eligibleStudents.map((student) => (
                        <label
                          key={student.id}
                          style={{
                            display: "flex",
                            gap: "9px",
                            padding: "7px",
                            alignItems: "center",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={form.assignedStudentIds.includes(student.id)}
                            onChange={() => handleStudentSelection(student.id)}
                          />

                          <span>
                            {student.name || student.email}
                            {" "}
                            ({student.rollNumber || student.email})
                          </span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}

              {form.targetType === "All Students" && (
                <p style={{ color: "#64748b", fontSize: "13px" }}>
                  This material will be assigned to all currently active students.
                </p>
              )}

              {form.targetType === "Department" && form.department && (
                <p style={{ color: "#64748b", fontSize: "13px" }}>
                  {eligibleStudents.length} active student(s) will receive access.
                </p>
              )}

              {form.targetType === "Semester" && form.semester && (
                <p style={{ color: "#64748b", fontSize: "13px" }}>
                  {eligibleStudents.length} active student(s) will receive access.
                </p>
              )}

              <h3>Publication Settings</h3>

              <div style={styles.grid}>
                <div style={styles.field}>
                  <label style={styles.label}>Publication Date *</label>
                  <input
                    type="date"
                    style={styles.input}
                    name="publicationDate"
                    value={form.publicationDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>Expiry Date (Optional)</label>
                  <input
                    type="date"
                    style={styles.input}
                    name="expiryDate"
                    value={form.expiryDate}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Publication Status</label>
                <select
                  style={styles.input}
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>
              </div>

              <div
                style={{
                  background: "#eff6ff",
                  color: "#1e40af",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  marginBottom: "18px",
                }}
              >
                File upload through local devices, Google Drive and OneDrive
                will be connected in the upcoming development stages.
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  justifyContent: "flex-end",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={styles.button}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Material"
                    : "Save Material"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
