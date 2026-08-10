import time
import threading
from pymavlink import mavutil
from config import MAVLINK_CONNECTION, MAVLINK_BAUD, SITL_MODE, SITL_CONNECTION


class DroneConnector:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super().__new__(cls)
                cls._instance._initialized = False
                cls._instance.mav = None
            return cls._instance

    def connect(self, port=None, baud=None):
        if self._initialized and self.mav is not None:
            return True

        conn_str = port if port else (SITL_CONNECTION if SITL_MODE else MAVLINK_CONNECTION)
        baud = baud if baud else MAVLINK_BAUD

        try:
            # close old connection first if exists
            if self.mav is not None:
                try:
                    self.mav.close()
                except Exception:
                    pass
                self.mav = None

            self.mav = mavutil.mavlink_connection(conn_str, baud=baud)
            print(f"[Drone] Waiting for heartbeat on {conn_str}...")
            if SITL_MODE:
                self.mav.mav.heartbeat_send(
                    mavutil.mavlink.MAV_TYPE_GCS,
                    mavutil.mavlink.MAV_AUTOPILOT_INVALID, 0, 0, 0)
            self.mav.wait_heartbeat(timeout=15)
            print(f"[Drone] Connected! System={self.mav.target_system}, "
                  f"Component={self.mav.target_component}")
            self._initialized = True
            self._cache = {}
            self._current_port = conn_str
            self._current_baud = baud
            self._start_telemetry_thread()
            return True
        except Exception as e:
            print(f"[Drone] Connection failed: {e}")
            self.mav = None
            self._initialized = False
            return False

    def disconnect(self):
        self._initialized = False
        if self.mav is not None:
            try:
                self.mav.close()
            except Exception:
                pass
            self.mav = None
        print("[Drone] Disconnected")

    def get_connection_info(self):
        return {
            "connected": self._initialized,
            "port": getattr(self, "_current_port", None),
            "baud": getattr(self, "_current_baud", None),
        }

    def is_connected(self):
        return self._initialized

    def get_mav(self):
        return self.mav

    def get_cached(self, msg_type):
        if getattr(self, "_cache", None) is None:
            return None
        return self._cache.get(msg_type)

    def _start_telemetry_thread(self):
        def _loop():
            while self._initialized:
                try:
                    msg = self.mav.recv_match(blocking=True, timeout=1)
                    if msg:
                        self._cache[msg.get_type()] = msg
                except Exception as e:
                    print(f"[Drone] reader thread error: {e}")
                    time.sleep(1)

        thread = threading.Thread(target=_loop, daemon=True)
        thread.start()
