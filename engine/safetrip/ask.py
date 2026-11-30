"""Офлайн-помощник (ТЗ 4.8–4.9): поиск по базе мест + шаблоны ответа + числа только из расчёта.

Без модели и без интернета. Работает с ru/kk/en, транслитом и опечатками в названиях.
Это наше решение по умолчанию; модуль ИИ коллеги может заменить answer_one, сохранив формат.
"""
import glob
import json
import os
import re
import unicodedata
from datetime import datetime, timedelta
from difflib import SequenceMatcher

from . import sun
from .assess import assess_trip

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
KB_PATH = os.environ.get("SAFETRIP_KB") or os.path.join(ROOT, "data", "kb", "places.jsonl")
CACHE = os.environ.get("SAFETRIP_CACHE") or os.path.join(ROOT, ".safetrip_cache")

# ---------- нормализация ----------
KK = str.maketrans({"ә": "а", "ғ": "г", "қ": "к", "ң": "н", "ө": "о", "ұ": "у", "ү": "у", "һ": "х", "і": "и",
                    "ы": "и", "й": "и", "ё": "е", "ъ": "", "ь": ""})
LAT = [("shch", "щ"), ("zh", "ж"), ("sh", "ш"), ("ch", "ч"), ("kh", "х"), ("ts", "ц"), ("ya", "я"), ("yu", "ю"),
       ("yo", "е"), ("ai", "аи"), ("j", "ж"), ("y", "и"), ("q", "к"), ("w", "у"), ("x", "кс"), ("c", "к"),
       ("a", "а"), ("b", "б"), ("v", "в"), ("g", "г"), ("d", "д"), ("e", "е"), ("z", "з"), ("i", "и"), ("k", "к"),
       ("l", "л"), ("m", "м"), ("n", "н"), ("o", "о"), ("p", "п"), ("r", "р"), ("s", "с"), ("t", "т"), ("u", "у"),
       ("f", "ф"), ("h", "х")]


def low(s):
    return unicodedata.normalize("NFC", (s or "").lower()).replace("ё", "е")


def cyr(s):
    """Для сравнения названий: латиница → кириллица, казахские буквы → русские, без пробелов и дефисов."""
    s = low(s)
    for a, b in LAT:
        s = s.replace(a, b)
    s = s.translate(KK)
    return re.sub(r"[^а-я0-9 ]", " ", s)


def tokens(s):
    return [t for t in cyr(s).split() if t]


# ---------- данные ----------
def load_kb(path=KB_PATH):
    with open(path, encoding="utf-8") as f:
        return [json.loads(l) for l in f if l.strip()]


def load_trips(extra=None, near=()):
    """Поездки для вопросов с trip_id: data/trips, кэш assess, файлы рядом с вопросами и с результатами (--out)."""
    trips = {}
    paths = sorted(glob.glob(os.path.join(ROOT, "data", "trips", "*.jsonl"))) + [os.path.join(CACHE, "trips.jsonl")]
    for d in near:
        if d and os.path.isdir(d):
            paths += sorted(glob.glob(os.path.join(d, "*.jsonl"))) + [os.path.join(d, ".safetrip_trips.jsonl")]
    if extra:
        paths.append(extra)
    for p in paths:
        if os.path.exists(p):
            with open(p, encoding="utf-8") as f:
                for l in f:
                    if l.strip():
                        try:
                            t = json.loads(l)
                            if isinstance(t, dict) and "trip_id" in t and "days" in t:
                                trips[t["trip_id"]] = t
                        except (json.JSONDecodeError, KeyError, TypeError):
                            pass
    return trips


def cache_trips(trips, out_dir=None):
    """assess сохраняет поездки в кэш и рядом с результатом, чтобы ask нашёл их по trip_id и в другом запуске."""
    for path in [os.path.join(CACHE, "trips.jsonl")] + ([os.path.join(out_dir, ".safetrip_trips.jsonl")] if out_dir else []):
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "w", encoding="utf-8") as f:
                for t in trips:
                    f.write(json.dumps(t, ensure_ascii=False) + "\n")
        except OSError:
            pass


# ---------- поиск места ----------
def place_names(p):
    n = p["names"]
    return [x for x in [n.get("ru"), n.get("kk"), n.get("en"), *n.get("aliases", [])] if x]


