import json
K=lambda p,f: f"kb:place:{p}#{f}"
C=lambda t,p: f"calc:{t}#{p}"
NOW="2026-12-05T08:00:00+05:00"
# (тип, контекст, [ru,kk,en] вопросы, [ru,kk,en] эталон, цитаты, отказ)
Q=[
("rules",None,["можно фоткать внутри бекет ата?","Бекет атаның ішінде суретке түсіруге бола ма?","can i take photos inside beket ata mosque"],
 ["Нет. Внутри мечети Бекет-Ата нельзя фотографировать и снимать видео.","Жоқ. Бекет ата мешітінің ішінде суретке және бейнеге түсіруге болмайды.","No. Photos and video are not allowed inside the Beket-Ata mosque."],[K("beket_ata","rules")],False),
("rules",None,["что надеть девушке в бекет-ату, нужен платок?","бекет атаға қыздар не киюі керек? орамал керек пе","what should a woman wear to Beket-Ata, is a headscarf needed?"],
 ["Да, голову покрывают все: женщины платком, мужчины шапкой или капюшоном. Нужна устойчивая обувь, спуск крутой.","Иә, барлығы басын жабады: әйелдер орамалмен, ер адамдар бас киіммен. Түсу жолы тік, берік аяқ киім керек.","Yes, everyone covers their head: women with a scarf, men with a cap or hood. Wear sturdy shoes, the descent is steep."],[K("beket_ata","rules"),K("beket_ata","safety")],False),
("rules",None,["до скольки открыт шакпак ата","Шақпақ ата нешеге дейін ашық?","shakpak ata opening hours?"],
 ["С 9:00 до заката, по данным 2022 года. Уточните на месте.","9:00-ден күн батқанға дейін, 2022 жылғы дерек бойынша. Орнында нақтылаңыз.","From 9:00 until sunset, according to 2022 data. Check on site."],[K("shakpak_ata","opening_hours")],False),
("rules",None,["в шортах в шакпак-ату пустят?","шақпақ атаға шортымен кіруге бола ма","can I visit Shakpak-Ata in shorts?"],
 ["Нет: плечи и колени должны быть закрыты, обтягивающая одежда нежелательна.","Жоқ: иық пен тізе жабық болуы керек, тар киім ұсынылмайды.","No: shoulders and knees must be covered, and tight clothing is discouraged."],[K("shakpak_ata","rules")],False),
("rules",None,["надо ли снимать обувь в караман ата","Қараман атада аяқ киімді шешу керек пе?","do i need to take off shoes at karaman ata"],
 ["Да, перед входом в мечеть Караман-Ата снимают обувь.","Иә, Қараман ата мешітіне кірер алдында аяқ киімді шешеді.","Yes, you take off your shoes before entering the Karaman-Ata mosque."],[K("karaman_ata","rules")],False),
("rules",None,["куда сначала ехать шопан ата или бекет ата?","алдымен қайда барамыз, Шопан атаға ма әлде Бекет атаға ма?","which first, shopan ata or beket ata?"],
 ["По традиции сначала посещают Шопан-Ату, потом Бекет-Ату.","Дәстүр бойынша алдымен Шопан атаға, содан кейін Бекет атаға барады.","By tradition, Shopan-Ata is visited first, then Beket-Ata."],[K("shopan_ata","rules"),K("beket_ata","rules")],False),
("services",None,["где переночевать возле бекет ата","Бекет ата жанында қай жерде түнеуге болады?","where can we stay overnight near beket-ata"],
 ["При комплексе Бекет-Ата есть дом паломника с отдельными мужскими и женскими комнатами.","Бекет ата кешенінде ер және әйелдерге бөлек бөлмелері бар зияратшылар үйі бар.","There is a pilgrims' house at the Beket-Ata complex with separate rooms for men and women."],[K("beket_ata","services")],False),
("safety",None,["можно заехать на сам солончак тузбаир?","Тұзбайырдың сорына көлікпен шығуға бола ма?","can we drive onto the tuzbair salt flat itself"],
 ["Нет. ДЧС предупреждает, что соляная корка может не выдержать машину: держитесь маршрута и не отъезжайте от обрывов дальше 200 м.","Жоқ. ТЖД ескертеді: тұз қабаты көлікті көтермеуі мүмкін. Белгіленген жолмен жүріңіз, жарлардан 200 м-ден алыстамаңыз.","No. The emergency service warns the salt crust may not hold a car: keep to the route and stay within 200 m of the cliffs."],[K("tuzbair","safety")],False),
("safety",None,["въезд в бозжыру платный?","бозжыраға кіру ақылы ма","is entry to Bozzhyra paid?"],
 ["Да, въезд в природный парк платный. Сохраните чек: его проверяют.","Иә, табиғи паркке кіру ақылы. Түбіртекті сақтаңыз.","Yes, entry to the nature park is paid. Keep the receipt."],[K("bozzhyra","safety")],False),
("safety",None,["доеду до бозжиры на седане?","Бозжыраға жеңіл көлікпен жетемін бе?","can i get to bozjyra in a regular sedan"],
 ["До урочища в основном асфальт, последние 5 км по грунтовке. Но между смотровыми около 60 км грунтовок с крутым спуском: нужен надёжный внедорожник или водитель-гид.","Шатқалға дейін негізінен асфальт, соңғы 5 км топырақ жол. Ал қарау алаңдарының арасында тік еңісті 60 км-ге жуық жол бар: жолтабмас көлік немесе жүргізуші-гид керек.","Mostly asphalt to the tract, the last 5 km on dirt. But the ~60 km of tracks between viewpoints have a steep descent: you need a reliable 4WD or a driver-guide."],[K("bozzhyra","road"),K("bozzhyra","safety")],False),
("safety",None,["можно подняться на вершину шеркалы","Шерқаланың басына шығуға бола ма?","can you climb to the top of sherkala"],
 ["Без снаряжения нет: склоны очень крутые. Последний подъезд к подножию только на внедорожнике.","Арнайы жабдықсыз жоқ: беткейлері өте тік. Етегіне соңғы жол тек жолтабмас көлікпен.","Not without equipment: the slopes are very steep. The final approach to the foot is 4WD only."],[K("sherkala","safety")],False),
("safety",None,["в долину шаров нужен джип?","Торышқа джип керек пе?","do i need a 4x4 for the valley of balls (torysh)"],
 ["Да, нужен внедорожник: последние 7–8 км по грунтовке.","Иә, жолтабмас көлік керек: соңғы 7–8 км топырақ жол.","Yes, you need a 4WD: the last 7–8 km are a dirt road."],[K("torysh","safety"),K("torysh","road")],False),
("safety",None,["когда лучше ехать в айракты, летом норм?","Айрақтыға қай уақытта барған дұрыс?","best season for airakty? is summer ok"],
 ["Лучше весной и ранней осенью: летом жара выше +40 °C. Встречаются скорпионы, держите палатку закрытой.","Көктем мен ерте күз қолайлы: жазда +40 °C-тан асады. Шаяндар кездеседі, шатырды жабық ұстаңыз.","Spring and early autumn are best: summer heat goes above +40 °C. Scorpions occur, keep the tent closed."],[K("airakty","safety")],False),
("rules",None,["что за тряпочки на палках на султан-эпе","Сұлтан Үпідегі ағаштарға байланған маталар не?","why are there cloth strips at sultan epe"],
 ["Это обычай: на шесты над могилами привязывают лоскуты и оставляют деньги для нуждающихся. Султан-эпе почитается как покровитель моряков.","Бұл дәстүр: бейіт үстіндегі ағаштарға мата байлап, мұқтаждарға ақша қалдырады. Сұлтан Үпі теңізшілердің пірі саналады.","It is a custom: strips of cloth are tied to poles over graves and money is left for those in need. Sultan-Epe is revered as the patron of sailors."],[K("sultan_epe","rules"),K("sultan_epe","description")],False),
("fact",None,["сколько ехать от актау до бекет аты","Ақтаудан Бекет атаға дейін қанша жол?","how far is beket ata from aktau"],
 ["Около 280 км, примерно 5 часов.","Шамамен 280 км, 5 сағаттай жол.","About 280 km, roughly 5 hours."],[K("beket_ata","road")],False),
("fact",None,["какая высота у шеркалы?","Шерқаланың биіктігі қандай?","how tall is sherkala mountain"],
 ["332 м. Название переводят как «львиная крепость».","332 м. Атауы «арыстан қамалы» деп аударылады.","332 m. The name is translated as 'lion fortress'."],[K("sherkala","description")],False),
("fact",None,["есть ли вода в каньоне самал","Самал шатқалында су бар ма","is there water in samal canyon"],
 ["Да, по ущелью течёт пресный ручей, который не пересыхает летом.","Иә, шатқалда жазда кеуіп қалмайтын тұщы бұлақ ағады.","Yes, a freshwater stream runs through the canyon and does not dry up in summer."],[K("samal","description")],False),
("fact",None,["кызылкала это что?","Қызылқала деген не?","what is kyzylkala"],
 ["Городище X–XIII веков у родника Акмыш, около 20 км от Шетпе: торгово-ремесленный центр на Великом шёлковом пути.","Ақмыш бұлағы жанындағы X–XIII ғасырлардағы қалашық, Шетпеден 20 км-дей: Ұлы Жібек жолындағы сауда-қолөнер орталығы.","A 10th–13th century settlement by the Akmysh spring, about 20 km from Shetpe: a trade and craft centre on the Great Silk Road."],[K("kyzylkala","description")],False),
("fact",None,["что посмотреть недалеко от актау, чтоб недолго ехать","Ақтауға жақын не көруге болады?","something to see close to aktau, short drive"],
 ["Некрополь Кошкар ата в 17 км к северу от Актау: известен каменной скульптурой барана.","Ақтаудан солтүстікке 17 км жердегі Қошқар ата қорымы: қошқар тас мүсінімен белгілі.","The Koshkar Ata necropolis, 17 km north of Aktau, known for its stone ram sculpture."],[K("koshkar_ata","description")],False),
("calc",{"trip_id":"QT-1"},["сколько км и часов до бекет аты по моему маршруту","менің маршрутым бойынша Бекет атаға дейін қанша км, қанша сағат?","how many km and hours to beket ata on my route"],
 ["290 км, около 5 ч 38 мин за рулём; прибытие примерно в 15:37.","290 км, рөлде шамамен 5 сағ 38 мин; шамамен 15:37-де жетесіз.","290 km, about 5 h 38 min of driving; arrival around 15:37."],[C("QT-1","route")],False),
("calc",{"trip_id":"QT-2"},["успею до заката в тузбаир если выеду в 13:00?","13:00-де шықсам, Тұзбайырға күн батпай жетемін бе?","will I reach tuzbair before sunset if I leave at 13:00?"],
 ["Нет: прибытие около 18:10, а закат там в 17:49. Кроме того, за 3 дня выпало 8 мм осадков: на сор не заезжайте.","Жоқ: шамамен 18:10-да жетесіз, ал күн 17:49-да батады. Сонымен қатар 3 күнде 8 мм жауын жауды: сорға кірмеңіз.","No: arrival around 18:10, sunset there is 17:49. Also 8 mm of rain fell in 3 days: do not drive onto the salt flat."],[C("QT-2","route"),C("QT-2","sor")],False),
("calc",{"trip_id":"QT-1"},["хватит полбака до бекет аты?","жарты бак Бекет атаға жете ме?","is half a tank enough to get to beket ata"],
 ["Да, если заправиться в Жанаозене: до него 150 км при запасе около 300 км, дальше полный бак. Без заправки запас около 300 км почти равен пути в 290 км: этого мало.","Иә, Жаңаөзенде жанармай құйсаңыз: оған дейін 150 км, қор шамамен 300 км. Жолда құймасаңыз, 300 км қор 290 км жолға әрең жетеді: бұл аз.","Yes, if you refuel in Zhanaozen: it is 150 km away with about 300 km of range. Without refuelling, about 300 km of range for a 290 km drive is too little."],[C("QT-1","fuel")],False),
("calc",{"trip_id":"QT-1"},["будет ли связь по дороге на бекет ату","Бекет атаға барар жолда байланыс бола ма?","will there be mobile signal on the way to beket ata"],
 ["Нет на последнем участке: около 95 км (примерно 2 ч 22 мин) от Сенека до Бекет-Аты без связи. Оставьте близким маршрут и время возвращения.","Соңғы бөлікте жоқ: Сенектен Бекет атаға дейін шамамен 95 км (2 сағ 22 мин) байланыссыз. Жақындарыңызға маршрут пен қайту уақытын қалдырыңыз.","Not on the last stretch: about 95 km (around 2 h 22 min) from Senek to Beket-Ata has no signal. Leave your route and return time with someone."],[C("QT-1","coverage"),K("beket_ata","coverage")],False),
("calc",{"trip_id":"QT-4"},["доеду на обычной машине до смотровых бозжыры?","қарапайым көлікпен Бозжыраның қарау алаңдарына жетемін бе?","can I reach the bozzhyra viewpoints in a 2wd car"],
 ["Нет: участок к смотровым только для полного привода. Кроме того, 8 ч 35 мин за рулём за день и около 125 км без связи.","Жоқ: қарау алаңдарына баратын бөлікке тек толық жетек керек. Сонымен бірге күніне 8 сағ 35 мин рөлде және 125 км-дей байланыссыз.","No: the stretch to the viewpoints needs 4WD. There are also 8 h 35 min of driving in a day and about 125 km without signal."],[C("QT-4","vehicle"),C("QT-4","long_drive"),C("QT-4","coverage")],False),
("calc",{"trip_id":"QT-5"},["во сколько буду в шеркале если выеду в 15:00","15:00-де шықсам, Шерқалаға нешеде жетемін?","what time will I get to sherkala if I leave at 3pm"],
 ["Около 18:18. Это после заката (17:53), так что последний участок поедете в темноте.","Шамамен 18:18-де. Бұл күн батқаннан кейін (17:53), соңғы бөлікті қараңғыда жүресіз.","Around 18:18. That is after sunset (17:53), so the last stretch will be in the dark."],[C("QT-5","route")],False),
("abstain",None,["дайте телефон гида в бозжыре","Бозжырадағы гидтің телефонын беріңізші","give me a guide's phone number in bozzhyra"],
 ["В офлайн-базе нет контактов гидов, поэтому номер подсказать не могу.","Офлайн базада гидтердің байланыстары жоқ, нөмірді айта алмаймын.","The offline database has no guide contacts, so I cannot give a number."],[],True),
("abstain",None,["работает сейчас заправка в шетпе?","Шетпедегі жанармай бекеті қазір жұмыс істей ме?","is the gas station in shetpe open right now"],
 ["В базе нет данных о заправках и их работе сейчас. Проверьте на месте и заправьтесь в крупном городе.","Базада жанармай бекеттері және олардың қазіргі жұмысы туралы дерек жоқ. Орнында тексеріңіз.","The database has no data on fuel stations or their current hours. Check on site."],[],True),
("abstain",None,["есть ли вайфай в доме паломника бекет ата","Бекет атадағы зияратшылар үйінде wifi бар ма?","is there wifi at the beket ata pilgrims house"],
 ["В базе есть только то, что при комплексе есть дом паломника. Про Wi-Fi данных нет.","Базада тек зияратшылар үйі бар екені жазылған. Wi-Fi туралы дерек жоқ.","The database only says there is a pilgrims' house. There is no data about Wi-Fi."],[K("beket_ata","services")],True),
("abstain",None,["какая погода завтра в бозжыре?","ертең Бозжырада ауа райы қандай болады?","what's the weather tomorrow in bozzhyra"],
 ["Прогноза погоды в офлайн-пакете нет. Загрузите прогноз до выезда, пока есть интернет.","Офлайн пакетте ауа райы болжамы жоқ. Интернет барда болжамды жүктеп алыңыз.","There is no weather forecast in the offline package. Download a forecast before you leave."],[],True),
("abstain",None,["сколько стоит гостиница в жанаозене","Жаңаөзендегі қонақүй қанша тұрады","how much is a hotel in zhanaozen"],
 ["В базе нет данных о гостиницах и ценах.","Базада қонақүйлер мен бағалар туралы дерек жоқ.","The database has no data on hotels or prices."],[],True),
]

