import { useEffect, useState } from 'react';
import { clearAll, fetchHealth, saveProfile } from './api';
import type { Health, Lang, Profile as P } from './types';

const S = {
  ru: {
    car: 'Моя машина', drive4: 'Полный привод', drive2: 'Без полного привода', range: 'Запас хода на полном баке, км',
    carDesc: 'Марка, цвет, номер', carHint: 'Подставляется в форму поездки и в SOS.', group: 'Обычный состав группы', people: 'Человек', cars: 'Машин',
    contact: 'Близкий человек', contactHint: 'Кому отправлять план поездки. Хранится только на этом устройстве.', cName: 'Имя', cPhone: 'Телефон',
    lang: 'Язык', pkg: 'Офлайн-пакет', graph: 'Граф дорог', points: 'точек', roads: 'участков', date: 'Дата данных', unknown: 'не указана',
    offline: 'Расчёт и SOS работают без интернета.', noServer: 'Локальный сервер не отвечает.',
    about: 'О приложении', aboutText: 'SafeTrip Mangystau проверяет риски маршрута до выезда и помогает подготовить сообщение о помощи. Обстановка на маршруте может измениться: проверяйте её на месте.',
    sources: 'Источники: OpenStreetMap (ODbL), открытые путеводители. Пока используется учебный граф с приблизительными расстояниями.',
    privacy: 'Ваши данные (поездки, профиль, черновик SOS) хранятся только на этом устройстве и никуда не отправляются.',
    clear: 'Удалить мои данные', confirm: 'Точно удалить все поездки и профиль?', yes: 'Да, удалить', no: 'Отмена', cleared: 'Данные удалены.', saved: 'Сохраняется автоматически.',
  },
  kk: {
    car: 'Менің көлігім', drive4: 'Толық жетек', drive2: 'Толық жетек жоқ', range: 'Толық бакпен жүріс қоры, км',
    carDesc: 'Маркасы, түсі, нөмірі', carHint: 'Сапар формасына және SOS-қа қойылады.', group: 'Әдеттегі топ', people: 'Адам', cars: 'Көлік',
    contact: 'Жақын адам', contactHint: 'Сапар жоспарын кімге жіберу керек. Тек осы құрылғыда сақталады.', cName: 'Аты', cPhone: 'Телефон',
    lang: 'Тіл', pkg: 'Офлайн пакет', graph: 'Жол графы', points: 'нүкте', roads: 'бөлік', date: 'Дерек күні', unknown: 'көрсетілмеген',
    offline: 'Есептеу және SOS интернетсіз жұмыс істейді.', noServer: 'Жергілікті сервер жауап бермейді.',
    about: 'Қолданба туралы', aboutText: 'SafeTrip Mangystau жолға шықпас бұрын маршрут қауіптерін тексереді және көмек хабарламасын дайындауға көмектеседі. Жолдағы жағдай өзгеруі мүмкін: оны орнында тексеріңіз.',
    sources: 'Дереккөздер: OpenStreetMap (ODbL), ашық жол нұсқаулықтары. Әзірге қашықтықтары шамамен берілген оқу графы қолданылады.',
    privacy: 'Деректеріңіз (сапарлар, профиль, SOS жобасы) тек осы құрылғыда сақталады және ешқайда жіберілмейді.',
    clear: 'Деректерімді жою', confirm: 'Барлық сапарлар мен профильді жоясыз ба?', yes: 'Иә, жою', no: 'Болдырмау', cleared: 'Деректер жойылды.', saved: 'Автоматты түрде сақталады.',
  },
  en: {
    car: 'My vehicle', drive4: '4WD', drive2: 'No 4WD', range: 'Range on a full tank, km',
    carDesc: 'Make, colour, plate', carHint: 'Used in the trip form and in SOS.', group: 'Usual group', people: 'People', cars: 'Vehicles',
    contact: 'Emergency contact', contactHint: 'Who gets your trip plan. Stored only on this device.', cName: 'Name', cPhone: 'Phone',
    lang: 'Language', pkg: 'Offline package', graph: 'Road graph', points: 'points', roads: 'segments', date: 'Data date', unknown: 'not set',
    offline: 'Trip checks and SOS work without internet.', noServer: 'The local server is not responding.',
    about: 'About', aboutText: 'SafeTrip Mangystau checks route risks before you leave and helps you prepare a help message. Conditions on the route may change: check them on site.',
    sources: 'Sources: OpenStreetMap (ODbL), open travel guides. A training graph with approximate distances is used for now.',
    privacy: 'Your data (trips, profile, SOS draft) stays on this device and is not sent anywhere.',
    clear: 'Delete my data', confirm: 'Delete all trips and the profile?', yes: 'Yes, delete', no: 'Cancel', cleared: 'Data deleted.', saved: 'Saved automatically.',
  },
};

