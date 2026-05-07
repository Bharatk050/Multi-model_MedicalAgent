# MedicalAgent Project Documentation

## 1. Project Overview

MedicalAgent is a full-stack AI-powered healthcare assistance platform. It is designed as an educational medical support system that combines conversational AI, retrieval-augmented generation, prescription understanding, secure patient records, medicine comparison, nearby healthcare location search, reminders, analytics, and PDF report generation.

The project is not a replacement for a doctor, hospital, pharmacist, or licensed clinician. Its goal is to help users organize health-related information, understand possible causes and warning signs, extract useful details from prescriptions, and receive structured educational guidance with safety disclaimers.

## 2. Main Objective

The main objective of MedicalAgent is to build a safer and more practical medical AI assistant than a normal chatbot by combining:

- AI-generated medical guidance
- Trusted local medical context through RAG
- Prescription image/PDF extraction
- Authenticated user accounts
- Encrypted profile and consultation storage
- Medicine reminder creation
- Nearby hospital/pharmacy search
- User activity analytics
- Downloadable consultation reports
- Medical disclaimers and emergency warning signs

## 3. How This Project Is Different From Normal AI

A normal AI chatbot usually accepts a message and returns a text answer. MedicalAgent is different because it works as a complete healthcare workflow platform.

Key differences:

- It uses structured medical output instead of plain free-form text.
- It includes emergency warning signs in medical responses.
- It adds medical disclaimers to reduce misuse.
- It uses RAG to add trusted local medical context before generating answers.
- It can read prescription images or PDFs using Gemini Vision.
- It saves consultations, prescriptions, reminders, and medicine searches per user.
- It uses JWT authentication and encrypted storage for sensitive profile data.
- It provides location-based nearby pharmacy/hospital lookup.
- It supports PDF report generation for consultations.
- It contains fallback demo responses when external AI services are unavailable.
- It tracks user activity and builds health analytics from stored app usage.

This makes MedicalAgent closer to a domain-specific healthcare assistant than a general-purpose chatbot.

## 4. Technology Stack

### Frontend

- React 19
- Vite
- Tailwind CSS
- Axios
- Lucide React icons
- React Leaflet and Leaflet maps
- Recharts charts
- Browser SpeechRecognition API

### Backend

- Node.js
- Express.js
- MongoDB with Mongoose
- JWT authentication
- bcryptjs password hashing
- Node crypto AES-256-GCM encryption
- Zod request validation
- Multer file upload handling
- jsPDF PDF generation
- Helmet security headers
- CORS
- Express rate limiting

### AI and External Services

- Groq OpenAI-compatible Chat Completions API
- Groq LLaMA model configured through `GROQ_MODEL`
- Google Gemini through `@google/generative-ai`
- Gemini model configured through `GEMINI_MODEL`
- LangChain text splitter for document chunking
- OpenStreetMap Overpass API for nearby healthcare places

## 5. Project Structure

```text
MedicalAgent/
  client/
    src/
      main.jsx
      styles.css
      lib/api.js
    vite.config.js
    package.json

  server/
    src/
      index.js
      config.js
      db.js
      security.js
      middleware/
      models/
      routes/
      services/
    data/
      trusted-medical-notes.md
    package.json

  README.md
  package.json
  PROJECT_DOCUMENTATION.md
```

## 6. System Architecture

MedicalAgent follows a client-server architecture.

The React frontend sends API requests to the Express backend. The backend handles authentication, validation, AI calls, database storage, file uploads, report generation, and external service integration.

High-level flow:

```text
User
  -> React frontend
  -> Axios API client
  -> Express backend
  -> Auth middleware and validation
  -> Service layer
  -> MongoDB / AI APIs / Overpass API
  -> Structured JSON response
  -> Frontend dashboard
```

## 7. Frontend Modules and Methods

### `client/src/main.jsx`

This is the main React application file. It contains most of the UI components.

Important frontend features:

- Login and registration screen
- Authenticated dashboard
- AI consultation chat
- Prescription upload
- Medicine comparison
- Nearby care map
- Reminders
- Analytics chart
- Health summary
- Dark mode
- Voice input
- Multilingual query support

Important frontend techniques:

- React state management using `useState`
- Lifecycle/API loading using `useEffect`
- Form submission with async API calls
- Local token storage using `localStorage`
- Conditional rendering based on login state
- Component-based UI composition
- Browser speech recognition for voice input
- Recharts line chart for analytics
- React Leaflet map rendering

### `client/src/lib/api.js`

Creates a shared Axios instance.

Main method:

- Adds JWT token from `localStorage` to the `Authorization` header.

This allows all protected backend requests to automatically include the logged-in user's token.

### `client/vite.config.js`

Configures the Vite development server.

Important setting:

- Proxies `/api` frontend calls to the backend server at `http://localhost:8080`.

