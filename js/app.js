let appData = loadAppData();
let selectedDate = getLocalDateString(new Date());
let undoSnapshot = null;
let toastTimer = null;

const el = {
  pageTitle: document.getElementById("pageTitle"),
  goTodayBtn: document.getElementById("goTodayBtn"),
  selectedDateInput: document.getElementById("selectedDateInput"),
  formattedDateLabel: document.getElementById("formattedDateLabel"),
  eventCountBadge: document.getElementById("eventCountBadge"),
  todayEventList: document.getElementById("todayEventList"),
  allEventsList: document.getElementById("allEventsList"),
  openAddFromRulesBtn: document.getElementById("openAddFromRulesBtn"),
  fabAddBtn: document.getElementById("fabAddBtn"),
  navBtns: document.querySelectorAll(".nav-btn"),
  views: document.querySelectorAll(".view"),

  eventModal: document.getElementById("eventModal"),
  modalTitle: document.getElementById("modalTitle"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  eventForm: document.getElementById("eventForm"),
  editingEventId: document.getElementById("editingEventId"),
  eventTitle: document.getElementById("eventTitle"),
  eventStart: document.getElementById("eventStart"),
  eventEnd: document.getElementById("eventEnd"),
  eventCategory: document.getElementById("eventCategory"),
  eventRecurringType: document.getElementById("eventRecurringType"),
  weeklyFieldGroup: document.getElementById("weeklyFieldGroup"),
  onceDateFieldGroup: document.getElementById("onceDateFieldGroup"),
  eventDayOfWeek: document.getElementById("eventDayOfWeek"),
  eventSpecificDate: document.getElementById("eventSpecificDate"),
  eventDescription: document.getElementById("eventDescription"),

  exceptionModal: document.getElementById("exceptionModal"),
  closeExceptionModalBtn: document.getElementById("closeExceptionModalBtn"),
  exceptionForm: document.getElementById("exceptionForm"),
  excEventId: document.getElementById("excEventId"),
  excDate: document.getElementById("excDate"),
  excSummary: document.getElementById("excSummary"),
  excStatus: document.getElementById("excStatus"),
  excTimeGroup: document.getElementById("excTimeGroup"),
  excStart: document.getElementById("excStart"),
  excEnd: document.getElementById("excEnd"),
  excNote: document.getElementById("excNote"),

  exportJsonBtn: document.getElementById("exportJsonBtn"),
  importJsonInput: document.getElementById("importJsonInput"),
  jsonPreviewArea: document.getElementById("jsonPreviewArea"),
  applyPastedJsonBtn: document.getElementById("applyPastedJsonBtn"),
  resetDemoDataBtn: document.getElementById("resetDemoDataBtn"),

  toast: document.getElementById("toast"),
  toastMessage: document.getElementById("toastMessage"),
  toastUndoBtn: document.getElementById("toastUndoBtn")
};

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(message, allowUndo = false) {
  clearTimeout(toastTimer);
  el.toastMessage.textContent = message;
  el.toastUndoBtn.classList.toggle("hidden", !allowUndo || !undoSnapshot);
  el.toast.classList.remove("hidden");

  toastTimer = setTimeout(() => {
    el.toast.classList.add("hidden");
    undoSnapshot = null;
  }, 5000);
}

function commitChange(message, mutatorFn) {
  undoSnapshot = cloneData(appData);
  mutatorFn(appData);
  saveAppData(appData);
  renderAll();
  showToast(message, true);
}

function switchTab(targetId) {
  el.views.forEach((v) => v.classList.toggle("active", v.id === targetId));
  el.navBtns.forEach((b) => b.classList.toggle("active", b.dataset.target === targetId));

  const titles = {
    viewToday: "JadwalKu",
    viewRules: "Aturan Jadwal",
    viewBackup: "Backup & Data"
  };
  el.pageTitle.textContent = titles[targetId] || "JadwalKu";
}

function renderTodayView() {
  el.selectedDateInput.value = selectedDate;
  el.formattedDateLabel.textContent = formatDateIndonesia(selectedDate);

  const items = getEventsForDate(appData.schedule_events, selectedDate);
  el.eventCountBadge.textContent = `${items.length} item`;

  if (items.length === 0) {
    el.todayEventList.innerHTML = `
      <div class="empty-state">
        Belum ada jadwal pada tanggal ini.<br/>
        Tekan tombol <strong>+</strong> di kanan bawah untuk menambahkan.
      </div>
    `;
    return;
  }

  el.todayEventList.innerHTML = items
    .map((item) => {
      const statusClass =
        item.exceptionStatus === "cancelled"
          ? "cancelled"
          : item.exceptionStatus === "rescheduled"
          ? "rescheduled"
          : "";

      const statusBadge =
        item.exceptionStatus === "cancelled"
          ? `<span class="tag" style="background:rgba(239,68,68,.2);color:#fca5a5;">Dibatalkan</span>`
          : item.exceptionStatus === "rescheduled"
          ? `<span class="tag" style="background:rgba(245,158,11,.2);color:#fcd34d;">Jam Diubah</span>`
          : `<span class="tag">${escapeHtml(item.category || "Umum")}</span>`;

      const freqLabel = item.is_recurring
        ? `Tiap ${DAY_NAMES_ID[Number(item.day_of_week)]}`
        : "Sekali jalan";

      const noteLine = item.exceptionNote
        ? `<div class="hint" style="margin:6px 0 0;">Catatan tanggal ini: ${escapeHtml(item.exceptionNote)}</div>`
        : "";

      const descBlock = item.description
        ? `<div class="event-desc collapsed">${escapeHtml(item.description)}</div>`
        : "";

      return `
        <article class="event-card ${statusClass}" data-id="${escapeHtml(item.id)}">
          <div class="event-top">
            <div>
              <div class="event-time">${escapeHtml(item.start_time)} – ${escapeHtml(item.end_time)} · ${freqLabel}</div>
              <div class="event-title">${escapeHtml(item.title)}</div>
            </div>
            ${statusBadge}
          </div>
          ${noteLine}
          ${descBlock}
          <div class="event-actions">
            ${item.description ? `<button class="mini-btn toggle-desc-btn" type="button">Detail</button>` : ""}
            <button class="mini-btn exception-btn" type="button" data-id="${escapeHtml(item.id)}" data-date="${escapeHtml(selectedDate)}">Atur Tanggal Ini</button>
            <button class="mini-btn edit-btn" type="button" data-id="${escapeHtml(item.id)}">Edit</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderRulesView() {
  if (appData.schedule_events.length === 0) {
    el.allEventsList.innerHTML = `<div class="empty-state">Belum ada aturan jadwal tersimpan.</div>`;
    return;
  }

  el.allEventsList.innerHTML = appData.schedule_events
    .map((evt) => {
      const pattern = evt.is_recurring
        ? `Berulang tiap ${DAY_NAMES_ID[Number(evt.day_of_week)]}`
        : `Sekali jalan (${escapeHtml(evt.date || "-")})`;

      const excCount = evt.exceptions ? Object.keys(evt.exceptions).length : 0;

      return `
        <article class="event-card">
          <div class="event-top">
            <div>
              <div class="event-time">${escapeHtml(evt.start_time)} – ${escapeHtml(evt.end_time)} · ${pattern}</div>
              <div class="event-title">${escapeHtml(evt.title)}</div>
            </div>
            <span class="tag">${escapeHtml(evt.category || "Umum")}</span>
          </div>
          ${evt.description ? `<div class="event-desc">${escapeHtml(evt.description)}</div>` : ""}
          <div class="event-actions">
            ${excCount > 0 ? `<span class="hint" style="margin:0;align-self:center;">${excCount} pengecualian</span>` : ""}
            <button class="mini-btn edit-btn" type="button" data-id="${escapeHtml(evt.id)}">Edit</button>
            <button class="mini-btn delete-btn" type="button" data-id="${escapeHtml(evt.id)}" style="color:#fca5a5;">Hapus</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderAll() {
  renderTodayView();
  renderRulesView();
}

function toggleRecurringInputs() {
  const isWeekly = el.eventRecurringType.value === "weekly";
  el.weeklyFieldGroup.classList.toggle("hidden", !isWeekly);
  el.onceDateFieldGroup.classList.toggle("hidden", isWeekly);
}

function openEventModal(eventToEdit = null) {
  el.eventForm.reset();
  if (eventToEdit) {
    el.modalTitle.textContent = "Edit Jadwal";
    el.editingEventId.value = eventToEdit.id;
    el.eventTitle.value = eventToEdit.title;
    el.eventStart.value = eventToEdit.start_time;
    el.eventEnd.value = eventToEdit.end_time;
    el.eventCategory.value = eventToEdit.category || "";
    el.eventRecurringType.value = eventToEdit.is_recurring ? "weekly" : "once";
    el.eventDayOfWeek.value = String(eventToEdit.day_of_week ?? 3);
    el.eventSpecificDate.value = eventToEdit.date || selectedDate;
    el.eventDescription.value = eventToEdit.description || "";
  } else {
    el.modalTitle.textContent = "Tambah Jadwal";
    el.editingEventId.value = "";
    el.eventRecurringType.value = "weekly";
    el.eventDayOfWeek.value = String(parseDateLocal(selectedDate).getDay());
    el.eventSpecificDate.value = selectedDate;
    el.eventCategory.value = "Kuliah";
  }
  toggleRecurringInputs();
  el.eventModal.classList.remove("hidden");
  el.eventTitle.focus();
}

function closeEventModal() {
  el.eventModal.classList.add("hidden");
}

function openExceptionModal(eventId, dateStr) {
  const evt = appData.schedule_events.find((x) => x.id === eventId);
  if (!evt) return;

  const existing = evt.exceptions && evt.exceptions[dateStr] ? evt.exceptions[dateStr] : null;
  el.excEventId.value = eventId;
  el.excDate.value = dateStr;
  el.excSummary.textContent = `"${evt.title}" (${evt.start_time}–${evt.end_time}) pada ${formatDateIndonesia(dateStr)}`;
  el.excStatus.value = existing && existing.status ? existing.status : "cancelled";
  el.excStart.value = (existing && existing.start_time) || evt.start_time;
  el.excEnd.value = (existing && existing.end_time) || evt.end_time;
  el.excNote.value = (existing && existing.note) || "";
  el.excTimeGroup.classList.toggle("hidden", el.excStatus.value !== "rescheduled");
  el.exceptionModal.classList.remove("hidden");
}

function closeExceptionModal() {
  el.exceptionModal.classList.add("hidden");
}

// Event Listeners
el.navBtns.forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.target));
});

