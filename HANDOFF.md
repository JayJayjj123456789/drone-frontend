# Drone Delivery Backend — HANDOFF

> Written: 2026-08-09 · Project root: `E:\dronekhrongngan` (git repo)
> Rules: only facts verified in code or stated by the user. Nothing invented.

---

## 1. THE GOAL (user-stated)

**Test that a delivery mission route sent from the website frontend → backend → Mission Planner (→ real drone) appears as a route in Mission Planner — WITHOUT any real flying.**

- We have a real drone: **MATEK flight controller connected via USB-C to PC** (user-stated).
- The drone is currently connected to **Mission Planner (MP)** over a COM port (user-stated).
- MP can expose the drone link over UDP via its **"MAVLink → UDP" window with fields: Type / Direction / Host / Port / Baud / GO** (user-stated).
- MP **already shows UDP host/port 14550** (user-stated) — keep 14550.
- The drone stays **disarmed** the whole test — no motors, no takeoff.

---

## 2. VERIFIED BACKEND FACTS (read from code today)

Backend: `E:\dronekhrongngan\backend` — Flask + Flask-SocketIO, runs with venv python `backend\venv\bin\python.exe` (Python 3.12, has pymavlink).

### config.py (defaults, all overridable by env vars)
| Setting | Default |
|---|---|
| `MAVLINK_CONNECTION` | `com4` (real-drone COM port) |
| `MAVLINK_BAUD` | `57600` |
| `SITL_MODE` | `false` (`true` switches to SITL) |
| `SITL_CONNECTION` | `udpout:172.29.36.155:14560` (SITL/WSL only) |
| `SERVER_HOST` / `SERVER_PORT` | `0.0.0.0` / `5000` |
| DB | sqlite `backend\database\jtc.db` |
| `DEFAULT_TAKEOFF_ALT` | 15 m |
| HOME | lat `15.2132`, lon `102.4936` |

### API endpoints (app.py + api/drone_api.py)
Public: `GET /api/health`, `GET /api/drone/status`, `GET /api/drone/telemetry`
Drone commands (all `POST`): `/api/drone/connect`, `/disconnect`, `/arm`, `/disarm`, `/takeoff` (body `{altitude}`), `/goto` (`{lat, lon, alt?}`), `/rtl`, `/land`, `/mode` (`{mode}`), `/mission` (`{waypoints: [...]}`), `/fly-to-order` (`{lat, lon}` or `{order_id}`), `/set-home`.
Also: `/api/orders`, `/api/menu/items`, `/api/admin/check`, `/api/admin/dashboard`.

### How the mission code behaves (drone/mission.py)
- `upload_mission(waypoints)` — clears existing mission, sends MISSION_COUNT + one MISSION_ITEM per waypoint (default MAV_CMD_NAV_WAYPOINT=16, frame GLOBAL_RELATIVE_ALT=3).
- `start_mission()` — sends MAV_CMD_MISSION_START then MAV_CMD_DO_SET_MODE to **AUTO** (mode 3). **It does NOT arm.**
- `build_delivery_mission(...)` — 4 waypoints: home (alt 0) → NAV_TAKEOFF (alt 15) → user point → NAV_RETURN_TO_LAUNCH.

### CRITICAL: which code arms the drone (verified)
| Code | Arms? |
|---|---|
| `POST /api/drone/mission` (drone_api.py:134) | **No** — only upload + mode AUTO |
| `POST /api/drone/arm` | Yes (obviously) |
| `POST /api/drone/fly-to-order` (drone_api.py:188) | **Yes** — calls `cmd.arm()` |
| `POST /api/drone/takeoff` | Yes — sets GUIDED + NAV_TAKEOFF |
| Frontend `droneFlyToOrder()` (Scripts.html:908-917) | **Yes** — calls `/drone/arm` then `/drone/takeoff` then `/fly-to-order` |