def find_places(q, kb):
    qt = tokens(q)
    qs = "".join(qt)
    found = []
    for p in kb:
        best = 0.0
        for name in place_names(p):
            name = re.sub(r"\(.*?\)", "", name)
            nt = [t for t in tokens(name) if len(t) >= 3 and t not in {"ата", "баба", "гора", "некрополь", "мечеть"}]
            if not nt:
                continue
            ns = "".join(tokens(name))
            if len(ns) >= 4 and ns in qs:
                best = max(best, 1.0 + len(ns) / 100)
                continue
            full = "".join(tokens(name))
            # пословно с опечатками: «бозжиры» ~ «бозжыра»
            score = []
            for t in nt:
                r = max((SequenceMatcher(None, t, w).ratio() for w in qt), default=0)
                score.append(r)
            s = min(score)
            if s >= 0.78:
                # длиннее совпавшее название — точнее место («форт шевченко» важнее «шевченко»)
                best = max(best, s + len(full) / 100)
        if best:
            found.append((best, p))
    found.sort(key=lambda x: -x[0])
    return [p for _, p in found]


# ---------- намерения ----------
I = {
    "photo": ["фот", "сним", "видео", "сурет", "бейне", "photo", "picture", "video", "camera"],
    "dress": ["платок", "одеж", "надет", "шорт", "юбк", "орамал", "киім", "кию", "wear", "scarf", "shorts", "dress", "clothes"],
    "shoes": ["обув", "аяқ киім", "shoe"],
    "order": ["сначала", "алдымен", "first"],
    "custom": ["тряпоч", "ленточ", "лоскут", "мата", "cloth", "ribbon", "strip"],
    "hours": ["до скольки", "часы", "открыт", "ашық", "жұмыс уақыт", "нешеге дейін", "hours", "open"],
    "stay": ["переноч", "ночлег", "ночев", "түне", "stay", "overnight", "sleep", "дом паломник", "зияратшы"],
    "fee": ["платн", "билет", "ақылы", "paid", "fee", "ticket", "оплат"],
    "coverage": ["связ", "сеть", "сети", "интернет", "байланыс", "желі", "signal", "coverage", "network", "internet"],
    "vehicle": ["джип", "внедорож", "седан", "4x4", "4wd", "2wd", "обычн", "легков", "жолтабмас", "жеңіл", "қарапайым көлік", "sedan", "regular car", "normal car"],
    "safety": ["заех", "выех", "заезж", "опасн", "безопас", "подня", "залез", "шығуға", "қауіп", "safe", "climb", "drive onto", "danger", "сорына"],
    "distance": ["сколько ехать", "далеко", "как доехать", "қанша жол", "дейін қанша", "how far", "distance", "get to"],
    "describe": ["что такое", "что это", "это что", "деген не", "what is", "высот", "биіктіг", "how tall", "вода", "су бар", "water", "что за "],
    "season": ["когда лучше", "летом", "зимой", "сезон", "қай уақытта", "жазда", "season", "summer", "winter", "best time"],
    "nearby": ["недалеко", "рядом с актау", "близко", "жақын", "close to aktau", "near aktau", "short drive"],
    "sunset": ["заката", "закат", "темнот", "күн бат", "sunset", "before dark", "daylight"],
    "fuel": ["хватит", "бак", "топлив", "бензин", "жанармай", "fuel", "tank", "petrol", "gas "],
    "when": ["во сколько", "нешеде", "what time", "когда буду", "қашан жет"],
    "route": ["сколько км", "сколько часов", "қанша км", "қанша сағат", "how many km", "how many hours", "km and hours"],
}
UNSUPPORTED = {
    "contact": ["телефон", "номер", "phone", "contact", "байланыс нөмір", "нөмір"],
    "weather": ["погод", "прогноз", "ауа райы", "weather", "forecast"],
    "hotel": ["гостиниц", "отел", "қонақүй", "hotel"],
    "wifi": ["wifi", "wi-fi", "вайфай", "вай-фай"],
    "now": ["сейчас", "қазір", "right now", "currently"],
    "price": ["сколько стоит", "цена", "қанша тұрады", "how much", "price", "cost"],
}
FIELD_FOR = {"photo": "rules", "dress": "rules", "shoes": "rules", "order": "rules", "custom": "rules", "hours": "opening_hours",
             "stay": "services", "fee": "safety", "coverage": "coverage", "vehicle": "safety", "safety": "safety",
             "distance": "road", "describe": "description", "season": "safety"}