export default function Profile({ lang, setLang, profile, setProfile, onCleared }:
  { lang: Lang; setLang: (l: Lang) => void; profile: P; setProfile: (p: P) => void; onCleared: () => void }) {
  const t = S[lang];
  const [health, setHealth] = useState<Health | null | false>(null);
  const [ask, setAsk] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => { fetchHealth().then(setHealth).catch(() => setHealth(false)); }, []);
  const upd = (patch: Partial<P>) => { const p = { ...profile, ...patch }; setProfile(p); saveProfile(p); setDone(false); };
  const step = (k: 'people' | 'vehicles', d: number, max: number) => upd({ [k]: Math.min(max, Math.max(1, profile[k] + d)) });

  return (
    <div className="profile">
      <fieldset className="panel">
        <legend>{t.car}</legend>
        <div className="segmented" role="radiogroup" aria-label={t.car}>
          {(['4WD', '2WD'] as const).map((d) => (
            <button key={d} type="button" role="radio" aria-checked={profile.drive === d} onClick={() => upd({ drive: d })}>{d === '4WD' ? t.drive4 : t.drive2}</button>
          ))}
        </div>
        <label className="field">{t.range}<input inputMode="numeric" value={profile.range} onChange={(e) => upd({ range: e.target.value })} /></label>
        <label className="field">{t.carDesc}<input value={profile.car} onChange={(e) => upd({ car: e.target.value })} placeholder="Toyota Prado, белый, 123ABC12" /></label>
        <p className="hint">{t.carHint} {t.saved}</p>
      </fieldset>

      <fieldset className="panel">
        <legend>{t.group}</legend>
        {(['people', 'vehicles'] as const).map((k) => (
          <div className="stepper" key={k}>
            <span>{k === 'people' ? t.people : t.cars}</span>
            <button type="button" aria-label={`${k === 'people' ? t.people : t.cars} −`} disabled={profile[k] <= 1} onClick={() => step(k, -1, 30)}>−</button>
            <output>{profile[k]}</output>
            <button type="button" aria-label={`${k === 'people' ? t.people : t.cars} +`} onClick={() => step(k, 1, k === 'people' ? 30 : 10)}>+</button>
          </div>
        ))}
      </fieldset>

      <fieldset className="panel">
        <legend>{t.contact}</legend>
        <div className="grid2">
          <label className="field">{t.cName}<input value={profile.contactName} onChange={(e) => upd({ contactName: e.target.value })} autoComplete="off" /></label>
          <label className="field">{t.cPhone}<input type="tel" inputMode="tel" value={profile.contactPhone} onChange={(e) => upd({ contactPhone: e.target.value })} placeholder="+7 7xx xxx xx xx" autoComplete="off" /></label>
        </div>
        <p className="hint">{t.contactHint}</p>
      </fieldset>

      <fieldset className="panel">
        <legend>{t.lang}</legend>
        <div className="segmented three" role="radiogroup" aria-label={t.lang}>
          {([['kk', 'Қазақша'], ['ru', 'Русский'], ['en', 'English']] as [Lang, string][]).map(([l, n]) => (
            <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => setLang(l)} lang={l}>{n}</button>
          ))}
        </div>
      </fieldset>

      <fieldset className="panel">
        <legend>{t.pkg}</legend>
        {health === null ? <p className="muted">…</p> : health === false ? <p className="notice">{t.noServer}</p> : (<>
          <dl className="kv">
            <div><dt>{t.graph}</dt><dd>{health.nodes} {t.points}, {health.edges} {t.roads}</dd></div>
            <div><dt>{t.date}</dt><dd>{health.updated ?? t.unknown}</dd></div>
          </dl>
          <p className="ok-msg">{t.offline}</p>
        </>)}
      </fieldset>

      <fieldset className="panel">
        <legend>{t.about}</legend>
        <p>{t.aboutText}</p>
        <p className="hint">{t.sources}</p>
        <p className="hint">{t.privacy}</p>
        {!ask ? (
          <button type="button" className="danger" onClick={() => setAsk(true)}>{t.clear}</button>
        ) : (
          <div className="confirm" role="alert">
            <p>{t.confirm}</p>
            <div className="grid2">
              <button type="button" className="danger solid" onClick={() => { clearAll(); setAsk(false); setDone(true); onCleared(); }}>{t.yes}</button>
              <button type="button" className="secondary" onClick={() => setAsk(false)}>{t.no}</button>
            </div>
          </div>
        )}
        {done && <p className="ok-msg">{t.cleared}</p>}
      </fieldset>
    </div>
  );
}
