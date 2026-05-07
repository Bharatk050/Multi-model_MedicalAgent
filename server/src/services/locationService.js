import axios from "axios";
import { config } from "../config.js";

function haversine(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const dayNames = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const statusRank = { open: 0, unknown: 1, closed: 2 };

function fallbackCarePlaces(lat, lon, message) {
  const base = `https://www.google.com/maps/search/`;
  return {
    mode: "fallback",
    message,
    places: [
      {
        id: "fallback-hospital",
        name: "Search nearby hospitals",
        type: "hospital",
        lat,
        lon,
        distanceKm: 0,
        contact: "",
        address: "Live nearby lookup unavailable. Open map search to locate hospitals.",
        openingHours: "",
        openStatus: "unknown",
        website: `${base}hospital+near+${lat},${lon}`,
        emergency: true,
        directionsUrl: `${base}hospital+near+${lat},${lon}`
      },
      {
        id: "fallback-pharmacy",
        name: "Search nearby pharmacies",
        type: "pharmacy",
        lat,
        lon,
        distanceKm: 0,
        contact: "",
        address: "Live nearby lookup unavailable. Open map search to locate pharmacies.",
        openingHours: "",
        openStatus: "unknown",
        website: `${base}pharmacy+near+${lat},${lon}`,
        emergency: false,
        directionsUrl: `${base}pharmacy+near+${lat},${lon}`
      }
    ]
  };
}

function minutesFromTime(value) {
  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function dayAllowed(ruleDays, now) {
  if (!ruleDays) return true;
  const today = dayNames[now.getDay()];
  return ruleDays.split(",").some((part) => {
    if (part.includes("-")) {
      const [start, end] = part.split("-");
      const startIndex = dayNames.indexOf(start);
      const endIndex = dayNames.indexOf(end);
      const todayIndex = dayNames.indexOf(today);
      if (startIndex < 0 || endIndex < 0) return false;
      return startIndex <= endIndex
        ? todayIndex >= startIndex && todayIndex <= endIndex
        : todayIndex >= startIndex || todayIndex <= endIndex;
    }
    return part === today;
  });
}

function timeAllowed(range, now) {
  const [startRaw, endRaw] = range.split("-");
  const start = minutesFromTime(startRaw);
  const end = minutesFromTime(endRaw);
  if (start == null || end == null) return null;
  const current = now.getHours() * 60 + now.getMinutes();
  return start <= end ? current >= start && current <= end : current >= start || current <= end;
}

function getOpenStatus(openingHours, now = new Date()) {
  if (!openingHours) return "unknown";
  const normalized = openingHours.trim();
  if (normalized === "24/7") return "open";
  if (/[;]/.test(normalized)) return "unknown";

  const simple = normalized.match(/^(?:(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?(?:,(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)*\s+)?(\d{1,2}:\d{2}-\d{1,2}:\d{2})$/);
  if (!simple) return "unknown";

  const dayPart = normalized.replace(simple[3], "").trim();
  if (!dayAllowed(dayPart || null, now)) return "closed";
  const isOpen = timeAllowed(simple[3], now);
  return isOpen == null ? "unknown" : isOpen ? "open" : "closed";
}

export async function findNearbyCare({ lat, lon, radius = 3500 }) {
  const query = `[out:json][timeout:25];(node[amenity=pharmacy](around:${radius},${lat},${lon});node[amenity=hospital](around:${radius},${lat},${lon});way[amenity=pharmacy](around:${radius},${lat},${lon});way[amenity=hospital](around:${radius},${lat},${lon}););out tags center;`;
  const body = new URLSearchParams({ data: query }).toString();
  try {
    const { data } = await axios.post(config.overpassUrl, body, {
      headers: {
        Accept: "application/json,*/*",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "MedicalAgent/1.0"
      },
      timeout: 15000
    });
    return {
      mode: "live",
      places: (data.elements || []).map((item) => {
        const itemLat = item.lat || item.center?.lat;
        const itemLon = item.lon || item.center?.lon;
        const openingHours = item.tags?.opening_hours || "";
        const openStatus = getOpenStatus(openingHours);
        return {
          id: item.id,
          name: item.tags?.name || "Medical location",
          type: item.tags?.amenity || "healthcare",
          lat: itemLat,
          lon: itemLon,
          distanceKm: Number(haversine(lat, lon, itemLat, itemLon).toFixed(2)),
          contact: item.tags?.phone || item.tags?.["contact:phone"] || "",
          address: item.tags?.["addr:full"] || [item.tags?.["addr:street"], item.tags?.["addr:city"]].filter(Boolean).join(", "),
          openingHours,
          openStatus,
          website: item.tags?.website || item.tags?.["contact:website"] || "",
          emergency: item.tags?.emergency === "yes",
          directionsUrl: `https://www.openstreetmap.org/directions?from=${lat},${lon}&to=${itemLat},${itemLon}`,
          rating: null
        };
      }).filter((item) => item.lat && item.lon)
        .sort((a, b) => statusRank[a.openStatus] - statusRank[b.openStatus] || a.distanceKm - b.distanceKm)
        .slice(0, 80),
      message: ""
    };
  } catch (error) {
    console.error("Nearby care lookup failed", error.message);
    return fallbackCarePlaces(lat, lon, "Live nearby lookup is temporarily unavailable. Showing map search links instead.");
  }
}
