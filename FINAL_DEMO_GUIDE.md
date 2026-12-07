# SIRAssist Faculty Demonstration Guide

This guide is for the five-minute demonstration of the academic SIRAssist application. It applies to `feature/ai-nlp-multilingual`. The stable branch and `v1.0-stable` tag are not part of the demonstration workflow.

## 1. Start the application

Prerequisites: MySQL 8.0+, Node.js 18+, and the database `sirassist_db` loaded with the project schema and seed data.

Open three terminals from `C:\Users\avina_lxw1l2h\Desktop\SIRAssist`:

```powershell
# Terminal 1 - backend
cd backend
npm install
npm run dev

# Terminal 2 - frontend
cd frontend
npm install
npm run dev -- --host 0.0.0.0

# Terminal 3 - optional database health check
mysql --host=localhost --port=3306 --user=root --password sirassist_db
```

Open http://localhost:3000/. The backend API is http://localhost:5000/ and the health endpoint is http://localhost:5000/api/health.

The Phase 5 migration is already applied in the verified demonstration database. For a new database, apply it after taking a backup:

```powershell
mysql --host=localhost --port=3306 --user=root --password sirassist_db < database/migrations/phase5_ai_multilingual.sql
```

## 2. Demo credentials

All seed accounts use `password123`.

| Role | Username/email | Password |
|---|---|---|
| Citizen | `ramesh.k@example.com` or `ramesh_k` | `password123` |
| Volunteer | `arjun.v@example.com` or `vol_arjun` | `password123` |
| Administrator | `admin@sirassist.org` or `admin` | `password123` |

Use the built-in quick-login buttons on the Login page during the demonstration.

## 3. Five-minute demonstration flow

1. **0:00–0:30 — Landing page and language switching.** Select Kannada, Hindi, Telugu and Tamil from the visible selector. Show that navigation and dashboard text change immediately without a reload. Return to English.
2. **0:30–1:15 — Citizen dashboard.** Log in as the citizen. Show document totals, pending status, notification bell, and the assistant button.
3. **1:15–2:00 — Chatbot.** Ask “What documents do I need?” The current verified environment has no Gemini key, so the response is labeled `FAQ response` and comes from the multilingual local fallback. If Gemini is configured, the label becomes `AI response` only when the live provider returns successfully.
4. **2:00–2:45 — Documents and feedback.** Open My Documents, choose a reviewed document, show translated volunteer feedback, then select **View Original** to compare the preserved source text. The upload workflow accepts PDF, JPG, JPEG and PNG and retrieval is role-authorized.
5. **2:45–3:30 — Traditional Search.** Open Search Records, choose a dropdown query such as District-Wise Constituencies, select Karnataka and Bengaluru, and run the query. Explain that the backend uses allowlisted categories and parameterized SQL.
6. **3:30–4:30 — AI Smart Search.** Switch to Smart Search and try one query from the multilingual examples below. Show detected language, intent, extracted entities and database results. Emphasize that the parser never executes AI-generated SQL.
7. **4:30–5:00 — Role separation.** Log out, use the volunteer quick login to show assigned review work, then use the administrator quick login to show administrative records. Mention that citizens cannot access admin-only records and volunteers can access only assigned documents.

## 4. Smart Search examples

These queries exercise language detection, intent classification, Bengaluru district extraction, pending-status extraction and database execution:

- English: `Show pending verification requests in Bengaluru`
- Kannada: `ಬೆಂಗಳೂರಿನಲ್ಲಿ ಬಾಕಿ ಇರುವ ಪರಿಶೀಲನಾ ವಿನಂತಿಗಳನ್ನು ತೋರಿಸಿ`
- Hindi: `बेंगलुरु में लंबित सत्यापन अनुरोध दिखाएँ`
- Telugu: `బెంగళూరులో పెండింగ్ ధృవీకరణ అభ్యర్థనలను చూపండి`
- Tamil: `பெங்களூரில் நிலுவையில் உள்ள சரிபார்ப்பு கோரிக்கைகளைக் காட்டவும்`

Additional useful queries:

- `How many pending verification requests are in Bengaluru?`
- `Find volunteers for Bengaluru district`
- `Show documents awaiting review`

## 5. Chatbot and translation examples

Ask the assistant in the selected interface language:

- “What documents do I need for an address correction?”
- “How do I upload a document?”
- “What does Pending Review mean?”
- “How can I contact a volunteer?”

For feedback translation, use the existing volunteer message `Please upload a clearer copy.`. Kannada, Hindi, Telugu and Tamil use the verified local fallback translations in the current no-key environment. The original message remains stored and the **View Original** control reveals it.

## 6. AI and NLP architecture

