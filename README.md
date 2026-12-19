# SkillSync local development

Use Node.js 26. Run the following in separate PowerShell terminals from the project root.

```powershell
Set-Location backend
npm.cmd ci
npm.cmd start
```

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open the URL printed by Vite. The development proxy forwards /api to 127.0.0.1 port 3001. Use the same browser origin to see existing guest skills. Create an account and select the copy option while its skill list is empty to import them. The guest copy remains on the device.

Without MONGODB_URI, the backend starts a local development MongoDB process on loopback. First use downloads the server binary. On Windows the database persists in %LOCALAPPDATA%\SkillSync\mongodb. Run one backend instance at a time. The local database has no database authentication. Use only on a trusted development computer.

Optional backend/.env settings include MONGODB_URI (include the database name) and SESSION_SECRET (a long random secret). By default a fresh secret is generated on each restart, so sign in again after restarting. Never commit credentials. Deployment requires a separately configured database, persistent secret, HTTPS and same-origin API routing.

Run npm.cmd test in backend for temporary database integration tests. Run npm.cmd run lint and npm.cmd run build in frontend.

## Production deployment

Build from the repository root. The backend imports shared validation modules from frontend/src, so keep both directories together. Use Node.js 26 and run these commands before configuring production environment variables.

```powershell
npm.cmd run setup
npm.cmd test
npm.cmd run test:production
```

The production smoke test builds the frontend and runs a local instance with a temporary database. It checks the HTML, assets, database health, registration, login and session retrieval. It does not contact your production database.

### Hosting configuration

Use a Node web service with a persistent MongoDB database and an HTTPS reverse proxy. For a fresh deployment the build command is `npm run setup && npm run build` and the start command is `npm start`. Include development dependencies during the build. As an alternative, build the Dockerfile from the root with `docker build -t skillsync .`. The image serves both the compiled interface and API. Configure the host to route traffic to its PORT and check GET /healthz.

Set these values in the hosting service's environment settings. Use backend/.env.example as a reference for local configuration.

- Set NODE_ENV to production at runtime.
- Set MONGODB_URI to your connection URI including a database name.
- Set SESSION_SECRET to a persistent random secret. Generate one with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
- Set TRUST_PROXY to the IP address or CIDR of your trusted reverse proxy. Use loopback only when the proxy connects from localhost. Have the proxy replace client-supplied forwarded headers and set X-Forwarded-Proto to https. Production login uses secure cookies.
- PORT defaults to 3001. HOST defaults to 0.0.0.0 in production. Restrict direct access to the server to the reverse proxy.

After deployment, check /healthz and verify that signing in survives a page refresh over HTTPS. The development database and guest browser data stay on the local machine. The deployment does not migrate them.

### Render deployment

The render.yaml Blueprint uses the Dockerfile and requests the free web service plan. Import the main branch of your hosted repository as a Blueprint. Supply MONGODB_URI in Render when prompted, including the application database name. Use a dedicated database user with access to that database. Configure Atlas network access for the web service before testing. Render generates the session secret.

This configuration assumes a single trusted forwarding hop to Express. Keep the app behind the platform proxy. Automatic redeployment is disabled. After deployment, verify /healthz, register a test account, save a skill and sign in again to verify persistence.
