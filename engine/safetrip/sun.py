"""Закат и восход по координатам (алгоритм NOAA, точность порядка минуты)."""
import math
from datetime import datetime, timedelta, timezone

TZ = timezone(timedelta(hours=5))


def _event(date, lat, lon, rising):
    n = date.timetuple().tm_yday
    lng_hour = lon / 15.0
    t = n + ((6 if rising else 18) - lng_hour) / 24.0
    m = 0.9856 * t - 3.289
    l = (m + 1.916 * math.sin(math.radians(m)) + 0.020 * math.sin(math.radians(2 * m)) + 282.634) % 360
    ra = math.degrees(math.atan(0.91764 * math.tan(math.radians(l)))) % 360
    ra = (ra + (math.floor(l / 90) * 90 - math.floor(ra / 90) * 90)) / 15.0
    sin_dec = 0.39782 * math.sin(math.radians(l))
    cos_dec = math.cos(math.asin(sin_dec))
    cos_h = (math.cos(math.radians(90.833)) - sin_dec * math.sin(math.radians(lat))) / (cos_dec * math.cos(math.radians(lat)))
    if not -1 <= cos_h <= 1:
        return None
    h = (360 - math.degrees(math.acos(cos_h))) if rising else math.degrees(math.acos(cos_h))
    ut = (h / 15.0 + ra - 0.06571 * t - 6.622 - lng_hour) % 24
    base = datetime(date.year, date.month, date.day, tzinfo=timezone.utc)
    return (base + timedelta(hours=ut)).astimezone(TZ).replace(second=0, microsecond=0)


def sunset(date, lat, lon):
    return _event(date, lat, lon, rising=False)


def sunrise(date, lat, lon):
    return _event(date, lat, lon, rising=True)
