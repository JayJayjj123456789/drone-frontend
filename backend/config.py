import os

MAVLINK_CONNECTION = os.getenv("MAVLINK_CONNECTION", "com4")
MAVLINK_BAUD = int(os.getenv("MAVLINK_BAUD", "57600"))
MAVLINK_DIALECT = "ardupilotmega"

SITL_MODE = os.getenv("SITL_MODE", "false").lower() == "true"
SITL_UDP_ADDR = os.getenv("SITL_UDP_ADDR", "172.29.36.155")
SITL_CONNECTION = os.getenv(
    "SITL_CONNECTION", f"udpout:{SITL_UDP_ADDR}:14560")

SERVER_HOST = os.getenv("SERVER_HOST", "0.0.0.0")
SERVER_PORT = int(os.getenv("SERVER_PORT", "5000"))

DATABASE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "database", "jtc.db")

DEFAULT_TAKEOFF_ALT = 15
DEFAULT_FLIGHT_SPEED = 5

HOME_LAT = 15.2132
HOME_LON = 102.4936
HOME_ALT = 0
