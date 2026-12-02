
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../firebase/config";

const emptyForm = {
  maintenanceTitle: "",
  equipmentDocId: "",
  description: "",
  maintenanceDate: new Date().toISOString().slice(0, 10),
  technicianName: "",
  cost: "0",
  priority: "Medium",
  status: "Pending",
};

export default function LabMaintenance({ lab, onClose }) {
  const [records, setRecords] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingRecord, setEditingRecord] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const maintenanceRef = collection(
    db,
    "labs",
    lab.id,
    "maintenance"
  );

  async function loadData() {
    try {
      setLoading(true);
      setMessage("");

      const [maintenanceSnapshot, equipmentSnapshot] =
        await Promise.all([
          getDocs(maintenanceRef),
          getDocs(collection(db, "labs", lab.id, "equipment")),
        ]);

      const maintenanceList = maintenanceSnapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      maintenanceList.sort((a, b) =>
        (b.maintenanceDate || "").localeCompare(
          a.maintenanceDate || ""
        )
      );

      setRecords(maintenanceList);

      setEquipment(
        equipmentSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );
    } catch (err) {
      console.error(err);
      setMessage("Unable to load maintenance records. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lab.id]);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddForm() {
    setEditingRecord(null);
    setForm(emptyForm);
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(record) {
    setEditingRecord(record);

    setForm({
      maintenanceTitle: record.maintenanceTitle || "",
      equipmentDocId: record.equipmentDocId || "",
      description: record.description || "",
      maintenanceDate: record.maintenanceDate || "",
      technicianName: record.technicianName || "",
      cost: String(record.cost ?? 0),
      priority: record.priority || "Medium",
      status: record.status || "Pending",
    });

    setMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingRecord(null);
    setForm(emptyForm);
  }

  async function handleSave(e) {
    e.preventDefault();

    if (!form.maintenanceTitle.trim()) {
      setMessage("Please enter a maintenance title.");
      return;
    }

    if (!form.maintenanceDate) {
      setMessage("Please select a maintenance date.");
      return;
    }

    const cost = Number(form.cost);

    if (!Number.isFinite(cost) || cost < 0) {
      setMessage("Cost must be zero or a positive number.");
      return;
    }

    const selectedEquipment = equipment.find(
      (item) => item.id === form.equipmentDocId
    );

    const maintenanceData = {
      maintenanceTitle: form.maintenanceTitle.trim(),
      equipmentDocId: form.equipmentDocId,
      equipmentName: selectedEquipment
        ? selectedEquipment.equipmentName || "Unnamed equipment"
        : "Whole Laboratory",
      equipmentId: selectedEquipment
        ? selectedEquipment.equipmentId || ""
        : "",
      description: form.description.trim(),
      maintenanceDate: form.maintenanceDate,
      technicianName: form.technicianName.trim(),
      cost,
      priority: form.priority,
      status: form.status,
      updatedAt: new Date().toISOString(),
    };

    try {
      setSaving(true);
      setMessage("");

      if (editingRecord) {
        await updateDoc(
          doc(db, "labs", lab.id, "maintenance", editingRecord.id),
          maintenanceData
        );
      } else {
        await addDoc(maintenanceRef, {
          ...maintenanceData,
          createdAt: new Date().toISOString(),
        });
      }

      closeForm();
      setMessage(
        editingRecord
          ? "Maintenance record updated successfully."
          : "Maintenance record added successfully."
      );

      await loadData();
    } catch (err) {
      console.error(err);
      setMessage("Unable to save the maintenance record.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(record) {
    const confirmed = window.confirm(
      `Delete the maintenance record "${record.maintenanceTitle}"?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(
        doc(db, "labs", lab.id, "maintenance", record.id)
      );

      setMessage("Maintenance record deleted successfully.");
      await loadData();
    } catch (err) {
      console.error(err);
      setMessage("Unable to delete the maintenance record.");
    }
  }

  const filteredRecords = records.filter((record) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (record.maintenanceTitle || "")
        .toLowerCase()
        .includes(searchText) ||
      (record.equipmentName || "")
        .toLowerCase()
        .includes(searchText) ||
      (record.technicianName || "")
        .toLowerCase()
        .includes(searchText) ||
      (record.description || "")
        .toLowerCase()
        .includes(searchText);

    const matchesStatus =
      statusFilter === "All" || record.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const pendingCount = records.filter(
    (record) => record.status === "Pending"
  ).length;

  const inProgressCount = records.filter(
    (record) => record.status === "In Progress"
  ).length;

  const completedCount = records.filter(
    (record) => record.status === "Completed"
  ).length;

  const totalCost = records.reduce(
    (total, record) => total + Number(record.cost || 0),
    0
  );

  return (
    <div className="maintenance-overlay" onClick={onClose}>
      <div
        className="maintenance-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="maintenance-header">
          <div>
            <h2>Maintenance History</h2>
            <p>
              {lab.labName} ({lab.labNumber})
            </p>
          </div>

          <button
            type="button"
            className="maintenance-close"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {message && (
          <div className="maintenance-message">{message}</div>
        )}

        <div className="maintenance-stats">
          <div>
            <span>Total Records</span>
            <strong>{records.length}</strong>
          </div>

          <div>
            <span>Pending</span>
            <strong>{pendingCount}</strong>
          </div>

          <div>
            <span>In Progress</span>
            <strong>{inProgressCount}</strong>
          </div>

          <div>
            <span>Completed</span>
            <strong>{completedCount}</strong>
          </div>

          <div>
            <span>Total Cost</span>
            <strong>₹{totalCost.toFixed(2)}</strong>
          </div>
        </div>

        <div className="maintenance-toolbar">
          <input
            type="text"
            placeholder="Search title, equipment or technician..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <button
            type="button"
            className="maintenance-add"
            onClick={openAddForm}
          >
            + Add Record
          </button>
        </div>

        {showForm && (
          <form className="maintenance-form" onSubmit={handleSave}>
            <h3>
              {editingRecord
                ? "Edit Maintenance Record"
                : "Add Maintenance Record"}
            </h3>

            <label>Maintenance Title *</label>
            <input
              name="maintenanceTitle"
              value={form.maintenanceTitle}
              onChange={handleChange}
              placeholder="Example: Computer repair"
              required
            />

            <label>Related Equipment</label>
            <select
              name="equipmentDocId"
              value={form.equipmentDocId}
              onChange={handleChange}
            >
              <option value="">Whole Laboratory / General</option>
              {equipment.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.equipmentName} ({item.equipmentId || "No ID"})
                </option>
              ))}
            </select>

            <label>Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows="3"
              placeholder="Describe the repair or maintenance work..."
            />

            <label>Maintenance Date *</label>
            <input
              type="date"
              name="maintenanceDate"
              value={form.maintenanceDate}
              onChange={handleChange}
              required
            />

            <label>Technician Name</label>
            <input
              name="technicianName"
              value={form.technicianName}
              onChange={handleChange}
              placeholder="Enter technician name"
            />

            <label>Cost (₹)</label>
            <input
              type="number"
              name="cost"
              min="0"
              step="0.01"
              value={form.cost}
              onChange={handleChange}
            />

            <label>Priority</label>
            <select
              name="priority"
              value={form.priority}
              onChange={handleChange}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>

            <label>Status</label>
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <div className="maintenance-actions">
              <button
                type="button"
                className="maintenance-cancel"
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="maintenance-save"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingRecord
                  ? "Update Record"
                  : "Save Record"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="maintenance-empty">Loading maintenance records...</p>
        ) : filteredRecords.length === 0 ? (
          <p className="maintenance-empty">
            No maintenance records found. Click Add Record to create one.
          </p>
        ) : (
          <div className="maintenance-table-wrapper">
            <table className="maintenance-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Equipment</th>
                  <th>Date</th>
                  <th>Technician</th>
                  <th>Cost</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.maintenanceTitle}</strong>
                      {record.description && (
                        <small>{record.description}</small>
                      )}
                    </td>
                    <td>{record.equipmentName || "Whole Laboratory"}</td>
                    <td>{record.maintenanceDate || "—"}</td>
                    <td>{record.technicianName || "—"}</td>
                    <td>₹{Number(record.cost || 0).toFixed(2)}</td>
                    <td>
                      <span
                        className={`maintenance-priority ${(record.priority || "Medium")
                          .toLowerCase()}`}
                      >
                        {record.priority || "Medium"}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`maintenance-status ${(record.status || "Pending")
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {record.status || "Pending"}
                      </span>
                    </td>
                    <td>
                      <div className="maintenance-row-actions">
                        <button
                          type="button"
                          className="maintenance-edit"
                          onClick={() => openEditForm(record)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="maintenance-delete"
                          onClick={() => handleDelete(record)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="maintenance-footer">
          <button
            type="button"
            className="maintenance-cancel"
            onClick={onClose}
          >
            Close Maintenance
          </button>
        </div>
      </div>

      <style>{`
        .maintenance-overlay {
          position: fixed;
          inset: 0;
          z-index: 1100;
          background: rgba(15, 23, 42, 0.7);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 15px;
        }

        .maintenance-modal {
          width: 100%;
          max-width: 1150px;
          max-height: 92vh;
          overflow-y: auto;
          background: white;
          border-radius: 12px;
          padding: 24px;
          color: #1f2937;
        }

        .maintenance-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
        }

        .maintenance-header h2 {
          margin: 0 0 6px;
        }

        .maintenance-header p {
          margin: 0 0 15px;
          color: #64748b;
        }

        .maintenance-modal button {
          border: none;
          border-radius: 7px;
          padding: 10px 13px;
          cursor: pointer;
          font-weight: 600;
        }

        .maintenance-modal button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .maintenance-close,
        .maintenance-cancel {
          background: #e2e8f0;
          color: #1e293b;
        }

        .maintenance-add,
        .maintenance-save {
          background: #2563eb;
          color: white;
        }

        .maintenance-stats {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 10px;
          margin: 15px 0;
        }

        .maintenance-stats > div {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 14px;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          background: #f8fafc;
        }

        .maintenance-stats span {
          color: #64748b;
          font-size: 12px;
        }

        .maintenance-stats strong {
          font-size: 21px;
        }

        .maintenance-message {
          padding: 11px;
          margin: 10px 0;
          border-radius: 7px;
          background: #dcfce7;
          color: #166534;
        }

        .maintenance-toolbar {
          display: flex;
          gap: 10px;
          margin: 18px 0;
        }

        .maintenance-toolbar input {
          flex: 1;
          min-width: 0;
        }

        .maintenance-modal input,
        .maintenance-modal select,
        .maintenance-modal textarea {
          box-sizing: border-box;
          width: 100%;
          padding: 10px;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          font: inherit;
        }

        .maintenance-form {
          display: flex;
          flex-direction: column;
          gap: 9px;
          padding: 18px;
          margin: 15px 0;
          border: 1px solid #bfdbfe;
          border-radius: 10px;
          background: #f8fbff;
        }

        .maintenance-form h3 {
          margin: 0 0 8px;
        }

        .maintenance-form label {
          margin-top: 5px;
          font-size: 14px;
          font-weight: 600;
        }

        .maintenance-actions,
        .maintenance-footer {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 15px;
          flex-wrap: wrap;
        }

        .maintenance-table-wrapper {
          width: 100%;
          overflow-x: auto;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
        }

        .maintenance-table {
          width: 100%;
          min-width: 950px;
          border-collapse: collapse;
        }

        .maintenance-table th,
        .maintenance-table td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e2e8f0;
          font-size: 13px;
          vertical-align: top;
        }

        .maintenance-table th {
          background: #f8fafc;
          color: #475569;
        }

        .maintenance-table td small {
          display: block;
          max-width: 220px;
          margin-top: 5px;
          color: #64748b;
          white-space: normal;
        }

        .maintenance-status,
        .maintenance-priority {
          display: inline-block;
          padding: 5px 8px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
        }

        .maintenance-status.pending {
          background: #fef3c7;
          color: #92400e;
        }

        .maintenance-status.in-progress {
          background: #dbeafe;
          color: #1d4ed8;
        }

        .maintenance-status.completed {
          background: #dcfce7;
          color: #166534;
        }

        .maintenance-priority.low {
          background: #dcfce7;
          color: #166534;
        }

        .maintenance-priority.medium {
          background: #fef3c7;
          color: #92400e;
        }

        .maintenance-priority.high {
          background: #fee2e2;
          color: #991b1b;
        }

        .maintenance-row-actions {
          display: flex;
          gap: 6px;
        }

        .maintenance-edit {
          background: #dbeafe;
          color: #1d4ed8;
        }

        .maintenance-delete {
          background: #fee2e2;
          color: #b91c1c;
        }

        .maintenance-empty {
          padding: 25px;
          text-align: center;
          color: #64748b;
        }

        @media (max-width: 750px) {
          .maintenance-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .maintenance-toolbar {
            flex-direction: column;
          }

          .maintenance-modal {
            padding: 16px;
          }
        }
      `}</style>
    </div>
  );
}
