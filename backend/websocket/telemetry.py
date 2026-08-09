import time
import threading
from flask_socketio import emit
from drone.connector import DroneConnector
from drone.telemetry import TelemetryReader

TELEMETRY_INTERVAL = 0.5
_telemetry_running = False
_telemetry_thread = None


def register_telemetry_handlers(socketio):

    @socketio.on("connect")
    def on_connect():
        print(f"[WS] Client connected")
        emit("status", {"message": "Connected to JTC Drone Backend"})

    @socketio.on("disconnect")
    def on_disconnect():
        print(f"[WS] Client disconnected")
        global _telemetry_running
        _telemetry_running = False

    @socketio.on("start_telemetry")
    def on_start_telemetry():
        _start_telemetry_stream(socketio)

    @socketio.on("stop_telemetry")
    def on_stop_telemetry():
        global _telemetry_running
        _telemetry_running = False

    @socketio.on("command")
    def on_command(data):
        from drone.commander import DroneCommander
        cmd = DroneCommander()
        action = data.get("action", "")
        payload = data.get("payload", {})

        if action == "arm":
            ok = cmd.arm()
        elif action == "disarm":
            cmd.disarm()
            ok = True
        elif action == "takeoff":
            cmd.takeoff(payload.get("altitude", 15))
            ok = True
        elif action == "goto":
            cmd.goto_position(payload["lat"], payload["lon"],
                              payload.get("alt", 15))
            ok = True
        elif action == "rtl":
            cmd.return_to_launch()
            ok = True
        elif action == "land":
            cmd.land()
            ok = True
        elif action == "mode":
            ok, _ = cmd.set_mode(payload.get("mode", "GUIDED"))
        else:
            ok = False

        emit("command_result", {"action": action, "success": ok})


def _start_telemetry_stream(socketio):
    global _telemetry_running, _telemetry_thread
    if _telemetry_running:
        return

    _telemetry_running = True
    _telemetry_thread = threading.Thread(
        target=_telemetry_loop, args=(socketio,), daemon=True
    )
    _telemetry_thread.start()


def _telemetry_loop(socketio):
    global _telemetry_running
    dc = DroneConnector()
    if not dc.is_connected():
        return

    reader = TelemetryReader(dc.get_mav())

    while _telemetry_running:
        try:
            data = reader.get_telemetry()
            socketio.emit("telemetry", data)
        except Exception as e:
            print(f"[WS] Telemetry error: {e}")
        time.sleep(TELEMETRY_INTERVAL)
