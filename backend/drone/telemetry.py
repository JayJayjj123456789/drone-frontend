import math
from pymavlink import mavutil


class TelemetryReader:
    def __init__(self, connector):
        self.connector = connector

    def get_telemetry(self):
        result = {
            "lat": None, "lon": None, "alt": None,
            "relative_alt": None,
            "heading": None, "groundspeed": None, "airspeed": None,
            "roll": None, "pitch": None, "yaw": None,
            "voltage": None, "current": None, "battery_remaining": None,
            "armed": False, "mode": "UNKNOWN",
            "gps_fix_type": 0, "gps_satellites": 0,
        }

        msg = self.connector.get_cached("GLOBAL_POSITION_INT")
        if msg:
            result["lat"] = msg.lat / 1e7
            result["lon"] = msg.lon / 1e7
            result["alt"] = msg.alt / 1000
            result["relative_alt"] = msg.relative_alt / 1000
            result["heading"] = msg.hdg / 100

        msg = self.connector.get_cached("ATTITUDE")
        if msg:
            result["roll"] = round(math.degrees(msg.roll), 2)
            result["pitch"] = round(math.degrees(msg.pitch), 2)
            result["yaw"] = round(math.degrees(msg.yaw), 2)

        msg = self.connector.get_cached("SYS_STATUS")
        if msg:
            result["voltage"] = round(msg.voltage_battery / 1000, 2)
            result["current"] = round(msg.current_battery / 100, 2)
            result["battery_remaining"] = msg.battery_remaining

        msg = self.connector.get_cached("VFR_HUD")
        if msg:
            result["groundspeed"] = round(msg.groundspeed, 1)
            result["airspeed"] = round(msg.airspeed, 1)

        msg = self.connector.get_cached("GPS_RAW_INT")
        if msg:
            result["gps_fix_type"] = msg.fix_type
            result["gps_satellites"] = msg.satellites_visible

        msg = self.connector.get_cached("HEARTBEAT")
        if msg:
            result["armed"] = bool(msg.base_mode & mavutil.mavlink.MAV_MODE_FLAG_SAFETY_ARMED)
            result["mode"] = self._mode_to_string(msg.custom_mode)

        return result

    def _mode_to_string(self, mode_id):
        modes = {
            0: "STABILIZE", 1: "ACRO", 2: "ALT_HOLD", 3: "AUTO",
            4: "GUIDED", 5: "LOITER", 6: "RTL", 7: "CIRCLE",
            9: "LAND", 11: "DRIFT", 13: "SPORT", 16: "POSHOLD",
            17: "BRAKE"
        }
        return modes.get(mode_id, f"MODE_{mode_id}")

