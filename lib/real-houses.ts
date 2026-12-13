/**
 * Fire feriehus i Italia fra novasol.no som gruppen har vurdert, alle med minst 8 soveplasser.
 * (Seks andre Novasol-hus ble fjernet 22.11.2026.)
 * Ledighet og pris ble sjekket 14.11.2026 for 10.–17. juli 2027 og kan ha endret seg.
 * Brukes som eksempeldata i demomodus; samme liste finnes som SQL i supabase/seed-hus.sql.
 */
export const REAL_HOUSES = [
  {
    "id": "n-ill176",
    "name": "Steinhus med havutsikt – Borgio Verezzi ved Finale Ligure",
    "url": "https://www.novasol.no/feriehus/finale-ligure-ill176?adult=8&child=0&pets=0&nights=7&start=10-07-2027",
    "image_url": "https://image.novasol.com/pic/600/ill/ill176_pool_01.jpg",
    "images": ["https://image.novasol.com/pic/1024/ill/ill176_pool_01.jpg", "https://image.novasol.com/pic/1024/ill/ill176_pool_02.jpg", "https://image.novasol.com/pic/1024/ill/ill176_outdoor_01.jpg", "https://image.novasol.com/pic/1024/ill/ill176_view_01.jpg", "https://image.novasol.com/pic/1024/ill/ill176_outdoor_05.jpg", "https://image.novasol.com/pic/1024/ill/ill176_outdoor_08.jpg", "https://image.novasol.com/pic/1024/ill/ill176_outdoor_03.jpg", "https://image.novasol.com/pic/1024/ill/ill176_living_01.jpg", "https://image.novasol.com/pic/1024/ill/ill176_living_03.jpg", "https://image.novasol.com/pic/1024/ill/ill176_kitchen_01.jpg", "https://image.novasol.com/pic/1024/ill/ill176_living_04.jpg", "https://image.novasol.com/pic/1024/ill/ill176_bed_01.jpg", "https://image.novasol.com/pic/1024/ill/ill176_bed_04.jpg", "https://image.novasol.com/pic/1024/ill/ill176_bath_01.jpg", "https://image.novasol.com/pic/1024/ill/ill176_view_02.jpg"],
    "location": "Borgio Verezzi, Liguria",
    "price_week": 33352,
    "beds": 8,
    "bedrooms": 4,
    "beach_m": 3000,
    "lat": 44.165,
    "lng": 8.3067,
    "pool": false,
    "description": "Gammelt natursteinshus i middelalderlandsbyen Borgio Verezzi med fire terrasser og utsikt over Liguriahavet. 3 km til sandstrand. Annonsen oppgir ikke eget basseng. Gjestevurdering 4,7/5. Ledighet sjekket hos Novasol 14.11.2026: ledig 10.–17. juli 2027 (33 352 kr), også ledig to uker 10.–24. juli (68 581 kr)."
  },
  {
    "id": "n-ill794",
    "name": "Villa i olivenlund med basseng – Zoagli",
    "url": "https://www.novasol.no/feriehus/zoagli-ill794?adult=8&child=0&pets=0&nights=7&start=10-07-2027",
    "image_url": "https://image.novasol.com/pic/600/ill/ill794_pool_01.jpg",
    "location": "Zoagli, Liguria",
    "price_week": 50109,
    "beds": 8,
    "bedrooms": 4,
    "beach_m": 2300,
    "lat": 44.3368,
    "lng": 9.267,
    "pool": true,
    "description": "Villa med panoramautsikt over Tigulliobukten, basseng på 24 m² og 5 bad. 2,3 km til stranden. Merk: huset nås bare til fots via en smal sti oppover – lite egnet for dårlige knær og mye bagasje. Gjestevurdering 4,5/5. Ledighet sjekket hos Novasol 14.11.2026: ledig 10.–17. juli 2027 (50 109 kr), også ledig to uker 10.–24. juli (98 491 kr)."
  },
  {
    "id": "n-isa127",
    "name": "Landsted med basseng og tennisbane – Martina Franca",
    "url": "https://www.novasol.no/feriehus/martina-franca-isa127?adult=8&child=0&pets=0&nights=7&start=10-07-2027",
    "image_url": "https://image.novasol.com/pic/600/isa/isa127_pool_01.jpg",
    "location": "Martina Franca / Grottaglie, Puglia",
    "price_week": 23026,
    "beds": 8,
    "bedrooms": 3,
    "beach_m": 25000,
    "lat": 40.5362,
    "lng": 17.4342,
    "pool": true,
    "description": "Feriehus på landet med 90 m² basseng og egen tennisbane, ca. 6 km fra keramikkbyen Grottaglie. Rimelig, men 25 km til sjøen og bare 3 soverom til 8 personer. Gjestevurdering 5/5. Ledighet sjekket hos Novasol 14.11.2026: ledig 10.–17. juli 2027 (23 026 kr), også ledig to uker 10.–24. juli (42 901 kr)."
  },
  {
    "id": "n-itd016",
    "name": "Hus med basseng og panoramautsikt – Corsanico (Versilia)",
    "url": "https://www.novasol.no/feriehus/corsanico-bargecchia-itd016?adult=8&child=0&pets=0&nights=7&start=10-07-2027",
    "image_url": "https://image.novasol.com/pic/600/itd/itd016_outdoor_01.jpg",
    "location": "Corsanico-Bargecchia, Toscana",
    "price_week": 43712,
    "beds": 8,
    "bedrooms": 3,
    "beach_m": 11500,
    "lat": 43.91,
    "lng": 10.3032,
    "pool": true,
    "description": "Feriehus i åsene over Versilia-kysten med basseng på 32 m² og vid utsikt. 11,5 km til sandstrendene, 3 soverom. Gjestevurdering 5/5. Ledighet sjekket hos Novasol 14.11.2026: ledig 10.–17. juli 2027 (43 712 kr), også ledig to uker 10.–24. juli (89 127 kr)."
  }
];
