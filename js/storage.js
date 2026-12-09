const STORAGE_KEY = "jadwalku_data_v1";

function createDefaultData() {
  const todayStr = getLocalDateString(new Date());
  const wednesdayDay = 3;

  return {
    version: 1,
    settings: {
      reset_hour: 4
    },
    schedule_events: [
      {
        id: "evt_sample_1",
        title: "Kuliah Kalkulus",
        description: "Ruang B204. Siapkan catatan turunan & latihan soal.",
        category: "Kuliah",
        start_time: "08:00",
        end_time: "10:00",
        is_recurring: true,
        day_of_week: wednesdayDay,
        date: null,
        exceptions: {}
      },
      {
        id: "evt_sample_2",
        title: "Review mingguan & rencana esok hari",
        description: "Cek progres catatan dan susun prioritas besok.",
        category: "Pribadi",
        start_time: "20:00",
        end_time: "20:45",
        is_recurring: false,
        date: todayStr,
        day_of_week: null,
        exceptions: {}
      }
    ]
  };
}

function getLocalDateString(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadAppData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultData();
      saveAppData(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.schedule_events)) {
      return createDefaultData();
    }
    return parsed;
  } catch (err) {
    console.error("Gagal membaca LocalStorage:", err);
    return createDefaultData();
  }
}

function saveAppData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}