## 8. Backend Entry Point

### `server/src/index.js`

This is the main Express server file.

Main responsibilities:

- Creates the Express app
- Enables Helmet
- Configures CORS
- Enables JSON parsing
- Adds rate limiting
- Registers all route modules
- Connects to MongoDB
- Builds the RAG index
- Starts the API server

Registered API groups:

- `/api/auth`
- `/api/assistant`
- `/api/prescriptions`
- `/api/location`
- `/api/medicines`
- `/api/rag`
- `/api/reminders`
- `/api/reports`
- `/api/health`
- `/api/health-analysis`

## 9. Configuration

### `server/src/config.js`

Loads environment variables from `server/.env`.

Important configuration values:

- `PORT`
- `CLIENT_ORIGIN`
- `MONGODB_URI`
- `JWT_SECRET`
- `ENCRYPTION_KEY`
- `GROQ_API_KEY`
- `GROQ_MODEL`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `RAG_DATA_DIR`
- `OVERPASS_URL`
- `MONGODB_DNS_SERVERS`

The project supports demo fallback behavior when some AI keys are not configured.

## 10. Database Layer

### `server/src/db.js`

Handles MongoDB connection using Mongoose.

Techniques used:

- MongoDB Atlas/local MongoDB connection
- Connection status tracking
- Custom DNS server configuration for MongoDB SRV lookup
- Server selection timeout handling

### Mongoose Models

The backend uses Mongoose schemas for persistent storage.

Main models:

- `User`
- `Consultation`
- `Prescription`
- `Reminder`
- `MedicineSearch`
- `ActivityLog`

These models store user accounts, AI consultation history, prescription extraction results, medicine reminders, medicine comparison records, and activity events.

## 11. Authentication and Security

### `server/src/routes/authRoutes.js`

Authentication endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PUT /api/auth/profile`

Techniques used:

- Password hashing with `bcryptjs`
- JWT token generation
- JWT token verification
- Request body validation with Zod
- User profile encryption
- Duplicate email checking
- Invalid token handling

### `server/src/middleware/auth.js`

Protects private API routes.

Method:

- Reads the `Authorization: Bearer <token>` header
- Verifies JWT token
- Adds decoded user data to `req.user`

### `server/src/security.js`

Security methods:

- `encryptJson(value)`
- `decryptJson(payload, fallback)`
- `signToken(user)`
- `verifyToken(token)`

Encryption technique:

- AES-256-GCM encryption using Node.js `crypto`
- Random IV generation
- Auth tag storage
- SHA-256 derived encryption key

This is used for encrypted medical profile/context storage.

## 12. AI Medical Consultation Module

### `server/src/routes/assistantRoutes.js`

Main endpoints:

- `POST /api/assistant/consult`
- `GET /api/assistant/history`
- `GET /api/assistant/analytics`

Flow for consultation:

```text
User symptom/query
  -> validate input
  -> retrieve trusted RAG context
  -> send input + context to Groq
  -> receive structured JSON medical response
  -> save consultation
  -> log activity
  -> return response to frontend
