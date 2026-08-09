import time
from pymavlink import mavutil
from drone.connector import DroneConnector


class DroneCommander:
    def __init__(self):
        self.connector = DroneConnector()
        self.mav = self.connector.get_mav()

    def arm(self):
        self.mav.arducopter_arm()
        start = time.time()
        while time.time() - start < 10:
            hb = self.connector.get_cached("HEARTBEAT")
            if hb and (hb.base_mode & mavutil.mavlink.MAV_MODE_FLAG_SAFETY_ARMED):
                return True
            time.sleep(0.3)
        return False

    def disarm(self):
        self.mav.arducopter_disarm()
        return True

    def set_mode(self, mode):
        mode_map = {
            "STABILIZE": 0, "ACRO": 1, "ALT_HOLD": 2, "AUTO": 3,
            "GUIDED": 4, "LOITER": 5, "RTL": 6, "CIRCLE": 7,
            "LAND": 9, "DRIFT": 11, "SPORT": 13, "FLIP": 14,
            "POSHOLD": 16, "BRAKE": 17, "THROW": 18,
        }
        mode_id = mode_map.get(mode.upper())
        if mode_id is None:
            return False, f"Unknown mode: {mode}"

        self.mav.mav.command_long_send(
            self.mav.target_system, self.mav.target_component,
            mavutil.mavlink.MAV_CMD_DO_SET_MODE, 0,
            1, mode_id, 0, 0, 0, 0, 0
        )
        return True, f"Switched to {mode}"

    def takeoff(self, altitude):
        self.set_mode("GUIDED")
        self.mav.mav.command_long_send(
            self.mav.target_system, self.mav.target_component,
            mavutil.mavlink.MAV_CMD_NAV_TAKEOFF, 0,
            0, 0, 0, 0, 0, 0, altitude
        )
        return True

    def goto_position(self, lat, lon, alt=None):
        if alt is None:
            alt = 15
        self.mav.mav.mission_item_send(
            self.mav.target_system, self.mav.target_component,
            0, 3,
            mavutil.mavlink.MAV_CMD_NAV_WAYPOINT,
            0, 0, 0, 0, 0, 0, lat, lon, alt
        )
        return True

    def return_to_launch(self):
        self.set_mode("RTL")
        return True

    def land(self):
        self.set_mode("LAND")
        return True

    def set_home(self, lat, lon, alt):
        self.mav.mav.command_long_send(
            self.mav.target_system, self.mav.target_component,
            mavutil.mavlink.MAV_CMD_DO_SET_HOME, 0,
            0, 0, 0, 0, lat, lon, alt
        )
        return True
