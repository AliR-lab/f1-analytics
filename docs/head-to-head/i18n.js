/* =====================================================================
   i18n.js: every text of the "Cara a cara" page, by language.

   - ES is the reference and is complete. EN and FR have the same keys; for now
     they are copies of the Spanish texts (to be translated later).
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

  var COUNTRIES = {
    es: {
      argentina: "Argentina", australia: "Australia", austria: "Austria", brazil: "Brasil",
      finland: "Finlandia", france: "Francia", germany: "Alemania", monaco: "Mónaco",
      netherlands: "Países Bajos", spain: "España", sweden: "Suecia", "united-kingdom": "Reino Unido"
    }
  };

  var GP = {
    es: {
      "Abu Dhabi GP": "GP de Abu Dabi", "Austrian GP": "GP de Austria", "Bahrain GP": "GP de Baréin",
      "Belgian GP": "GP de Bélgica", "Brazilian GP": "GP de Brasil", "Chinese GP": "GP de China",
      "European GP": "GP de Europa", "French GP": "GP de Francia", "German GP": "GP de Alemania",
      "Hungarian GP": "GP de Hungría", "Italian GP": "GP de Italia", "Mexican GP": "GP de México",
      "South African GP": "GP de Sudáfrica", "Swiss GP": "GP de Suiza", "São Paulo GP": "GP de São Paulo",
      "United States GP": "GP de EE. UU.", "United States GP West": "GP de EE. UU. Oeste"
    }
  };

  // EN and FR: same keys, Spanish text for now.
  window.H2H_I18N = {
    text: { es: ES, en: Object.assign({}, ES), fr: Object.assign({}, ES) },
    countries: { es: COUNTRIES.es, en: Object.assign({}, COUNTRIES.es), fr: Object.assign({}, COUNTRIES.es) },
    gp: { es: GP.es, en: Object.assign({}, GP.es), fr: Object.assign({}, GP.es) }
  };
})();
