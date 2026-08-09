from pymavlink import mavutil
from drone.connector import DroneConnector
from config import HOME_LAT, HOME_LON, HOME_ALT, DEFAULT_TAKEOFF_ALT


class MissionManager:
    def __init__(self):
        self.connector = DroneConnector()
        self.mav = self.connector.get_mav()

    def _clear_mission(self):
        self.mav.mav.mission_clear_all_send(
            self.mav.target_system, self.mav.target_component
        )

    def _send_mission_count(self, count):
        self.mav.mav.mission_count_send(
            self.mav.target_system, self.mav.target_component, count
        )

    def _send_mission_item(self, seq, frame, command, current, lat, lon, alt,
                           param1=0, param2=0, param3=0, param4=0):
        self.mav.mav.mission_item_send(
            self.mav.target_system, self.mav.target_component,
            seq, frame, command, current, 1,
            param1, param2, param3, param4,
            float(lat), float(lon), float(alt)
        )

    def upload_mission(self, waypoints):
        """
        waypoints: list of dicts with keys:
            - lat (float)
            - lon (float)
            - alt (float, meters)
            - command (int, MAV_CMD, default=16 NAV_WAYPOINT)
            - frame (int, default=3 GLOBAL_RELATIVE_ALT)
            - param1-4 (float, default=0)
        """
        count = len(waypoints)
        self._clear_mission()
        self._send_mission_count(count)

        for i, wp in enumerate(waypoints):
            self._send_mission_item(
                seq=i,
                frame=wp.get("frame", 3),
                command=wp.get("command", 16),
                current=1 if i == 0 else 0,
                lat=wp["lat"],
                lon=wp["lon"],
                alt=wp["alt"],
                param1=wp.get("param1", 0),
                param2=wp.get("param2", 0),
                param3=wp.get("param3", 0),
                param4=wp.get("param4", 0),
            )

        return True

    def start_mission(self):
        self.mav.mav.command_long_send(
            self.mav.target_system, self.mav.target_component,
            mavutil.mavlink.MAV_CMD_MISSION_START, 0,
            0, 0, 0, 0, 0, 0, 0
        )
        self.mav.mav.command_long_send(
            self.mav.target_system, self.mav.target_component,
            mavutil.mavlink.MAV_CMD_DO_SET_MODE, 0,
            1, 3, 0, 0, 0, 0, 0
        )
        return True

    def build_delivery_mission(self, user_lat, user_lon, user_alt=None,
                                takeoff_alt=None, home_lat=None, home_lon=None):
        if user_alt is None:
            user_alt = DEFAULT_TAKEOFF_ALT
        if takeoff_alt is None:
            takeoff_alt = DEFAULT_TAKEOFF_ALT
        if home_lat is None:
            home_lat = HOME_LAT
        if home_lon is None:
            home_lon = HOME_LON

        waypoints = [
            {
                "lat": home_lat,
                "lon": home_lon,
                "alt": 0,
                "command": 16,
                "frame": 3,
            },
            {
                "lat": home_lat,
                "lon": home_lon,
                "alt": takeoff_alt,
                "command": 22,
                "frame": 3,
                "param1": takeoff_alt,
            },
            {
                "lat": user_lat,
                "lon": user_lon,
                "alt": user_alt,
                "command": 16,
                "frame": 3,
            },
            {
                "lat": 0,
                "lon": 0,
                "alt": 0,
                "command": 20,
                "frame": 3,
            },
        ]
        return waypoints

    def run_delivery_mission(self, user_lat, user_lon, user_alt=None):
        waypoints = self.build_delivery_mission(user_lat, user_lon, user_alt)
        self.upload_mission(waypoints)
        return self.start_mission()