```

### `server/src/services/groqService.js`

This service generates structured medical guidance.

Model provider:

- Groq OpenAI-compatible API
- LLaMA model configured through `GROQ_MODEL`

Techniques used:

- System prompt engineering
- Low temperature generation
- JSON-only response format
- Structured response schema
- Trusted context injection
- Medical safety instructions
- Error mapping for API failures
- Demo fallback response
- Response normalization

The output includes:

- Overview
- Possible causes
- Symptoms
- Risk factors
- Preventive precautions
- OTC medicines
- Prescribed medicines
- Home remedies
- Emergency warning signs
- Recommended specialist
- Recovery guidance
- Citations
- Disclaimer

## 13. RAG Module

RAG means Retrieval-Augmented Generation. It improves AI responses by retrieving relevant trusted context before asking the AI model to answer.

### `server/src/services/ragService.js`

Important methods:

- `buildRagIndex(dataDir)`
- `retrieveMedicalContext(query, limit)`
- `ingestTrustedText({ title, sourceUrl, text })`

Techniques used:

- Reads trusted `.md` and `.txt` files from `server/data`
- Splits documents into chunks using LangChain `RecursiveCharacterTextSplitter`
- Uses chunk size of 900 characters
- Uses chunk overlap of 150 characters
- Tokenizes query and document chunks
- Scores chunks using keyword overlap
- Returns top relevant excerpts as context

Current RAG approach:

- Local file based
- Lightweight keyword scoring
- No vector database
- Suitable for a prototype and report demonstration

### `server/src/routes/ragRoutes.js`

RAG endpoints:

- `POST /api/rag/ingest`
- `POST /api/rag/search`
- `POST /api/rag/rebuild`

These allow trusted text ingestion, searching, and rebuilding the RAG index.

## 14. Prescription Understanding Module

### `server/src/routes/prescriptionRoutes.js`

Main endpoint:

- `POST /api/prescriptions/extract`

Techniques used:

- File upload with Multer
- File size limit of 10 MB
- Authenticated upload
- Prescription extraction result storage
- Activity logging

### `server/src/services/geminiService.js`

This service extracts prescription details from image or PDF files.

Provider:

- Google Gemini via `@google/generative-ai`

Supported file types:

- JPEG
- PNG
- WebP
- HEIC
- HEIF
- PDF

Techniques used:

- Multimodal AI input
- Base64 file encoding
- Inline file data sent to Gemini
- Prompt engineering for prescription extraction
- JSON parsing from model output
- Output normalization
- Safety warning capture
- Uncertainty capture
- Demo fallback extraction

Expected extracted fields:

- Medicines
- Dosage
- Timing
- Duration
- Doctor instructions
- Raw text
- Uncertainties
- Safety warnings

## 15. Medicine Comparison Module

### `server/src/routes/medicineRoutes.js`

Main endpoint:

- `POST /api/medicines/compare`

### `server/src/services/medicineService.js`

This module currently uses demo medicine comparison data.

It returns:

- Best value option
- Alternative options
- Demo estimated prices
- Safety note

Important report point:

The current implementation is designed so that licensed pharmacy APIs can be integrated later. The project does not claim real-time medicine price accuracy unless connected to verified medicine/pharmacy data sources.

## 16. Nearby Healthcare Location Module

### `server/src/routes/locationRoutes.js`

Main endpoint:

- `POST /api/location/nearby`

### `server/src/services/locationService.js`

This service finds nearby hospitals and pharmacies.

Techniques used:

- OpenStreetMap Overpass API
- Latitude/longitude based search
- Radius filtering
- Haversine distance calculation
- Opening hours parsing
- Open/closed/unknown status ranking
- Directions URL generation
- Fallback Google Maps search links if Overpass fails

Frontend map:

- React Leaflet displays nearby healthcare places on a map.

## 17. Reminder Module

### `server/src/routes/reminderRoutes.js`

Endpoints:

- `GET /api/reminders`
- `POST /api/reminders`
- `PATCH /api/reminders/:id`

Techniques used:

- Medicine reminder storage
- Reminder source tracking
- Manual, AI OTC, or prescription-based reminder source
- Active/inactive status updates
- Activity logging

## 18. Health Analytics Module

### `server/src/routes/healthRoutes.js`

Endpoints:

- `GET /api/health/summary`
- `GET /api/health/analysis`
- `POST /api/health/triage`

Techniques used:

- Consultation history analysis
- Prescription history analysis
- Medicine search analysis
- Reminder analysis
- Symptom keyword extraction
- Frequency ranking
- Timeline generation by date
- Common medicine tracking
- Emergency warning indicator summary

This module turns stored user activity into a simple health dashboard.

## 19. PDF Report Module

### `server/src/routes/reportRoutes.js`

Main endpoint:

- `GET /api/reports/consultation/:id.pdf`

Technique used:

- `jsPDF` generates a downloadable consultation PDF.

PDF includes:

- User input
- AI overview
- Emergency warning signs
- Medical disclaimer

## 20. Activity Logging

### `server/src/services/activityService.js`

Important method:

- `logActivity(userId, type, metadata, entityId)`

Logged activity examples:

- Consultation created
- Prescription extracted
- Reminder created
- Medicine compared

Activity logs support future audit trails, analytics, and user history features.

## 21. In-Memory Demo Storage

### `server/src/services/memoryStore.js`

This module provides fallback in-memory storage when MongoDB is not configured.

It stores:

- Users
- Consultations
- Reminders
- Prescriptions
- Medicine searches
- Activity logs

Important limitation:

In-memory data is lost when the server restarts. MongoDB is required for persistent storage.

## 22. Request Validation

### `server/src/middleware/validate.js`

Uses Zod schemas to validate incoming API request bodies.

Benefits:

- Prevents invalid data from reaching business logic
- Improves API reliability
- Gives consistent error responses
- Reduces backend crashes from malformed input

## 23. API Summary

| Module | Endpoint | Purpose |
|---|---|---|
| Auth | `POST /api/auth/register` | Create account |
| Auth | `POST /api/auth/login` | Login and receive JWT |
| Auth | `GET /api/auth/me` | Get current user profile |
| Auth | `PUT /api/auth/profile` | Update encrypted profile |
| Assistant | `POST /api/assistant/consult` | AI medical consultation |
| Assistant | `GET /api/assistant/history` | Consultation history |
| Assistant | `GET /api/assistant/analytics` | Consultation analytics |
| Prescription | `POST /api/prescriptions/extract` | Extract prescription data |
| Medicine | `POST /api/medicines/compare` | Compare medicine alternatives |
| Location | `POST /api/location/nearby` | Find nearby hospitals/pharmacies |
| RAG | `POST /api/rag/ingest` | Add trusted text |
| RAG | `POST /api/rag/search` | Search trusted context |
| RAG | `POST /api/rag/rebuild` | Rebuild RAG index |
| Reminder | `GET /api/reminders` | List reminders |
| Reminder | `POST /api/reminders` | Create reminder |
| Reminder | `PATCH /api/reminders/:id` | Update reminder |
| Health | `GET /api/health/summary` | User health summary |
| Health | `POST /api/health/triage` | Triage-style guidance |
| Reports | `GET /api/reports/consultation/:id.pdf` | Download PDF report |

## 24. Important Methods and Techniques Used

### AI Techniques

- Prompt engineering
- JSON response formatting
- RAG context injection
- Multimodal AI for prescription extraction
- Low-temperature medical response generation
- Output normalization
- Fallback response generation
- Error mapping for AI provider failures

### Backend Techniques

- REST API architecture
- Express route modularization
- Middleware-based authentication
- Zod validation
- Mongoose schema modeling
- MongoDB persistence
- In-memory fallback mode
- File upload processing
- PDF generation
- Rate limiting
- CORS protection
- Security headers with Helmet

### Security Techniques

- bcrypt password hashing
- JWT authentication
- AES-256-GCM encryption
- Protected routes
- User-scoped database queries
- Token expiry
- File size limits
- Environment-variable based secrets

### Frontend Techniques

- React components
- State management with hooks
- API abstraction using Axios
- Token persistence in browser storage
- Conditional rendering
- Voice input
- Interactive maps
- Data visualization
- Dark mode UI
- Responsive design with Tailwind CSS

## 25. Medical Safety Design

MedicalAgent includes multiple safety-focused design choices:

- Every medical response includes a disclaimer.
- The AI is instructed not to claim certainty.
- Emergency warning signs are always included.
- Prescription extraction includes uncertainties.
- Medicine comparison includes verification warnings.
- The app recommends licensed clinical review.
- The project avoids presenting itself as a diagnosis or prescription system.

## 26. Current Limitations

- The medicine comparison module uses demo sample data.
- The RAG system uses keyword overlap, not vector embeddings.
- Prescription extraction quality depends on image/PDF clarity.
- The app is educational and not clinically certified.
- Reminder tracking stores active/inactive state, not dose-level adherence.
- External AI APIs require valid API keys and quota.
- In-memory mode is not persistent.

## 27. Future Improvements

Possible improvements for future development:

- Add vector database based semantic RAG.
- Use verified medical datasets and citations.
- Integrate licensed pharmacy price APIs.
- Add dose-level medication adherence tracking.
- Add role-based access for doctors and patients.
- Add appointment booking.
- Add clinical triage scoring with stricter safety rules.
- Add multilingual medical source retrieval.
- Add audit logs for all profile changes.
- Add stronger file cleanup after prescription upload.
- Add automated tests for routes and services.
- Add deployment configuration for production.

## 28. How to Run the Project

Install dependencies:

```powershell
npm.cmd run install:all
```

Create environment file:

```powershell
Copy-Item server\.env.example server\.env
```

Start both frontend and backend:

```powershell
npm.cmd run dev
```

Default URLs:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8080`