KEYS = {"photo": ["фото", "видео", "сурет", "photo"], "dress": ["голов", "плеч", "одеж", "бас", "иық", "киім", "head", "shoulder", "cloth"],
        "shoes": ["обув", "аяқ киім", "shoe"], "order": ["сначала", "алдымен", "first", "перед", "бұрын", "before"],
        "custom": ["лоскут", "мата", "cloth"], "fee": ["платн", "ақылы", "paid", "чек", "түбіртек", "receipt"],
        "vehicle": ["внедорож", "жолтабмас", "4wd", "асфальт", "грунт", "топырақ", "dirt"],
        "safety": ["корк", "қабат", "crust", "200 м", "200 m", "снаряж", "жабдық", "equipment", "крут", "тік", "steep", "внедорож", "жолтабмас", "4wd"],
        "season": ["весн", "осен", "жар", "көктем", "күз", "ыстық", "spring", "autumn", "heat", "скорпион", "шаян", "scorpion"],
        "describe": ["высот", "биік", "м.", " m ", "ручей", "бұлақ", "stream", "вод", "су"]}


def has(q, words):
    return any(w in q for w in words)


def intents(q):
    ql = low(q)
    return [k for k, ws in I.items() if has(ql, ws)], [k for k, ws in UNSUPPORTED.items() if has(ql, ws)]


def pick_sentences(text, intent, lang, n=2):
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]
    keys = KEYS.get(intent)
    if keys:
        hit = [s for s in sents if has(low(s), keys)]
        if hit:
            return " ".join(hit[:n])
    return " ".join(sents[:n])


# ---------- тексты ----------
L = {
    "no_place": {"ru": "В базе нет данных, чтобы ответить: не понял, о каком месте речь. Назовите место, например «Бекет-Ата».",
                 "kk": "Жауап беруге базада дерек жоқ: қай орын туралы екенін түсінбедім. Орынды атаңыз, мысалы «Бекет ата».",
                 "en": "There is no data to answer: I could not tell which place you mean. Name a place, e.g. 'Beket-Ata'."},
    "no_field": {"ru": "В базе нет сведений «{what}» для места «{place}».", "kk": "Базада «{place}» үшін «{what}» туралы мәлімет жоқ.",
                 "en": "The database has no '{what}' information for '{place}'."},
    "contact": {"ru": "В базе нет контактов гидов и частных лиц: такие данные мы не храним.", "kk": "Базада гидтер мен жеке тұлғалардың байланыстары жоқ.",
                "en": "The database has no contacts of guides or private persons."},
    "weather": {"ru": "Прогноза погоды в офлайн-пакете нет. Загрузите прогноз до выезда, пока есть интернет.",
                "kk": "Офлайн пакетте ауа райы болжамы жоқ. Интернет барда болжамды жүктеп алыңыз.",
                "en": "There is no weather forecast in the offline package. Download a forecast before you leave."},
    "hotel": {"ru": "В базе нет данных о гостиницах и ценах.", "kk": "Базада қонақүйлер мен бағалар туралы дерек жоқ.", "en": "The database has no data on hotels or prices."},
    "wifi": {"ru": "Про Wi-Fi в базе данных нет.", "kk": "Wi-Fi туралы базада дерек жоқ.", "en": "There is no data about Wi-Fi."},
    "now": {"ru": "Данных о том, что работает сейчас, в офлайн-базе нет. Проверьте на месте.", "kk": "Қазір не жұмыс істейтіні туралы офлайн базада дерек жоқ. Орнында тексеріңіз.",
            "en": "The offline database has no live data on what is open now. Check on site."},
    "price": {"ru": "Цен в базе нет.", "kk": "Базада бағалар жоқ.", "en": "The database has no prices."},
    "no_trip": {"ru": "Для расчёта нужна поездка: создайте её или укажите trip_id.", "kk": "Есептеу үшін сапар керек: оны құрыңыз.",
                "en": "A trip is needed for the calculation: create one first."},
}
WHAT = {"rules": {"ru": "правила посещения", "kk": "бару ережелері", "en": "visiting rules"},
        "opening_hours": {"ru": "часы работы", "kk": "жұмыс уақыты", "en": "opening hours"},
        "services": {"ru": "ночлег и услуги", "kk": "түнеу және қызметтер", "en": "accommodation and services"},
        "safety": {"ru": "безопасность", "kk": "қауіпсіздік", "en": "safety"},
        "coverage": {"ru": "мобильная связь", "kk": "ұялы байланыс", "en": "mobile signal"},
        "road": {"ru": "дорога и расстояние", "kk": "жол және қашықтық", "en": "road and distance"},
        "description": {"ru": "описание", "kk": "сипаттама", "en": "description"}}


