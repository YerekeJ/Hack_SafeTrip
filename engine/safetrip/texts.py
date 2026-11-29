"""Краткие пояснения на трёх языках (шаблоны; числа только из расчёта)."""
from .mitigations import load

T = {
    "fuel_gap": ("{distance_km} км без заправки при запасе хода {available_range_km} км.",
                 "Жанармай құйылмайтын {distance_km} км, жүріс қоры {available_range_km} км.",
                 "{distance_km} km without fuel, available range {available_range_km} km."),
    "no_coverage_long": ("{distance_km} км без связи ({drive_min} мин).",
                         "Байланыссыз {distance_km} км ({drive_min} мин).",
                         "{distance_km} km without mobile coverage ({drive_min} min)."),
    "sor_wet": ("На соре {rain_72h_mm} мм осадков за 72 часа.", "Сорда 72 сағатта {rain_72h_mm} мм жауын.",
                "{rain_72h_mm} mm of rain in 72 hours on a salt flat."),
    "after_sunset": ("Прибытие после заката.", "Күн батқаннан кейін жетесіз.", "Arrival after sunset."),
    "heat_water": ("Жара {temp_c} °C, воды {water_l_per_person_day} л на человека в сутки.",
                   "Ыстық {temp_c} °C, адамға тәулігіне {water_l_per_person_day} л су.",
                   "Heat {temp_c} °C, {water_l_per_person_day} l of water per person per day."),
    "single_vehicle_offroad": ("Одна машина на бездорожье без связи.", "Байланыссыз жолсыз жерде бір көлік.",
                               "A single vehicle off-road without coverage."),
    "vehicle_mismatch": ("Участок требует полного привода.", "Бөлікке толық жетек керек.",
                         "The segment requires 4WD."),
    "long_drive": ("{drive_min} мин за рулём за день.", "Күніне {drive_min} мин рөлде.",
                   "{drive_min} min of driving in a day."),
    "wind_dust": ("Порывы ветра {gust_m_s} м/с на открытом участке.", "Ашық бөлікте жел екпіні {gust_m_s} м/с.",
                  "Wind gusts of {gust_m_s} m/s on an open stretch."),
    "cliff_camp": ("Стоянка в {cliff_distance_m} м от обрыва.", "Тұрақ жардан {cliff_distance_m} м жерде.",
                   "Camp {cliff_distance_m} m from a cliff."),
    "permit_required": ("Нужен пропуск в зону.", "Аймаққа рұқсат керек.", "A permit is required for the zone."),
    "sacred_site_rules": ("На маршруте святыня: соблюдайте правила.", "Маршрутта киелі орын бар: ережелерді сақтаңыз.",
                          "A sacred site on the route: follow its rules."),
}
LANGS = ("ru", "kk", "en")


def summaries(risk, factors, avail_start):
    meas = load()
    out = {}
    for i, lang in enumerate(LANGS):
        if risk == "green" and not factors:
            out[f"summary_{lang}"] = ("Факторов риска не найдено.", "Қауіп факторлары табылмады.", "No risk factors found.")[i]
            continue
        parts = []
        for f in factors:
            try:
                parts.append(T[f["code"]][i].format(**f["evidence"]))
            except (KeyError, IndexError):
                parts.append(T[f["code"]][i].split("{")[0].strip())
        out[f"summary_{lang}"] = " ".join(dict.fromkeys(parts))
    return out