## 29. Required Environment Variables

The backend uses `server/.env`.

Important variables:

```env
PORT=8080
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=
JWT_SECRET=
ENCRYPTION_KEY=
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
RAG_DATA_DIR=./data
OVERPASS_URL=https://overpass-api.de/api/interpreter
```

Do not include real API keys or secrets in a public report.

## 30. Report-Ready Summary

MedicalAgent is a full-stack AI healthcare assistant that extends a normal AI chatbot into a practical patient-support platform. It combines Groq-powered medical guidance, local RAG-based trusted context retrieval, Gemini-powered prescription extraction, JWT-secured user accounts, encrypted patient data, reminder management, medicine comparison, nearby healthcare location search, analytics, and PDF reporting.

Unlike normal AI, the system does not only generate text. It manages a complete medical assistance workflow, stores user-specific history, uses trusted context, extracts information from prescription documents, presents structured safety-aware responses, and includes persistent disclaimers and emergency warnings. This makes the project more suitable for healthcare education and report demonstration than a simple chatbot.

## 31. Suggested Report Sections

You can use this document to build a project report with these sections:

- Introduction
- Problem statement
- Objectives
- Existing system limitations
- Proposed system
- System architecture
- Technology stack
- Modules description
- AI techniques used
- RAG methodology
- Security implementation
- Database design
- API design
- User interface description
- Testing and validation
- Limitations
- Future scope
- Conclusion

