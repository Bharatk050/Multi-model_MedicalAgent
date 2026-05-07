import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, AlertTriangle, Bell, Brain, Camera, FileDown, Languages, LocateFixed, LogOut, MapPin, Mic, Moon, Pill, Plus, Search, Send, ShieldCheck, Sun, UserRound } from "lucide-react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import "leaflet/dist/leaflet.css";
import "./styles.css";
import { api } from "./lib/api";

const disclaimer = "Educational information only. This system is not a diagnosis, prescription, or replacement for licensed medical care. For emergency symptoms, call local emergency services immediately.";

function Auth({ onAuthed }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", consent: true });
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      localStorage.setItem("medical-token", data.token);
      onAuthed(data.user);
    } catch (err) {
      setError(err.response?.data?.error || "Authentication failed");
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white grid lg:grid-cols-[1.1fr_.9fr]">
      <section className="relative overflow-hidden p-8 md:p-14 flex flex-col justify-between">
        <img className="absolute inset-0 h-full w-full object-cover opacity-35" src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1800&q=80" alt="" />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm"><ShieldCheck size={16} /> Secure AI healthcare workspace</div>
          <h1 className="mt-8 text-4xl md:text-6xl font-semibold tracking-normal">MedicalAgent</h1>
          <p className="mt-5 text-lg text-slate-200">AI guidance, RAG citations, prescription reading, medicine value search, and nearby care in one responsive patient dashboard.</p>
        </div>
        <div className="relative mt-12 grid sm:grid-cols-3 gap-3 text-sm">
          {["Groq LLaMA diagnosis assistant", "Gemini prescription extraction", "Encrypted patient records"].map((item) => <div className="rounded-lg bg-white/10 p-4 backdrop-blur" key={item}>{item}</div>)}
        </div>
      </section>
      <section className="bg-white text-slate-950 p-6 md:p-12 flex items-center">
        <form onSubmit={submit} className="w-full max-w-md mx-auto space-y-4">
          <h2 className="text-2xl font-semibold">{mode === "login" ? "Sign in" : "Create account"}</h2>
          {mode === "register" && <input className="input" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
          <input className="input" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input" placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {mode === "register" && <label className="flex gap-2 text-sm"><input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} /> I consent to secure storage of my profile and consultation history.</label>}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="btn-primary w-full">{mode === "login" ? "Login" : "Register"}</button>
          <button type="button" className="text-sm text-clinical-700" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Need an account?" : "Already registered?"}</button>
        </form>
      </section>
    </main>
  );
}

function Panel({ title, icon, children, className = "" }) {
  return <section className={`panel ${className}`}><div className="flex items-center gap-2 mb-4 text-slate-800 dark:text-slate-100">{icon}<h2 className="font-semibold">{title}</h2></div>{children}</section>;
}

