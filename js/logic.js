const DAY_NAMES_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu"
];

function parseDateLocal(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDateIndonesia(dateStr) {
  const dt = parseDateLocal(dateStr);
  const dayName = DAY_NAMES_ID[dt.getDay()];
  return `${dayName}, ${dt.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  })}`;
}

function getEventsForDate(scheduleEvents, dateStr) {
  const targetDayOfWeek = parseDateLocal(dateStr).getDay();
  const results = [];

  for (const evt of scheduleEvents) {
    const matchesOnce = !evt.is_recurring && evt.date === dateStr;
    const matchesWeekly =
      Boolean(evt.is_recurring) && Number(evt.day_of_week) === targetDayOfWeek;

    if (!matchesOnce && !matchesWeekly) continue;

    const exc = evt.exceptions && evt.exceptions[dateStr] ? evt.exceptions[dateStr] : null;
    const status = exc && exc.status ? exc.status : "normal";

    const startTime =
      status === "rescheduled" && exc.start_time ? exc.start_time : evt.start_time;
    const endTime =
      status === "rescheduled" && exc.end_time ? exc.end_time : evt.end_time;
    const note = exc && exc.note ? exc.note : "";

    results.push({
      ...evt,
      effectiveDate: dateStr,
      start_time: startTime,
      end_time: endTime,
      exceptionStatus: status,
      exceptionNote: note
    });
  }

  results.sort((a, b) => a.start_time.localeCompare(b.start_time));
  return results;
}