def ans(answer, cits, abst=False):
    return {"answer": answer, "citations": cits, "abstained": abst}


def hm(t):
    return t.strftime("%H:%M")


def dur(m, lang):
    h, mm = divmod(int(round(m)), 60)
    u = {"ru": ("ч", "мин"), "kk": ("сағ", "мин"), "en": ("h", "min")}[lang]
    if h and not mm:
        return f"{h} {u[0]}"
    return f"{h} {u[0]} {mm} {u[1]}" if h else f"{mm} {u[1]}"


# ---------- расчётные ответы ----------
def calc_answer(q, lang, it, ctx, trips, graph, kb):
    trip = trips.get(ctx.get("trip_id")) if ctx.get("trip_id") else None
    if trip is None and not (ctx.get("node") and ctx.get("target")):
        return None
    tid = ctx.get("trip_id") or "ctx"
    if trip is not None:
        t2 = json.loads(json.dumps(trip))
        if ctx.get("node") and ctx.get("target"):
            t2["days"] = [{**t2["days"][0], "nodes": [ctx["node"], ctx["target"]],
                           "start_at": ctx.get("now") or t2["days"][0]["start_at"]}]
        res = assess_trip(t2, graph, include_edges=True)
    else:
        t2 = {"trip_id": tid, "days": [{"day": 1, "nodes": [ctx["node"], ctx["target"]], "start_at": ctx["now"]}],
              "vehicle": {"drive": "4WD", "full_range_km": 10000, "fuel_fraction": 1}, "vehicles": 2, "people": 1, "water_l": 100,
              "weather": {"temp_c": 20, "gust_m_s": 0, "rain_72h_mm": 0}}
        res = assess_trip(t2, graph, include_edges=True)
    if res["risk"] == "insufficient_data" or not res["segments"]:
        return ans({"ru": "Не хватает данных поездки для расчёта: ", "kk": "Есептеуге сапар деректері жеткіліксіз: ",
                    "en": "Not enough trip data to calculate: "}[lang] + ", ".join(res.get("missing", [])), [], True)
    segs = res["segments"]
    km = sum(s["distance_km"] for s in segs)
    mins = sum(s["drive_min"] for s in segs)
    arrive = datetime.fromisoformat(segs[-1]["arrive_at"])
    target = segs[-1]["id"].split("-")[-1]
    codes = {f["code"]: f for f in res["factors"]}
    cr = f"calc:{tid}#route"

    if "sunset" in it:
        win = None
        for d in t2["days"]:
            for w in d.get("night_windows") or []:
                if w["node"] == target:
                    win = datetime.fromisoformat(w["sunset_at"])
        if win is None and target in graph.coords:
            lon, lat = graph.coords[target]
            win = sun.sunset(arrive.date(), lat, lon)
        if win is None:
            return ans({"ru": f"Прибытие в {hm(arrive)}. Времени заката для этой точки в данных нет.",
                        "kk": f"{hm(arrive)}-де жетесіз. Бұл нүктенің күн бату уақыты деректе жоқ.",
                        "en": f"Arrival at {hm(arrive)}. There is no sunset time for this point."}[lang], [cr])
        diff = (win - arrive).total_seconds() / 60
        if diff >= 0:
            a = {"ru": f"Да, прибытие в {hm(arrive)}, закат в {hm(win)}. Запас {dur(diff, 'ru')}.",
                 "kk": f"Иә, {hm(arrive)}-де жетесіз. Күн {hm(win)}-де батады, қор {dur(diff, 'kk')}.",
                 "en": f"Yes. Arrival at {hm(arrive)}, sunset at {hm(win)}: {dur(diff, 'en')} to spare."}[lang]
        else:
            a = {"ru": f"Нет: прибытие около {hm(arrive)}, а закат в {hm(win)}.",
                 "kk": f"Жоқ: шамамен {hm(arrive)}-де жетесіз, ал күн {hm(win)}-де батады.",
                 "en": f"No: arrival around {hm(arrive)}, sunset at {hm(win)}."}[lang]
        cits = [cr]
        if "sor_wet" in codes:
            mm = codes["sor_wet"]["evidence"]["rain_72h_mm"]
            a += {"ru": f" Кроме того, за 3 дня выпало {mm} мм осадков: на сор не заезжайте.", "kk": f" Сонымен қатар 3 күнде {mm} мм жауын жауды: сорға кірмеңіз.",
                  "en": f" Also, {mm} mm of rain fell in 3 days: do not drive onto the salt flat."}[lang]
            cits.append(f"calc:{tid}#sor")
        return ans(a, cits)
    if "fuel" in it:
        f = codes.get("fuel_gap")
        if f:
            e = f["evidence"]
            a = {"ru": f"Нет: {round(e['distance_km'])} км без заправки, а топлива примерно на {round(e['available_range_km'])} км.",
                 "kk": f"Жоқ: жанармай бекетсіз {round(e['distance_km'])} км, ал жанармай шамамен {round(e['available_range_km'])} км-ге жетеді.",
                 "en": f"No: {round(e['distance_km'])} km without fuel, but your fuel lasts about {round(e['available_range_km'])} km."}[lang]
        else:
            st = [s for s in t2.get("fuel_stations", [])]
            avail = float(t2["vehicle"]["full_range_km"]) * float(t2["vehicle"]["fuel_fraction"])
            first = None
            run = 0.0
            for sg in segs:
                for eid in sg.get("edges", []):
                    run += graph.edges[eid].length_km
                    if graph.edges[eid].to in st and first is None:
                        first = (graph.edges[eid].to, run)
            if first:
                nm0 = graph.nodes.get(first[0], {}).get("name", {}).get(lang, first[0])
                a = {"ru": f"Хватит, если заправиться по пути ({nm0}): до заправки {round(first[1])} км при запасе около {round(avail)} км, дальше полный бак. Маршрут {round(km)} км.",
                     "kk": f"{nm0} бекетінде құйсаңыз, жетеді: оған дейін {round(first[1])} км, қор шамамен {round(avail)} км. Маршрут {round(km)} км.",
                     "en": f"Enough if you refuel on the way ({nm0}): the station is {round(first[1])} km away with about {round(avail)} km of range. Route {round(km)} km."}[lang]
                return ans(a, [f"calc:{tid}#fuel"])
            names = ", ".join(graph.nodes.get(s, {}).get("name", {}).get(lang, s) for s in st if any(s in ed for sg in segs for ed in sg.get("edges", [])))
            a = {"ru": f"Хватит по расчёту{': заправка по пути — ' + names if names else ''}. Маршрут {round(km)} км.",
                 "kk": f"Есеп бойынша жетеді{': жолдағы бекет — ' + names if names else ''}. Маршрут {round(km)} км.",
                 "en": f"Enough by the calculation{': refuel on the way at ' + names if names else ''}. Route {round(km)} km."}[lang]
        return ans(a, [f"calc:{tid}#fuel"])
    if "coverage" in it:
        f = codes.get("no_coverage_long")
        if f:
            e = f["evidence"]
            a = {"ru": f"Нет на части пути: около {round(e['distance_km'])} км ({dur(e['drive_min'], 'ru')}) без связи. Отправьте близкому план до выезда.",
                 "kk": f"Жолдың бір бөлігінде жоқ: шамамен {round(e['distance_km'])} км ({dur(e['drive_min'], 'kk')}) байланыссыз. Жоспарды алдын ала жіберіңіз.",
                 "en": f"Not on part of the way: about {round(e['distance_km'])} km ({dur(e['drive_min'], 'en')}) without signal. Send your plan before you leave."}[lang]
        else:
            a = {"ru": "Длинных участков без связи по расчёту нет.", "kk": "Есеп бойынша ұзақ байланыссыз бөлік жоқ.",
                 "en": "No long stretches without signal by the calculation."}[lang]
        cits = [f"calc:{tid}#coverage"]
        p = next((p for p in kb if p.get("node") == target and p["fields"].get("coverage")), None)
        if p:
            cits.append(f"kb:place:{p['id']}#coverage")
        return ans(a, cits)
    if "vehicle" in it:
        if "vehicle_mismatch" in codes:
            a = {"ru": "Нет: на маршруте есть участок только для полного привода.", "kk": "Жоқ: маршрутта тек толық жетекке арналған бөлік бар.",
                 "en": "No: the route has a stretch that needs 4WD."}[lang]
            cits = [f"calc:{tid}#vehicle"]
            if "long_drive" in codes:
                a += {"ru": f" Кроме того, {dur(codes['long_drive']['evidence']['drive_min'], 'ru')} за рулём за день.",
                      "kk": f" Сонымен бірге күніне {dur(codes['long_drive']['evidence']['drive_min'], 'kk')} рөлде.",
                      "en": f" There are also {dur(codes['long_drive']['evidence']['drive_min'], 'en')} of driving in a day."}[lang]
                cits.append(f"calc:{tid}#long_drive")
            if "no_coverage_long" in codes:
                a += {"ru": f" Около {round(codes['no_coverage_long']['evidence']['distance_km'])} км без связи.",
                      "kk": f" Шамамен {round(codes['no_coverage_long']['evidence']['distance_km'])} км байланыссыз.",
                      "en": f" About {round(codes['no_coverage_long']['evidence']['distance_km'])} km without signal."}[lang]
                cits.append(f"calc:{tid}#coverage")
            return ans(a, cits)
        else:
            a = {"ru": "Да, по расчёту участков только для полного привода нет.", "kk": "Иә, есеп бойынша тек толық жетекке арналған бөлік жоқ.",
                 "en": "Yes, by the calculation there are no 4WD-only stretches."}[lang]
        return ans(a, [f"calc:{tid}#vehicle"])
    if "when" in it or "route" in it or "distance" in it:
        a = {"ru": f"{round(km)} км, около {dur(mins, 'ru')} за рулём; прибытие примерно в {hm(arrive)}.",
             "kk": f"{round(km)} км, рөлде шамамен {dur(mins, 'kk')}; шамамен {hm(arrive)}-де жетесіз.",
             "en": f"{round(km)} km, about {dur(mins, 'en')} of driving; arrival around {hm(arrive)}."}[lang]
        if target in graph.coords:
            lon, lat = graph.coords[target]
            ss = sun.sunset(arrive.date(), lat, lon)
            if ss and arrive > ss:
                a += {"ru": f" Это после заката ({hm(ss)}): последний участок поедете в темноте.",
                      "kk": f" Бұл күн батқаннан кейін ({hm(ss)}): соңғы бөлікті қараңғыда жүресіз.",
                      "en": f" That is after sunset ({hm(ss)}): the last stretch will be in the dark."}[lang]
        return ans(a, [cr])
    return None