el.selectedDateInput.addEventListener("change", (e) => {
  if (e.target.value) {
    selectedDate = e.target.value;
    renderTodayView();
  }
});

el.goTodayBtn.addEventListener("click", () => {
  selectedDate = getLocalDateString(new Date());
  renderTodayView();
});

el.fabAddBtn.addEventListener("click", () => openEventModal(null));
el.openAddFromRulesBtn.addEventListener("click", () => openEventModal(null));
el.closeModalBtn.addEventListener("click", closeEventModal);
el.eventRecurringType.addEventListener("change", toggleRecurringInputs);

el.eventForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = el.eventTitle.value.trim();
  const startTime = el.eventStart.value;
  const endTime = el.eventEnd.value;
  if (!title || !startTime || !endTime) return;

  const isWeekly = el.eventRecurringType.value === "weekly";
  const editId = el.editingEventId.value;

  commitChange(editId ? "Jadwal diperbarui" : "Jadwal ditambahkan", (draft) => {
    if (editId) {
      const target = draft.schedule_events.find((x) => x.id === editId);
      if (!target) return;
      target.title = title;
      target.start_time = startTime;
      target.end_time = endTime;
      target.category = el.eventCategory.value.trim() || "Umum";
      target.is_recurring = isWeekly;
      target.day_of_week = isWeekly ? Number(el.eventDayOfWeek.value) : null;
      target.date = isWeekly ? null : (el.eventSpecificDate.value || selectedDate);
      target.description = el.eventDescription.value.trim();
    } else {
      draft.schedule_events.push({
        id: "evt_" + Date.now(),
        title,
        start_time: startTime,
        end_time: endTime,
        category: el.eventCategory.value.trim() || "Umum",
        is_recurring: isWeekly,
        day_of_week: isWeekly ? Number(el.eventDayOfWeek.value) : null,
        date: isWeekly ? null : (el.eventSpecificDate.value || selectedDate),
        description: el.eventDescription.value.trim(),
        exceptions: {}
      });
    }
  });

  closeEventModal();
});

