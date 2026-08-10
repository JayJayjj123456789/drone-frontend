from flask import Blueprint, request, jsonify
from drone.connector import DroneConnector
from drone.commander import DroneCommander
from drone.mission import MissionManager
from drone.telemetry import TelemetryReader
from services.order_service import OrderService
from config import HOME_LAT, HOME_LON, DEFAULT_TAKEOFF_ALT

drone_bp = Blueprint("drone", __name__)


def _get_commander():
    dc = DroneConnector()
    if not dc.is_connected():
        return None
    return DroneCommander()


def _get_telemetry():
    dc = DroneConnector()
    if not dc.is_connected():
        return None
    reader = TelemetryReader(dc)
    return reader.get_telemetry()


@drone_bp.route("/status", methods=["GET"])
def status():
    dc = DroneConnector()
    telemetry = _get_telemetry()
    return jsonify({
        "connected": dc.is_connected(),
        "telemetry": telemetry
    })


@drone_bp.route("/connect", methods=["POST"])
def connect():
    data = request.get_json() or {}
    port = data.get("port", None)
    baud = data.get("baud", None)

    dc = DroneConnector()
    # force reconnect if port changed
    if dc.is_connected():
        info = dc.get_connection_info()
        if port and info.get("port") != port:
            dc.disconnect()
        else:
            return jsonify({"success": True, "message": f"Already connected on {info.get('port')}", "port": info.get("port")})

    if baud:
        baud = int(baud)

    ok = dc.connect(port=port, baud=baud)
    info = dc.get_connection_info()
    return jsonify({
        "success": ok,
        "message": f"Connected on {info.get('port')}" if ok else "Connection failed — check COM port and baud",
        "port": info.get("port"),
        "baud": info.get("baud"),
    })


@drone_bp.route("/disconnect", methods=["POST"])
def disconnect():
    dc = DroneConnector()
    dc.disconnect()
    return jsonify({"success": True, "message": "Disconnected"})


@drone_bp.route("/arm", methods=["POST"])
def arm():
    cmd = _get_commander()
    if not cmd:
        return jsonify({"success": False, "error": "Not connected"}), 503
    ok = cmd.arm()
    return jsonify({
        "success": ok,
        "message": "Armed" if ok else "Arm failed"
    })


@drone_bp.route("/disarm", methods=["POST"])
def disarm():
    cmd = _get_commander()
    if not cmd:
        return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.disarm()
    return jsonify({"success": True, "message": "Disarmed"})


@drone_bp.route("/takeoff", methods=["POST"])
def takeoff():
    alt = request.get_json().get("altitude", DEFAULT_TAKEOFF_ALT)
    cmd = _get_commander()
    if not cmd:
        return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.takeoff(alt)
    return jsonify({"success": True, "altitude": alt})


@drone_bp.route("/goto", methods=["POST"])
def goto():
    data = request.get_json()
    if not data or "lat" not in data or "lon" not in data:
        return jsonify({"success": False, "error": "Missing lat/lon"}), 400
    cmd = _get_commander()
    if not cmd:
        return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.goto_position(data["lat"], data["lon"], data.get("alt", 15))
    return jsonify({"success": True})


@drone_bp.route("/rtl", methods=["POST"])
def rtl():
    cmd = _get_commander()
    if not cmd:
        return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.return_to_launch()
    return jsonify({"success": True, "message": "Returning to launch"})


@drone_bp.route("/land", methods=["POST"])
def land():
    cmd = _get_commander()
    if not cmd:
        return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.land()
    return jsonify({"success": True, "message": "Landing"})


@drone_bp.route("/mode", methods=["POST"])
def mode():
    data = request.get_json()
    mode_str = data.get("mode", "GUIDED") if data else "GUIDED"
    cmd = _get_commander()
    if not cmd:
        return jsonify({"success": False, "error": "Not connected"}), 503
    ok, msg = cmd.set_mode(mode_str)
    return jsonify({"success": ok, "message": msg})


@drone_bp.route("/telemetry", methods=["GET"])
def telemetry():
    data = _get_telemetry()
    if data is None:
        return jsonify({"error": "Not connected"}), 503
    return jsonify(data)


@drone_bp.route("/mission", methods=["POST"])
def mission():
    data = request.get_json()
    if not data or "waypoints" not in data:
        return jsonify({"success": False, "error": "Missing waypoints"}), 400

    dc = DroneConnector()
    if not dc.is_connected():
        return jsonify({"success": False, "error": "Not connected"}), 503

    mm = MissionManager()
    mm.upload_mission(data["waypoints"])
    mm.start_mission()

    return jsonify({
        "success": True,
        "message": f"Mission started with {len(data['waypoints'])} waypoints"
    })


@drone_bp.route("/fly-to-order", methods=["POST"])
def fly_to_order():
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "error": "No data"}), 400

    order_id = data.get("order_id")

    if data.get("lat") and data.get("lon"):
        user_lat = data["lat"]
        user_lon = data["lon"]
    elif order_id:
        svc = OrderService()
        order = svc.get_by_id(order_id)
        if not order:
            return jsonify({"success": False, "error": "Order not found"}), 404
        user_lat = order.get("lat")
        user_lon = order.get("lon")
        if not user_lat or not user_lon:
            return jsonify({
                "success": False,
                "error": "Order has no GPS coordinates"
            }), 400
    else:
        return jsonify({
            "success": False,
            "error": "Provide lat/lon or order_id"
        }), 400

    dc = DroneConnector()
    if not dc.is_connected():
        return jsonify({"success": False, "error": "Not connected"}), 503

    cmd = _get_commander()
    cmd.arm()

    mm = MissionManager()
    mm.run_delivery_mission(user_lat, user_lon)

    if order_id:
        svc = OrderService()
        svc.update_drone_dispatched(order_id, True)

    return jsonify({
        "success": True,
        "message": f"Flying to ({user_lat}, {user_lon})"
    })


@drone_bp.route("/set-home", methods=["POST"])
def set_home():
    data = request.get_json()
    cmd = _get_commander()
    if not cmd:
        return jsonify({"success": False, "error": "Not connected"}), 503
    cmd.set_home(
        data.get("lat", HOME_LAT),
        data.get("lon", HOME_LON),
        data.get("alt", 0)
    )
    return jsonify({"success": True})
