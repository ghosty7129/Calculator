# Calculator with Memory

A full-stack calculator application with persistent calculation history.

**Stack:** React + Tailwind CSS · Node.js/Express · PostgreSQL · Docker Compose

---

## Project Structure

```
Calculator/
├── frontend/          # React + Vite + Tailwind CSS (served via Nginx)
│   ├── src/
│   │   └── components/Calculator.jsx
│   ├── nginx.conf
│   └── Dockerfile
├── backend/           # Node.js + Express REST API
│   ├── src/
│   │   ├── server.js
│   │   └── db.js
│   └── Dockerfile
└── compose.yml        # Orchestrates all three services
```

---

## Services

| Service    | Technology              | Port |
|------------|-------------------------|------|
| `frontend` | React + Nginx           | 3000 |
| `backend`  | Node.js + Express       | 5000 |
| `db`       | PostgreSQL 16           | 5432 |

### How each component works

- **Frontend** — A React SPA built with Vite and styled with Tailwind CSS. It renders the calculator UI, handles arithmetic locally, sends completed calculations to the backend, and fetches history from the backend.
- **Backend** — An Express REST API that writes and reads calculation records (`expression`, `result`, `created_at`) in PostgreSQL. It retries the DB connection on startup to handle initialization order.
- **Database** — PostgreSQL stores the `calculations` table. Data persists between restarts via a named Docker volume (`pgdata`).

### Service communication

```
Browser → Nginx (frontend:80)
             │
             ├── /api/* → proxy → backend:5000
             │                        │
             └── static files         └── PostgreSQL (db:5432)
```

Nginx proxies all `/api/` requests to the backend container by hostname (`backend`). The backend connects to the database using the hostname `db` — both resolved by Docker's internal DNS.

---

## Running with Docker Compose

### Prerequisites
- Docker + Docker Compose (v2)

### Start everything

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Stop

```bash
docker compose down
```

### Stop and remove database volume

```bash
docker compose down -v
```

---

## API Endpoints

| Method | Path                  | Description                      |
|--------|-----------------------|----------------------------------|
| GET    | `/api/history`        | Fetch last 50 calculations       |
| POST   | `/api/calculate`      | Save a calculation               |
| DELETE | `/api/history`        | Clear all history                |
| DELETE | `/api/history/:id`    | Delete a single entry            |
| GET    | `/health`             | Backend health check             |

---

## Docker Hub Images

- `nikoo1779/calculator-frontend` — [hub.docker.com/r/nikoo1779/calculator-frontend](https://hub.docker.com/r/nikoo1779/calculator-frontend)
- `nikoo1779/calculator-backend` — [hub.docker.com/r/nikoo1779/calculator-backend](https://hub.docker.com/r/nikoo1779/calculator-backend)