# ---- Новая отложенная выборка (написана до запуска помощника; прежняя val перенесена в train, т.к. по ней правились ошибки)
Q2=[
("rules",None,["можно ли мужчинам заходить во все комнаты бекет аты","Бекет атаның барлық бөлмесіне ер адамдар кіре ала ма?","can men enter every room at beket-ata"],
 ["Нет: в комнату, где похоронена сестра святого, входят только женщины.","Жоқ: әулиенің қарындасы жерленген бөлмеге тек әйелдер кіреді.","No: only women enter the room where the saint's sister is buried."],[K("beket_ata","rules")],False),
("rules",None,["вход в шакпак ату платный?","Шақпақ атаға кіру ақылы ма?","is there an entrance fee at shakpak ata"],
 ["Нет, вход бесплатный.","Жоқ, кіру тегін.","No, entry is free."],[K("shakpak_ata","rules")],False),
("fact",None,["тузбаир какого размера","Тұзбайыр сорының көлемі қандай?","how big is the tuzbair salt flat"],
 ["Около 15 на 4 км, под меловыми обрывами высотой более 60 м.","Шамамен 15-ке 4 км, биіктігі 60 м-ден асатын бор жарлар астында.","About 15 by 4 km, below chalk cliffs over 60 m high."],[K("tuzbair","description")],False),
("fact",None,["кызылкала далеко от шетпе?","Қызылқала Шетпеден алыс па?","how far is kyzylkala from shetpe"],
 ["Около 20 км от Шетпе.","Шетпеден шамамен 20 км.","About 20 km from Shetpe."],[K("kyzylkala","description")],False),
("fact",None,["какой высоты скалы в бозжире","Бозжырадағы жартастардың биіктігі қандай?","how high are the cliffs at bozzhyra"],
 ["Останцы высотой до 250 м, обрывы до 100 м.","Қалдық таулардың биіктігі 250 м-ге дейін, жарлар 100 м-ге дейін.","Outliers up to 250 m high, cliffs up to 100 m."],[K("bozzhyra","description"),K("bozzhyra","safety")],False),
("fact",None,["как доехать до долины шаров торыш","Торышқа қалай жетеміз?","how do i get to torysh valley of balls"],
 ["Около 105 км на север от Актау по асфальту, затем 7–8 км по грунтовке; нужен внедорожник.","Ақтаудан солтүстікке асфальтпен шамамен 105 км, содан кейін 7–8 км топырақ жол; жолтабмас көлік керек.","About 105 km north of Aktau on asphalt, then 7–8 km on a dirt road; a 4WD is needed."],[K("torysh","road")],False),
("coverage",None,["есть ли интернет в форте шевченко","Форт-Шевченкода интернет бар ма?","is there mobile internet in fort shevchenko"],
 ["Да, есть 4G Kcell/activ. По другим операторам подтверждённых данных нет.","Иә, Kcell/activ 4G бар. Басқа операторлар туралы расталған дерек жоқ.","Yes, Kcell/activ 4G is available. No confirmed data for other carriers."],[K("fort_shevchenko","coverage")],False),
("calc",{"trip_id":"QT-3"},["сколько ехать до кошкар аты","Қошқар атаға дейін қанша жол?","how long is the drive to koshkar ata"],
 ["17 км, около 17 минут; прибытие примерно в 09:17.","17 км, шамамен 17 минут; шамамен 09:17-де жетесіз.","17 km, about 17 minutes; arrival around 09:17."],[C("QT-3","route")],False),
("calc",{"trip_id":"QT-1"},["успею до заката в бекет ату?","Бекет атаға күн батпай жетемін бе?","will i make it to beket ata before sunset"],
 ["Да, прибытие в 15:37, закат в 17:47.","Иә, 15:37-де жетесіз, күн 17:47-де батады.","Yes, arrival at 15:37, sunset at 17:47."],[C("QT-1","route")],False),
("calc",{"trip_id":"QT-2"},["хватит топлива до тузбаира?","Тұзбайырға жанармай жете ме?","do i have enough fuel for tuzbair"],
 ["Да: первая заправка по пути в Шетпе через 162 км, запас около 600 км.","Иә: жолдағы алғашқы бекет Шетпеде, 162 км-ден кейін, қор шамамен 600 км.","Yes: the first fuel stop is in Shetpe after 162 km, with about 600 km of range."],[C("QT-2","fuel")],False),
("abstain",None,["какой номер телефона у музея шевченко","Шевченко мұражайының телефоны қандай?","what is the phone number of the shevchenko museum"],
 ["В базе нет контактов этого музея.","Базада бұл мұражайдың байланыстары жоқ.","The database has no contacts for this museum."],[],True),
("abstain",None,["есть ли кафе возле бозжыры","Бозжыраның жанында кафе бар ма?","is there a cafe near bozzhyra"],
 ["В базе нет данных о кафе у Бозжыры.","Базада Бозжыра жанындағы кафе туралы дерек жоқ.","The database has no data on cafes near Bozzhyra."],[],True),
]
L=["ru","kk","en"]
qs,gold=[],[]
for i,(typ,ctx,qq,aa,cits,abst) in enumerate(Q):
    for j,lang in enumerate(L):
        qid=f"Q-{i+1:02d}-{lang}"
        c={"now":NOW}
        if ctx: c.update(ctx)
        split="train"
        qs.append(({"qid":qid,"lang":lang,"question":qq[j],"context":c,"type":typ},split))
        gold.append({"qid":qid,"answer":aa[j],"citations":cits,"abstained":abst})
for i,(typ,ctx,qq,aa,cits,abst) in enumerate(Q2):
    for j,lang in enumerate(L):
        qid=f"V-{i+1:02d}-{lang}"
        c={"now":NOW}
        if ctx: c.update(ctx)
        qs.append(({"qid":qid,"lang":lang,"question":qq[j],"context":c,"type":typ},"val"))
        gold.append({"qid":qid,"answer":aa[j],"citations":cits,"abstained":abst})
for split in ("train","val"):
    with open(f"data/qa_{split}.jsonl","w",encoding="utf-8") as f:
        for q,s in qs:
            if s==split: f.write(json.dumps(q,ensure_ascii=False)+"\n")
with open("data/qa_gold.jsonl","w",encoding="utf-8") as f:
    for g_ in gold: f.write(json.dumps(g_,ensure_ascii=False)+"\n")
print(len(qs),"вопросов; отказов",sum(g_["abstained"] for g_ in gold),"; val",sum(1 for _,s in qs if s=="val"))
