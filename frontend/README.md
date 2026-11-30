# PrepFlow

PrepFlow is a React, Vite, Tailwind, and Spring Boot student preparation platform. The frontend uses the Spring API for authentication and for the modules that have backend endpoints; some other modules remain prototypes and may not persist data.

## Run locally

Start PostgreSQL, then provide backend configuration in the shell that will run Spring Boot:

| Variable | Purpose |
| --- | --- |
| `DB_URL` | PostgreSQL JDBC URL, for example `jdbc:postgresql://localhost:5432/prepflow` |
| `DB_USERNAME` | Local PostgreSQL username |
| `DB_PASSWORD` | Local PostgreSQL password |
| `JWT_SECRET` | Private signing secret of at least 32 characters |

These variables are required. Keep their values in local environment variables or a local, Git-ignored `.env` file, then export/source them into the process that starts Spring Boot; Spring Boot does not load dotenv files automatically. Do not put database credentials or the JWT secret in frontend variables.

From PowerShell, set the variables in the backend launch shell (use your own local values), then start the server:

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/prepflow"
$env:DB_USERNAME = "<your-local-database-user>"
$env:DB_PASSWORD = "<your-local-database-password>"
$env:JWT_SECRET = "<private-random-secret-at-least-32-characters>"
cd backend
.\mvnw.cmd spring-boot:run
```

The backend listens on port `8081` by default. From `frontend`, run:

```bash
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:8081`. Set `VITE_API_BASE_URL` only when the API is hosted at another origin.

## Authentication

Registration and login use `POST /api/auth/register` and `POST /api/auth/login`. Registration stores the user through the JPA repository and hashes the password with BCrypt. Successful authentication returns a JWT and a user profile; the frontend stores these locally and attaches the JWT as a bearer token. Spring Security validates it on protected API requests. The frontend route guard improves navigation but is not a substitute for backend authorization.

The backend returns specific validation and authentication messages for the login and registration forms. Password recovery and social sign-in are not wired to backend endpoints.

## Project structure

```text
src/
  components/   Shared UI, navigation, and module-specific components
  pages/        Public, authentication, and protected routes
  layouts/      Public, authentication, and app shells
  context/      Authentication, toast, and command-palette state
  hooks/        Fetching and UI hooks
  services/     Axios client and API service modules
  data/         Static question banks and prototype content
```
