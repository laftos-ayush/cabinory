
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

// USE LOCAL DATE INSTEAD OF UTC DATE
function getLocalDateString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function Laboratories() {
  const [laboratories, setLaboratories] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingLab, setEditingLab] = useState(null);
  const [selectedLab, setSelectedLab] = useState(null);
  const [saving, setSaving] = useState(false);

  // EQUIPMENT INVENTORY STATES
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [selectedEquipmentLab, setSelectedEquipmentLab] = useState(null);
  const [equipmentItems, setEquipmentItems] = useState([]);
  const [equipmentLoading, setEquipmentLoading] = useState(false);
  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [showEquipmentForm, setShowEquipmentForm] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState(null);
  const [savingEquipment, setSavingEquipment] = useState(false);
  const [equipmentMessage, setEquipmentMessage] = useState("");

  // MAINTENANCE HISTORY STATES
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [selectedMaintenanceLab, setSelectedMaintenanceLab] = useState(null);
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [maintenanceLoading, setMaintenanceLoading] = useState(false);
  const [maintenanceSearch, setMaintenanceSearch] = useState("");
  const [maintenanceStatusFilter, setMaintenanceStatusFilter] = useState("All");
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState(null);
  const [savingMaintenance, setSavingMaintenance] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");

  // AVAILABILITY CALENDAR STATES
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [selectedAvailabilityLab, setSelectedAvailabilityLab] = useState(null);
  const [availabilityRecords, setAvailabilityRecords] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [showAvailabilityForm, setShowAvailabilityForm] = useState(false);
  const [editingAvailability, setEditingAvailability] = useState(null);
  const [savingAvailability, setSavingAvailability] = useState(false);

  const [availabilityMonth, setAvailabilityMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [selectedAvailabilityDate, setSelectedAvailabilityDate] = useState(
    getLocalDateString()
  );

  const emptyAvailabilityForm = {
    title: "",
    scheduleDate: getLocalDateString(),
    startTime: "09:00",
    endTime: "17:00",
    type: "Available",
    notes: "",
  };

  const [availabilityForm, setAvailabilityForm] = useState(
    emptyAvailabilityForm
  );

  // LABORATORY FORM
  const emptyForm = {
    labName: "",
    labNumber: "",
    location: "",
    capacity: "",
    currentOccupancy: "0",
    description: "",
    supervisorName: "",
    supervisorEmail: "",
    supervisorPhone: "",
    status: "Active",
  };

  const [formData, setFormData] = useState(emptyForm);

  // EQUIPMENT FORM
  const emptyEquipmentForm = {
    equipmentName: "",
    equipmentId: "",
    category: "Computer",
    quantity: "1",
    condition: "Good",
    purchaseDate: "",
    status: "Working",
    notes: "",
  };

  const [equipmentForm, setEquipmentForm] = useState(emptyEquipmentForm);

  // MAINTENANCE FORM
  const emptyMaintenanceForm = {
    maintenanceTitle: "",
    equipmentName: "",
    description: "",
    maintenanceDate: getLocalDateString(),
    technicianName: "",
    cost: "0",
    priority: "Medium",
    status: "Pending",
    notes: "",
  };

  const [maintenanceForm, setMaintenanceForm] = useState(
    emptyMaintenanceForm
  );

  // LOAD LABORATORIES
  async function loadLaboratories() {
    try {
      setLoading(true);
      setError("");

      const snapshot = await getDocs(collection(db, "labs"));

      const labList = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
        currentOccupancy: Number(item.data().currentOccupancy || 0),
        capacity: Number(item.data().capacity || 0),
      }));

      setLaboratories(labList);

      if (selectedLab) {
        setSelectedLab(
          labList.find((lab) => lab.id === selectedLab.id) || null
        );
      }

      if (selectedEquipmentLab) {
        setSelectedEquipmentLab(
          labList.find((lab) => lab.id === selectedEquipmentLab.id) || null
        );
      }

      if (selectedMaintenanceLab) {
        setSelectedMaintenanceLab(
          labList.find((lab) => lab.id === selectedMaintenanceLab.id) || null
        );
      }

      if (selectedAvailabilityLab) {
        setSelectedAvailabilityLab(
          labList.find((lab) => lab.id === selectedAvailabilityLab.id) || null
        );
      }
    } catch (err) {
      console.error(err);
      setError("Unable to load laboratories. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLaboratories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // OCCUPANCY HELPERS
  function getOccupancyPercentage(lab) {
    if (!lab.capacity || lab.capacity <= 0) return 0;

    return Math.min(
      100,
      Math.round(
        (Number(lab.currentOccupancy || 0) / Number(lab.capacity)) * 100
      )
    );
  }

  function getOccupancyStatus(lab) {
    const occupancy = Number(lab.currentOccupancy || 0);
    const capacity = Number(lab.capacity || 0);

    if (occupancy >= capacity && capacity > 0) return "Full";
    if (capacity > 0 && occupancy / capacity >= 0.8) return "Near Capacity";

    return "Available";
  }

  function getAvailableSeats(lab) {
    return Math.max(
      0,
      Number(lab.capacity || 0) - Number(lab.currentOccupancy || 0)
    );
  }

  // ADD / EDIT LABORATORY
  function openAddForm() {
    setEditingLab(null);
    setFormData(emptyForm);
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(lab) {
    setEditingLab(lab);

    setFormData({
      labName: lab.labName || "",
      labNumber: lab.labNumber || "",
      location: lab.location || "",
      capacity: lab.capacity?.toString() || "",
      currentOccupancy: Number(lab.currentOccupancy || 0).toString(),
      description: lab.description || "",
      supervisorName: lab.supervisorName || "",
      supervisorEmail: lab.supervisorEmail || "",
      supervisorPhone: lab.supervisorPhone || "",
      status: lab.status || "Active",
    });

    setMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingLab(null);
    setFormData(emptyForm);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSaveLab(e) {
    e.preventDefault();

    if (
      !formData.labName.trim() ||
      !formData.labNumber.trim() ||
      !formData.location.trim() ||
      !formData.capacity
    ) {
      setMessage("Please fill in all required fields.");
      return;
    }

    const capacity = Number(formData.capacity);
    const currentOccupancy = Number(formData.currentOccupancy);

    if (!Number.isInteger(capacity) || capacity <= 0) {
      setMessage("Capacity must be a positive whole number.");
      return;
    }

    if (!Number.isInteger(currentOccupancy) || currentOccupancy < 0) {
      setMessage("Current occupancy must be zero or a positive whole number.");
      return;
    }

    if (currentOccupancy > capacity) {
      setMessage("Current occupancy cannot exceed laboratory capacity.");
      return;
    }

    const supervisorEmail = formData.supervisorEmail.trim();

    if (
      supervisorEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supervisorEmail)
    ) {
      setMessage("Please enter a valid supervisor email address.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const duplicate = laboratories.some(
        (lab) =>
          lab.labNumber?.toLowerCase() ===
            formData.labNumber.trim().toLowerCase() &&
          lab.id !== editingLab?.id
      );

      if (duplicate) {
        setMessage("This lab number already exists.");
        return;
      }

      const labData = {
        labName: formData.labName.trim(),
        labNumber: formData.labNumber.trim(),
        location: formData.location.trim(),
        capacity,
        currentOccupancy,
        description: formData.description.trim(),
        supervisorName: formData.supervisorName.trim(),
        supervisorEmail,
        supervisorPhone: formData.supervisorPhone.trim(),
        status: formData.status,
        updatedAt: new Date().toISOString(),
      };

      if (editingLab) {
        await updateDoc(doc(db, "labs", editingLab.id), labData);
      } else {
        await addDoc(collection(db, "labs"), {
          ...labData,
          createdAt: new Date().toISOString(),
        });
      }

      const wasEditing = Boolean(editingLab);
      closeForm();

      setMessage(
        wasEditing
          ? "Laboratory updated successfully."
          : "Laboratory added successfully."
      );

      await loadLaboratories();
    } catch (err) {
      console.error(err);
      setMessage("Unable to save laboratory. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteLab(lab) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${lab.labName}?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "labs", lab.id));

      if (selectedLab?.id === lab.id) setSelectedLab(null);
      if (selectedEquipmentLab?.id === lab.id) closeEquipmentModal();
      if (selectedMaintenanceLab?.id === lab.id) closeMaintenanceModal();
      if (selectedAvailabilityLab?.id === lab.id) closeAvailabilityModal();

      setMessage("Laboratory deleted successfully.");
      await loadLaboratories();
    } catch (err) {
      console.error(err);
      setMessage("Unable to delete laboratory.");
    }
  }

  async function handleToggleStatus(lab) {
    const newStatus = lab.status === "Active" ? "Inactive" : "Active";

    try {
      await updateDoc(doc(db, "labs", lab.id), {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });

      setMessage(`Laboratory marked as ${newStatus}.`);
      await loadLaboratories();
    } catch (err) {
      console.error(err);
      setMessage("Unable to update laboratory status.");
    }
  }

  // LABORATORY FILTERS AND STATISTICS
  const filteredLabs = laboratories.filter((lab) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (lab.labName || "").toLowerCase().includes(searchText) ||
      (lab.labNumber || "").toLowerCase().includes(searchText) ||
      (lab.location || "").toLowerCase().includes(searchText) ||
      (lab.supervisorName || "").toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" || lab.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const activeCount = laboratories.filter(
    (lab) => lab.status === "Active"
  ).length;

  const inactiveCount = laboratories.filter(
    (lab) => lab.status === "Inactive"
  ).length;

  const assignedSupervisorCount = laboratories.filter(
    (lab) => lab.supervisorName?.trim()
  ).length;

  const nearCapacityCount = laboratories.filter(
    (lab) => getOccupancyStatus(lab) === "Near Capacity"
  ).length;

  const fullCapacityCount = laboratories.filter(
    (lab) => getOccupancyStatus(lab) === "Full"
  ).length;

  const totalOccupiedSeats = laboratories.reduce(
    (total, lab) => total + Number(lab.currentOccupancy || 0),
    0
  );

  // EQUIPMENT INVENTORY
  async function loadEquipment(lab) {
    try {
      setEquipmentLoading(true);
      setEquipmentMessage("");

      const snapshot = await getDocs(
        collection(db, "labs", lab.id, "equipment")
      );

      const items = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
        quantity: Number(item.data().quantity || 0),
      }));

      setEquipmentItems(items);
    } catch (err) {
      console.error(err);
      setEquipmentMessage("Unable to load equipment. Please try again.");
    } finally {
      setEquipmentLoading(false);
    }
  }

  async function openEquipmentModal(lab) {
    setSelectedEquipmentLab(lab);
    setEquipmentItems([]);
    setEquipmentSearch("");
    setEquipmentMessage("");
    setEquipmentForm(emptyEquipmentForm);
    setEditingEquipment(null);
    setShowEquipmentForm(false);
    setShowEquipmentModal(true);

    await loadEquipment(lab);
  }

  function closeEquipmentModal() {
    setShowEquipmentModal(false);
    setSelectedEquipmentLab(null);
    setEquipmentItems([]);
    setEquipmentSearch("");
    setShowEquipmentForm(false);
    setEditingEquipment(null);
    setEquipmentForm(emptyEquipmentForm);
    setEquipmentMessage("");
  }

  function handleEquipmentChange(e) {
    const { name, value } = e.target;
    setEquipmentForm((previous) => ({ ...previous, [name]: value }));
  }

  function openAddEquipmentForm() {
    setEditingEquipment(null);
    setEquipmentForm(emptyEquipmentForm);
    setEquipmentMessage("");
    setShowEquipmentForm(true);
  }

  function openEditEquipmentForm(item) {
    setEditingEquipment(item);

    setEquipmentForm({
      equipmentName: item.equipmentName || "",
      equipmentId: item.equipmentId || "",
      category: item.category || "Other",
      quantity: Number(item.quantity || 1).toString(),
      condition: item.condition || "Good",
      purchaseDate: item.purchaseDate || "",
      status: item.status || "Working",
      notes: item.notes || "",
    });

    setEquipmentMessage("");
    setShowEquipmentForm(true);
  }

  function closeEquipmentForm() {
    setShowEquipmentForm(false);
    setEditingEquipment(null);
    setEquipmentForm(emptyEquipmentForm);
    setEquipmentMessage("");
  }

  async function handleSaveEquipment(e) {
    e.preventDefault();
    if (!selectedEquipmentLab) return;

    const quantity = Number(equipmentForm.quantity);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setEquipmentMessage("Quantity must be a positive whole number.");
      return;
    }

    if (
      !equipmentForm.equipmentName.trim() ||
      !equipmentForm.equipmentId.trim()
    ) {
      setEquipmentMessage("Equipment name and equipment ID are required.");
      return;
    }

    try {
      setSavingEquipment(true);
      setEquipmentMessage("");

      const duplicate = equipmentItems.some(
        (item) =>
          item.equipmentId?.toLowerCase() ===
            equipmentForm.equipmentId.trim().toLowerCase() &&
          item.id !== editingEquipment?.id
      );

      if (duplicate) {
        setEquipmentMessage(
          "This equipment ID already exists in this laboratory."
        );
        return;
      }

      const equipmentData = {
        equipmentName: equipmentForm.equipmentName.trim(),
        equipmentId: equipmentForm.equipmentId.trim(),
        category: equipmentForm.category,
        quantity,
        condition: equipmentForm.condition,
        purchaseDate: equipmentForm.purchaseDate,
        status: equipmentForm.status,
        notes: equipmentForm.notes.trim(),
        updatedAt: new Date().toISOString(),
      };

      const equipmentCollection = collection(
        db,
        "labs",
        selectedEquipmentLab.id,
        "equipment"
      );

      if (editingEquipment) {
        await updateDoc(
          doc(
            db,
            "labs",
            selectedEquipmentLab.id,
            "equipment",
            editingEquipment.id
          ),
          equipmentData
        );
      } else {
        await addDoc(equipmentCollection, {
          ...equipmentData,
          createdAt: new Date().toISOString(),
        });
      }

      const lab = selectedEquipmentLab;
      const wasEditing = Boolean(editingEquipment);

      closeEquipmentForm();

      setEquipmentMessage(
        wasEditing
          ? "Equipment updated successfully."
          : "Equipment added successfully."
      );

      await loadEquipment(lab);
    } catch (err) {
      console.error(err);
      setEquipmentMessage("Unable to save equipment. Please try again.");
    } finally {
      setSavingEquipment(false);
    }
  }

  async function handleDeleteEquipment(item) {
    if (!selectedEquipmentLab) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${item.equipmentName}?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(
        doc(
          db,
          "labs",
          selectedEquipmentLab.id,
          "equipment",
          item.id
        )
      );

      setEquipmentMessage("Equipment deleted successfully.");
      await loadEquipment(selectedEquipmentLab);
    } catch (err) {
      console.error(err);
      setEquipmentMessage("Unable to delete equipment.");
    }
  }

  const filteredEquipment = equipmentItems.filter((item) => {
    const searchText = equipmentSearch.toLowerCase();

    return (
      (item.equipmentName || "").toLowerCase().includes(searchText) ||
      (item.equipmentId || "").toLowerCase().includes(searchText) ||
      (item.category || "").toLowerCase().includes(searchText) ||
      (item.status || "").toLowerCase().includes(searchText)
    );
  });

  const totalEquipmentQuantity = equipmentItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const workingEquipmentCount = equipmentItems
    .filter((item) => item.status === "Working")
    .reduce((total, item) => total + Number(item.quantity || 0), 0);

  const damagedEquipmentCount = equipmentItems
    .filter((item) => item.status === "Damaged")
    .reduce((total, item) => total + Number(item.quantity || 0), 0);

  const maintenanceEquipmentCount = equipmentItems
    .filter((item) => item.status === "Under Maintenance")
    .reduce((total, item) => total + Number(item.quantity || 0), 0);

  // MAINTENANCE HISTORY
  async function loadMaintenance(lab) {
    try {
      setMaintenanceLoading(true);
      setMaintenanceMessage("");

      const snapshot = await getDocs(
        collection(db, "labs", lab.id, "maintenance")
      );

      const records = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
        cost: Number(item.data().cost || 0),
      }));

      records.sort((a, b) =>
        (b.maintenanceDate || "").localeCompare(a.maintenanceDate || "")
      );

      setMaintenanceRecords(records);
    } catch (err) {
      console.error(err);
      setMaintenanceMessage(
        "Unable to load maintenance history. Please try again."
      );
    } finally {
      setMaintenanceLoading(false);
    }
  }

  async function openMaintenanceModal(lab) {
    setSelectedMaintenanceLab(lab);
    setMaintenanceRecords([]);
    setMaintenanceSearch("");
    setMaintenanceStatusFilter("All");
    setMaintenanceMessage("");
    setMaintenanceForm(emptyMaintenanceForm);
    setEditingMaintenance(null);
    setShowMaintenanceForm(false);
    setShowMaintenanceModal(true);

    await loadMaintenance(lab);
  }

  function closeMaintenanceModal() {
    setShowMaintenanceModal(false);
    setSelectedMaintenanceLab(null);
    setMaintenanceRecords([]);
    setMaintenanceSearch("");
    setMaintenanceStatusFilter("All");
    setShowMaintenanceForm(false);
    setEditingMaintenance(null);
    setMaintenanceForm(emptyMaintenanceForm);
    setMaintenanceMessage("");
  }

  function handleMaintenanceChange(e) {
    const { name, value } = e.target;

    setMaintenanceForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddMaintenanceForm() {
    setEditingMaintenance(null);
    setMaintenanceForm(emptyMaintenanceForm);
    setMaintenanceMessage("");
    setShowMaintenanceForm(true);
  }

  function openEditMaintenanceForm(record) {
    setEditingMaintenance(record);

    setMaintenanceForm({
      maintenanceTitle: record.maintenanceTitle || "",
      equipmentName: record.equipmentName || "",
      description: record.description || "",
      maintenanceDate: record.maintenanceDate || "",
      technicianName: record.technicianName || "",
      cost: Number(record.cost || 0).toString(),
      priority: record.priority || "Medium",
      status: record.status || "Pending",
      notes: record.notes || "",
    });

    setMaintenanceMessage("");
    setShowMaintenanceForm(true);
  }

  function closeMaintenanceForm() {
    setShowMaintenanceForm(false);
    setEditingMaintenance(null);
    setMaintenanceForm(emptyMaintenanceForm);
    setMaintenanceMessage("");
  }

  async function handleSaveMaintenance(e) {
    e.preventDefault();

    if (!selectedMaintenanceLab) return;

    if (
      !maintenanceForm.maintenanceTitle.trim() ||
      !maintenanceForm.maintenanceDate ||
      !maintenanceForm.description.trim()
    ) {
      setMaintenanceMessage(
        "Please enter the issue title, date and description."
      );
      return;
    }

    const cost = Number(maintenanceForm.cost);

    if (!Number.isFinite(cost) || cost < 0) {
      setMaintenanceMessage("Cost must be zero or a positive number.");
      return;
    }

    try {
      setSavingMaintenance(true);
      setMaintenanceMessage("");

      const maintenanceData = {
        maintenanceTitle: maintenanceForm.maintenanceTitle.trim(),
        equipmentName: maintenanceForm.equipmentName.trim(),
        description: maintenanceForm.description.trim(),
        maintenanceDate: maintenanceForm.maintenanceDate,
        technicianName: maintenanceForm.technicianName.trim(),
        cost,
        priority: maintenanceForm.priority,
        status: maintenanceForm.status,
        notes: maintenanceForm.notes.trim(),
        updatedAt: new Date().toISOString(),
      };

      const maintenanceCollection = collection(
        db,
        "labs",
        selectedMaintenanceLab.id,
        "maintenance"
      );

      if (editingMaintenance) {
        await updateDoc(
          doc(
            db,
            "labs",
            selectedMaintenanceLab.id,
            "maintenance",
            editingMaintenance.id
          ),
          maintenanceData
        );
      } else {
        await addDoc(maintenanceCollection, {
          ...maintenanceData,
          createdAt: new Date().toISOString(),
        });
      }

      const lab = selectedMaintenanceLab;
      const wasEditing = Boolean(editingMaintenance);

      closeMaintenanceForm();

      setMaintenanceMessage(
        wasEditing
          ? "Maintenance record updated successfully."
          : "Maintenance record added successfully."
      );

      await loadMaintenance(lab);
    } catch (err) {
      console.error(err);
      setMaintenanceMessage(
        "Unable to save maintenance record. Please try again."
      );
    } finally {
      setSavingMaintenance(false);
    }
  }

  async function handleDeleteMaintenance(record) {
    if (!selectedMaintenanceLab) return;

    const confirmed = window.confirm(
      `Delete maintenance record "${record.maintenanceTitle}"?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(
        doc(
          db,
          "labs",
          selectedMaintenanceLab.id,
          "maintenance",
          record.id
        )
      );

      setMaintenanceMessage("Maintenance record deleted successfully.");
      await loadMaintenance(selectedMaintenanceLab);
    } catch (err) {
      console.error(err);
      setMaintenanceMessage("Unable to delete maintenance record.");
    }
  }

  const filteredMaintenance = maintenanceRecords.filter((record) => {
    const searchText = maintenanceSearch.toLowerCase();

    const matchesSearch =
      (record.maintenanceTitle || "").toLowerCase().includes(searchText) ||
      (record.equipmentName || "").toLowerCase().includes(searchText) ||
      (record.description || "").toLowerCase().includes(searchText) ||
      (record.technicianName || "").toLowerCase().includes(searchText);

    const matchesStatus =
      maintenanceStatusFilter === "All" ||
      record.status === maintenanceStatusFilter;

    return matchesSearch && matchesStatus;
  });

  const pendingMaintenanceCount = maintenanceRecords.filter(
    (record) => record.status === "Pending"
  ).length;

  const inProgressMaintenanceCount = maintenanceRecords.filter(
    (record) => record.status === "In Progress"
  ).length;

  const completedMaintenanceCount = maintenanceRecords.filter(
    (record) => record.status === "Completed"
  ).length;

  const totalMaintenanceCost = maintenanceRecords.reduce(
    (total, record) => total + Number(record.cost || 0),
    0
  );

  // AVAILABILITY CALENDAR
  async function loadAvailability(lab) {
    try {
      setAvailabilityLoading(true);
      setAvailabilityMessage("");

      const snapshot = await getDocs(
        collection(db, "labs", lab.id, "availability")
      );

      const records = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      records.sort((a, b) => {
        const dateCompare = (a.scheduleDate || "").localeCompare(
          b.scheduleDate || ""
        );

        if (dateCompare !== 0) return dateCompare;

        return (a.startTime || "").localeCompare(b.startTime || "");
      });

      setAvailabilityRecords(records);
    } catch (err) {
      console.error(err);
      setAvailabilityMessage(
        "Unable to load availability schedules. Please try again."
      );
    } finally {
      setAvailabilityLoading(false);
    }
  }

  async function openAvailabilityModal(lab) {
    setSelectedAvailabilityLab(lab);
    setAvailabilityRecords([]);
    setAvailabilityMessage("");
    setAvailabilityForm(emptyAvailabilityForm);
    setEditingAvailability(null);
    setShowAvailabilityForm(false);
    setSelectedAvailabilityDate(getLocalDateString());

    const today = new Date();
    setAvailabilityMonth(
      new Date(today.getFullYear(), today.getMonth(), 1)
    );

    setShowAvailabilityModal(true);

    await loadAvailability(lab);
  }

  function closeAvailabilityModal() {
    setShowAvailabilityModal(false);
    setSelectedAvailabilityLab(null);
    setAvailabilityRecords([]);
    setAvailabilityMessage("");
    setAvailabilityForm(emptyAvailabilityForm);
    setEditingAvailability(null);
    setShowAvailabilityForm(false);
  }

  function handleAvailabilityChange(e) {
    const { name, value } = e.target;

    setAvailabilityForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openAddAvailabilityForm(date = selectedAvailabilityDate) {
    setEditingAvailability(null);

    setAvailabilityForm({
      ...emptyAvailabilityForm,
      scheduleDate: date,
    });

    setAvailabilityMessage("");
    setShowAvailabilityForm(true);
  }

  function openEditAvailabilityForm(record) {
    setEditingAvailability(record);

    setAvailabilityForm({
      title: record.title || "",
      scheduleDate: record.scheduleDate || "",
      startTime: record.startTime || "09:00",
      endTime: record.endTime || "17:00",
      type: record.type || "Available",
      notes: record.notes || "",
    });

    setAvailabilityMessage("");
    setShowAvailabilityForm(true);
  }

  function closeAvailabilityForm() {
    setShowAvailabilityForm(false);
    setEditingAvailability(null);
    setAvailabilityForm(emptyAvailabilityForm);
    setAvailabilityMessage("");
  }

  function changeAvailabilityMonth(direction) {
    setAvailabilityMonth((previous) => {
      return new Date(
        previous.getFullYear(),
        previous.getMonth() + direction,
        1
      );
    });
  }

  function getAvailabilityDateString(year, month, day) {
    const monthString = String(month + 1).padStart(2, "0");
    const dayString = String(day).padStart(2, "0");

    return `${year}-${monthString}-${dayString}`;
  }

  function getAvailabilityForDate(date) {
    return availabilityRecords.filter(
      (record) => record.scheduleDate === date
    );
  }

  async function handleSaveAvailability(e) {
    e.preventDefault();

    if (!selectedAvailabilityLab) return;

    const {
      title,
      scheduleDate,
      startTime,
      endTime,
      type,
      notes,
    } = availabilityForm;

    if (!title.trim() || !scheduleDate || !startTime || !endTime) {
      setAvailabilityMessage("Please fill in all required fields.");
      return;
    }

    if (endTime <= startTime) {
      setAvailabilityMessage(
        "End time must be later than the start time."
      );
      return;
    }

    // CHECK FOR OVERLAPPING SCHEDULES
    const hasOverlap = availabilityRecords.some((record) => {
      if (record.scheduleDate !== scheduleDate) return false;
      if (record.id === editingAvailability?.id) return false;

      return (
        startTime < record.endTime &&
        endTime > record.startTime
      );
    });

    if (hasOverlap) {
      setAvailabilityMessage(
        "This schedule overlaps with another schedule for this laboratory."
      );
      return;
    }

    try {
      setSavingAvailability(true);
      setAvailabilityMessage("");

      const availabilityData = {
        title: title.trim(),
        scheduleDate,
        startTime,
        endTime,
        type,
        notes: notes.trim(),
        updatedAt: new Date().toISOString(),
      };

      const availabilityCollection = collection(
        db,
        "labs",
        selectedAvailabilityLab.id,
        "availability"
      );

      if (editingAvailability) {
        await updateDoc(
          doc(
            db,
            "labs",
            selectedAvailabilityLab.id,
            "availability",
            editingAvailability.id
          ),
          availabilityData
        );
      } else {
        await addDoc(availabilityCollection, {
          ...availabilityData,
          createdAt: new Date().toISOString(),
        });
      }

      const lab = selectedAvailabilityLab;
      const savedDate = scheduleDate;
      const wasEditing = Boolean(editingAvailability);

      closeAvailabilityForm();
      setSelectedAvailabilityDate(savedDate);

      setAvailabilityMessage(
        wasEditing
          ? "Availability schedule updated successfully."
          : "Availability schedule added successfully."
      );

      await loadAvailability(lab);
    } catch (err) {
      console.error(err);
      setAvailabilityMessage(
        "Unable to save availability schedule. Please try again."
      );
    } finally {
      setSavingAvailability(false);
    }
  }

  async function handleDeleteAvailability(record) {
    if (!selectedAvailabilityLab) return;

    const confirmed = window.confirm(
      `Delete the schedule "${record.title}"?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(
        doc(
          db,
          "labs",
          selectedAvailabilityLab.id,
          "availability",
          record.id
        )
      );

      setAvailabilityMessage("Schedule deleted successfully.");
      await loadAvailability(selectedAvailabilityLab);
    } catch (err) {
      console.error(err);
      setAvailabilityMessage("Unable to delete schedule.");
    }
  }

  // CALENDAR DATE VALUES
  const availabilityYear = availabilityMonth.getFullYear();
  const availabilityMonthIndex = availabilityMonth.getMonth();

  const daysInAvailabilityMonth = new Date(
    availabilityYear,
    availabilityMonthIndex + 1,
    0
  ).getDate();

  const firstWeekday = new Date(
    availabilityYear,
    availabilityMonthIndex,
    1
  ).getDay();

  const availabilityCalendarCells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from(
      { length: daysInAvailabilityMonth },
      (_, index) => index + 1
    ),
  ];

  const selectedDateSchedules = getAvailabilityForDate(
    selectedAvailabilityDate
  );

  // EXPORT LABORATORY CSV
  function handleExportCSV() {
    if (filteredLabs.length === 0) {
      setMessage("There are no laboratory records to export.");
      return;
    }

    const headers = [
      "Laboratory Name",
      "Lab Number",
      "Location",
      "Capacity",
      "Current Occupancy",
      "Available Seats",
      "Occupancy Percentage",
      "Occupancy Status",
      "Description",
      "Supervisor Name",
      "Supervisor Email",
      "Supervisor Phone",
      "Status",
      "Created At",
    ];

    function escapeCSV(value) {
      let text = String(value ?? "");

      if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;

      return `"${text.replace(/"/g, '""')}"`;
    }

    const rows = filteredLabs.map((lab) => [
      lab.labName,
      lab.labNumber,
      lab.location,
      lab.capacity,
      lab.currentOccupancy,
      getAvailableSeats(lab),
      `${getOccupancyPercentage(lab)}%`,
      getOccupancyStatus(lab),
      lab.description,
      lab.supervisorName,
      lab.supervisorEmail,
      lab.supervisorPhone,
      lab.status,
      lab.createdAt ? new Date(lab.createdAt).toLocaleString() : "",
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Cabinory_Laboratory_Records.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setMessage("Laboratory CSV exported successfully.");
  }

  // VIEW DETAILS
  function openDetails(lab) {
    setSelectedLab(lab);
  }

  function closeDetails() {
    setSelectedLab(null);
  }

  return (
    <div className="labs-page">
      {/* HEADER */}
      <div className="labs-header">
        <div>
          <h2>Laboratory Management</h2>
          <p>Manage your computer laboratories and occupancy.</p>
        </div>

        <div className="labs-header-actions">
          <button className="labs-refresh" onClick={loadLaboratories}>
            Refresh
          </button>

          <button className="labs-export" onClick={handleExportCSV}>
            ↓ Export CSV
          </button>

          <button className="labs-add" onClick={openAddForm}>
            + Add Laboratory
          </button>
        </div>
      </div>

      {message && <div className="labs-message">{message}</div>}
      {error && <div className="labs-error">{error}</div>}

      {/* STATISTICS */}
      <div className="labs-stats">
        <div className="labs-stat-card">
          <span>Total Laboratories</span>
          <strong>{laboratories.length}</strong>
        </div>

        <div className="labs-stat-card">
          <span>Active Laboratories</span>
          <strong>{activeCount}</strong>
        </div>

        <div className="labs-stat-card">
          <span>Inactive Laboratories</span>
          <strong>{inactiveCount}</strong>
        </div>

        <div className="labs-stat-card">
          <span>Assigned Supervisors</span>
          <strong>{assignedSupervisorCount}</strong>
        </div>

        <div className="labs-stat-card">
          <span>Students Currently Occupying</span>
          <strong>{totalOccupiedSeats}</strong>
        </div>

        <div className="labs-stat-card warning-stat">
          <span>Near Capacity</span>
          <strong>{nearCapacityCount}</strong>
        </div>

        <div className="labs-stat-card danger-stat">
          <span>Full Laboratories</span>
          <strong>{fullCapacityCount}</strong>
        </div>
      </div>

      {/* OCCUPANCY ALERTS */}
      {(nearCapacityCount > 0 || fullCapacityCount > 0) && (
        <div className="labs-alert-panel">
          <h3>Occupancy Alerts</h3>

          {fullCapacityCount > 0 && (
            <p className="alert-full">
              ⚠ {fullCapacityCount} laboratory/laboratories have reached
              full capacity.
            </p>
          )}

          {nearCapacityCount > 0 && (
            <p className="alert-near">
              ! {nearCapacityCount} laboratory/laboratories are near
              capacity (80% or more).
            </p>
          )}
        </div>
      )}

      {/* SEARCH AND FILTER */}
      <div className="labs-toolbar">
        <input
          type="text"
          placeholder="Search by lab, number, location or supervisor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* LABORATORY TABLE */}
      {loading ? (
        <p className="labs-empty">Loading laboratories...</p>
      ) : filteredLabs.length === 0 ? (
        <p className="labs-empty">No laboratories found.</p>
      ) : (
        <div className="labs-table-wrapper">
          <table className="labs-table">
            <thead>
              <tr>
                <th>Lab Name</th>
                <th>Lab Number</th>
                <th>Location</th>
                <th>Capacity</th>
                <th>Occupancy</th>
                <th>Supervisor</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredLabs.map((lab) => {
                const occupancyStatus = getOccupancyStatus(lab);
                const percentage = getOccupancyPercentage(lab);

                return (
                  <tr key={lab.id}>
                    <td>{lab.labName}</td>
                    <td>{lab.labNumber}</td>
                    <td>{lab.location}</td>
                    <td>{lab.capacity}</td>

                    <td>
                      <div className="occupancy-table-cell">
                        <strong>
                          {lab.currentOccupancy}/{lab.capacity}
                        </strong>

                        <span
                          className={`occupancy-badge ${occupancyStatus
                            .toLowerCase()
                            .replace(" ", "-")}`}
                        >
                          {occupancyStatus}
                        </span>

                        <small>{percentage}% occupied</small>
                      </div>
                    </td>

                    <td>{lab.supervisorName || "Not assigned"}</td>

                    <td>
                      <span
                        className={
                          lab.status === "Active"
                            ? "labs-status active"
                            : "labs-status inactive"
                        }
                      >
                        {lab.status || "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="labs-actions">
                        <button
                          className="labs-view"
                          onClick={() => openDetails(lab)}
                        >
                          View
                        </button>

                        <button
                          className="labs-equipment"
                          onClick={() => openEquipmentModal(lab)}
                        >
                          Equipment
                        </button>

                        <button
                          className="labs-maintenance"
                          onClick={() => openMaintenanceModal(lab)}
                        >
                          Maintenance
                        </button>

                        <button
                          className="labs-availability"
                          onClick={() => openAvailabilityModal(lab)}
                        >
                          Calendar
                        </button>

                        <button
                          className="labs-edit"
                          onClick={() => openEditForm(lab)}
                        >
                          Edit
                        </button>

                        <button
                          className="labs-toggle"
                          onClick={() => handleToggleStatus(lab)}
                        >
                          {lab.status === "Active" ? "Deactivate" : "Activate"}
                        </button>

                        <button
                          className="labs-delete"
                          onClick={() => handleDeleteLab(lab)}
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

      {/* ADD / EDIT LABORATORY MODAL */}
      {showForm && (
        <div className="labs-modal-overlay">
          <div className="labs-modal">
            <h3>{editingLab ? "Edit Laboratory" : "Add New Laboratory"}</h3>

            <form onSubmit={handleSaveLab}>
              <label>Laboratory Name *</label>
              <input
                name="labName"
                value={formData.labName}
                onChange={handleChange}
                placeholder="Example: Computer Lab 1"
                required
              />

              <label>Lab Number *</label>
              <input
                name="labNumber"
                value={formData.labNumber}
                onChange={handleChange}
                placeholder="Example: LAB-001"
                required
              />

              <label>Location *</label>
              <input
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Example: Block A, First Floor"
                required
              />

              <label>Total Capacity *</label>
              <input
                type="number"
                name="capacity"
                min="1"
                step="1"
                value={formData.capacity}
                onChange={handleChange}
                placeholder="Total seats or computers"
                required
              />

              <div className="labs-section-heading">
                <h4>Occupancy Management</h4>
                <p>
                  Enter the number of students currently using this
                  laboratory.
                </p>
              </div>

              <label>Current Occupancy</label>
              <input
                type="number"
                name="currentOccupancy"
                min="0"
                step="1"
                max={formData.capacity || undefined}
                value={formData.currentOccupancy}
                onChange={handleChange}
                required
              />

              {Number(formData.capacity) > 0 && (
                <div className="occupancy-preview">
                  <span>
                    Available Seats:{" "}
                    {Math.max(
                      0,
                      Number(formData.capacity) -
                        Number(formData.currentOccupancy || 0)
                    )}
                  </span>

                  <span>
                    Occupancy:{" "}
                    {Math.min(
                      100,
                      Math.round(
                        (Number(formData.currentOccupancy || 0) /
                          Number(formData.capacity)) *
                          100
                      )
                    )}
                    %
                  </span>
                </div>
              )}

              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Additional laboratory details"
                rows="3"
              />

              <div className="labs-section-heading">
                <h4>Laboratory Supervisor</h4>
                <p>Assign a supervisor to this laboratory.</p>
              </div>

              <label>Supervisor Name</label>
              <input
                name="supervisorName"
                value={formData.supervisorName}
                onChange={handleChange}
                placeholder="Enter supervisor's full name"
              />

              <label>Supervisor Email</label>
              <input
                type="email"
                name="supervisorEmail"
                value={formData.supervisorEmail}
                onChange={handleChange}
                placeholder="supervisor@example.com"
              />

              <label>Supervisor Phone Number</label>
              <input
                type="tel"
                name="supervisorPhone"
                value={formData.supervisorPhone}
                onChange={handleChange}
                placeholder="Enter supervisor's phone number"
              />

              <label>Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>

              {message && <p className="labs-form-message">{message}</p>}

              <div className="labs-modal-actions">
                <button
                  type="button"
                  className="labs-cancel"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button type="submit" className="labs-save" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingLab
                    ? "Update Laboratory"
                    : "Save Laboratory"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW LABORATORY DETAILS */}
      {selectedLab && (
        <div className="labs-modal-overlay" onClick={closeDetails}>
          <div
            className="labs-modal labs-details-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="labs-details-header">
              <h3>Laboratory Details</h3>
              <button className="labs-close" onClick={closeDetails}>
                ✕
              </button>
            </div>

            <div className="labs-details-content">
              <div className="labs-detail-item">
                <span>Laboratory Name</span>
                <strong>{selectedLab.labName || "Not provided"}</strong>
              </div>

              <div className="labs-detail-item">
                <span>Lab Number</span>
                <strong>{selectedLab.labNumber || "Not provided"}</strong>
              </div>

              <div className="labs-detail-item">
                <span>Location</span>
                <strong>{selectedLab.location || "Not provided"}</strong>
              </div>

              <div className="labs-detail-item">
                <span>Total Capacity</span>
                <strong>{selectedLab.capacity}</strong>
              </div>

              <div className="labs-detail-item">
                <span>Current Occupancy</span>
                <strong>{selectedLab.currentOccupancy || 0} students</strong>
              </div>

              <div className="labs-detail-item">
                <span>Available Seats</span>
                <strong>{getAvailableSeats(selectedLab)}</strong>
              </div>

              <div className="labs-detail-item">
                <span>Occupancy Percentage</span>
                <strong>{getOccupancyPercentage(selectedLab)}%</strong>
              </div>

              <div className="labs-detail-item">
                <span>Occupancy Status</span>
                <strong>
                  <span
                    className={`occupancy-badge ${getOccupancyStatus(
                      selectedLab
                    )
                      .toLowerCase()
                      .replace(" ", "-")}`}
                  >
                    {getOccupancyStatus(selectedLab)}
                  </span>
                </strong>
              </div>

              <div className="labs-detail-item">
                <span>Description</span>
                <strong>
                  {selectedLab.description || "No description provided"}
                </strong>
              </div>

              <div className="labs-detail-item">
                <span>Supervisor Name</span>
                <strong>{selectedLab.supervisorName || "Not assigned"}</strong>
              </div>

              <div className="labs-detail-item">
                <span>Supervisor Email</span>
                <strong>{selectedLab.supervisorEmail || "Not provided"}</strong>
              </div>

              <div className="labs-detail-item">
                <span>Supervisor Phone</span>
                <strong>{selectedLab.supervisorPhone || "Not provided"}</strong>
              </div>

              <div className="labs-detail-item">
                <span>Status</span>
                <strong>
                  <span
                    className={
                      selectedLab.status === "Active"
                        ? "labs-status active"
                        : "labs-status inactive"
                    }
                  >
                    {selectedLab.status || "Inactive"}
                  </span>
                </strong>
              </div>

              <div className="labs-detail-item">
                <span>Created At</span>
                <strong>
                  {selectedLab.createdAt
                    ? new Date(selectedLab.createdAt).toLocaleString()
                    : "Not available"}
                </strong>
              </div>

              <div className="labs-detail-item">
                <span>Last Updated</span>
                <strong>
                  {selectedLab.updatedAt
                    ? new Date(selectedLab.updatedAt).toLocaleString()
                    : "Not available"}
                </strong>
              </div>
            </div>

            <div className="labs-modal-actions">
              <button className="labs-cancel" onClick={closeDetails}>
                Close
              </button>

              <button
                className="labs-save"
                onClick={() => {
                  const lab = selectedLab;
                  closeDetails();
                  openEditForm(lab);
                }}
              >
                Edit Laboratory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EQUIPMENT INVENTORY MODAL */}
      {showEquipmentModal && selectedEquipmentLab && (
        <div
          className="labs-modal-overlay"
          onClick={closeEquipmentModal}
        >
          <div
            className="labs-modal equipment-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="labs-details-header">
              <div>
                <h3>Equipment Inventory</h3>
                <p className="equipment-subtitle">
                  {selectedEquipmentLab.labName} (
                  {selectedEquipmentLab.labNumber})
                </p>
              </div>

              <button className="labs-close" onClick={closeEquipmentModal}>
                ✕
              </button>
            </div>

            {equipmentMessage && (
              <div className="labs-message">{equipmentMessage}</div>
            )}

            <div className="equipment-stats">
              <div className="equipment-stat">
                <span>Total Items</span>
                <strong>{totalEquipmentQuantity}</strong>
              </div>

              <div className="equipment-stat">
                <span>Working</span>
                <strong>{workingEquipmentCount}</strong>
              </div>

              <div className="equipment-stat">
                <span>Damaged</span>
                <strong>{damagedEquipmentCount}</strong>
              </div>

              <div className="equipment-stat">
                <span>Under Maintenance</span>
                <strong>{maintenanceEquipmentCount}</strong>
              </div>
            </div>

            <div className="equipment-toolbar">
              <input
                type="text"
                placeholder="Search equipment by name, ID or category..."
                value={equipmentSearch}
                onChange={(e) => setEquipmentSearch(e.target.value)}
              />

              <button className="labs-add" onClick={openAddEquipmentForm}>
                + Add Equipment
              </button>
            </div>

            {showEquipmentForm && (
              <form
                className="equipment-form"
                onSubmit={handleSaveEquipment}
              >
                <h4>
                  {editingEquipment ? "Edit Equipment" : "Add New Equipment"}
                </h4>

                <label>Equipment Name *</label>
                <input
                  name="equipmentName"
                  value={equipmentForm.equipmentName}
                  onChange={handleEquipmentChange}
                  placeholder="Example: Desktop Computer"
                  required
                />

                <label>Equipment ID / Serial Number *</label>
                <input
                  name="equipmentId"
                  value={equipmentForm.equipmentId}
                  onChange={handleEquipmentChange}
                  placeholder="Example: PC-001"
                  required
                />

                <label>Category</label>
                <select
                  name="category"
                  value={equipmentForm.category}
                  onChange={handleEquipmentChange}
                >
                  <option value="Computer">Computer</option>
                  <option value="Monitor">Monitor</option>
                  <option value="Keyboard">Keyboard</option>
                  <option value="Mouse">Mouse</option>
                  <option value="Printer">Printer</option>
                  <option value="Projector">Projector</option>
                  <option value="Networking">Networking</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Other">Other</option>
                </select>

                <label>Quantity *</label>
                <input
                  type="number"
                  name="quantity"
                  min="1"
                  step="1"
                  value={equipmentForm.quantity}
                  onChange={handleEquipmentChange}
                  required
                />

                <label>Working Condition</label>
                <select
                  name="condition"
                  value={equipmentForm.condition}
                  onChange={handleEquipmentChange}
                >
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Poor">Poor</option>
                </select>

                <label>Purchase Date</label>
                <input
                  type="date"
                  name="purchaseDate"
                  value={equipmentForm.purchaseDate}
                  onChange={handleEquipmentChange}
                />

                <label>Equipment Status</label>
                <select
                  name="status"
                  value={equipmentForm.status}
                  onChange={handleEquipmentChange}
                >
                  <option value="Working">Working</option>
                  <option value="Damaged">Damaged</option>
                  <option value="Under Maintenance">Under Maintenance</option>
                </select>

                <label>Notes</label>
                <textarea
                  name="notes"
                  value={equipmentForm.notes}
                  onChange={handleEquipmentChange}
                  placeholder="Additional information about this equipment"
                  rows="3"
                />

                <div className="labs-modal-actions">
                  <button
                    type="button"
                    className="labs-cancel"
                    onClick={closeEquipmentForm}
                    disabled={savingEquipment}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="labs-save"
                    disabled={savingEquipment}
                  >
                    {savingEquipment
                      ? "Saving..."
                      : editingEquipment
                      ? "Update Equipment"
                      : "Save Equipment"}
                  </button>
                </div>
              </form>
            )}

            {equipmentLoading ? (
              <p className="labs-empty">Loading equipment...</p>
            ) : filteredEquipment.length === 0 ? (
              <p className="labs-empty">
                No equipment found. Click Add Equipment to create your first
                inventory record.
              </p>
            ) : (
              <div className="labs-table-wrapper">
                <table className="labs-table equipment-table">
                  <thead>
                    <tr>
                      <th>Equipment</th>
                      <th>Equipment ID</th>
                      <th>Category</th>
                      <th>Quantity</th>
                      <th>Condition</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredEquipment.map((item) => (
                      <tr key={item.id}>
                        <td>{item.equipmentName}</td>
                        <td>{item.equipmentId}</td>
                        <td>{item.category}</td>
                        <td>{item.quantity}</td>
                        <td>{item.condition}</td>
                        <td>
                          <span
                            className={`equipment-status ${(item.status || "Working")
                              .toLowerCase()
                              .replaceAll(" ", "-")}`}
                          >
                            {item.status || "Working"}
                          </span>
                        </td>
                        <td>
                          <div className="labs-actions">
                            <button
                              className="labs-edit"
                              onClick={() => openEditEquipmentForm(item)}
                            >
                              Edit
                            </button>

                            <button
                              className="labs-delete"
                              onClick={() => handleDeleteEquipment(item)}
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

            <div className="labs-modal-actions">
              <button
                className="labs-cancel"
                onClick={closeEquipmentModal}
              >
                Close Inventory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAINTENANCE HISTORY MODAL */}
      {showMaintenanceModal && selectedMaintenanceLab && (
        <div
          className="labs-modal-overlay"
          onClick={closeMaintenanceModal}
        >
          <div
            className="labs-modal maintenance-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="labs-details-header">
              <div>
                <h3>Maintenance History</h3>
                <p className="equipment-subtitle">
                  {selectedMaintenanceLab.labName} (
                  {selectedMaintenanceLab.labNumber})
                </p>
              </div>

              <button
                className="labs-close"
                onClick={closeMaintenanceModal}
              >
                ✕
              </button>
            </div>

            {maintenanceMessage && (
              <div className="labs-message">{maintenanceMessage}</div>
            )}

            <div className="equipment-stats">
              <div className="equipment-stat">
                <span>Total Records</span>
                <strong>{maintenanceRecords.length}</strong>
              </div>

              <div className="equipment-stat">
                <span>Pending</span>
                <strong>{pendingMaintenanceCount}</strong>
              </div>

              <div className="equipment-stat">
                <span>In Progress</span>
                <strong>{inProgressMaintenanceCount}</strong>
              </div>

              <div className="equipment-stat">
                <span>Completed</span>
                <strong>{completedMaintenanceCount}</strong>
              </div>

              <div className="equipment-stat">
                <span>Total Maintenance Cost</span>
                <strong>₹{totalMaintenanceCost.toFixed(2)}</strong>
              </div>
            </div>

            <div className="equipment-toolbar">
              <input
                type="text"
                placeholder="Search issue, equipment or technician..."
                value={maintenanceSearch}
                onChange={(e) => setMaintenanceSearch(e.target.value)}
              />

              <select
                value={maintenanceStatusFilter}
                onChange={(e) => setMaintenanceStatusFilter(e.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>

              <button
                className="labs-add"
                onClick={openAddMaintenanceForm}
              >
                + Add Record
              </button>
            </div>

            {showMaintenanceForm && (
              <form
                className="equipment-form"
                onSubmit={handleSaveMaintenance}
              >
                <h4>
                  {editingMaintenance
                    ? "Edit Maintenance Record"
                    : "Add Maintenance Record"}
                </h4>

                <label>Issue / Maintenance Title *</label>
                <input
                  name="maintenanceTitle"
                  value={maintenanceForm.maintenanceTitle}
                  onChange={handleMaintenanceChange}
                  placeholder="Example: Computer not starting"
                  required
                />

                <label>Equipment Name (optional)</label>
                <input
                  name="equipmentName"
                  value={maintenanceForm.equipmentName}
                  onChange={handleMaintenanceChange}
                  placeholder="Example: Desktop PC - PC-001"
                />

                <label>Description *</label>
                <textarea
                  name="description"
                  value={maintenanceForm.description}
                  onChange={handleMaintenanceChange}
                  placeholder="Describe the maintenance issue or work required"
                  rows="3"
                  required
                />

                <label>Maintenance Date *</label>
                <input
                  type="date"
                  name="maintenanceDate"
                  value={maintenanceForm.maintenanceDate}
                  onChange={handleMaintenanceChange}
                  required
                />

                <label>Technician Name</label>
                <input
                  name="technicianName"
                  value={maintenanceForm.technicianName}
                  onChange={handleMaintenanceChange}
                  placeholder="Enter technician's name"
                />

                <label>Maintenance Cost (₹)</label>
                <input
                  type="number"
                  name="cost"
                  min="0"
                  step="0.01"
                  value={maintenanceForm.cost}
                  onChange={handleMaintenanceChange}
                />

                <label>Priority</label>
                <select
                  name="priority"
                  value={maintenanceForm.priority}
                  onChange={handleMaintenanceChange}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>

                <label>Status</label>
                <select
                  name="status"
                  value={maintenanceForm.status}
                  onChange={handleMaintenanceChange}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>

                <label>Additional Notes</label>
                <textarea
                  name="notes"
                  value={maintenanceForm.notes}
                  onChange={handleMaintenanceChange}
                  placeholder="Enter any additional notes"
                  rows="3"
                />

                <div className="labs-modal-actions">
                  <button
                    type="button"
                    className="labs-cancel"
                    onClick={closeMaintenanceForm}
                    disabled={savingMaintenance}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="labs-save"
                    disabled={savingMaintenance}
                  >
                    {savingMaintenance
                      ? "Saving..."
                      : editingMaintenance
                      ? "Update Record"
                      : "Save Record"}
                  </button>
                </div>
              </form>
            )}

            {maintenanceLoading ? (
              <p className="labs-empty">Loading maintenance history...</p>
            ) : filteredMaintenance.length === 0 ? (
              <p className="labs-empty">
                No maintenance records found. Click Add Record to create the
                first record.
              </p>
            ) : (
              <div className="labs-table-wrapper">
                <table className="labs-table maintenance-table">
                  <thead>
                    <tr>
                      <th>Issue</th>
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
                    {filteredMaintenance.map((record) => (
                      <tr key={record.id}>
                        <td>
                          <strong>{record.maintenanceTitle}</strong>
                          <small className="maintenance-description">
                            {record.description}
                          </small>
                        </td>
                        <td>{record.equipmentName || "General lab"}</td>
                        <td>{record.maintenanceDate || "—"}</td>
                        <td>{record.technicianName || "Not assigned"}</td>
                        <td>₹{Number(record.cost || 0).toFixed(2)}</td>
                        <td>
                          <span
                            className={`maintenance-priority ${(record.priority || "Medium").toLowerCase()}`}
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
                          <div className="labs-actions">
                            <button
                              className="labs-edit"
                              onClick={() =>
                                openEditMaintenanceForm(record)
                              }
                            >
                              Edit
                            </button>

                            <button
                              className="labs-delete"
                              onClick={() =>
                                handleDeleteMaintenance(record)
                              }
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

            <div className="labs-modal-actions">
              <button
                className="labs-cancel"
                onClick={closeMaintenanceModal}
              >
                Close Maintenance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AVAILABILITY CALENDAR MODAL */}
      {showAvailabilityModal && selectedAvailabilityLab && (
        <div
          className="labs-modal-overlay"
          onClick={closeAvailabilityModal}
        >
          <div
            className="labs-modal availability-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="labs-details-header">
              <div>
                <h3>Laboratory Availability Calendar</h3>
                <p className="equipment-subtitle">
                  {selectedAvailabilityLab.labName} (
                  {selectedAvailabilityLab.labNumber})
                </p>
              </div>

              <button
                className="labs-close"
                onClick={closeAvailabilityModal}
              >
                ✕
              </button>
            </div>

            {availabilityMessage && (
              <div className="labs-message">{availabilityMessage}</div>
            )}

            {/* CALENDAR LEGEND */}
            <div className="availability-legend">
              <span>
                <i className="available-dot" /> Available
              </span>

              <span>
                <i className="unavailable-dot" /> Unavailable
              </span>
            </div>

            {/* MONTH NAVIGATION */}
            <div className="availability-calendar-header">
              <button
                type="button"
                className="labs-cancel"
                onClick={() => changeAvailabilityMonth(-1)}
              >
                ← Previous
              </button>

              <h3>
                {availabilityMonth.toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                })}
              </h3>

              <button
                type="button"
                className="labs-cancel"
                onClick={() => changeAvailabilityMonth(1)}
              >
                Next →
              </button>
            </div>

            {/* CALENDAR GRID */}
            <div className="availability-calendar-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                (day) => (
                  <div className="availability-weekday" key={day}>
                    {day}
                  </div>
                )
              )}

              {availabilityCalendarCells.map((day, index) => {
                if (day === null) {
                  return (
                    <div
                      className="availability-calendar-empty"
                      key={`empty-${index}`}
                    />
                  );
                }

                const dateString = getAvailabilityDateString(
                  availabilityYear,
                  availabilityMonthIndex,
                  day
                );

                const schedules = getAvailabilityForDate(dateString);
                const hasAvailable = schedules.some(
                  (record) => record.type === "Available"
                );
                const hasUnavailable = schedules.some(
                  (record) => record.type === "Unavailable"
                );

                return (
                  <button
                    type="button"
                    key={dateString}
                    className={`availability-day ${
                      selectedAvailabilityDate === dateString ? "selected" : ""
                    }`}
                    onClick={() => {
                      setSelectedAvailabilityDate(dateString);
                      setAvailabilityMessage("");
                      setShowAvailabilityForm(false);
                      setEditingAvailability(null);
                    }}
                  >
                    <span>{day}</span>

                    <div className="availability-day-dots">
                      {hasAvailable && <i className="available-dot" />}
                      {hasUnavailable && <i className="unavailable-dot" />}
                    </div>

                    {schedules.length > 0 && (
                      <small>{schedules.length} schedule(s)</small>
                    )}
                  </button>
                );
              })}
            </div>

            {/* SELECTED DATE SCHEDULES */}
            <div className="availability-schedule-heading">
              <div>
                <h4>
                  Schedules for{" "}
                  {new Date(
                    `${selectedAvailabilityDate}T00:00:00`
                  ).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </h4>
                <p>View and manage the selected day's schedules.</p>
              </div>

              <button
                type="button"
                className="labs-add"
                onClick={() =>
                  openAddAvailabilityForm(selectedAvailabilityDate)
                }
              >
                + Add Schedule
              </button>
            </div>

            {/* ADD / EDIT SCHEDULE FORM */}
            {showAvailabilityForm && (
              <form
                className="availability-form"
                onSubmit={handleSaveAvailability}
              >
                <h4>
                  {editingAvailability
                    ? "Edit Availability Schedule"
                    : "Add Availability Schedule"}
                </h4>

                <label>Schedule Title *</label>
                <input
                  name="title"
                  value={availabilityForm.title}
                  onChange={handleAvailabilityChange}
                  placeholder="Example: Programming Lab Session"
                  required
                />

                <label>Date *</label>
                <input
                  type="date"
                  name="scheduleDate"
                  value={availabilityForm.scheduleDate}
                  onChange={handleAvailabilityChange}
                  required
                />

                <div className="availability-time-fields">
                  <div>
                    <label>Start Time *</label>
                    <input
                      type="time"
                      name="startTime"
                      value={availabilityForm.startTime}
                      onChange={handleAvailabilityChange}
                      required
                    />
                  </div>

                  <div>
                    <label>End Time *</label>
                    <input
                      type="time"
                      name="endTime"
                      value={availabilityForm.endTime}
                      onChange={handleAvailabilityChange}
                      required
                    />
                  </div>
                </div>

                <label>Availability Status</label>
                <select
                  name="type"
                  value={availabilityForm.type}
                  onChange={handleAvailabilityChange}
                >
                  <option value="Available">Available</option>
                  <option value="Unavailable">Unavailable</option>
                </select>

                <label>Notes</label>
                <textarea
                  name="notes"
                  value={availabilityForm.notes}
                  onChange={handleAvailabilityChange}
                  placeholder="Enter additional information"
                  rows="3"
                />

                <div className="labs-modal-actions">
                  <button
                    type="button"
                    className="labs-cancel"
                    onClick={closeAvailabilityForm}
                    disabled={savingAvailability}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="labs-save"
                    disabled={savingAvailability}
                  >
                    {savingAvailability
                      ? "Saving..."
                      : editingAvailability
                      ? "Update Schedule"
                      : "Save Schedule"}
                  </button>
                </div>
              </form>
            )}

            {/* SCHEDULE LIST */}
            {availabilityLoading ? (
              <p className="labs-empty">Loading availability schedules...</p>
            ) : selectedDateSchedules.length === 0 ? (
              <p className="labs-empty">
                No schedules found for this date. Click Add Schedule to create
                one.
              </p>
            ) : (
              <div className="availability-schedule-list">
                {selectedDateSchedules.map((record) => (
                  <div className="availability-schedule-card" key={record.id}>
                    <div className="availability-schedule-info">
                      <div className="availability-schedule-title">
                        <strong>{record.title}</strong>

                        <span
                          className={`availability-type ${
                            record.type === "Available"
                              ? "available-type"
                              : "unavailable-type"
                          }`}
                        >
                          {record.type}
                        </span>
                      </div>

                      <p className="availability-time">
                        {record.startTime} – {record.endTime}
                      </p>

                      {record.notes && (
                        <p className="availability-notes">{record.notes}</p>
                      )}
                    </div>

                    <div className="availability-schedule-actions">
                      <button
                        type="button"
                        className="labs-edit"
                        onClick={() => openEditAvailabilityForm(record)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="labs-delete"
                        onClick={() => handleDeleteAvailability(record)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="labs-modal-actions">
              <button
                className="labs-cancel"
                onClick={closeAvailabilityModal}
              >
                Close Calendar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STYLES */}
      <style>{`
        .labs-page {
          width: 100%;
          color: #1f2937;
        }

        .labs-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
          margin-bottom: 22px;
        }

        .labs-header h2 {
          margin: 0 0 6px;
          font-size: 24px;
        }

        .labs-header p {
          margin: 0;
          color: #64748b;
        }

        .labs-header-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .labs-page button {
          border: none;
          border-radius: 7px;
          padding: 10px 14px;
          cursor: pointer;
          font-weight: 600;
        }

        .labs-page button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .labs-refresh,
        .labs-cancel {
          background: #e2e8f0;
          color: #1e293b;
        }

        .labs-add,
        .labs-save {
          background: #2563eb;
          color: white;
        }

        .labs-export {
          background: #dcfce7;
          color: #166534;
        }

        .labs-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 22px;
        }

        .labs-stat-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .labs-stat-card span {
          color: #64748b;
          font-size: 14px;
        }

        .labs-stat-card strong {
          font-size: 27px;
        }

        .warning-stat {
          border-left: 4px solid #d97706;
        }

        .danger-stat {
          border-left: 4px solid #dc2626;
        }

        .labs-alert-panel {
          padding: 15px 18px;
          border: 1px solid #fed7aa;
          background: #fff7ed;
          border-radius: 9px;
          margin-bottom: 20px;
        }

        .labs-alert-panel h3 {
          margin: 0 0 10px;
          font-size: 16px;
        }

        .labs-alert-panel p {
          margin: 7px 0;
          font-size: 14px;
          font-weight: 600;
        }

        .alert-full {
          color: #b91c1c;
        }

        .alert-near {
          color: #92400e;
        }

        .labs-toolbar {
          display: flex;
          gap: 12px;
          margin-bottom: 18px;
        }

        .labs-toolbar input,
        .labs-toolbar select {
          padding: 11px;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          background: white;
          min-width: 0;
        }

        .labs-toolbar input {
          flex: 1;
        }

        .labs-table-wrapper {
          width: 100%;
          overflow-x: auto;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
        }

        .labs-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 1100px;
        }

        .labs-table th,
        .labs-table td {
          padding: 13px;
          text-align: left;
          border-bottom: 1px solid #e2e8f0;
          font-size: 14px;
          vertical-align: top;
        }

        .labs-table th {
          background: #f8fafc;
          color: #475569;
        }

        .occupancy-table-cell {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 105px;
        }

        .occupancy-table-cell small {
          color: #64748b;
        }

        .occupancy-badge {
          display: inline-block;
          width: fit-content;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
        }

        .occupancy-badge.available {
          background: #dcfce7;
          color: #166534;
        }

        .occupancy-badge.near-capacity {
          background: #fef3c7;
          color: #92400e;
        }

        .occupancy-badge.full {
          background: #fee2e2;
          color: #991b1b;
        }

        .labs-status {
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
        }

        .labs-status.active {
          background: #dcfce7;
          color: #166534;
        }

        .labs-status.inactive {
          background: #fee2e2;
          color: #991b1b;
        }

        .labs-actions {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .labs-view {
          background: #e0e7ff;
          color: #3730a3;
        }

        .labs-edit {
          background: #dbeafe;
          color: #1d4ed8;
        }

        .labs-toggle {
          background: #fef3c7;
          color: #92400e;
        }

        .labs-delete {
          background: #fee2e2;
          color: #b91c1c;
        }

        .labs-equipment {
          background: #ede9fe;
          color: #5b21b6;
        }

        .labs-maintenance {
          background: #cffafe;
          color: #155e75;
        }

        .labs-availability {
          background: #d1fae5;
          color: #065f46;
        }

        .labs-empty {
          padding: 25px;
          text-align: center;
          color: #64748b;
        }

        .labs-message {
          background: #dcfce7;
          color: #166534;
          padding: 11px;
          border-radius: 7px;
          margin-bottom: 15px;
        }

        .labs-error,
        .labs-form-message {
          color: #b91c1c;
          margin-bottom: 12px;
        }

        .labs-section-heading {
          margin-top: 15px;
          padding: 13px;
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          border-radius: 8px;
        }

        .labs-section-heading h4 {
          margin: 0 0 5px;
          color: #1e40af;
          font-size: 16px;
        }

        .labs-section-heading p {
          margin: 0;
          color: #64748b;
          font-size: 13px;
        }

        .occupancy-preview {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          padding: 10px;
          background: #f1f5f9;
          border-radius: 7px;
          font-size: 13px;
          font-weight: 600;
        }

        .labs-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(15, 23, 42, 0.65);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 15px;
          overflow-y: auto;
        }

        .labs-modal {
          width: 100%;
          max-width: 550px;
          max-height: 90vh;
          overflow-y: auto;
          background: white;
          border-radius: 12px;
          padding: 24px;
          color: #1f2937;
        }

        .labs-modal h3 {
          margin-top: 0;
          margin-bottom: 20px;
        }

        .labs-modal form {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .labs-modal label {
          font-weight: 600;
          font-size: 14px;
          margin-top: 5px;
        }

        .labs-modal input,
        .labs-modal textarea,
        .labs-modal select {
          width: 100%;
          box-sizing: border-box;
          padding: 11px;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          font: inherit;
        }

        .labs-modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 20px;
          flex-wrap: wrap;
        }

        .labs-details-modal {
          max-width: 650px;
        }

        .labs-details-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .labs-details-header h3 {
          margin-bottom: 15px;
        }

        .labs-close {
          background: #f1f5f9;
          color: #334155;
          margin-bottom: 15px;
        }

        .labs-details-content {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .labs-detail-item {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 13px;
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .labs-detail-item span {
          color: #64748b;
          font-size: 12px;
        }

        .labs-detail-item strong {
          font-size: 14px;
        }

        /* EQUIPMENT AND MAINTENANCE */
        .equipment-modal,
        .maintenance-modal {
          max-width: 1100px;
        }

        .equipment-subtitle {
          margin: -10px 0 18px !important;
          color: #64748b;
          font-size: 14px;
        }

        .equipment-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin: 15px 0;
        }

        .equipment-stat {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
        }

        .equipment-stat span {
          color: #64748b;
          font-size: 12px;
        }

        .equipment-stat strong {
          font-size: 22px;
          overflow-wrap: anywhere;
        }

        .equipment-toolbar {
          display: flex;
          gap: 10px;
          margin: 18px 0;
          align-items: center;
        }

        .equipment-toolbar input {
          flex: 1;
          min-width: 0;
        }

        .equipment-toolbar select {
          min-width: 130px;
        }

        .equipment-form {
          border: 1px solid #bfdbfe;
          background: #f8fbff;
          border-radius: 10px;
          padding: 18px;
          margin: 15px 0;
        }

        .equipment-form h4 {
          margin: 0 0 12px;
          font-size: 17px;
        }

        .equipment-table {
          min-width: 850px;
        }

        .maintenance-table {
          min-width: 1100px;
        }

        .maintenance-description {
          display: block;
          max-width: 230px;
          margin-top: 5px;
          color: #64748b;
          white-space: normal;
        }

        .equipment-status,
        .maintenance-status,
        .maintenance-priority {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
        }

        .equipment-status.working,
        .maintenance-status.completed {
          background: #dcfce7;
          color: #166534;
        }

        .equipment-status.damaged {
          background: #fee2e2;
          color: #991b1b;
        }

        .equipment-status.under-maintenance,
        .maintenance-status.pending {
          background: #fef3c7;
          color: #92400e;
        }

        .maintenance-status.in-progress {
          background: #dbeafe;
          color: #1d4ed8;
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

        /* AVAILABILITY CALENDAR */
        .availability-modal {
          max-width: 900px;
        }

        .availability-legend {
          display: flex;
          flex-wrap: wrap;
          gap: 18px;
          margin: 10px 0 18px;
          color: #475569;
          font-size: 13px;
        }

        .availability-legend span {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .available-dot,
        .unavailable-dot {
          display: inline-block;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .available-dot {
          background: #16a34a;
        }

        .unavailable-dot {
          background: #dc2626;
        }

        .availability-calendar-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin: 15px 0;
        }

        .availability-calendar-header h3 {
          margin: 0;
          text-align: center;
          font-size: 18px;
        }

        .availability-calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 6px;
          margin-bottom: 25px;
        }

        .availability-weekday {
          padding: 9px 3px;
          text-align: center;
          color: #64748b;
          font-size: 12px;
          font-weight: 700;
        }

        .availability-day,
        .availability-calendar-empty {
          min-height: 75px;
          border: 1px solid #e2e8f0 !important;
          background: #fff !important;
          color: #1f2937 !important;
          border-radius: 8px !important;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          gap: 6px;
          padding: 9px 3px !important;
        }

        .availability-day:hover {
          background: #eff6ff !important;
        }

        .availability-day.selected {
          border: 2px solid #2563eb !important;
          background: #eff6ff !important;
        }

        .availability-day-dots {
          display: flex;
          justify-content: center;
          gap: 5px;
          min-height: 9px;
        }

        .availability-day small {
          color: #64748b;
          font-size: 9px;
          font-weight: 500;
        }

        .availability-calendar-empty {
          border-color: transparent !important;
          background: transparent !important;
        }

        .availability-schedule-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin: 15px 0;
          padding-top: 15px;
          border-top: 1px solid #e2e8f0;
        }

        .availability-schedule-heading h4 {
          margin: 0 0 5px;
          font-size: 16px;
        }

        .availability-schedule-heading p {
          margin: 0;
          color: #64748b;
          font-size: 12px;
        }

        .availability-form {
          padding: 18px;
          margin: 15px 0;
          border: 1px solid #bfdbfe;
          border-radius: 10px;
          background: #f8fbff;
        }

        .availability-form h4 {
          margin: 0 0 12px;
          font-size: 17px;
        }

        .availability-time-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .availability-time-fields > div {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .availability-schedule-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .availability-schedule-card {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          padding: 15px;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
          background: #f8fafc;
        }

        .availability-schedule-info {
          min-width: 0;
        }

        .availability-schedule-title {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .availability-schedule-title strong {
          overflow-wrap: anywhere;
        }

        .availability-type {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
        }

        .available-type {
          background: #dcfce7;
          color: #166534;
        }

        .unavailable-type {
          background: #fee2e2;
          color: #991b1b;
        }

        .availability-time {
          margin: 7px 0 0;
          color: #475569;
          font-size: 13px;
          font-weight: 600;
        }

        .availability-notes {
          margin: 6px 0 0;
          color: #64748b;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .availability-schedule-actions {
          display: flex;
          gap: 7px;
          flex-shrink: 0;
        }

        @media (max-width: 900px) {
          .labs-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .labs-stats {
            grid-template-columns: 1fr;
          }

          .labs-toolbar {
            flex-direction: column;
          }

          .labs-header {
            align-items: flex-start;
          }

          .labs-modal {
            padding: 18px;
          }

          .labs-details-content {
            grid-template-columns: 1fr;
          }

          .occupancy-preview {
            flex-direction: column;
          }

          .equipment-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .equipment-toolbar {
            flex-direction: column;
            align-items: stretch;
          }

          .availability-calendar-header {
            flex-wrap: wrap;
          }

          .availability-calendar-header h3 {
            width: 100%;
            order: -1;
          }

          .availability-day,
          .availability-calendar-empty {
            min-height: 58px;
          }

          .availability-day small {
            display: none;
          }

          .availability-schedule-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .availability-schedule-card {
            align-items: flex-start;
            flex-direction: column;
          }

          .availability-schedule-actions {
            width: 100%;
          }

          .availability-time-fields {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