el.excStatus.addEventListener("change", () => {
  el.excTimeGroup.classList.toggle("hidden", el.excStatus.value !== "rescheduled");
});

el.closeExceptionModalBtn.addEventListener("click", closeExceptionModal);

el.exceptionForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const eventId = el.excEventId.value;
  const dateStr = el.excDate.value;
  const status = el.excStatus.value;

  commitChange("Pengecualian tanggal disimpan", (draft) => {
    const evt = draft.schedule_events.find((x) => x.id === eventId);
    if (!evt) return;
    evt.exceptions = evt.exceptions || {};

    if (status === "normal") {
      delete evt.exceptions[dateStr];
    } else {
      evt.exceptions[dateStr] = {
        status,
        start_time: status === "rescheduled" ? el.excStart.value : undefined,
        end_time: status === "rescheduled" ? el.excEnd.value : undefined,
        note: el.excNote.value.trim()
      };
    }
  });

  closeExceptionModal();
});

document.addEventListener("click", (e) => {
  const toggleBtn = e.target.closest(".toggle-desc-btn");
  if (toggleBtn) {
    const card = toggleBtn.closest(".event-card");
    const desc = card && card.querySelector(".event-desc");
    if (desc) desc.classList.toggle("collapsed");
    return;
  }

  const excBtn = e.target.closest(".exception-btn");
  if (excBtn) {
    openExceptionModal(excBtn.dataset.id, excBtn.dataset.date);
    return;
  }

  const editBtn = e.target.closest(".edit-btn");
  if (editBtn) {
    const evt = appData.schedule_events.find((x) => x.id === editBtn.dataset.id);
    if (evt) openEventModal(evt);
    return;
  }

  const delBtn = e.target.closest(".delete-btn");
  if (delBtn) {
    const id = delBtn.dataset.id;
    commitChange("Jadwal dihapus", (draft) => {
      draft.schedule_events = draft.schedule_events.filter((x) => x.id !== id);
    });
  }
});

