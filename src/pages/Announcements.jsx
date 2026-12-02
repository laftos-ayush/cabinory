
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

const initialForm = {
  title: "",
  description: "",
  category: "General",
  priority: "Normal",
  targetType: "All Students",
  department: "",
  semester: "",
  assignedStudentIds: [],
  publicationDate: new Date().toLocaleDateString("en-CA"),
  expiryDate: "",
  status: "Draft",
};

const inputStyle = {
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  background: "#ffffff",
  color: "#1e293b",
  fontSize: "14px",
  outline: "none",
  boxSizing: "border-box",
};

const labelStyle = {
  display: "block",
  marginBottom: "7px",
  color: "#334155",
  fontWeight: "600",
  fontSize: "13px",
};

const buttonStyle = {
  padding: "9px 15px",
  border: "none",
  borderRadius: "7px",
  cursor: "pointer",
  fontWeight: "600",
  fontSize: "13px",
};

function formatDate(date) {
  if (!date) return "—";

  const parts = date.split("-");
  if (parts.length !== 3) return date;

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getAnnouncementStatus(announcement) {
  const today = new Date().toLocaleDateString("en-CA");

  if (
    announcement.expiryDate &&
    announcement.expiryDate < today
  ) {
    return "Expired";
  }

  if (
    announcement.publicationDate &&
    announcement.publicationDate > today
  ) {
    return "Scheduled";
  }

  return announcement.status;
}

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [students, setStudents] = useState([]);
  const [reads, setReads] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

  const [form, setForm] = useState(initialForm);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      const [announcementSnapshot, studentSnapshot, readSnapshot] =
        await Promise.all([
          getDocs(collection(db, "announcements")),
          getDocs(collection(db, "users")),
          getDocs(collection(db, "announcementReads")),
        ]);

      const announcementList = announcementSnapshot.docs.map((item) => ({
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

      const readList = readSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      setAnnouncements(announcementList);
      setStudents(studentList);
      setReads(readList);
    } catch (error) {
      console.error("Error loading announcements:", error);
      alert("Unable to load announcements. Please check your connection and Firestore rules.");
    } finally {
      setLoading(false);
    }
  }

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openAddModal() {
    setEditingId(null);
    setForm({ ...initialForm });
    setShowModal(true);
  }

  function openEditModal(announcement) {
    setEditingId(announcement.id);

    setForm({
      title: announcement.title || "",
      description: announcement.description || "",
      category: announcement.category || "General",
      priority: announcement.priority || "Normal",
      targetType: announcement.targetType || "All Students",
      department: announcement.department || "",
      semester: announcement.semester || "",
      assignedStudentIds: announcement.assignedStudentIds || [],
      publicationDate:
        announcement.publicationDate || new Date().toLocaleDateString("en-CA"),
      expiryDate: announcement.expiryDate || "",
      status: announcement.status || "Draft",
    });

    setShowModal(true);
  }

  function getTargetStudents() {
    if (form.targetType === "All Students") {
      return students;
    }

    if (form.targetType === "Department") {
      return students.filter(
        (student) => student.department === form.department
      );
    }

    if (form.targetType === "Semester") {
      return students.filter(
        (student) => String(student.semester) === String(form.semester)
      );
    }

    if (form.targetType === "Individual Students") {
      return students.filter((student) =>
        form.assignedStudentIds.includes(student.id)
      );
    }

    return [];
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!form.title.trim()) {
      alert("Please enter an announcement title.");
      return;
    }

    if (!form.description.trim()) {
      alert("Please enter the announcement description.");
      return;
    }

    if (!form.publicationDate) {
      alert("Please select a publication date.");
      return;
    }

    if (
      form.expiryDate &&
      form.expiryDate < form.publicationDate
    ) {
      alert("Expiry date cannot be earlier than the publication date.");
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

    const targetStudents = getTargetStudents();

    if (targetStudents.length === 0) {
      alert("No active students were found for this target audience.");
      return;
    }

    const assignedStudentIds = targetStudents.map(
      (student) => student.id
    );

    const announcementData = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      priority: form.priority,
      targetType: form.targetType,
      department:
        form.targetType === "Department" ? form.department : "",
      semester:
        form.targetType === "Semester" ? form.semester : "",
      assignedStudentIds,
      publicationDate: form.publicationDate,
      expiryDate: form.expiryDate || "",
      status: form.status,
      updatedAt: serverTimestamp(),
    };

    try {
      setSaving(true);

      if (editingId) {
        await updateDoc(
          doc(db, "announcements", editingId),
          announcementData
        );
      } else {
        await addDoc(collection(db, "announcements"), {
          ...announcementData,
          createdAt: serverTimestamp(),
        });
      }

      setShowModal(false);
      setEditingId(null);
      setForm({ ...initialForm });

      await loadData();

      alert(
        editingId
          ? "Announcement updated successfully!"
          : "Announcement created successfully!"
      );
    } catch (error) {
      console.error("Error saving announcement:", error);
      alert("Unable to save announcement. Please check Firestore permissions.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(announcement) {
    const confirmed = window.confirm(
      `Delete "${announcement.title}"?\n\nIts read records will also be deleted.`
    );

    if (!confirmed) return;

    try {
      const readQuery = query(
        collection(db, "announcementReads"),
        where("announcementId", "==", announcement.id)
      );

      const readSnapshot = await getDocs(readQuery);

      await Promise.all(
        readSnapshot.docs.map((item) =>
          deleteDoc(doc(db, "announcementReads", item.id))
        )
      );

      await deleteDoc(doc(db, "announcements", announcement.id));

      await loadData();

      if (selectedAnnouncement?.id === announcement.id) {
        setSelectedAnnouncement(null);
      }

      alert("Announcement deleted successfully!");
    } catch (error) {
      console.error("Error deleting announcement:", error);
      alert("Unable to delete announcement.");
    }
  }

  function getReadRecords(announcement) {
    return reads.filter(
      (read) => read.announcementId === announcement.id
    );
  }

  function getReadCount(announcement) {
    return getReadRecords(announcement).length;
  }

  function getUnreadStudents(announcement) {
    const readStudentIds = new Set(
      getReadRecords(announcement).map((read) => read.studentId)
    );

    return (announcement.assignedStudentIds || [])
      .filter((studentId) => !readStudentIds.has(studentId))
      .map((studentId) =>
        students.find((student) => student.id === studentId)
      )
      .filter(Boolean);
  }

  function getReadStudents(announcement) {
    return getReadRecords(announcement).map((read) => {
      const student = students.find(
        (item) => item.id === read.studentId
      );

      return {
        ...read,
        displayName:
          read.studentName ||
          student?.fullName ||
          student?.name ||
          student?.email ||
          "Student",
        email: student?.email || "",
      };
    });
  }

  const departments = useMemo(
    () =>
      [...new Set(
        students.map((student) => student.department).filter(Boolean)
      )].sort(),
    [students]
  );

  const semesters = useMemo(
    () =>
      [...new Set(
        students
          .map((student) => student.semester)
          .filter((semester) => semester !== undefined && semester !== null && semester !== "")
          .map(String)
      )].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [students]
  );

  const filteredAnnouncements = announcements.filter((announcement) => {
    const matchesSearch =
      announcement.title?.toLowerCase().includes(search.toLowerCase()) ||
      announcement.description?.toLowerCase().includes(search.toLowerCase()) ||
      announcement.category?.toLowerCase().includes(search.toLowerCase());

    const currentStatus = getAnnouncementStatus(announcement);

    const matchesStatus =
      statusFilter === "All" || currentStatus === statusFilter;

    const matchesPriority =
      priorityFilter === "All" ||
      announcement.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const stats = {
    total: announcements.length,
    published: announcements.filter(
      (item) => getAnnouncementStatus(item) === "Published"
    ).length,
    drafts: announcements.filter(
      (item) => item.status === "Draft"
    ).length,
    scheduled: announcements.filter(
      (item) => getAnnouncementStatus(item) === "Scheduled"
    ).length,
    expired: announcements.filter(
      (item) => getAnnouncementStatus(item) === "Expired"
    ).length,
  };

  function statusColor(status) {
    if (status === "Published") return "#15803d";
    if (status === "Expired") return "#dc2626";
    if (status === "Scheduled") return "#2563eb";
    return "#64748b";
  }

  function priorityColor(priority) {
    if (priority === "Urgent") return "#dc2626";
    if (priority === "Important") return "#d97706";
    return "#64748b";
  }

  const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "18px",
  };

  const modalOverlay = {
    position: "fixed",
    inset: 0,
    background: "rgba(15, 23, 42, 0.55)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    zIndex: 1000,
    overflowY: "auto",
  };

  const modalStyle = {
    background: "#ffffff",
    borderRadius: "14px",
    padding: "24px",
    width: "100%",
    maxWidth: "720px",
    maxHeight: "90vh",
    overflowY: "auto",
    boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
  };

  return (
    <div style={{ padding: "24px", color: "#1e293b" }}>
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "15px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "25px" }}>
            Announcements
          </h2>
          <p style={{ margin: "7px 0 0", color: "#64748b" }}>
            Create and manage student announcements.
          </p>
        </div>

        <button
          onClick={openAddModal}
          style={{
            ...buttonStyle,
            background: "#2563eb",
            color: "#ffffff",
            padding: "12px 18px",
          }}
        >
          + Create Announcement
        </button>
      </div>

      {/* STATISTICS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
          gap: "14px",
          marginBottom: "24px",
        }}
      >
        {[
          ["Total Announcements", stats.total, "#2563eb"],
          ["Published", stats.published, "#15803d"],
          ["Drafts", stats.drafts, "#64748b"],
          ["Scheduled", stats.scheduled, "#2563eb"],
          ["Expired", stats.expired, "#dc2626"],
        ].map(([title, value, color]) => (
          <div key={title} style={cardStyle}>
            <p style={{ color: "#64748b", margin: 0, fontSize: "13px" }}>
              {title}
            </p>
            <h2 style={{ color, margin: "10px 0 0", fontSize: "26px" }}>
              {value}
            </h2>
          </div>
        ))}
      </div>

      {/* FILTERS */}
      <div
        style={{
          ...cardStyle,
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <input
          style={{ ...inputStyle, flex: "1 1 220px" }}
          placeholder="Search announcements..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          style={{ ...inputStyle, width: "auto", minWidth: "150px" }}
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Expired">Expired</option>
        </select>

        <select
          style={{ ...inputStyle, width: "auto", minWidth: "150px" }}
          value={priorityFilter}
          onChange={(event) => setPriorityFilter(event.target.value)}
        >
          <option value="All">All Priorities</option>
          <option value="Normal">Normal</option>
          <option value="Important">Important</option>
          <option value="Urgent">Urgent</option>
        </select>
      </div>

      {/* ANNOUNCEMENTS TABLE */}
      <div style={{ ...cardStyle, overflowX: "auto" }}>
        {loading ? (
          <p style={{ textAlign: "center", padding: "30px" }}>
            Loading announcements...
          </p>
        ) : filteredAnnouncements.length === 0 ? (
          <p style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>
            No announcements found.
          </p>
        ) : (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "850px",
              fontSize: "13px",
            }}
          >
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                {[
                  "Announcement",
                  "Category",
                  "Priority",
                  "Audience",
                  "Publication",
                  "Status",
                  "Read",
                  "Actions",
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "13px 10px",
                      borderBottom: "1px solid #e2e8f0",
                      color: "#475569",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredAnnouncements.map((announcement) => {
                const status = getAnnouncementStatus(announcement);
                const readCount = getReadCount(announcement);
                const assignedCount =
                  announcement.assignedStudentIds?.length || 0;

                return (
                  <tr key={announcement.id}>
                    <td style={{ padding: "14px 10px", borderBottom: "1px solid #f1f5f9" }}>
                      <strong>{announcement.title}</strong>
                      <p style={{ margin: "5px 0 0", color: "#64748b" }}>
                        {announcement.description?.slice(0, 65)}
                        {announcement.description?.length > 65 ? "..." : ""}
                      </p>
                    </td>

                    <td style={{ padding: "14px 10px", borderBottom: "1px solid #f1f5f9" }}>
                      {announcement.category}
                    </td>

                    <td style={{ padding: "14px 10px", borderBottom: "1px solid #f1f5f9" }}>
                      <span style={{ color: priorityColor(announcement.priority), fontWeight: "700" }}>
                        {announcement.priority}
                      </span>
                    </td>

                    <td style={{ padding: "14px 10px", borderBottom: "1px solid #f1f5f9" }}>
                      {announcement.targetType}
                      <br />
                      <span style={{ color: "#64748b" }}>
                        {assignedCount} students
                      </span>
                    </td>

                    <td style={{ padding: "14px 10px", borderBottom: "1px solid #f1f5f9" }}>
                      {formatDate(announcement.publicationDate)}
                    </td>

                    <td style={{ padding: "14px 10px", borderBottom: "1px solid #f1f5f9" }}>
                      <span style={{ color: statusColor(status), fontWeight: "700" }}>
                        {status}
                      </span>
                    </td>

                    <td style={{ padding: "14px 10px", borderBottom: "1px solid #f1f5f9" }}>
                      {readCount}/{assignedCount}
                    </td>

                    <td style={{ padding: "14px 10px", borderBottom: "1px solid #f1f5f9" }}>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          onClick={() => setSelectedAnnouncement(announcement)}
                          style={{ ...buttonStyle, background: "#e0f2fe", color: "#0369a1" }}
                        >
                          Reads
                        </button>

                        <button
                          onClick={() => openEditModal(announcement)}
                          style={{ ...buttonStyle, background: "#fef3c7", color: "#92400e" }}
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(announcement)}
                          style={{ ...buttonStyle, background: "#fee2e2", color: "#b91c1c" }}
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
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div style={modalOverlay}>
          <div style={modalStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h2 style={{ margin: 0 }}>
                {editingId ? "Edit Announcement" : "Create Announcement"}
              </h2>

              <button
                onClick={() => setShowModal(false)}
                style={{ ...buttonStyle, background: "#f1f5f9", color: "#334155" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={labelStyle}>Announcement Title *</label>
                  <input
                    style={inputStyle}
                    value={form.title}
                    onChange={(event) => updateForm("title", event.target.value)}
                    placeholder="Enter announcement title"
                    required
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={labelStyle}>Description *</label>
                  <textarea
                    style={{ ...inputStyle, minHeight: "110px", resize: "vertical" }}
                    value={form.description}
                    onChange={(event) => updateForm("description", event.target.value)}
                    placeholder="Write the announcement details..."
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Category</label>
                  <select
                    style={inputStyle}
                    value={form.category}
                    onChange={(event) => updateForm("category", event.target.value)}
                  >
                    <option>General</option>
                    <option>Academic</option>
                    <option>Laboratory</option>
                    <option>Examination</option>
                    <option>Event</option>
                    <option>Maintenance</option>
                    <option>Important Notice</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Priority</label>
                  <select
                    style={inputStyle}
                    value={form.priority}
                    onChange={(event) => updateForm("priority", event.target.value)}
                  >
                    <option>Normal</option>
                    <option>Important</option>
                    <option>Urgent</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Target Audience *</label>
                  <select
                    style={inputStyle}
                    value={form.targetType}
                    onChange={(event) => {
                      setForm((previous) => ({
                        ...previous,
                        targetType: event.target.value,
                        department: "",
                        semester: "",
                        assignedStudentIds: [],
                      }));
                    }}
                  >
                    <option>All Students</option>
                    <option>Department</option>
                    <option>Semester</option>
                    <option>Individual Students</option>
                  </select>
                </div>

                {form.targetType === "Department" && (
                  <div>
                    <label style={labelStyle}>Select Department *</label>
                    <select
                      style={inputStyle}
                      value={form.department}
                      onChange={(event) => updateForm("department", event.target.value)}
                    >
                      <option value="">Select department</option>
                      {departments.map((department) => (
                        <option key={department} value={department}>
                          {department}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {form.targetType === "Semester" && (
                  <div>
                    <label style={labelStyle}>Select Semester *</label>
                    <select
                      style={inputStyle}
                      value={form.semester}
                      onChange={(event) => updateForm("semester", event.target.value)}
                    >
                      <option value="">Select semester</option>
                      {semesters.map((semester) => (
                        <option key={semester} value={semester}>
                          Semester {semester}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {form.targetType === "Individual Students" && (
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={labelStyle}>Select Students *</label>

                    <div style={{ border: "1px solid #cbd5e1", borderRadius: "8px", padding: "12px", maxHeight: "190px", overflowY: "auto" }}>
                      {students.length === 0 ? (
                        <p style={{ color: "#64748b" }}>No active students found.</p>
                      ) : (
                        students.map((student) => {
                          const studentName =
                            student.fullName ||
                            student.name ||
                            student.email ||
                            student.id;

                          return (
                            <label
                              key={student.id}
                              style={{ display: "flex", alignItems: "center", gap: "9px", padding: "7px 2px", cursor: "pointer", color: "#334155" }}
                            >
                              <input
                                type="checkbox"
                                checked={form.assignedStudentIds.includes(student.id)}
                                onChange={(event) => {
                                  const updated = event.target.checked
                                    ? [...form.assignedStudentIds, student.id]
                                    : form.assignedStudentIds.filter((id) => id !== student.id);

                                  updateForm("assignedStudentIds", updated);
                                }}
                              />
                              <span>
                                {studentName}
                                {student.rollNumber ? ` (${student.rollNumber})` : ""}
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>

                    <p style={{ color: "#64748b", fontSize: "12px" }}>
                      Selected: {form.assignedStudentIds.length} student(s)
                    </p>
                  </div>
                )}

                <div>
                  <label style={labelStyle}>Publication Date *</label>
                  <input
                    type="date"
                    style={inputStyle}
                    value={form.publicationDate}
                    onChange={(event) => updateForm("publicationDate", event.target.value)}
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Expiry Date (Optional)</label>
                  <input
                    type="date"
                    style={inputStyle}
                    value={form.expiryDate}
                    min={form.publicationDate}
                    onChange={(event) => updateForm("expiryDate", event.target.value)}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Status</label>
                  <select
                    style={inputStyle}
                    value={form.status}
                    onChange={(event) => updateForm("status", event.target.value)}
                  >
                    <option>Draft</option>
                    <option>Published</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "24px" }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ ...buttonStyle, background: "#e2e8f0", color: "#334155", padding: "11px 18px" }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  style={{ ...buttonStyle, background: "#2563eb", color: "#ffffff", padding: "11px 20px", opacity: saving ? 0.7 : 1 }}
                >
                  {saving ? "Saving..." : editingId ? "Update Announcement" : "Create Announcement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* READ / UNREAD DETAILS MODAL */}
      {selectedAnnouncement && (
        <div style={modalOverlay}>
          <div style={modalStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
              <h2 style={{ margin: 0 }}>Announcement Read Status</h2>
              <button
                onClick={() => setSelectedAnnouncement(null)}
                style={{ ...buttonStyle, background: "#f1f5f9", color: "#334155" }}
              >
                ✕
              </button>
            </div>

            <h3 style={{ marginBottom: "6px" }}>
              {selectedAnnouncement.title}
            </h3>

            <p style={{ color: "#64748b", marginTop: 0 }}>
              {getReadCount(selectedAnnouncement)} of{" "}
              {selectedAnnouncement.assignedStudentIds?.length || 0} students have read this announcement.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "12px", margin: "18px 0" }}>
              <div style={{ ...cardStyle, background: "#f0fdf4" }}>
                <strong style={{ color: "#15803d" }}>
                  {getReadCount(selectedAnnouncement)}
                </strong>
                <p style={{ margin: "5px 0 0", fontSize: "13px" }}>Read</p>
              </div>

              <div style={{ ...cardStyle, background: "#fff7ed" }}>
                <strong style={{ color: "#c2410c" }}>
                  {getUnreadStudents(selectedAnnouncement).length}
                </strong>
                <p style={{ margin: "5px 0 0", fontSize: "13px" }}>Unread</p>
              </div>
            </div>

            <h3>Students Who Have Read</h3>

            <div style={{ maxHeight: "180px", overflowY: "auto", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "10px" }}>
              {getReadStudents(selectedAnnouncement).length === 0 ? (
                <p style={{ color: "#64748b" }}>No students have read this announcement yet.</p>
              ) : (
                getReadStudents(selectedAnnouncement).map((read) => (
                  <div key={read.id} style={{ padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
                    <strong>{read.displayName}</strong>
                    <p style={{ margin: "3px 0 0", color: "#64748b", fontSize: "12px" }}>
                      {read.email}
                      {read.readAt?.toDate
                        ? ` • ${read.readAt.toDate().toLocaleString()}`
                        : ""}
                    </p>
                  </div>
                ))
              )}
            </div>

            <h3 style={{ marginTop: "22px" }}>Students Who Have Not Read</h3>

            <div style={{ maxHeight: "180px", overflowY: "auto", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "10px" }}>
              {getUnreadStudents(selectedAnnouncement).length === 0 ? (
                <p style={{ color: "#15803d" }}>All assigned students have read this announcement.</p>
              ) : (
                getUnreadStudents(selectedAnnouncement).map((student) => (
                  <div key={student.id} style={{ padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
                    <strong>
                      {student.fullName || student.name || student.email || "Student"}
                    </strong>
                    <p style={{ margin: "3px 0 0", color: "#64748b", fontSize: "12px" }}>
                      {student.email || ""}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div style={{ textAlign: "right", marginTop: "20px" }}>
              <button
                onClick={() => setSelectedAnnouncement(null)}
                style={{ ...buttonStyle, background: "#2563eb", color: "#ffffff", padding: "10px 20px" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
