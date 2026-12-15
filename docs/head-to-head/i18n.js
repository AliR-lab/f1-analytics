/* =====================================================================
   i18n.js: every text of the "Cara a cara" page, by language.

   - ES is the reference. EN and FR have the same keys; a key missing in EN/FR
     falls back to ES (H2H.t), so a text that does not fit can stay in Spanish.
   - Static HTML uses data-i18n="key" (inner HTML) and data-i18n-attr="attr:key".
   - Scripts use H2H.t("key", { n: 3 }): {n} placeholders are replaced.
   - countries / gp: names shown for the data ids (nationalityCountryId, bestGP).
   ===================================================================== */
(function () {
  "use strict";

  var ES = {
    doc_title: "Cara a cara · Still Point Lab",
    meta_desc: "Los 27 pilotos del estudio, ficha a ficha o frente a frente: ritmo, percances, remontadas, hitos, trazados y palmarés.",

    // Page header and selector
    eyebrow: "CARA A CARA",
    h1: "Cara a cara",
    sub: "Piloto a piloto, con datos",
    help: "Elige uno y mira su ficha, o hasta cuatro para enfrentarlos.",
    drivers_list: "Pilotos",
    chip_none: "ELIGE UN PILOTO",
    chip_one: "FICHA",
    chip_many: "CARA A CARA · {n}",
    free_slots: "Puedes añadir {n} más",
    full_slots: "Completo: toca uno para quitarlo",
    remove: "Quitar a {name}",
    pick_rivals: "Elige hasta tres rivales",
    empty_title: "Elige un piloto a la izquierda",
    empty_sub: "Uno para ver su ficha; de dos a cuatro para enfrentarlos.",
    loading: "Cargando datos…",
    load_error: "No se han podido cargar los datos. Recarga la página.",
    foot_data: "Datos: <a href=\"https://github.com/f1db/f1db\" target=\"_blank\" rel=\"noopener\">F1DB (CC BY 4.0)</a>",
    foot_note: "Proyecto personal, sin relación con la Fórmula 1",
    foot_art: "Ilustraciones: Alicia Reig Santamaría, creadas con IA",

    // Card: front
    rank_eyebrow: "#{n} DEL RANKING",
    seasons_line: "{n} temporadas ({a}–{b})",
    races_line: "{n} carreras",
    road: "SU CAMINO",
    blurb: "EN POCAS PALABRAS",
    pending_blurb: "Texto pendiente.",
    pending_quote: "Frase pendiente.",
    flip: "Dar la vuelta",
    q_open: "«", q_close: "»",
    show_tr: "Ver traducción", tr_head: "Traducción",

    // Ritmo
    s_ritmo: "RITMO",
    ritmo_title: "Su evolución, temporada a temporada",
    ritmo_lead: "Su puntuación al cierre de cada temporada: sube al superar a sus compañeros y baja al quedar por detrás, según el nivel de cada rival.",
    quali: "Qualy",
    race: "Carrera",
    session_switch: "Cambiar entre qualy y carrera",
    peak: "Pico {v} ({y})",
    best_stage: "Mejor etapa",
    no_curve: "Sin datos de Elo",
    ritmo_how: "Cómo se calcula, en el <a href=\"../drivers/report.html\">informe de pilotos</a>.",
    chart_aria: "Elo por temporada de {name}",

    // Percances
    s_percances: "PERCANCES",
    perc_title: "Cuando el domingo se tuerce",
    perc_lead: "Qué porcentaje de sus carreras terminó antes de tiempo por accidentes, averías o problemas de salud.",
    accidents: "Accidentes",
    setbacks: "Contratiempos",
    acc_sub: "{a} sin contacto · {b} con contacto",
    set_sub: "{a} por averías · {b} por salud",
    acc_rank: "#{n} con más choques",
    set_rank: "#{n} con menos suerte",

    // Remontadas
    s_remontadas: "REMONTADAS",
    rem_title: "De la parrilla a la bandera a cuadros",
    rem_lead: "Su mayor remontada, sus victorias saliendo desde la pole y los puestos que gana o pierde de media entre la salida y la meta.",
    best_comeback: "Su mejor\nremontada",
    pole_to_win: "De la pole\na la victoria",
    balance: "Balance de\nposiciones",
    poles_of: "{a} de sus {b} poles",
    balance_sub: "Puestos ganados o perdidos de media en las carreras que terminó.",
    rank_comebacks: "en remontadas",
    rank_poles: "en convertir poles",
    bayes_rank: "Puesto calculado con ajuste bayesiano",

    // Hitos
    s_hitos: "HITOS",
    hitos_title: "¿Qué edad tenía cuando…?",
    age_win: "Ganó una carrera",
    age_pole: "Logró una pole",
    age_title: "Ganó un Mundial",
    years: "{n} años",
    age_title_none: "Primer Mundial",
    no_titles: "Ninguno",

    // Trazados
    s_trazados: "TRAZADOS",
    tra_title: "¿En qué pistas se imponía?",
    street: "Urbanos",
    permanent: "Permanentes",
    races_of: "{a} de {b} carreras",
    rank_street: "en urbanos",
    rank_perm: "en permanentes",
    bayes_short: "Ajuste bayesiano",

    // Palmarés
    s_palmares: "PALMARÉS",
    pal_title: "Sus motivos para celebrar",
    pal_lead: "Victorias, podios, poles y vueltas rápidas como porcentaje de las carreras que disputó.",
    wins: "Victorias",
    podiums: "Podios",
    poles: "Poles",
    fastest_laps: "Vueltas rápidas",
    titles_one: "🏆 {n} título mundial en {s} temporadas",
    titles_many: "🏆 {n} títulos mundiales en {s} temporadas",

    // Bayesian info cards (ficha)
    bayes_head: "Ajuste bayesiano",
    close: "Cerrar",
    info: "Más información",
    bayes_pole_card: "El % es el real; solo ajustamos el puesto. Para que una única pole ganada no ponga a nadie por delante de quien tiene decenas, sumamos 10 poles de referencia con la tasa media del grupo. Cuantas más poles reales tiene, menos pesa el ajuste. El 10 es una decisión del método.",
    bayes_tra_card: "El % es el real; solo ajustamos el puesto. Ganar 2 de 2 dice menos que ganar 15 de 37, así que sumamos 10 carreras de referencia con la tasa media del grupo en ese tipo de circuito. Cuantas más ha disputado, menos pesa el ajuste. El 10 es una decisión del método.",

    // ---------- Head to head (2-4 drivers) ----------
    winner: "Ganador",
    tab_ritmo: "Ritmo", tab_percances: "Percances", tab_remontadas: "Remontadas",
    tab_hitos: "Hitos", tab_trazados: "Trazados", tab_palmares: "Palmarés",
    how_label: "¿Cómo se calcula?",
    how_hide: "Ocultar cómo se calcula",
    more_info: "Más info",
    soon: "<strong>Próximamente…</strong> quién domina bajo la lluvia y quién gana o defiende posiciones en la primera vuelta.",

    c_ritmo_title: "Su evolución, temporada a temporada",
    c_ritmo_lead: "Sus mejores épocas, frente a frente, aunque sean de generaciones distintas.",
    how_ritmo: "El Elo sube cuando un piloto gana a su compañero y baja cuando pierde, y gana más puntos si el compañero era fuerte. Así, temporada a temporada, se puede comparar a pilotos de equipos y épocas distintas.",
    year: "Año",
    season: "Temporada",
    axis_help: "<strong>Año</strong>: cada temporada en su año real.<br><strong>Temporada</strong>: 1.ª, 2.ª, 3.ª… de su carrera, para comparar épocas.",
    season_tick: "T{n}",
    no_curve_short: "{name} (sin curva)",

    c_perc_title: "¿A quién se le tuerce más el domingo?",
    c_perc_lead: "Porcentaje de carreras que no terminó por accidentes, averías o problemas de salud.",
    how_percances: "Accidentes: abandonos por accidente, trompo o colisión con otro coche. Contratiempos: averías del coche y problemas de salud (lesión, agotamiento, indisposición). Las retiradas voluntarias y las descalificaciones no cuentan.",
    acc_lead: "Individuales o con otros coches",
    set_lead: "Averías o problemas de salud",

    c_rem_title: "¿Quién gana más terreno?",
    c_rem_lead: "Su mayor remontada, las poles que convirtió en victoria y los puestos que gana de media.",
    how_remontadas: "Puestos ganados: salida menos llegada, solo en carreras terminadas (la media depende mucho de desde dónde sales). Poles convertidas: se enseña el dato real; la 🏁 se decide con ajuste bayesiano, para que quien tiene muy pocas poles no gane por casualidad.",
    q_best: "¿Quién firma la mayor remontada?",
    q_poles: "¿Quién convierte más poles en victorias?",
    q_avg: "¿Quién gana más posiciones de media?",
    avg_lead: "Puestos ganados o perdidos de media en las carreras que terminó cada piloto.",
    poles_short: "{a} de {b} poles",
    bayes_ranking: "Ranking con ajuste bayesiano",

    c_hitos_title: "¿Quién llegó antes a lo más alto?",
    c_hitos_lead: "Edad en su primera victoria, su primera pole y su primer título. Brilla el más joven.",
    how_hitos: "Edad en años cumplidos: desde su nacimiento hasta el día de la carrera; para el título, hasta la última carrera de esa temporada. En el juego, «27» quiere decir «con 27 años»: hasta el día antes de cumplir 28.",
    first_win: "Primera victoria",
    first_pole: "Primera pole",
    first_title: "Primer título",
    years_unit: "años",
    age_game: "A tu edad, ellos ya…",
    your_age: "Tu edad",
    your_age_long: "Escribe tu edad",
    age_line: "tenía {w}, {p} y {t}.",
    win_1: "victoria", win_n: "victorias",
    pole_1: "pole", pole_n: "poles",
    title_1: "título", title_n: "títulos",
    age_total: "De los 27, {n} ya habían ganado alguna carrera con {a} años.",

    c_tra_title: "¿Quién reinaba en cada tipo de circuito?",
    how_trazados: "Urbanos según F1DB (Mónaco, Singapur, Bakú, Yeda, Las Vegas, Albert Park, Montreal…). Debajo de cada porcentaje va el número de carreras, porque un 100 % con dos carreras engaña.",
    perm_short: "Perman.",
    races_short: "{a} de {b}",
    bayes_winner: "Ganador según ajuste bayesiano",

    c_pal_title: "¿Quién celebró más?",
    c_pal_lead: "Victorias, podios y poles por carrera.",
    how_palmares: "Cada dato es el número de veces dividido entre las carreras que salió.",
    world_titles: "Títulos mundiales",
    by_race: "Por carrera (%)",
    totals: "Totales",

    // Bayesian info cards (head to head)
    bayes_pole_cmp: "El % es el real; el ajuste solo decide quién se lleva la 🏁. Para que una única pole ganada no ponga a nadie por delante de quien tiene decenas, sumamos 10 poles de referencia con la tasa media del grupo. Cuantas más poles reales tiene, menos pesa el ajuste. El 10 es una decisión del método.",
    bayes_tra_cmp: "El % es el real; el ajuste solo decide quién se lleva la 🏁. Ganar 2 de 2 dice menos que ganar 15 de 37, así que sumamos 10 carreras de referencia con la tasa media del grupo en ese tipo de circuito. Cuantas más ha disputado, menos pesa el ajuste. El 10 es una decisión del método."
  };

  var EN = {
    doc_title: "Head to head · Still Point Lab",
    meta_desc: "The 27 drivers of the study, card by card or side by side: pace, mishaps, comebacks, milestones, circuits and honours.",

    // Page header and selector
    eyebrow: "HEAD TO HEAD",
    h1: "Head to head",
    sub: "Driver by driver, with data",
    help: "Pick one to see their card, or up to four to compare them.",
    drivers_list: "Drivers",
    chip_none: "PICK A DRIVER",
    chip_one: "CARD",
    chip_many: "HEAD TO HEAD · {n}",
    free_slots: "You can add {n} more",
    full_slots: "Full: tap one to remove it",
    remove: "Remove {name}",
    pick_rivals: "Pick up to three rivals",
    empty_title: "Pick a driver on the left",
    empty_sub: "One to see their card; two to four to compare them.",
    loading: "Loading data…",
    load_error: "The data could not be loaded. Reload the page.",
    foot_data: "Data: <a href=\"https://github.com/f1db/f1db\" target=\"_blank\" rel=\"noopener\">F1DB (CC BY 4.0)</a>",
    foot_note: "Personal project, not affiliated with Formula 1",
    foot_art: "Illustrations: Alicia Reig Santamaría, made with AI",

    // Card: front
    rank_eyebrow: "#{n} IN THE RANKING",
    seasons_line: "{n} seasons ({a}–{b})",
    races_line: "{n} races",
    road: "THEIR ROAD",
    blurb: "IN A NUTSHELL",
    pending_blurb: "Text pending.",
    pending_quote: "Quote pending.",
    flip: "Flip",
    q_open: "“", q_close: "”",
    show_tr: "Show translation", tr_head: "Translation",

    // Ritmo
    s_ritmo: "PACE",
    ritmo_title: "Their rise, season by season",
    ritmo_lead: "Their rating at the end of each season: it rises when they beat their teammates and falls when they finish behind, weighted by each rival's level.",
    quali: "Quali",
    race: "Race",
    session_switch: "Switch between qualifying and race",
    peak: "Peak {v} ({y})",
    best_stage: "Best stretch",
    no_curve: "No Elo data",
    ritmo_how: "How it is calculated, in the <a href=\"../drivers/report.html\">drivers report</a>.",
    chart_aria: "Elo rating per season for {name}",

    // Percances
    s_percances: "MISHAPS",
    perc_title: "When Sunday goes wrong",
    perc_lead: "Share of their races that ended early because of accidents, breakdowns or health problems.",
    accidents: "Accidents",
    setbacks: "Setbacks",
    acc_sub: "{a} solo · {b} contact",
    set_sub: "{a} breakdowns · {b} health",
    acc_rank: "#{n} for most crashes",
    set_rank: "#{n} for worst luck",

    // Remontadas
    s_remontadas: "COMEBACKS",
    rem_title: "From the grid to the chequered flag",
    rem_lead: "Their biggest comeback, their wins from pole and the places they gain or lose on average between start and finish.",
    best_comeback: "Best\ncomeback",
    pole_to_win: "From pole\nto victory",
    balance: "Places\nbalance",
    poles_of: "{a} of their {b} poles",
    balance_sub: "Average places gained or lost in the races they finished.",
    rank_comebacks: "for comebacks",
    rank_poles: "for converting poles",
    bayes_rank: "Rank calculated with a Bayesian adjustment",

    // Hitos
    s_hitos: "FIRSTS",
    hitos_title: "How old were they when…?",
    age_win: "Won a race",
    age_pole: "Took a pole",
    age_title: "Won a title",
    years: "{n} years",
    age_title_none: "First title",
    no_titles: "None",

    // Trazados
    s_trazados: "CIRCUITS",
    tra_title: "Which tracks suited them?",
    street: "Street",
    permanent: "Permanent",
    races_of: "{a} of {b} races",
    rank_street: "on street",
    rank_perm: "on permanent",
    bayes_short: "Bayesian adjustment",

    // Palmarés
    s_palmares: "HONOURS",
    pal_title: "Their reasons to celebrate",
    pal_lead: "Wins, podiums, poles and fastest laps as a share of the races they started.",
    wins: "Wins",
    podiums: "Podiums",
    poles: "Poles",
    fastest_laps: "Fastest laps",
    titles_one: "🏆 {n} world title in {s} seasons",
    titles_many: "🏆 {n} world titles in {s} seasons",

    // Bayesian info cards (ficha)
    bayes_head: "Bayesian adjustment",
    close: "Close",
    info: "More information",
    bayes_pole_card: "The % is the real one; only the rank is adjusted. So that a single converted pole does not put anyone ahead of drivers with dozens, we add 10 reference poles at the group's average rate. The more real poles a driver has, the less the adjustment weighs. The 10 is a choice of the method.",
    bayes_tra_card: "The % is the real one; only the rank is adjusted. Winning 2 of 2 says less than winning 15 of 37, so we add 10 reference races at the group's average rate on that type of circuit. The more races a driver has, the less the adjustment weighs. The 10 is a choice of the method.",

    // ---------- Head to head (2-4 drivers) ----------
    winner: "Winner",
    tab_ritmo: "Pace", tab_percances: "Mishaps", tab_remontadas: "Comebacks",
    tab_hitos: "Firsts", tab_trazados: "Circuits", tab_palmares: "Honours",
    how_label: "How is it calculated?",
    how_hide: "Hide how it is calculated",
    more_info: "More info",
    soon: "<strong>Coming soon…</strong> who rules in the rain and who gains or defends places on the first lap.",

    c_ritmo_title: "Their rise, season by season",
    c_ritmo_lead: "Their best years, side by side, even across generations.",
    how_ritmo: "The Elo rating rises when a driver beats their teammate and falls when they lose, and a win is worth more against a strong teammate. That makes it possible to compare drivers from different teams and eras, season by season.",
    year: "Year",
    season: "Season",
    axis_help: "<strong>Year</strong>: each season in its real year.<br><strong>Season</strong>: 1st, 2nd, 3rd… of their career, to compare eras.",
    season_tick: "S{n}",
    no_curve_short: "{name} (no curve)",

    c_perc_title: "Whose Sunday goes wrong most often?",
    c_perc_lead: "Share of races not finished because of accidents, breakdowns or health problems.",
    how_percances: "Accidents: retirements from a crash, a spin or a collision with another car. Setbacks: car breakdowns and health problems (injury, exhaustion, illness). Voluntary withdrawals and disqualifications do not count.",
    acc_lead: "Alone or with other cars",
    set_lead: "Breakdowns or health problems",

    c_rem_title: "Who gains the most ground?",
    c_rem_lead: "Their biggest comeback, the poles they turned into wins and the places they gain on average.",
    how_remontadas: "Places gained: start minus finish, only in races finished (the average depends a lot on where you start). Poles converted: the real figure is shown; the 🏁 is decided with a Bayesian adjustment, so that a driver with very few poles does not win by chance.",
    q_best: "Who made the biggest comeback?",
    q_poles: "Who turns more poles into wins?",
    q_avg: "Who gains more places on average?",
    avg_lead: "Average places gained or lost in the races each driver finished.",
    poles_short: "{a} of {b} poles",
    bayes_ranking: "Ranking with a Bayesian adjustment",

    c_hitos_title: "Who reached the top first?",
    c_hitos_lead: "Age at their first win, first pole and first title. The youngest shines.",
    how_hitos: "Age in completed years: from birth to the day of the race; for the title, to the last race of that season. In the game, “27” means “aged 27”: up to the day before turning 28.",
    first_win: "First win",
    first_pole: "First pole",
    first_title: "First title",
    years_unit: "yrs",
    age_game: "At your age, they had already…",
    your_age: "Your age",
    your_age_long: "Type your age",
    age_line: "had {w}, {p} and {t}.",
    win_1: "win", win_n: "wins",
    pole_1: "pole", pole_n: "poles",
    title_1: "title", title_n: "titles",
    age_total: "Of the 27, {n} had already won a race at {a}.",

    c_tra_title: "Who ruled each type of circuit?",
    how_trazados: "Street circuits as listed by F1DB (Monaco, Singapore, Baku, Jeddah, Las Vegas, Albert Park, Montreal…). Under each percentage is the number of races, because 100 % from two races is misleading.",
    perm_short: "Perman.",
    races_short: "{a} of {b}",
    bayes_winner: "Winner by Bayesian adjustment",

    c_pal_title: "Who celebrated most?",
    c_pal_lead: "Wins, podiums and poles per race.",
    how_palmares: "Each figure is the number of times divided by the races started.",
    world_titles: "World titles",
    by_race: "Per race (%)",
    totals: "Totals",

    // Bayesian info cards (head to head)
    bayes_pole_cmp: "The % is the real one; the adjustment only decides who gets the 🏁. So that a single converted pole does not put anyone ahead of drivers with dozens, we add 10 reference poles at the group's average rate. The more real poles a driver has, the less the adjustment weighs. The 10 is a choice of the method.",
    bayes_tra_cmp: "The % is the real one; the adjustment only decides who gets the 🏁. Winning 2 of 2 says less than winning 15 of 37, so we add 10 reference races at the group's average rate on that type of circuit. The more races a driver has, the less the adjustment weighs. The 10 is a choice of the method."
  };

  var FR = {
    doc_title: "Face-à-face · Still Point Lab",
    meta_desc: "Les 27 pilotes de l'étude, fiche par fiche ou face à face : rythme, incidents, remontées, jalons, circuits et palmarès.",

    // Page header and selector
    eyebrow: "FACE-À-FACE",
    h1: "Face-à-face",
    sub: "Pilote par pilote, en données",
    help: "Choisissez-en un pour voir sa fiche, ou jusqu'à quatre pour les comparer.",
    drivers_list: "Pilotes",
    chip_none: "CHOISISSEZ UN PILOTE",
    chip_one: "FICHE",
    chip_many: "FACE-À-FACE · {n}",
    free_slots: "Vous pouvez en ajouter {n}",
    full_slots: "Complet : touchez-en un pour le retirer",
    remove: "Retirer {name}",
    pick_rivals: "Choisissez jusqu'à trois rivaux",
    empty_title: "Choisissez un pilote à gauche",
    empty_sub: "Un pour voir sa fiche ; de deux à quatre pour les comparer.",
    loading: "Chargement des données…",
    load_error: "Impossible de charger les données. Rechargez la page.",
    foot_data: "Données : <a href=\"https://github.com/f1db/f1db\" target=\"_blank\" rel=\"noopener\">F1DB (CC BY 4.0)</a>",
    foot_note: "Projet personnel, sans lien avec la Formule 1",
    foot_art: "Illustrations : Alicia Reig Santamaría, créées avec l'IA",

    // Card: front
    rank_eyebrow: "{n}ᵉ DU CLASSEMENT",
    seasons_line: "{n} saisons ({a}–{b})",
    races_line: "{n} courses",
    road: "SON PARCOURS",
    blurb: "EN BREF",
    pending_blurb: "Texte à venir.",
    pending_quote: "Citation à venir.",
    flip: "Retourner",
    q_open: "« ", q_close: " »",
    show_tr: "Voir la traduction", tr_head: "Traduction",

    // Ritmo
    s_ritmo: "RYTHME",
    ritmo_title: "Son évolution, saison par saison",
    ritmo_lead: "Sa note à la fin de chaque saison : elle monte quand il bat ses coéquipiers et baisse quand il finit derrière, selon le niveau de chaque rival.",
    quali: "Qualif",
    race: "Course",
    session_switch: "Basculer entre qualifications et course",
    peak: "Pic {v} ({y})",
    best_stage: "Meilleure période",
    no_curve: "Pas de données Elo",
    ritmo_how: "Le calcul, dans le <a href=\"../drivers/report.html\">rapport sur les pilotes</a>.",
    chart_aria: "Elo par saison de {name}",

    // Percances
    s_percances: "INCIDENTS",
    perc_title: "Quand le dimanche tourne mal",
    perc_lead: "Part de ses courses finies trop tôt par accident, panne ou problème de santé.",
    accidents: "Accidents",
    setbacks: "Contretemps",
    acc_sub: "{a} sans contact · {b} avec contact",
    set_sub: "{a} pannes · {b} santé",
    acc_rank: "{n}ᵉ pour les accidents",
    set_rank: "{n}ᵉ le moins chanceux",

    // Remontadas
    s_remontadas: "REMONTÉES",
    rem_title: "De la grille au drapeau à damier",
    rem_lead: "Sa plus belle remontée, ses victoires depuis la pole et les places gagnées ou perdues en moyenne entre le départ et l'arrivée.",
    best_comeback: "Plus belle\nremontée",
    pole_to_win: "De la pole\nà la victoire",
    balance: "Bilan des\nplaces",
    poles_of: "{a} de ses {b} poles",
    balance_sub: "Places gagnées ou perdues en moyenne dans les courses terminées.",
    rank_comebacks: "en remontées",
    rank_poles: "en poles converties",
    bayes_rank: "Rang calculé avec un ajustement bayésien",

    // Hitos
    s_hitos: "JALONS",
    hitos_title: "Quel âge avait-il quand… ?",
    age_win: "1re victoire",
    age_pole: "1re pole",
    age_title: "1er titre",
    years: "{n} ans",
    age_title_none: "1er titre",
    no_titles: "Aucun",

    // Trazados
    s_trazados: "CIRCUITS",
    tra_title: "Sur quelles pistes s'imposait-il ?",
    street: "Urbains",
    permanent: "Permanents",
    races_of: "{a} sur {b} courses",
    rank_street: "urbains",
    rank_perm: "permanents",
    bayes_short: "Ajustement bayésien",

    // Palmarés
    s_palmares: "PALMARÈS",
    pal_title: "Ses raisons de fêter",
    pal_lead: "Victoires, podiums, poles et meilleurs tours en part des courses disputées.",
    wins: "Victoires",
    podiums: "Podiums",
    poles: "Poles",
    fastest_laps: "Meilleurs tours",
    titles_one: "🏆 {n} titre mondial en {s} saisons",
    titles_many: "🏆 {n} titres mondiaux en {s} saisons",

    // Bayesian info cards (ficha)
    bayes_head: "Ajustement bayésien",
    close: "Fermer",
    info: "Plus d'informations",
    bayes_pole_card: "Le % est le vrai ; seul le rang est ajusté. Pour qu'une seule pole convertie ne place personne devant ceux qui en ont des dizaines, on ajoute 10 poles de référence au taux moyen du groupe. Plus un pilote a de vraies poles, moins l'ajustement pèse. Le 10 est un choix de la méthode.",
    bayes_tra_card: "Le % est le vrai ; seul le rang est ajusté. Gagner 2 sur 2 en dit moins que 15 sur 37 : on ajoute donc 10 courses de référence au taux moyen du groupe sur ce type de circuit. Plus un pilote en a disputé, moins l'ajustement pèse. Le 10 est un choix de la méthode.",

    // ---------- Head to head (2-4 drivers) ----------
    winner: "Vainqueur",
    tab_ritmo: "Rythme", tab_percances: "Incidents", tab_remontadas: "Remontées",
    tab_hitos: "Jalons", tab_trazados: "Circuits", tab_palmares: "Palmarès",
    how_label: "Comment est-ce calculé ?",
    how_hide: "Masquer le calcul",
    more_info: "Plus d'infos",
    soon: "<strong>Bientôt…</strong> qui domine sous la pluie et qui gagne ou défend des places au premier tour.",

    c_ritmo_title: "Leur évolution, saison par saison",
    c_ritmo_lead: "Leurs meilleures années, face à face, même entre générations.",
    how_ritmo: "L'Elo monte quand un pilote bat son coéquipier et baisse quand il perd, et rapporte plus de points face à un coéquipier fort. On peut ainsi comparer, saison par saison, des pilotes d'écuries et d'époques différentes.",
    year: "Année",
    season: "Saison",
    axis_help: "<strong>Année</strong> : chaque saison à son année réelle.<br><strong>Saison</strong> : 1re, 2e, 3e… de sa carrière, pour comparer les époques.",
    season_tick: "S{n}",
    no_curve_short: "{name} (sans courbe)",

    c_perc_title: "Qui voit le plus souvent son dimanche mal tourner ?",
    c_perc_lead: "Part des courses non terminées par accident, panne ou problème de santé.",
    how_percances: "Accidents : abandons après un accident, un tête-à-queue ou une collision avec une autre voiture. Contretemps : pannes de la voiture et problèmes de santé (blessure, épuisement, malaise). Les retraits volontaires et les disqualifications ne comptent pas.",
    acc_lead: "Seul ou avec d'autres voitures",
    set_lead: "Pannes ou problèmes de santé",

    c_rem_title: "Qui gagne le plus de terrain ?",
    c_rem_lead: "Sa plus belle remontée, ses poles transformées en victoires et les places gagnées en moyenne.",
    how_remontadas: "Places gagnées : départ moins arrivée, seulement dans les courses terminées (la moyenne dépend beaucoup de la place de départ). Poles converties : on montre le vrai chiffre ; le 🏁 est décidé avec un ajustement bayésien, pour qu'un pilote avec très peu de poles ne gagne pas par hasard.",
    q_best: "Qui signe la plus belle remontée ?",
    q_poles: "Qui convertit le plus de poles en victoires ?",
    q_avg: "Qui gagne le plus de places en moyenne ?",
    avg_lead: "Places gagnées ou perdues en moyenne dans les courses terminées par chaque pilote.",
    poles_short: "{a} sur {b} poles",
    bayes_ranking: "Classement avec ajustement bayésien",

    c_hitos_title: "Qui est arrivé au sommet le plus tôt ?",
    c_hitos_lead: "Âge à sa première victoire, sa première pole et son premier titre. Le plus jeune brille.",
    how_hitos: "Âge en années révolues : de la naissance au jour de la course ; pour le titre, jusqu'à la dernière course de la saison. Dans le jeu, « 27 » veut dire « à 27 ans » : jusqu'à la veille de ses 28 ans.",
    first_win: "1re victoire",
    first_pole: "1re pole",
    first_title: "1er titre",
    years_unit: "ans",
    age_game: "À votre âge, ils avaient déjà…",
    your_age: "Votre âge",
    your_age_long: "Saisissez votre âge",
    age_line: "avait {w}, {p} et {t}.",
    win_1: "victoire", win_n: "victoires",
    pole_1: "pole", pole_n: "poles",
    title_1: "titre", title_n: "titres",
    age_total: "Sur les 27, {n} avaient déjà gagné une course à {a} ans.",

    c_tra_title: "Qui régnait sur chaque type de circuit ?",
    how_trazados: "Circuits urbains selon F1DB (Monaco, Singapour, Bakou, Djeddah, Las Vegas, Albert Park, Montréal…). Sous chaque pourcentage figure le nombre de courses, car 100 % sur deux courses est trompeur.",
    perm_short: "Perman.",
    races_short: "{a} sur {b}",
    bayes_winner: "Vainqueur selon l'ajustement bayésien",

    c_pal_title: "Qui a le plus fêté ?",
    c_pal_lead: "Victoires, podiums et poles par course.",
    how_palmares: "Chaque donnée est le nombre de fois divisé par les courses disputées.",
    world_titles: "Titres mondiaux",
    by_race: "Par course (%)",
    totals: "Totaux",

    // Bayesian info cards (head to head)
    bayes_pole_cmp: "Le % est le vrai ; l'ajustement décide seulement qui reçoit le 🏁. Pour qu'une seule pole convertie ne place personne devant ceux qui en ont des dizaines, on ajoute 10 poles de référence au taux moyen du groupe. Plus un pilote a de vraies poles, moins l'ajustement pèse. Le 10 est un choix de la méthode.",
    bayes_tra_cmp: "Le % est le vrai ; l'ajustement décide seulement qui reçoit le 🏁. Gagner 2 sur 2 en dit moins que 15 sur 37 : on ajoute donc 10 courses de référence au taux moyen du groupe sur ce type de circuit. Plus un pilote en a disputé, moins l'ajustement pèse. Le 10 est un choix de la méthode."
  };

  var COUNTRIES = {
    es: {
      argentina: "Argentina", australia: "Australia", austria: "Austria", brazil: "Brasil",
      finland: "Finlandia", france: "Francia", germany: "Alemania", monaco: "Mónaco",
      netherlands: "Países Bajos", spain: "España", sweden: "Suecia", "united-kingdom": "Reino Unido"
    },
    en: {
      argentina: "Argentina", australia: "Australia", austria: "Austria", brazil: "Brazil",
      finland: "Finland", france: "France", germany: "Germany", monaco: "Monaco",
      netherlands: "Netherlands", spain: "Spain", sweden: "Sweden", "united-kingdom": "United Kingdom"
    },
    fr: {
      argentina: "Argentine", australia: "Australie", austria: "Autriche", brazil: "Brésil",
      finland: "Finlande", france: "France", germany: "Allemagne", monaco: "Monaco",
      netherlands: "Pays-Bas", spain: "Espagne", sweden: "Suède", "united-kingdom": "Royaume-Uni"
    }
  };

  // Grand Prix names (data id → shown name). GP_SHORT strips the "GP" part for
  // tight places ("GP de Bélgica" → "Bélgica"), one pattern per language.
  var GP = {
    es: {
      "Abu Dhabi GP": "GP de Abu Dabi", "Austrian GP": "GP de Austria", "Bahrain GP": "GP de Baréin",
      "Belgian GP": "GP de Bélgica", "Brazilian GP": "GP de Brasil", "Chinese GP": "GP de China",
      "European GP": "GP de Europa", "French GP": "GP de Francia", "German GP": "GP de Alemania",
      "Hungarian GP": "GP de Hungría", "Italian GP": "GP de Italia", "Mexican GP": "GP de México",
      "South African GP": "GP de Sudáfrica", "Swiss GP": "GP de Suiza", "São Paulo GP": "GP de São Paulo",
      "United States GP": "GP de EE. UU.", "United States GP West": "GP de EE. UU. Oeste"
    },
    en: {
      "Abu Dhabi GP": "Abu Dhabi GP", "Austrian GP": "Austrian GP", "Bahrain GP": "Bahrain GP",
      "Belgian GP": "Belgian GP", "Brazilian GP": "Brazilian GP", "Chinese GP": "Chinese GP",
      "European GP": "European GP", "French GP": "French GP", "German GP": "German GP",
      "Hungarian GP": "Hungarian GP", "Italian GP": "Italian GP", "Mexican GP": "Mexican GP",
      "South African GP": "South African GP", "Swiss GP": "Swiss GP", "São Paulo GP": "São Paulo GP",
      "United States GP": "United States GP", "United States GP West": "United States GP West"
    },
    fr: {
      "Abu Dhabi GP": "GP d'Abou Dabi", "Austrian GP": "GP d'Autriche", "Bahrain GP": "GP de Bahreïn",
      "Belgian GP": "GP de Belgique", "Brazilian GP": "GP du Brésil", "Chinese GP": "GP de Chine",
      "European GP": "GP d'Europe", "French GP": "GP de France", "German GP": "GP d'Allemagne",
      "Hungarian GP": "GP de Hongrie", "Italian GP": "GP d'Italie", "Mexican GP": "GP du Mexique",
      "South African GP": "GP d'Afrique du Sud", "Swiss GP": "GP de Suisse", "São Paulo GP": "GP de São Paulo",
      "United States GP": "GP des États-Unis", "United States GP West": "GP des États-Unis Ouest"
    }
  };
  var GP_SHORT = {
    es: /^GP de (los |la |las |el )?/,
    en: / GP( West)?$/,
    fr: /^GP (de la |de l'|de |du |des |d')/
  };

  window.H2H_I18N = {
    text: { es: ES, en: EN, fr: FR },
    countries: COUNTRIES,
    gp: GP,
    gpShort: GP_SHORT
  };
})();