el.toastUndoBtn.addEventListener("click", () => {
  if (!undoSnapshot) return;
  appData = undoSnapshot;
  undoSnapshot = null;
  saveAppData(appData);
  renderAll();
  el.toast.classList.add("hidden");
  showToast("Perubahan dibatalkan");
});

// Export & Import JSON
el.exportJsonBtn.addEventListener("click", () => {
  const text = JSON.stringify(appData, null, 2);
  el.jsonPreviewArea.value = text;

  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `jadwalku-backup-${getLocalDateString(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Backup JSON diunduh");
});

el.importJsonInput.addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!Array.isArray(parsed.schedule_events)) {
        showToast("Format JSON tidak sesuai");
        return;
      }
      commitChange("Data berhasil di-import", (draft) => {
        draft.settings = parsed.settings || draft.settings;
        draft.schedule_events = parsed.schedule_events;
      });
      el.jsonPreviewArea.value = JSON.stringify(appData, null, 2);
    } catch {
      showToast("File JSON rusak atau tidak valid");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

el.applyPastedJsonBtn.addEventListener("click", () => {
  try {
    const parsed = JSON.parse(el.jsonPreviewArea.value);
    if (!Array.isArray(parsed.schedule_events)) {
      showToast("JSON harus memiliki array schedule_events");
      return;
    }
    commitChange("JSON diterapkan", (draft) => {
      draft.settings = parsed.settings || draft.settings;
      draft.schedule_events = parsed.schedule_events;
    });
  } catch {
    showToast("Teks JSON tidak valid");
  }
});

el.resetDemoDataBtn.addEventListener("click", () => {
  commitChange("Dikembalikan ke data contoh", (draft) => {
    const demo = createDefaultData();
    draft.settings = demo.settings;
    draft.schedule_events = demo.schedule_events;
  });
});

// Registrasi Service Worker untuk PWA
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("SW gagal didaftarkan:", err);
    });
  });
}

renderAll();