function MapRecenter({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

function Chat({ language, onSetReminder, onActivityChange }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  async function send(text = input) {
    if (!text.trim()) return;
    setLoading(true);
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    try {
      const { data } = await api.post("/assistant/consult", { input: text, language });
      setMessages((m) => [...m, { role: "assistant", data: data.response, id: data.consultationId }]);
      onActivityChange?.();
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", error: e.response?.data?.error || "Request failed" }]);
    } finally {
      setLoading(false);
    }
  }

  function voice() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;
    const rec = new Recognition();
    rec.lang = language === "hi" ? "hi-IN" : "en-US";
    rec.onresult = (e) => setInput(e.results[0][0].transcript);
    rec.start();
  }

  return (
    <Panel title="AI Diagnosis & Guidance" icon={<Brain size={19} />} className="lg:col-span-2">
      <div className="h-[520px] overflow-y-auto space-y-4 pr-1">
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-800"><AlertTriangle size={16} className="inline mr-2" />{disclaimer}</div>
        {messages.map((m, i) => m.role === "user" ? <div key={i} className="ml-auto max-w-[80%] rounded-lg bg-clinical-700 text-white p-3">{m.text}</div> : <MedicalAnswer key={i} message={m} onSetReminder={onSetReminder} />)}
        {loading && <div className="animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800 p-4">Generating medically structured response...</div>}
      </div>
      <div className="mt-4 flex gap-2">
        <button className="icon-btn" onClick={voice} title="Voice input"><Mic size={18} /></button>
        <input className="input flex-1" placeholder="Enter symptoms, disease, or medical condition" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
        <button className="btn-primary" onClick={() => send()}><Send size={17} /> Send</button>
      </div>
    </Panel>
  );
}

function MedicalAnswer({ message, onSetReminder }) {
  if (message.error) return <div className="rounded-lg bg-red-50 p-3 text-red-700">{message.error}</div>;
  const d = message.data;
  const sections = [
    ["Overview", d.overview],
    ["Possible causes", d.possibleCauses],
    ["Symptoms", d.symptoms],
    ["Risk factors", d.riskFactors],
    ["Preventive precautions", d.preventivePrecautions],
    ["Prescription-only medicines", d.prescribedMedicines?.map((x) => `${x.name}: ${x.notes}`)],
    ["Home remedies", d.homeRemedies],
    ["Emergency warning signs", d.emergencyWarningSigns],
    ["Recommended specialist", d.recommendedSpecialist],
    ["Recovery guidance", d.recoveryGuidance]
  ];

  return <div className="rounded-lg border border-slate-200 bg-white p-4 dark:bg-slate-900 dark:border-slate-700">
    {d.warning && <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">{d.warning}</div>}
    {sections.map(([label, value]) => value && <div key={label} className="mb-3"><h3 className="text-sm font-semibold text-clinical-700 dark:text-clinical-50">{label}</h3>{Array.isArray(value) ? <ul className="list-disc pl-5 text-sm">{value.map((v, i) => <li key={i}>{v}</li>)}</ul> : <p className="text-sm">{value}</p>}</div>)}
    {!!d.otcMedicines?.length && <div className="mb-3">
      <h3 className="text-sm font-semibold text-clinical-700 dark:text-clinical-50">OTC medicines</h3>
      <div className="mt-2 space-y-2">
        {d.otcMedicines.map((medicine, i) => <div key={`${medicine.name}-${i}`} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div><p className="font-medium">{medicine.name}</p><p className="text-slate-600 dark:text-slate-300">{medicine.notes}</p></div>
            <button className="btn-secondary shrink-0" onClick={() => onSetReminder({ medicine: medicine.name, dose: "", schedule: "", source: "ai_otc", sourceMedicineNotes: medicine.notes || "" })}><Bell size={15} /> Set reminder</button>
          </div>
        </div>)}
      </div>
    </div>}
    <p className="text-xs text-slate-500">{d.disclaimer}</p>
    {message.id && <a className="mt-3 inline-flex items-center gap-1 text-sm text-clinical-700" href={`${api.defaults.baseURL}/reports/consultation/${message.id}.pdf?token=${localStorage.getItem("medical-token")}`}><FileDown size={15} /> Download report</a>}
  </div>;
}

function Prescription({ onSetReminder, onActivityChange }) {
  const [result, setResult] = useState(null);
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);
    setValues({});
    const fd = new FormData();
    fd.append("prescription", file);
    try {
      const { data } = await api.post("/prescriptions/extract", fd);
      setResult(data);
      const comparisons = await Promise.all((data.medicines || []).filter((medicine) => medicine.name).map(async (medicine) => {
        const response = await api.post("/medicines/compare", { query: medicine.name, prescriptionId: data.prescriptionId, source: "prescription" });
        return [medicine.name, response.data];
      }));
      setValues(Object.fromEntries(comparisons));
      onActivityChange?.();
    } catch (err) {
      setError(err.response?.data?.error || "Prescription processing failed");
    } finally {
      setLoading(false);
    }
  }

  return <Panel title="Prescription Reader" icon={<Camera size={19} />}>
    <input className="input" type="file" accept="image/*,.pdf" onChange={upload} />
    {loading && <div className="mt-3 animate-pulse rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-800">Reading prescription and checking medicine value...</div>}
    {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    {result && <div className="mt-4 space-y-3">
      {result.warning && <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">{result.warning}</div>}
      {(result.medicines || []).map((medicine, i) => {
        const comparison = values[medicine.name];
        return <div key={`${medicine.name}-${i}`} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-semibold">{medicine.name}</p>
              <p className="text-slate-500">{[medicine.dosage, medicine.timing, medicine.duration].filter(Boolean).join(" - ") || "Dose and timing not clearly detected"}</p>
            </div>
            <button className="btn-secondary shrink-0" onClick={() => onSetReminder({ medicine: medicine.name, dose: medicine.dosage || "", schedule: medicine.timing || "", source: "prescription", sourceMedicineNotes: medicine.notes || "" })}><Bell size={15} /> Set reminder</button>
          </div>
          {comparison?.bestValue && <p className="mt-3 rounded-lg bg-clinical-50 p-2 text-clinical-700 dark:bg-slate-800 dark:text-clinical-50">Best value: {comparison.bestValue.brand} - {comparison.bestValue.price}</p>}
          {!!comparison?.alternatives?.length && <table className="mt-2 w-full text-xs"><thead><tr className="text-left"><th>Brand</th><th>Generic</th><th>Price</th></tr></thead><tbody>{comparison.alternatives.map((row, index) => <tr key={index} className="border-t dark:border-slate-700"><td>{row.brand}</td><td>{row.generic}</td><td>{row.price}</td></tr>)}</tbody></table>}
        </div>;
      })}
      {!!result.doctorInstructions?.length && <div className="rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-800"><p className="font-medium">Doctor instructions</p><ul className="mt-1 list-disc pl-5">{result.doctorInstructions.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
    </div>}
  </Panel>;
}

function Nearby() {
  const [pos, setPos] = useState([28.6139, 77.209]);
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const counts = places.reduce((acc, place) => ({ ...acc, [place.openStatus]: (acc[place.openStatus] || 0) + 1 }), { open: 0, unknown: 0, closed: 0 });
  const statusClass = {
    open: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
    unknown: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-200",
    closed: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
  };
  const statusLabel = { open: "Open now", unknown: "Hours unknown", closed: "Closed" };

  async function locate() {
    setLoading(true);
    setError("");
    setNotice("");
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const p = [coords.latitude, coords.longitude];
      setPos(p);
      try {
        const { data } = await api.post("/location/nearby", { lat: p[0], lon: p[1], radius: 3500 });
        setPlaces(Array.isArray(data) ? data : data.places || []);
        if (data && !Array.isArray(data) && data.message) setNotice(data.message);
      } catch (err) {
        setError(err.response?.data?.error || "Unable to load nearby hospitals and pharmacies.");
      } finally {
        setLoading(false);
      }
    }, () => {
      setLoading(false);
      setError("Location permission is needed to find nearby hospitals and pharmacies.");
    });
  }

  return <Panel title="Nearby Hospitals & Pharmacies" icon={<MapPin size={19} />} className="lg:col-span-2">
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <button className="btn-secondary" onClick={locate}><LocateFixed size={17} /> Use my location</button>
      <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">{counts.open} open</span>
      <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950 dark:text-amber-200">{counts.unknown} unknown</span>
      <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{counts.closed} closed</span>
    </div>
    {loading && <div className="mb-3 animate-pulse rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-800">Finding nearby open hospitals and pharmacies...</div>}
    {notice && <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">{notice}</div>}
    {error && <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</div>}
    <div className="h-80 overflow-hidden rounded-lg">
      <MapContainer center={pos} zoom={13} className="h-full w-full">
        <MapRecenter center={pos} />
        <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Marker position={pos}><Popup>Your location</Popup></Marker>
        {places.map((p) => <Marker key={p.id} position={[p.lat, p.lon]}>
          <Popup><b>{p.name}</b><br />{p.type} - {p.distanceKm} km<br />{statusLabel[p.openStatus] || "Hours unknown"}<br /><a href={p.directionsUrl} target="_blank">Directions</a></Popup>
        </Marker>)}
      </MapContainer>
    </div>
    <div className="mt-3 grid md:grid-cols-2 gap-2">
      {places.slice(0, 10).map((p) => <div key={p.id} className="rounded-lg border p-3 text-sm dark:border-slate-700">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-medium">{p.name}</p>
            <p className="capitalize text-slate-500">{p.type} - {p.distanceKm} km</p>
          </div>
          <span className={`shrink-0 rounded-lg px-2 py-1 text-xs ${statusClass[p.openStatus] || statusClass.unknown}`}>{statusLabel[p.openStatus] || "Hours unknown"}</span>
        </div>
        <div className="mt-2 space-y-1 text-xs text-slate-500">
          {p.openingHours && <p>Hours: {p.openingHours}</p>}
          {p.contact && <p>Contact: {p.contact}</p>}
          {p.address && <p>Address: {p.address}</p>}
          {p.emergency && <p className="font-medium text-red-600">Emergency services listed</p>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="btn-secondary py-2" href={p.directionsUrl} target="_blank">Directions</a>
          {p.website && <a className="btn-secondary py-2" href={p.website} target="_blank">Website</a>}
        </div>
      </div>)}
    </div>
  </Panel>;
}

function MedicineSearch({ onActivityChange }) {
  const [query, setQuery] = useState("");
  const [data, setData] = useState(null);
  async function search() {
    try {
      const res = await api.post("/medicines/compare", { query });
      setData(res.data);
      onActivityChange?.();
    } catch (err) {
      setData(null);
    }
  }
  return <Panel title="Medicine Price & Value" icon={<Pill size={19} />}><div className="flex gap-2"><input className="input" placeholder="Medicine name" value={query} onChange={(e) => setQuery(e.target.value)} /><button className="icon-btn" onClick={search}><Search size={18} /></button></div>{data && <table className="mt-4 w-full text-sm"><thead><tr className="text-left"><th>Brand</th><th>Generic</th><th>Price</th></tr></thead><tbody>{data.alternatives.map((r, i) => <tr key={i} className="border-t dark:border-slate-700"><td>{r.brand}</td><td>{r.generic}</td><td>{r.price}</td></tr>)}</tbody></table>}</Panel>;
}

function Dashboard({ user, onLogout }) {
  const [dark, setDark] = useState(false);
  const [language, setLanguage] = useState("en");
  const [analytics, setAnalytics] = useState({ timeline: [], totalConsultations: 0, medicineNamesSeen: [], frequentSymptomsOrConditions: [], emergencyWarningIndicators: [], insights: [] });
  const [reminders, setReminders] = useState([]);
  const [reminder, setReminder] = useState({ medicine: "", dose: "", schedule: "", source: "manual", sourceMedicineNotes: "" });
  const [reminderError, setReminderError] = useState("");

  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  async function refreshHealthAnalysis() {
    const { data } = await api.get("/health/analysis");
    setAnalytics(data);
  }

  useEffect(() => { refreshHealthAnalysis().catch(() => {}); api.get("/reminders").then((r) => setReminders(r.data)).catch(() => {}); }, []);

  function openReminderDraft(draft) {
    setReminder({ medicine: draft.medicine || "", dose: draft.dose || "", schedule: draft.schedule || "", source: draft.source || "manual", sourceMedicineNotes: draft.sourceMedicineNotes || "" });
    setReminderError("Review dose and schedule, then confirm the reminder.");
  }

  async function addReminder() {
    setReminderError("");
    if (!reminder.medicine.trim() || !reminder.dose.trim() || !reminder.schedule.trim()) {
      setReminderError("Medicine, dose, and schedule are required before saving.");
      return;
    }
    const { data } = await api.post("/reminders", reminder);
    setReminders([data, ...reminders]);
    setReminder({ medicine: "", dose: "", schedule: "", source: "manual", sourceMedicineNotes: "" });
    refreshHealthAnalysis().catch(() => {});
  }

  return <main className="min-h-screen bg-slate-100 text-slate-950 dark:bg-slate-950 dark:text-slate-100">
    <header className="sticky top-0 z-20 border-b bg-white/90 px-4 py-3 backdrop-blur dark:bg-slate-900/90 dark:border-slate-800">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3"><div className="flex items-center gap-2"><Activity className="text-clinical-700" /><b>MedicalAgent</b></div><div className="flex items-center gap-2"><select className="input py-2" value={language} onChange={(e) => setLanguage(e.target.value)}><option value="en">English</option><option value="hi">Hindi</option><option value="es">Spanish</option></select><Languages size={18} /><button className="icon-btn" onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><button className="icon-btn" onClick={onLogout}><LogOut size={18} /></button></div></div>
    </header>
    <div className="mx-auto max-w-7xl p-4 grid lg:grid-cols-3 gap-4">
      <div className="lg:col-span-3 grid md:grid-cols-4 gap-4">
        <Panel title="Patient" icon={<UserRound size={18} />}><p className="font-medium">{user?.name}</p><p className="text-sm text-slate-500">{user?.email}</p></Panel>
        <Panel title="Consultations" icon={<Activity size={18} />}><p className="text-3xl font-semibold">{analytics.totalConsultations}</p></Panel>
        <Panel title="Emergency Help" icon={<AlertTriangle size={18} />}><p className="text-sm">Chest pain, severe breathing trouble, fainting, stroke signs, blue lips, or rapidly worsening symptoms need emergency care.</p></Panel>
        <Panel title="Privacy" icon={<ShieldCheck size={18} />}><p className="text-sm">JWT auth, hashed passwords, encrypted profile data, consent-based storage.</p></Panel>
      </div>
      <Chat language={language} onSetReminder={openReminderDraft} onActivityChange={refreshHealthAnalysis} />
      <div className="space-y-4"><Prescription onSetReminder={openReminderDraft} onActivityChange={refreshHealthAnalysis} /><MedicineSearch onActivityChange={refreshHealthAnalysis} /><Panel title="Medicine Reminders" icon={<Bell size={19} />}>{reminder.source !== "manual" && <p className="mb-2 rounded-lg bg-clinical-50 p-2 text-sm text-clinical-700 dark:bg-slate-800 dark:text-clinical-50">Prefilled from {reminder.source === "ai_otc" ? "AI OTC suggestion" : "prescription"}. Confirm details before saving.</p>}{reminderError && <p className="mb-2 text-sm text-amber-700 dark:text-amber-300">{reminderError}</p>}<input className="input mb-2" placeholder="Medicine" value={reminder.medicine} onChange={(e) => setReminder({ ...reminder, medicine: e.target.value })} /><input className="input mb-2" placeholder="Dose" value={reminder.dose} onChange={(e) => setReminder({ ...reminder, dose: e.target.value })} /><input className="input mb-2" placeholder="Schedule" value={reminder.schedule} onChange={(e) => setReminder({ ...reminder, schedule: e.target.value })} /><button className="btn-secondary" onClick={addReminder}><Plus size={16} /> Confirm reminder</button><div className="mt-3 space-y-2">{reminders.slice(0, 4).map((r) => <div className="rounded-lg bg-slate-100 p-2 text-sm dark:bg-slate-800" key={r._id}>{r.medicine} - {r.dose} - {r.schedule}<span className="block text-xs text-slate-500">{r.source || "manual"}</span></div>)}</div></Panel></div>
      <Nearby />
      <Panel title="Health Analytics" icon={<Activity size={19} />} className="lg:col-span-3"><HealthAnalytics analytics={analytics} /></Panel>
    </div>
  </main>;
}

function Metric({ label, value }) {
  return <div className="rounded-lg bg-slate-100 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p></div>;
}

function RankedList({ title, rows }) {
  return <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"><p className="mb-2 text-sm font-semibold">{title}</p>{rows?.length ? <div className="space-y-2">{rows.slice(0, 6).map((row) => <div key={row.name} className="flex items-center justify-between gap-3 text-sm"><span>{row.name}</span><span className="rounded-lg bg-slate-100 px-2 py-1 text-xs dark:bg-slate-800">{row.count}</span></div>)}</div> : <p className="text-sm text-slate-500">No data yet.</p>}</div>;
}

function HealthAnalytics({ analytics }) {
  return <div className="space-y-4">
    <div className="grid gap-3 md:grid-cols-4">
      <Metric label="Consultations" value={analytics.totalConsultations || 0} />
      <Metric label="Prescriptions" value={analytics.prescriptionExtractionCount || 0} />
      <Metric label="Active reminders" value={analytics.activeReminderCount || 0} />
      <Metric label="Missed tracked" value={analytics.missedReminderCount || 0} />
    </div>
    <ResponsiveContainer width="100%" height={220}><LineChart data={analytics.timeline || analytics.consultationTrendByDay || []}><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Line type="monotone" dataKey="count" stroke="#19a891" strokeWidth={2} /></LineChart></ResponsiveContainer>
    <div className="grid gap-3 md:grid-cols-3">
      <RankedList title="Symptoms & conditions" rows={analytics.frequentSymptomsOrConditions || analytics.commonSymptoms} />
      <RankedList title="Medicines seen" rows={analytics.medicineNamesSeen} />
      <RankedList title="Emergency indicators" rows={analytics.emergencyWarningIndicators} />
    </div>
    {!!analytics.recentReminders?.length && <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"><p className="mb-2 text-sm font-semibold">Recent reminders</p><div className="grid gap-2 md:grid-cols-2">{analytics.recentReminders.map((item) => <div key={item.id} className="rounded-lg bg-slate-100 p-2 text-sm dark:bg-slate-800">{item.medicine} - {item.dose || "Dose not set"}<span className="block text-xs text-slate-500">{item.schedule} - {item.source}</span></div>)}</div></div>}
    {!!analytics.insights?.length && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100"><p className="font-semibold">Practical insights</p><ul className="mt-2 list-disc pl-5">{analytics.insights.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
    {analytics.reminderTrackingBasis && <p className="text-xs text-slate-500">{analytics.reminderTrackingBasis}</p>}
  </div>;
}

function App() {
  const [user, setUser] = useState(null);
  useEffect(() => { if (localStorage.getItem("medical-token")) api.get("/auth/me").then((r) => setUser(r.data)).catch(() => localStorage.removeItem("medical-token")); }, []);
  const logout = () => { localStorage.removeItem("medical-token"); setUser(null); };
  return user ? <Dashboard user={user} onLogout={logout} /> : <Auth onAuthed={setUser} />;
}

createRoot(document.getElementById("root")).render(<App />);