# ---------- главный ответ ----------
def answer_one(q, kb, trips, graph):
    lang = q.get("lang") if q.get("lang") in ("ru", "kk", "en") else "ru"
    text = q.get("question", "")
    ctx = q.get("context") or {}
    it, unsup = intents(text)
    places = [p for p in find_places(text, kb)]
    # 1) неподдерживаемые запросы: честный отказ с названием недостающего
    for u in ("contact", "weather", "hotel", "wifi"):
        if u in unsup:
            cits = []
            if u == "wifi" and places and places[0]["fields"].get("services"):
                cits = [f"kb:place:{places[0]['id']}#services"]
            return ans(L[u][lang], cits, True)
    if "now" in unsup and not places:
        return ans(L["now"][lang], [], True)
    if "now" in unsup and places and places[0]["type"] == "settlement":
        return ans(L["now"][lang], [], True)
    if "price" in unsup and "fee" not in it:
        return ans(L["price"][lang], [], True)
    # 2) вопросы о поездке: числа только из расчёта
    # если назван другой объект, чем цель поездки, отвечаем про него из базы, а не расчётом поездки
    trip_nodes = set()
    tr = trips.get(ctx.get("trip_id")) if ctx.get("trip_id") else None
    if tr:
        for d in tr.get("days", []):
            ns = [str(n) for n in d.get("nodes", [])]
            trip_nodes |= set(ns)
            if graph is not None:  # и все узлы, через которые проходит маршрут
                for a, b in zip(ns, ns[1:]):
                    for e in graph.shortest(a, b) or []:
                        trip_nodes |= {e.frm, e.to}
    if ctx.get("target"):
        trip_nodes.add(ctx["target"])
    other_place = places and not any(p.get("node") in trip_nodes for p in places[:1])
    if (ctx.get("trip_id") or ctx.get("target")) and graph is not None and not other_place:
        calc_it = [k for k in it if k in ("sunset", "fuel", "coverage", "vehicle", "when", "route", "distance")]
        if calc_it:
            r = calc_answer(text, lang, calc_it, ctx, trips, graph, kb)
            if r:
                return r
    # 3) «что посмотреть рядом»
    if "nearby" in it and not places:
        near = sorted([p for p in kb if p["type"] != "settlement" and p.get("distance_km")], key=lambda p: p["distance_km"])
        if near:
            p = near[0]
            return ans(pick_sentences(p["fields"]["description"].get(lang) or p["fields"]["description"]["ru"], "describe", lang),
                       [f"kb:place:{p['id']}#description"])
    if not places:
        return ans(L["no_place"][lang], [], True)
    p = places[0]
    name = p["names"].get(lang) or p["names"]["ru"]
    # порядок посещения: правило есть у Шопан-Аты и Бекет-Аты
    if "order" in it:
        withrule = [x for x in places if "сначала" in low((x["fields"].get("rules") or {}).get("ru", ""))]
        if withrule:
            p = withrule[-1] if len(withrule) > 1 else withrule[0]
            txt = (p["fields"]["rules"].get(lang) or p["fields"]["rules"]["ru"])
            return ans(pick_sentences(txt, "order", lang, 1), [f"kb:place:{x['id']}#rules" for x in withrule])
    order = [k for k in it if k in FIELD_FOR]
    if not order:
        # не поняли, что спрашивают: честный отказ вместо пересказа описания (калибровка отказа)
        return ans({"ru": f"В базе нет таких сведений о месте «{name}». Есть: описание, дорога, связь, безопасность и правила посещения.",
                    "kk": f"Базада «{name}» туралы мұндай мәлімет жоқ. Бар: сипаттама, жол, байланыс, қауіпсіздік және бару ережелері.",
                    "en": f"The database has no such information about '{name}'. Available: description, road, signal, safety and visiting rules."}[lang], [], True)
    if "vehicle" in order and "safety" not in order:
        order = ["vehicle"]
    for intent in order:
        field = FIELD_FOR[intent]
        cits = []
        parts = []
        if intent == "vehicle":
            for fld in ("road", "safety"):
                v = p["fields"].get(fld)
                if v:
                    parts.append(pick_sentences(v.get(lang) or v["ru"], "vehicle", lang, 2))
                    cits.append(f"kb:place:{p['id']}#{fld}")
        else:
            v = p["fields"].get(field)
            if v:
                parts.append(pick_sentences(v.get(lang) or v["ru"], intent, lang, 2 if intent != "describe" else 2))
                cits.append(f"kb:place:{p['id']}#{field}")
            if intent == "custom" and p["fields"].get("description"):
                cits.append(f"kb:place:{p['id']}#description")
        if parts:
            return ans(" ".join(parts), cits)
        return ans(L["no_field"][lang].format(what=WHAT[field][lang], place=name), [], True)
    return ans(L["no_place"][lang], [], True)


# ---------- базовый вариант для сравнения (ТЗ 9) ----------
def baseline_one(q, kb):
    """Поиск по ключевым словам без намерений и шаблонов: лучшее поле по пересечению слов, без отказа."""
    lang = q.get("lang") if q.get("lang") in ("ru", "kk", "en") else "ru"
    qt = set(t for t in tokens(q.get("question", "")) if len(t) > 2)
    best, cit = None, None
    for p in kb:
        for fld, v in p["fields"].items():
            txt = v.get(lang) or v.get("ru") or ""
            words = set(tokens(" ".join(place_names(p)) + " " + txt))
            s = len(qt & words)
            if best is None or s > best[0]:
                best, cit = (s, txt), f"kb:place:{p['id']}#{fld}"
    if not best or best[0] == 0:
        return ans("", [], True)
    return ans(best[1], [cit])
