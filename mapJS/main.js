// main.js

document.addEventListener("dblclick", (e) => {
  e.preventDefault();
});

document.addEventListener("DOMContentLoaded", function () {
  const mapDataUrl = "mapData.json";
  const daySelector = document.getElementById("daySelector");
  const regionGroupingCheckbox = document.getElementById("regionGroupingCheckbox");
  const ganttChart = document.getElementById("ganttChart");
  const statusMessage = document.getElementById("statusMessage");

  let cachedMapData = null;

  function showStatus(text, isError = false, allowRetry = false) {
    statusMessage.textContent = "";
    statusMessage.classList.toggle("is-error", isError);
    const msgSpan = document.createElement("span");
    msgSpan.textContent = text;
    statusMessage.appendChild(msgSpan);

    if (allowRetry) {
      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "retry-btn";
      retryBtn.textContent = "重新載入";
      retryBtn.addEventListener("click", loadAndRender);
      statusMessage.appendChild(retryBtn);
    }

    statusMessage.hidden = false;
  }

  function hideStatus() {
    statusMessage.hidden = true;
    statusMessage.textContent = "";
    statusMessage.classList.remove("is-error");
  }

  // Custom JSON parser function to handle "True" and "False"
  function parseJSON(jsonString) {
    return JSON.parse(jsonString, (key, value) => {
      if (value === "True") return true;
      if (value === "False") return false;
      return value;
    });
  }

  // Function to filter and sort data by day and region grouping
  function filterAndSortDataByDay(mapData, selectedDay, regionGrouping) {
    return mapData
      .filter((place) => {
        return (
          place.places &&
          place.places[0] &&
          place.places[0].regularOpeningHours &&
          Array.isArray(place.places[0].regularOpeningHours.periods) &&
          place.places[0].regularOpeningHours.periods.some(
            (period) =>
              period.open &&
              period.open.day === selectedDay &&
              !(period.open.day === 0 && period.open.hour === 0)
          )
        );
      })
      .sort((placeA, placeB) => {
        if (regionGrouping) {
          const townCityA = extractTownOrCity(placeA.places[0].formattedAddress || "");
          const townCityB = extractTownOrCity(placeB.places[0].formattedAddress || "");
          const regionCmp = townCityA.localeCompare(townCityB);
          if (regionCmp !== 0) return regionCmp;
        }

        const openingTimeA = placeA.places[0].regularOpeningHours.periods.find(
          (period) =>
            period.open &&
            period.open.day === selectedDay &&
            !(period.open.day === 0 && period.open.hour === 0)
        );
        const openingTimeB = placeB.places[0].regularOpeningHours.periods.find(
          (period) =>
            period.open &&
            period.open.day === selectedDay &&
            !(period.open.day === 0 && period.open.hour === 0)
        );

        if (openingTimeA && openingTimeB) {
          const timeA = openingTimeA.open.minute + openingTimeA.open.hour * 60;
          const timeB = openingTimeB.open.minute + openingTimeB.open.hour * 60;
          return timeA - timeB;
        }

        return 0;
      });
  }

  // Render vertical lines for each hour once per track
  function renderHourLines(track) {
    const totalHours = 24;
    for (let hour = 0; hour < totalHours; hour++) {
      const line = document.createElement("div");
      line.classList.add("hour-line");
      if (hour % 6 === 0) {
        line.classList.add("major");
      }
      line.style.left = `${(hour / totalHours) * 100}%`;
      track.appendChild(line);
    }
  }

  // Render individual Gantt chart bar using percentage widths
  function renderGanttBar(track, startMinute, endMinute, openTime, closeTime) {
    const totalMinutesInDay = 24 * 60;
    const clampedStart = Math.max(0, Math.min(totalMinutesInDay, startMinute));
    const effectiveEnd = endMinute <= startMinute ? totalMinutesInDay : Math.min(totalMinutesInDay, endMinute);
    const duration = Math.max(0, effectiveEnd - clampedStart);

    const bar = document.createElement("div");
    bar.classList.add("bar");
    bar.style.left = `${(clampedStart / totalMinutesInDay) * 100}%`;
    bar.style.width = `${(duration / totalMinutesInDay) * 100}%`;
    bar.title = `${openTime}-${closeTime}`;

    const barLabel = document.createElement("div");
    barLabel.classList.add("bar-label");
    barLabel.textContent = `${openTime}-${closeTime}`;
    bar.appendChild(barLabel);

    track.appendChild(bar);
    return bar;
  }

  // Render Gantt chart bars for the selected day
  function renderGanttBars(track, periods, selectedDay) {
    renderHourLines(track);

    periods
      .filter(
        (period) =>
          period.open && period.close && period.open.day === selectedDay
      )
      .forEach((period) => {
        const startMinute = period.open.hour * 60 + period.open.minute;
        const endMinute = period.close.hour * 60 + period.close.minute;

        const openTime = `${period.open.hour}:${period.open.minute < 10 ? "0" : ""}${period.open.minute}`;
        const closeTime = `${period.close.hour}:${period.close.minute < 10 ? "0" : ""}${period.close.minute}`;

        renderGanttBar(track, startMinute, endMinute, openTime, closeTime);
      });
  }

  function renderHeaderScale() {
    const header = document.createElement("div");
    header.classList.add("gantt-header");

    const spacer = document.createElement("div");
    spacer.classList.add("gantt-header-spacer");
    spacer.textContent = "店家";
    header.appendChild(spacer);

    const scale = document.createElement("div");
    scale.classList.add("gantt-header-scale");

    [0, 6, 12, 18, 24].forEach((hour) => {
      const tick = document.createElement("span");
      tick.classList.add("scale-tick");
      if (hour === 0) tick.classList.add("tick-start");
      if (hour === 24) tick.classList.add("tick-end");
      tick.style.left = `${(hour / 24) * 100}%`;
      tick.textContent = `${String(hour).padStart(2, "0")}:00`;
      scale.appendChild(tick);
    });

    header.appendChild(scale);
    return header;
  }

  // Update Gantt chart based on selected day
  function updateGanttChart(mapData, selectedDay) {
    ganttChart.innerHTML = "";

    const sortedData = filterAndSortDataByDay(
      mapData,
      selectedDay,
      regionGroupingCheckbox.checked
    );

    if (sortedData.length === 0) {
      showStatus("此星期目前沒有符合的營業店家資料。", false, false);
      return;
    }

    hideStatus();
    ganttChart.appendChild(renderHeaderScale());

    sortedData.forEach((place, index) => {
      const chartContainer = document.createElement("div");
      chartContainer.classList.add("gantt-chart-container");

      const placeInfo = place.places[0];
      const formattedAddress = placeInfo.formattedAddress || "";
      const townOrCity = extractTownOrCity(formattedAddress);

      const linkElement = document.createElement("a");
      linkElement.classList.add("place-link");
      linkElement.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formattedAddress)}&query_place_id=${encodeURIComponent(placeInfo.id || "")}`;
      linkElement.target = "_blank";
      linkElement.rel = "noopener noreferrer";

      const labelElement = document.createElement("div");
      labelElement.textContent = `[${townOrCity}]${placeInfo.displayName.text}`;
      labelElement.classList.add("place-label");

      linkElement.appendChild(labelElement);
      chartContainer.appendChild(linkElement);

      const track = document.createElement("div");
      track.classList.add("timeline-track");
      if (
        placeInfo.regularOpeningHours &&
        placeInfo.regularOpeningHours.periods
      ) {
        renderGanttBars(
          track,
          placeInfo.regularOpeningHours.periods,
          selectedDay
        );
      }
      chartContainer.appendChild(track);

      ganttChart.appendChild(chartContainer);

      if (index < sortedData.length - 1) {
        const separatorLine = document.createElement("div");
        separatorLine.classList.add("separator-line");
        ganttChart.appendChild(separatorLine);
      }
    });
  }

  function renderCurrentSelection() {
    if (!cachedMapData) return;
    const selectedDay = parseInt(daySelector.value, 10);
    updateGanttChart(cachedMapData, selectedDay);
  }

  daySelector.addEventListener("change", renderCurrentSelection);
  regionGroupingCheckbox.addEventListener("change", renderCurrentSelection);

  // Fetch data from mapData.json
  function fetchData() {
    return fetch(mapDataUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.text();
      })
      .then((jsonString) => parseJSON(jsonString));
  }

  function loadAndRender() {
    showStatus("載入店家資料中...", false, false);
    fetchData()
      .then((mapData) => {
        if (!Array.isArray(mapData)) {
          throw new Error("Invalid data format");
        }
        cachedMapData = mapData;
        renderCurrentSelection();
      })
      .catch((error) => {
        console.error("Error fetching map data:", error);
        ganttChart.innerHTML = "";
        showStatus("無法載入店家資料（請確認 mapData.json 可存取）。", true, true);
      });
  }

  loadAndRender();
});

// Function to extract town or city name from formatted address
function extractTownOrCity(address) {
  const match = address.match(/屏東縣([^鄉鎮市區村]+)/);
  return match ? match[1].trim() : "";
}