The assistant uses a configurable Gemini REST integration in `backend/services/aiProvider.js`. The default model string is `gemini-3.8-flash`; it is controlled by `GEMINI_MODEL`, with `GEMINI_API_URL` and `AI_TIMEOUT_MS` also configurable. The integration calls Gemini `generateContent` and returns a clearly marked AI response only on a successful provider response.

The current NLP Smart Search is rule-based and database-assisted, not an LLM. It uses Unicode language detection, allowlisted keyword intent classification, database-backed entity matching, status aliases, role checks, and predefined parameterized SQL statements. The overall product is hybrid because the chatbot and optional translation can use Gemini, while Smart Search remains deterministic for safety and reproducibility.

## 7. Gemini configuration and verification

The verified `.env` currently has no `GEMINI_API_KEY` and no `AI_ENABLED=true`; live chatbot and translation checks therefore use FAQ/local fallback paths. No Gemini-generated response is claimed for this verification.

To configure Gemini locally:

1. Obtain a Gemini API key from the approved project owner or Google AI Studio. Do not paste it into Git, README files, screenshots or chat.
2. Edit the private file `backend/.env` and add:

   ```dotenv
   AI_ENABLED=true
   AI_PROVIDER=gemini
   GEMINI_API_KEY=replace_with_private_key
   GEMINI_MODEL=gemini-3.8-flash
   GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta
   AI_TIMEOUT_MS=15000
   ```

3. Restart `npm run dev` in the backend terminal.
4. Ask the chatbot a workflow question and confirm the response label says `AI response`, not `FAQ response`.
5. Request translation of a feedback sentence not present in the local fallback map and confirm the translation source is `ai`.
6. If the key is invalid, absent, timed out or refused, the application must remain usable and show the FAQ/original fallback path.

## 8. Technologies and algorithms

- React 18, Vite, Tailwind CSS, Axios and `react-i18next`.
- Node.js, Express, JWT authentication, bcrypt and Multer.
- MySQL 8 with normalized relational tables, foreign keys, indexes, triggers and transactions.
- Gemini REST integration with timeout and fallback handling.
- Deterministic NLP: Unicode script detection, keyword intent classification, alias/entity extraction, allowlisted filters and parameterized SQL.
- Translation cache, local multilingual fallback dictionary, sensitive-token redaction and View Original preservation.

## 9. Actual evaluation results

The evaluation contains 50 queries: 10 English, 10 Kannada, 10 Hindi, 10 Telugu and 10 Tamil. It ran against the live database using the local deterministic NLP parser; it did not use Gemini. Results from the latest run:

| Metric | Result |
|---|---:|
| Language accuracy | 100% |
| Intent accuracy | 100% |
| District entity accuracy | 100% |
| Status entity accuracy | 98% |
| Parameterized query execution success | 100% |
| Average parser time | 2.64 ms |

The one status mismatch is documented rather than hidden: the query `Show approved volunteers in Bengaluru` contains the word `approved`, which the parser extracts as a status while the dataset expected no status entity. Parser time measures classification/entity parsing only; it does not include database latency, Gemini generation time, network time, or total UI response time.

The dataset is a separate authored evaluation file, not a blind external benchmark. It is independent of the runtime result data but reflects the project requirements and should not be described as an independently collected production sample.

## 10. Viva questions and simple answers

**Why is Smart Search safe?** It maps text to allowlisted intents and filters, then uses predefined parameterized SQL. It never executes generated SQL.

**Is Smart Search an LLM?** No. It is deterministic rule-based NLP with database entity matching. Gemini is optional for the assistant and open-ended translation.

**What happens if Gemini is unavailable?** The chatbot uses multilingual FAQ fallback and translation uses local fallback or preserves the original message.

**How are roles enforced?** JWT middleware identifies the user, role middleware limits endpoints, and document controllers enforce citizen ownership or volunteer assignment.

**How is the original feedback preserved?** The original database message is never replaced; the UI displays a translated copy with a View Original control.

**What database changes were made?** Only the versioned Phase 5 migration: `preferred_language` on `User_Account` and `Translation_Cache`. Existing records and relationships remain intact.

**How was the JPG issue fixed?** The test fixture was not a valid JPEG signature. It was replaced with a real JPEG-signature fixture, and JPG/JPEG/PNG/PDF upload and authorized retrieval tests were added.

**What is the project limitation?** It is an academic demonstration with fictional/sample data and is not an official government or election portal.

## 11. Verification artifacts

- Evaluation summary: `tests/AI_NLP_EVALUATION_REPORT.md`
- Machine-readable metrics: `tests/ai_nlp_evaluation_results.json`
- Evaluation dataset: `tests/ai_nlp_evaluation_dataset.json`
- Rollback and backup instructions: `ROLLBACK.md`
