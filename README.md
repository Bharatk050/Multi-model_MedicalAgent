# MedicalAgent

Full-stack AI medical assistant platform with:

- Groq LLaMA conversational medical guidance
- RAG retrieval with trusted local medical source ingestion
- Gemini Vision prescription understanding
- JWT authentication and encrypted patient records
- Nearby pharmacy/hospital/clinic search using OpenStreetMap Overpass
- Medicine price and alternative comparison
- Chat history, saved consultations, reports, reminders, analytics, voice input, multilingual UI, dark mode

## Run Locally

```powershell
npm.cmd run install:all
Copy-Item server\.env.example server\.env
npm.cmd run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:8080`

## API Keys

Set these in `server/.env`:

- `GROQ_API_KEY` for diagnosis and guidance
- `GEMINI_API_KEY` for prescription image/PDF understanding
- `MONGODB_URI` for persistent patient storage
- `JWT_SECRET` and `ENCRYPTION_KEY` for security

If keys are missing, the app still runs with structured demo responses so the UI and backend can be tested.

## Safety

This project includes persistent medical disclaimers and emergency warnings. It is a healthcare information tool only and is not a replacement for licensed medical care.
