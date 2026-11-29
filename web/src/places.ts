import type { Lang } from './types';
type L = Record<Lang, string>;
export interface Place { id: 'bozzhyra' | 'tuzbair' | 'beket'; name: L; km: number; kind: 'nature' | 'sacred'; warn: L; facts: Record<Lang, string[]>; source: string; sourceName: string; date: string }
/** Факты пересказаны из указанных источников (прочитаны 28.11.2026). Проверить до сдачи. */
export const places: Place[] = [
  { id: 'bozzhyra', km: 270, kind: 'nature',
    name: { ru: 'Бозжыра', kk: 'Бозжыра', en: 'Bozzhyra' },
    warn: { ru: 'Нужен внедорожник', kk: 'Жолтандамайтын көлік керек', en: '4WD needed' },
    facts: {
      ru: ['Известняковые обрывы и останцы на западном краю плато Устюрт.', 'До смотровых площадок грунтовки с крутым спуском.', 'Источник сообщает, что нужно разрешение. Уточните до выезда.'],
      kk: ['Үстірттің батыс шетіндегі әктас жарлар мен жеке таулар.', 'Қарау алаңдарына тік еңісті топырақ жолдар апарады.', 'Дереккөз бойынша рұқсат қажет. Шықпас бұрын нақтылаңыз.'],
      en: ['Limestone cliffs and outliers on the western edge of the Ustyurt plateau.', 'Viewpoints are reached by dirt tracks with a steep descent.', 'The source says a permit is needed. Confirm before you go.'] },
    source: 'https://www.advantour.com/rus/kazakhstan/mangystau/bozzhyra.htm', sourceName: 'Advantour', date: '2026-11-28' },
  { id: 'tuzbair', km: 270, kind: 'nature',
    name: { ru: 'Тузбаир', kk: 'Тұзбайыр', en: 'Tuzbair' },
    warn: { ru: 'Вязкий солончак', kk: 'Батпақты сор', en: 'Soft salt flat' },
    facts: {
      ru: ['Солончак под меловыми обрывами высотой более 60 м.', 'Вглубь солончака грунт мягкий, тяжёлая машина может застрять.', 'Не отъезжайте от скал дальше 200 м.'],
      kk: ['Биіктігі 60 метрден асатын борлы жарлар астындағы сор.', 'Сордың ішкі жағы жұмсақ, ауыр көлік батып қалуы мүмкін.', 'Жартастардан 200 метрден артық алыстамаңыз.'],
      en: ['A salt flat below chalk cliffs more than 60 m high.', 'The ground gets soft further out and heavy vehicles can get stuck.', 'Do not drive more than 200 m from the cliffs.'] },
    source: 'https://www.advantour.com/rus/kazakhstan/mangystau/tuzbair.htm', sourceName: 'Advantour', date: '2026-11-28' },
  { id: 'beket', km: 285, kind: 'sacred',
    name: { ru: 'Бекет-Ата', kk: 'Бекет ата', en: 'Beket-Ata' },
    warn: { ru: 'Святыня, есть правила', kk: 'Киелі орын, ережесі бар', en: 'Sacred site, rules apply' },
    facts: {
      ru: ['Подземная мечеть и некрополь на плато Устюрт.', 'Внутри мечети нельзя фотографировать и снимать видео.', 'Дорога занимает около пяти часов.'],
      kk: ['Үстірттегі жерасты мешіті мен қорым.', 'Мешіт ішінде суретке және бейнеге түсіруге болмайды.', 'Жол шамамен бес сағат алады.'],
      en: ['An underground mosque and necropolis on the Ustyurt plateau.', 'Photos and video are not allowed inside the mosque.', 'The drive takes about five hours.'] },
    source: 'https://tengrinews.kz/my-country/mesto-kuda-ne-vse-mogut-doehat-podzemnaya-mechet-beket-ata-402071/', sourceName: 'Tengrinews, 2020', date: '2026-11-28' },
];
