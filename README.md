# Acquire-Hydrogeology

A web app for recording hydrogeology (water well) work: drilling, reaming, tubing and
completion instructions, lithology, airlift tests, caliper logs, WellCAD imports, and
printable input, completion and final reports.

It reads projects and drill holes from an existing Datamine acQuire SQL Server database
(`ACQMN01.dbo.DataExplorer_Collar`) and stores its own data in `dbo.HG_*` tables.

## Stack

| Part | Tech |
| --- | --- |
| `backend/` | .NET 10 Web API, Dapper, SQL Server |
| `frontend/` | React 19, TypeScript, Vite, Tailwind v4, zustand, Konva |

## Getting started

### 1. Database
Run the scripts in `backend/hydrogeology-aquire-backend/Database/` in numeric order
(`00_` to `07_`) against your acQuire database, then any `MIGRATION_*.sql` files you
need. See [the backend README](backend/hydrogeology-aquire-backend/README.md) for details.

### 2. Backend
Set your connection string without committing it, using user-secrets or an environment
variable:

```powershell
cd backend/hydrogeology-aquire-backend
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Data Source=YOUR_SQL_SERVER;Initial Catalog=ACQMN01;Integrated Security=True;TrustServerCertificate=True;"
dotnet run
```

Swagger UI opens at `/swagger` in Development.

### 3. Frontend

```powershell
cd frontend
copy .env.example .env
npm ci
npm run dev
```

The app runs at http://localhost:5173. `npm test` runs the unit tests.