So the ONLY safe test endpoints: `/api/drone/mission`, `/mode`, `/telemetry`, `/goto`, `/set-home`, `/status`.

### Frontend (Scripts.html — verified)
- Drone control functions exist: `droneArm()`, `droneDisarm()`, `droneTakeoff()`, `droneRTL()`, `droneLand()`, `droneMode()`, `droneGetTelemetry()`, `droneFlyToOrder()` — all via a fetch wrapper `api.post("/drone/...")`.
- Track page has Leaflet map + drone marker (`updateDroneMarker` in track section).

---

## 3. THE PIPELINE (goal state, user-stated)

```
[Frontend website]  (Scripts.html)
        ↓ HTTP
[Backend] Flask + pymavlink (Windows, E:\dronekhrongngan\backend)
        ↓ MAVLink over UDP  ← THE BRIDGE
[Mission Planner]  (owns the real USB connection to the drone)
        ↓ MAVLink over USB (COM port)
[MATEK flight controller]  (real drone, DISARMED)
```

MP exposes the drone link over UDP; backend talks to MP over UDP and never touches the COM port.

---

## 4. TEST STEPS (to do)

1. **MP side (user operates MP):** In the "MAVLink → UDP" window set Type=UDP, Host=`127.0.0.1`, Port=`14550` (already shown), press GO.
2. **Backend env (PowerShell, from `E:\dronekhrongngan\backend`):**
   ```powershell
   $env:MAVLINK_CONNECTION = "udpin:127.0.0.1:14550"
   $env:SITL_MODE = "false"
   & "E:\dronekhrongngan\backend\venv\bin\python.exe" app.py
   ```
   (If MP's UDP port is 14560 instead, use `udpin:127.0.0.1:14560`.)
3. **Verify bridge:**
   ```powershell
   curl http://localhost:5000/api/health          # expect drone_connected: true
   curl http://localhost:5000/api/drone/telemetry # expect real lat/lon/fix/mode, not nulls
   ```
4. **Send route (safe — no arming):**
   ```powershell
   curl -X POST http://localhost:5000/api/drone/mission -H "Content-Type: application/json" -d '{"waypoints":[{"lat":15.2132,"lon":102.4936},{"lat":15.2140,"lon":102.4950},{"lat":15.2155,"lon":102.4970}]}'
   ```
   Expect `{"success": true, ...}` and the route line visible in MP's Flight Plan map.
5. **Never call:** `/arm`, `/takeoff`, `/fly-to-order` (they arm/takeoff — verified in code).

---

## 5. OPEN ITEMS (unverified — ask the user)

- Exact MP window fields currently set (Type/Direction/Port) — user fills in.
- Which COM port MP uses with the MATEK (irrelevant to backend as long as UDP bridge is on).
- Whether `apps/index.html` (untracked, duplicate of root frontend) is the live frontend or a leftover.
- The errno 10013 issue: user reported binding `0.0.0.0:14550` failed before. Diagnostic if it recurs: `netsh int ipv4 show excludedportrange protocol=udp`.

---

## 6. GIT STATE (verified today)

- Commits exist (latest: `fd884d5 update submodule`, `842756a reset openrouter api key to blank`).
- **Uncommitted / untracked:** `backend/`, `apps/`, `HANDOFF.md`, `mav.tlog`, `mav.tlog.raw` (real MAVLink logs from an earlier connection), `frontend.err`, `frontend.log`, `word/`.
- Modified: `Scripts.html`, `code.js`, `index.html`, node_modules vite deps.
- Do not commit unless the user asks.

---

## 7. BACKSTORY (only what's in the repo)

- Earlier session: SITL path was configured (SITL_MODE env, `udpout:172.29.36.155:14560`, WSL IP) — still present in config.py but NOT used for this test.
- Real MAVLink logs (`mav.tlog*`) at repo root show a real MAVLink session happened at some point.
- User says: from now on use the REAL drone through Mission Planner; no SITL.
