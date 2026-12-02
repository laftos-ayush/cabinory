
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

const emptyForm = {
  computerId: "",
  computerName: "",
  labId: "",
  processor: "",
  ram: "",
  storage: "",
  operatingSystem: "",
  status: "Working",
  notes: "",
};

export default function Computers() {
  const [computers, setComputers] = useState([]);
  const [laboratories, setLaboratories] = useState([]);

  const [search, setSearch] = useState("");
  const [labFilter, setLabFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [selectedComputer, setSelectedComputer] = useState(null);
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);

  const [maintenanceForm, setMaintenanceForm] = useState({
    title: "",
    description: "",
    maintenanceDate: new Date().toISOString().slice(0, 10),
    technicianName: "",
    cost: "",
    status: "Pending",
    notes: "",
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  // LOAD COMPUTERS AND LABORATORIES
  async function loadData() {
    try {
      setLoading(true);

      const [computerSnapshot, labSnapshot] = await Promise.all([
        getDocs(collection(db, "computers")),
        getDocs(collection(db, "labs")),
      ]);

      const computerData = computerSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      const labData = labSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      setComputers(computerData);
      setLaboratories(labData);
    } catch (error) {
      console.error("Error loading computer data:", error);
      alert("Unable to load computers. Please check your Firestore rules.");
    } finally {
      setLoading(false);
    }
  }

  // FORM INPUT HANDLER
  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // OPEN ADD FORM
  function openAddModal() {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  }

  // OPEN EDIT FORM
  function openEditModal(computer) {
    setEditingId(computer.id);

    setForm({
      computerId: computer.computerId || "",
      computerName: computer.computerName || "",
      labId: computer.labId || "",
      processor: computer.processor || "",
      ram: computer.ram || "",
      storage: computer.storage || "",
      operatingSystem: computer.operatingSystem || "",
      status: computer.status || "Working",
      notes: computer.notes || "",
    });

    setShowModal(true);
  }

  // SAVE COMPUTER
  async function handleSave(e) {
    e.preventDefault();

    if (!form.computerId.trim() || !form.computerName.trim() || !form.labId) {
      alert("Please enter the Computer ID, Computer Name, and Laboratory.");
      return;
    }

    const duplicate = computers.find(
      (computer) =>
        computer.computerId?.toLowerCase() ===
          form.computerId.trim().toLowerCase() &&
        computer.id !== editingId
    );

    if (duplicate) {
      alert("This Computer ID already exists.");
      return;
    }

    const selectedLab = laboratories.find((lab) => lab.id === form.labId);

    if (!selectedLab) {
      alert("Please select a valid laboratory.");
      return;
    }

    const computerData = {
      computerId: form.computerId.trim(),
      computerName: form.computerName.trim(),
      labId: form.labId,
      labName: selectedLab.labName || "Unnamed Lab",
      processor: form.processor.trim(),
      ram: form.ram.trim(),
      storage: form.storage.trim(),
      operatingSystem: form.operatingSystem.trim(),
      status: form.status,
      notes: form.notes.trim(),
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, "computers", editingId), computerData);
        alert("Computer updated successfully.");
      } else {
        await addDoc(collection(db, "computers"), {
          ...computerData,
          createdAt: serverTimestamp(),
        });

        alert("Computer added successfully.");
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadData();
    } catch (error) {
      console.error("Error saving computer:", error);
      alert("Unable to save computer. Please check your Firestore rules.");
    }
  }

  // DELETE COMPUTER
  async function handleDelete(computer) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${computer.computerName}?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "computers", computer.id));

      // Remove related maintenance records
      const maintenanceQuery = query(
        collection(db, "computerMaintenance"),
        where("computerId", "==", computer.id)
      );

      const maintenanceSnapshot = await getDocs(maintenanceQuery);

      await Promise.all(
        maintenanceSnapshot.docs.map((item) =>
          deleteDoc(doc(db, "computerMaintenance", item.id))
        )
      );

      if (selectedComputer?.id === computer.id) {
        setSelectedComputer(null);
        setShowMaintenance(false);
      }

      alert("Computer deleted successfully.");
      await loadData();
    } catch (error) {
      console.error("Error deleting computer:", error);
      alert("Unable to delete computer.");
    }
  }

  // OPEN MAINTENANCE HISTORY
  async function openMaintenance(computer) {
    setSelectedComputer(computer);
    setShowMaintenance(true);
    setShowMaintenanceForm(false);

    await loadMaintenance(computer.id);
  }

  // LOAD MAINTENANCE RECORDS
  async function loadMaintenance(computerId) {
    try {
      const maintenanceQuery = query(
        collection(db, "computerMaintenance"),
        where("computerId", "==", computerId)
      );

      const snapshot = await getDocs(maintenanceQuery);

      const records = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      records.sort((a, b) =>
        (b.maintenanceDate || "").localeCompare(a.maintenanceDate || "")
      );

      setMaintenanceRecords(records);
    } catch (error) {
      console.error("Error loading maintenance:", error);
      alert("Unable to load maintenance history.");
    }
  }

  // SAVE MAINTENANCE RECORD
  async function handleSaveMaintenance(e) {
    e.preventDefault();

    if (!maintenanceForm.title.trim() || !maintenanceForm.maintenanceDate) {
      alert("Please enter a maintenance title and date.");
      return;
    }

    try {
      await addDoc(collection(db, "computerMaintenance"), {
        ...maintenanceForm,
        title: maintenanceForm.title.trim(),
        description: maintenanceForm.description.trim(),
        technicianName: maintenanceForm.technicianName.trim(),
        notes: maintenanceForm.notes.trim(),
        cost: Number(maintenanceForm.cost) || 0,
        computerId: selectedComputer.id,
        computerCode: selectedComputer.computerId,
        computerName: selectedComputer.computerName,
        labId: selectedComputer.labId,
        labName: selectedComputer.labName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      alert("Maintenance record added successfully.");

      setMaintenanceForm({
        title: "",
        description: "",
        maintenanceDate: new Date().toISOString().slice(0, 10),
        technicianName: "",
        cost: "",
        status: "Pending",
        notes: "",
      });

      setShowMaintenanceForm(false);
      await loadMaintenance(selectedComputer.id);
    } catch (error) {
      console.error("Error saving maintenance:", error);
      alert("Unable to save maintenance record.");
    }
  }

  // DELETE MAINTENANCE RECORD
  async function deleteMaintenance(record) {
    if (!window.confirm("Delete this maintenance record?")) return;

    try {
      await deleteDoc(doc(db, "computerMaintenance", record.id));
      await loadMaintenance(selectedComputer.id);
      alert("Maintenance record deleted.");
    } catch (error) {
      console.error(error);
      alert("Unable to delete maintenance record.");
    }
  }

  // FILTER COMPUTERS
  const filteredComputers = useMemo(() => {
    return computers.filter((computer) => {
      const searchMatch = [
        computer.computerId,
        computer.computerName,
        computer.labName,
        computer.processor,
        computer.operatingSystem,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const labMatch =
        labFilter === "All" || computer.labId === labFilter;

      const statusMatch =
        statusFilter === "All" || computer.status === statusFilter;

      return searchMatch && labMatch && statusMatch;
    });
  }, [computers, search, labFilter, statusFilter]);

  // STATISTICS
  const totalComputers = computers.length;

  const workingComputers = computers.filter(
    (item) => item.status === "Working"
  ).length;

  const damagedComputers = computers.filter(
    (item) => item.status === "Damaged"
  ).length;

  const maintenanceComputers = computers.filter(
    (item) => item.status === "Under Maintenance"
  ).length;

  // EXPORT CSV
  function exportCSV() {
    if (computers.length === 0) {
      alert("There are no computers to export.");
      return;
    }

    const headers = [
      "Computer ID",
      "Computer Name",
      "Laboratory",
      "Processor",
      "RAM",
      "Storage",
      "Operating System",
      "Status",
      "Notes",
    ];

    const rows = computers.map((item) => [
      item.computerId,
      item.computerName,
      item.labName,
      item.processor,
      item.ram,
      item.storage,
      item.operatingSystem,
      item.status,
      item.notes,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value || "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "CABINORY_Computers.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  // STYLES
  const inputStyle = {
    width: "100%",
    padding: "11px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    background: "#ffffff",
    color: "#1e293b",
    fontSize: "14px",
    boxSizing: "border-box",
    outline: "none",
  };

  const labelStyle = {
    display: "block",
    fontWeight: "600",
    fontSize: "13px",
    color: "#334155",
    marginBottom: "7px",
  };

  const cardStyle = {
    background: "#ffffff",
    padding: "20px",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
    flex: "1",
    minWidth: "150px",
  };

  const buttonStyle = {
    padding: "9px 14px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "13px",
  };

  function statusColor(status) {
    if (status === "Working") return "#15803d";
    if (status === "Damaged") return "#dc2626";
    return "#d97706";
  }

  return (
    <div style={{ padding: "24px", color: "#1e293b" }}>
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "25px" }}>
            Computer Management
          </h2>

          <p style={{ color: "#64748b", marginTop: "6px" }}>
            Manage laboratory computers and their maintenance records.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            onClick={exportCSV}
            style={{
              ...buttonStyle,
              background: "#e2e8f0",
              color: "#334155",
            }}
          >
            Export CSV
          </button>

          <button
            onClick={openAddModal}
            style={{
              ...buttonStyle,
              background: "#2563eb",
              color: "#ffffff",
            }}
          >
            + Add Computer
          </button>
        </div>
      </div>

      {/* STATISTICS */}
      <div
        style={{
          display: "flex",
          gap: "15px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
      >
        <div style={cardStyle}>
          <p style={{ color: "#64748b", margin: 0 }}>Total Computers</p>
          <h2 style={{ marginBottom: 0 }}>{totalComputers}</h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#15803d", margin: 0 }}>Working</p>
          <h2 style={{ marginBottom: 0, color: "#15803d" }}>
            {workingComputers}
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#dc2626", margin: 0 }}>Damaged</p>
          <h2 style={{ marginBottom: 0, color: "#dc2626" }}>
            {damagedComputers}
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#d97706", margin: 0 }}>Under Maintenance</p>
          <h2 style={{ marginBottom: 0, color: "#d97706" }}>
            {maintenanceComputers}
          </h2>
        </div>
      </div>

      {/* FILTERS */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        <input
          placeholder="Search computer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ ...inputStyle, maxWidth: "300px" }}
        />

        <select
          value={labFilter}
          onChange={(e) => setLabFilter(e.target.value)}
          style={{ ...inputStyle, maxWidth: "220px" }}
        >
          <option value="All">All Laboratories</option>
          {laboratories.map((lab) => (
            <option key={lab.id} value={lab.id}>
              {lab.labName}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ ...inputStyle, maxWidth: "220px" }}
        >
          <option value="All">All Statuses</option>
          <option value="Working">Working</option>
          <option value="Damaged">Damaged</option>
          <option value="Under Maintenance">Under Maintenance</option>
        </select>
      </div>

      {/* COMPUTER TABLE */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          overflowX: "auto",
        }}
      >
        {loading ? (
          <p style={{ padding: "25px" }}>Loading computers...</p>
        ) : (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "950px",
            }}
          >
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                {[
                  "Computer ID",
                  "Computer Name",
                  "Laboratory",
                  "Specifications",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "14px",
                      textAlign: "left",
                      fontSize: "13px",
                      color: "#475569",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredComputers.map((computer) => (
                <tr key={computer.id}>
                  <td style={{ padding: "14px", borderBottom: "1px solid #f1f5f9" }}>
                    <strong>{computer.computerId}</strong>
                  </td>

                  <td style={{ padding: "14px", borderBottom: "1px solid #f1f5f9" }}>
                    {computer.computerName}
                  </td>

                  <td style={{ padding: "14px", borderBottom: "1px solid #f1f5f9" }}>
                    {computer.labName}
                  </td>

                  <td style={{ padding: "14px", borderBottom: "1px solid #f1f5f9" }}>
                    <div>{computer.processor || "—"}</div>
                    <small style={{ color: "#64748b" }}>
                      {computer.ram || "—"} RAM · {computer.storage || "—"}
                    </small>
                  </td>

                  <td style={{ padding: "14px", borderBottom: "1px solid #f1f5f9" }}>
                    <span
                      style={{
                        background: `${statusColor(computer.status)}18`,
                        color: statusColor(computer.status),
                        padding: "5px 9px",
                        borderRadius: "20px",
                        fontSize: "12px",
                        fontWeight: "600",
                      }}
                    >
                      {computer.status}
                    </span>
                  </td>

                  <td style={{ padding: "14px", borderBottom: "1px solid #f1f5f9" }}>
                    <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
                      <button
                        onClick={() => openEditModal(computer)}
                        style={{
                          ...buttonStyle,
                          background: "#dbeafe",
                          color: "#1d4ed8",
                        }}
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => openMaintenance(computer)}
                        style={{
                          ...buttonStyle,
                          background: "#fef3c7",
                          color: "#92400e",
                        }}
                      >
                        Maintenance
                      </button>

                      <button
                        onClick={() => handleDelete(computer)}
                        style={{
                          ...buttonStyle,
                          background: "#fee2e2",
                          color: "#b91c1c",
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredComputers.length === 0 && (
                <tr>
                  <td
                    colSpan="6"
                    style={{
                      padding: "35px",
                      textAlign: "center",
                      color: "#64748b",
                    }}
                  >
                    No computers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* ADD / EDIT COMPUTER MODAL */}
      {showModal && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h3>{editingId ? "Edit Computer" : "Add New Computer"}</h3>

            <form onSubmit={handleSave}>
              <div style={formGrid}>
                <div>
                  <label style={labelStyle}>Computer ID *</label>
                  <input
                    name="computerId"
                    value={form.computerId}
                    onChange={handleChange}
                    style={inputStyle}
                    placeholder="Example: COMP-001"
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Computer Name *</label>
                  <input
                    name="computerName"
                    value={form.computerName}
                    onChange={handleChange}
                    style={inputStyle}
                    placeholder="Example: Desktop 01"
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Laboratory *</label>
                  <select
                    name="labId"
                    value={form.labId}
                    onChange={handleChange}
                    style={inputStyle}
                    required
                  >
                    <option value="">Select Laboratory</option>
                    {laboratories.map((lab) => (
                      <option key={lab.id} value={lab.id}>
                        {lab.labName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Processor / CPU</label>
                  <input
                    name="processor"
                    value={form.processor}
                    onChange={handleChange}
                    style={inputStyle}
                    placeholder="Example: Intel Core i5"
                  />
                </div>

                <div>
                  <label style={labelStyle}>RAM</label>
                  <input
                    name="ram"
                    value={form.ram}
                    onChange={handleChange}
                    style={inputStyle}
                    placeholder="Example: 8 GB"
                  />
                </div>

                <div>
                  <label style={labelStyle}>Storage</label>
                  <input
                    name="storage"
                    value={form.storage}
                    onChange={handleChange}
                    style={inputStyle}
                    placeholder="Example: 512 GB SSD"
                  />
                </div>

                <div>
                  <label style={labelStyle}>Operating System</label>
                  <input
                    name="operatingSystem"
                    value={form.operatingSystem}
                    onChange={handleChange}
                    style={inputStyle}
                    placeholder="Example: Windows 11"
                  />
                </div>

                <div>
                  <label style={labelStyle}>Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    style={inputStyle}
                  >
                    <option value="Working">Working</option>
                    <option value="Damaged">Damaged</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={labelStyle}>Additional Notes</label>
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    style={{ ...inputStyle, minHeight: "80px" }}
                    placeholder="Additional information..."
                  />
                </div>
              </div>

              <div style={modalActions}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    ...buttonStyle,
                    background: "#e2e8f0",
                    color: "#334155",
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={{
                    ...buttonStyle,
                    background: "#2563eb",
                    color: "#ffffff",
                  }}
                >
                  {editingId ? "Update Computer" : "Save Computer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MAINTENANCE HISTORY MODAL */}
      {showMaintenance && selectedComputer && (
        <div style={modalOverlay}>
          <div style={{ ...modalBox, maxWidth: "850px" }}>
            <div style={modalHeader}>
              <div>
                <h3 style={{ margin: 0 }}>Maintenance History</h3>
                <p style={{ color: "#64748b", marginBottom: 0 }}>
                  {selectedComputer.computerName} ({selectedComputer.computerId})
                </p>
              </div>

              <button
                onClick={() => {
                  setShowMaintenance(false);
                  setShowMaintenanceForm(false);
                }}
                style={{
                  ...buttonStyle,
                  background: "#e2e8f0",
                  color: "#334155",
                }}
              >
                Close
              </button>
            </div>

            <button
              onClick={() => setShowMaintenanceForm(!showMaintenanceForm)}
              style={{
                ...buttonStyle,
                background: "#2563eb",
                color: "#ffffff",
                margin: "18px 0",
              }}
            >
              + Add Maintenance Record
            </button>

            {showMaintenanceForm && (
              <form onSubmit={handleSaveMaintenance} style={maintenanceFormBox}>
                <h4>Add Maintenance Record</h4>

                <div style={formGrid}>
                  <div>
                    <label style={labelStyle}>Maintenance Title *</label>
                    <input
                      style={inputStyle}
                      value={maintenanceForm.title}
                      onChange={(e) =>
                        setMaintenanceForm({
                          ...maintenanceForm,
                          title: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Maintenance Date *</label>
                    <input
                      type="date"
                      style={inputStyle}
                      value={maintenanceForm.maintenanceDate}
                      onChange={(e) =>
                        setMaintenanceForm({
                          ...maintenanceForm,
                          maintenanceDate: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Technician Name</label>
                    <input
                      style={inputStyle}
                      value={maintenanceForm.technicianName}
                      onChange={(e) =>
                        setMaintenanceForm({
                          ...maintenanceForm,
                          technicianName: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Cost</label>
                    <input
                      type="number"
                      min="0"
                      style={inputStyle}
                      value={maintenanceForm.cost}
                      onChange={(e) =>
                        setMaintenanceForm({
                          ...maintenanceForm,
                          cost: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Status</label>
                    <select
                      style={inputStyle}
                      value={maintenanceForm.status}
                      onChange={(e) =>
                        setMaintenanceForm({
                          ...maintenanceForm,
                          status: e.target.value,
                        })
                      }
                    >
                      <option>Pending</option>
                      <option>In Progress</option>
                      <option>Completed</option>
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>Description</label>
                    <input
                      style={inputStyle}
                      value={maintenanceForm.description}
                      onChange={(e) =>
                        setMaintenanceForm({
                          ...maintenanceForm,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={labelStyle}>Notes</label>
                    <textarea
                      style={{ ...inputStyle, minHeight: "65px" }}
                      value={maintenanceForm.notes}
                      onChange={(e) =>
                        setMaintenanceForm({
                          ...maintenanceForm,
                          notes: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div style={modalActions}>
                  <button
                    type="button"
                    onClick={() => setShowMaintenanceForm(false)}
                    style={{
                      ...buttonStyle,
                      background: "#e2e8f0",
                      color: "#334155",
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    style={{
                      ...buttonStyle,
                      background: "#2563eb",
                      color: "#ffffff",
                    }}
                  >
                    Save Record
                  </button>
                </div>
              </form>
            )}

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "600px" }}>
                <thead>
                  <tr style={{ background: "#f8fafc" }}>
                    {["Title", "Date", "Technician", "Cost", "Status", "Action"].map(
                      (heading) => (
                        <th
                          key={heading}
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            fontSize: "12px",
                            borderBottom: "1px solid #e2e8f0",
                          }}
                        >
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>

                <tbody>
                  {maintenanceRecords.map((record) => (
                    <tr key={record.id}>
                      <td style={tableCell}>{record.title}</td>
                      <td style={tableCell}>{record.maintenanceDate}</td>
                      <td style={tableCell}>{record.technicianName || "—"}</td>
                      <td style={tableCell}>₹{record.cost || 0}</td>
                      <td style={tableCell}>{record.status}</td>
                      <td style={tableCell}>
                        <button
                          onClick={() => deleteMaintenance(record)}
                          style={{
                            ...buttonStyle,
                            background: "#fee2e2",
                            color: "#b91c1c",
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}

                  {maintenanceRecords.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ ...tableCell, textAlign: "center" }}>
                        No maintenance records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const modalOverlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(15, 23, 42, 0.55)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "20px",
  zIndex: 1000,
  overflowY: "auto",
};

const modalBox = {
  background: "#ffffff",
  color: "#1e293b",
  width: "100%",
  maxWidth: "750px",
  maxHeight: "90vh",
  overflowY: "auto",
  padding: "25px",
  borderRadius: "14px",
  boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
};

const formGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "16px",
};

const modalActions = {
  display: "flex",
  justifyContent: "flex-end",
  gap: "10px",
  marginTop: "22px",
};

const modalHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "12px",
};

const maintenanceFormBox = {
  background: "#f8fafc",
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
  padding: "18px",
  marginBottom: "20px",
};

const tableCell = {
  padding: "12px",
  borderBottom: "1px solid #f1f5f9",
  fontSize: "13px",
};
