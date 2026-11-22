/**
 * Feriehusene gruppen har valgt ut, fra italy-villas.com. Alle har privat basseng.
 * - Utkast 1: sju favoritthus (valgt 22.11.2026).
 * - Utkast 2: fire hus krysset av blant nye forslag i samme stil (valgt 22.11.2026).
 * price_week er juli-prisen 2027 omregnet til kroner (1 € = 10,60 kr). Priser og ledighet ble sjekket
 * 22.11.2026 og kan ha endret seg. Samme liste finnes som SQL i supabase/utkast-hus.sql.
 */
export const UTKAST_1 = [
  {
    "id": "iv-227549",
    "name": "Villa Augusto – Monteleone d'Orvieto",
    "url": "https://www.italy-villas.com/vacation_rentals/227549/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/227549/xxxlarge/637690146261800080.jpg",
    "location": "Monteleone d'Orvieto, Umbria",
    "price_week": 66027,
    "beds": 10,
    "bedrooms": 5,
    "beach_m": null,
    "lat": 42.9376059,
    "lng": 12.0637286,
    "pool": true,
    "description": "Restaurert gårdshus fra 1790, alene midt på en eiendom på 90 hektar (70 ha skog), med inngjerdet hage på 1 hektar. Basseng 13×7 m. Utekjøkken med to murte griller, pizzaovn og paviljong rett utenfor kjøkkenet. Lyst interiør; 5 soverom, alle med eget bad og aircondition (ett i anneks). Pris € 6 229 for 24.–31. juli 2027 (10.–17. juli og 12.–19. juni ikke ledig); august € 6 229. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  },
  {
    "id": "iv-228004",
    "name": "Casale Ombrone – Campagnatico",
    "url": "https://www.italy-villas.com/vacation_rentals/228004/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/228004/xxxlarge/638720271427841100.jpg",
    "location": "Campagnatico, Toscana (Maremma)",
    "price_week": 79659,
    "beds": 11,
    "bedrooms": 6,
    "beach_m": null,
    "lat": 42.8656838,
    "lng": 11.2672023,
    "pool": true,
    "description": "Gårdshus i stein blant olivenlunder og vingårder, ligger for seg selv. Basseng 12×5 m. Grillplass med vedovn og vask. Nyoppusset, lyst interiør; 6 soverom, alle med eget bad, aircondition i hele huset. Strøm, sengetøy og sluttvask inkludert, ingen depositum. Pris € 7 515 for 10.–17. juli 2027 (24.–31. juli ikke ledig); juni € 5 259, august € 7 515. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  },
  {
    "id": "iv-210292",
    "name": "Villa la Felce – Cetona",
    "url": "https://www.italy-villas.com/vacation_rentals/210292/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/210292/xxxlarge/esterno4.jpg",
    "location": "Cetona, Toscana",
    "price_week": 57579,
    "beds": 10,
    "bedrooms": 5,
    "beach_m": null,
    "lat": 42.919679,
    "lng": 11.892977,
    "pool": true,
    "description": "Steinhus på 2 hektar med 200 oliventrær og privat sypressallé, utsikt over Val di Chiana. Basseng 15×7 m, boccia-bane, paviljong. Murt grillplass og vedovn i kjøkkenet. Klassisk, lyst interiør; 5 soverom og 5 bad, aircondition på soverom (mot tillegg). Samme pris juni–august: € 5 432 per uke 2027. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  },
  {
    "id": "iv-190500",
    "name": "Villa Lucarella – San Casciano dei Bagni",
    "url": "https://www.italy-villas.com/vacation_rentals/190500/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/190500/xxxlarge/villa-lucarella-posarellivillas-25-.jpg",
    "location": "San Casciano dei Bagni, Toscana",
    "price_week": 62349,
    "beds": 10,
    "bedrooms": 4,
    "beach_m": null,
    "lat": 42.891412,
    "lng": 11.8938306,
    "pool": true,
    "description": "Nyrenovert steinhus alene i skogen, 3 km fra kurbyen San Casciano dei Bagni (siste 1,5 km grusvei). Panoramabasseng, grill. Lyst, moderne interiør med kjøkkenøy; 4 soverom med eget bad + sovesofa, aircondition i hele huset. Samme pris juni–august: € 5 882 per uke 2027. Depositum € 1 000. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  },
  {
    "id": "iv-227928",
    "name": "Casale la Splendida – Bucine",
    "url": "https://www.italy-villas.com/vacation_rentals/227928/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/227928/xxxlarge/638433424513401010.jpg",
    "location": "Bucine, Toscana (Val d'Ambra)",
    "price_week": 73055,
    "beds": 10,
    "bedrooms": 5,
    "beach_m": null,
    "lat": 43.4818779,
    "lng": 11.6254297,
    "pool": true,
    "description": "Fornyet gårdshus på 3 hektar med skog og olivenlund, kort gangavstand til Bucine. Basseng 14×7 m med stupebrett. Murt grill og vedovn på verandaen. Lyst interiør; 5 soverom, 4 bad, aircondition. Eierne bor i anneks 50 m unna. Pris € 6 892 for 10.–17. juli 2027 (24.–31. juli og august ikke ledig); juni € 4 897. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  },
  {
    "id": "iv-227934",
    "name": "Il Pratone – Pomarance",
    "url": "https://www.italy-villas.com/vacation_rentals/227934/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/227934/xxxlarge/639186895048294959.jpg",
    "location": "Pomarance, Toscana (Val di Cecina)",
    "price_week": 76479,
    "beds": 12,
    "bedrooms": 6,
    "beach_m": null,
    "lat": 43.3139099,
    "lng": 10.8152323,
    "pool": true,
    "description": "Restaurert gårdshus fra 1883 på en gård på 37 hektar. Basseng 13×7 m + barnebasseng, volleyballbane, to griller (en i paviljong ved kjøkkenet). Eiernes restaurant 600 m unna. 6 soverom, 7 bad, plass til 12. Strøm, sengetøy og sluttvask inkludert. Pris € 7 215 per uke i juli og august 2027; juni € 5 459. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  },
  {
    "id": "iv-166155",
    "name": "Villa Mezzavia – ved Cortona",
    "url": "https://www.italy-villas.com/vacation_rentals/166155/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/166155/xxxlarge/132-villa-mezzavia-2019.jpg",
    "location": "Fonte del Mazza / Cortona, Toscana",
    "price_week": 43195,
    "beds": 11,
    "bedrooms": 6,
    "beach_m": null,
    "lat": 43.3031466,
    "lng": 11.9360034,
    "pool": true,
    "description": "Nyoppusset toskansk villa 840 m fra Fonte del Mazza og 11 km fra Cortona. Langt basseng (12×6 m ifølge annonsen) og stor plen, grill og paviljong med spisebord til 11. Lyse rom, aircondition (€ 200/uke). 6 soverom, 4 bad. Pris € 4 075 for 10.–17. juli 2027 (24.–31. juli ikke ledig); august € 4 075. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  }
];

export const UTKAST_2 = [
  {
    "id": "iv-227632",
    "name": "Alborata – San Giovanni d'Asso",
    "url": "https://www.italy-villas.com/vacation_rentals/227632/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/227632/xxxlarge/637538136351821948.jpg",
    "location": "San Giovanni d'Asso, Toscana (Crete Senesi)",
    "price_week": 76967,
    "beds": 10,
    "bedrooms": 5,
    "beach_m": null,
    "lat": 43.155403,
    "lng": 11.5939992,
    "pool": true,
    "description": "Steinhus fra tidlig 1900-tall i Crete Senesi, kort vei til landsbyen San Giovanni d'Asso. Infinitybasseng 5×15 m med utsikt over åsene, gårdsplass med gammel brønn, paviljong og murt grill rett utenfor kjøkkenet. Lyst interiør; 5 soverom, 4 bad, aircondition. Ingen depositum. Pris € 7 261 for 3.–10. juli 2027 (de andre juliukene € 8 093, over budsjett); juni € 6 229, august € 8 809. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  },
  {
    "id": "iv-227611",
    "name": "Rosa dei Venti – Fabro",
    "url": "https://www.italy-villas.com/vacation_rentals/227611/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/227611/xxxlarge/638466269732961707.jpg",
    "location": "Fabro, Umbria",
    "price_week": 72154,
    "beds": 8,
    "bedrooms": 4,
    "beach_m": null,
    "lat": 42.8461564,
    "lng": 11.9772027,
    "pool": true,
    "description": "Nytt steinhus i lys lokal stein i enden av en grusvei, ved en liten grend. Infinitybasseng 6×13 m mot sør med utsikt over Val di Chiana, hage på 4 000 m² med lavendel og rosmarin, portiko med spiseplass og grill. Friskt interiør i hvitt og grått; 4 soverom, 4 bad. Plass til 8. Pris € 6 807 per uke i juli og august 2027 (€ 6 661 for 3.–10. juli); juni € 5 544. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  },
  {
    "id": "iv-146977",
    "name": "Villa Magnolia – ved Cortona",
    "url": "https://www.italy-villas.com/vacation_rentals/146977/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/146977/xxxlarge/p4240785.jpg",
    "location": "Poggioni / Cortona, Toscana",
    "price_week": 46523,
    "beds": 10,
    "bedrooms": 5,
    "beach_m": null,
    "lat": 43.3314977,
    "lng": 12.0655434,
    "pool": true,
    "description": "Steinhus 5 km fra Poggioni og 15 km fra Cortona. Basseng 12×6 m, boblebad ute, grill og paviljong. Nyoppusset, hvitt og lyst interiør; 5 soverom, alle med eget bad. Aircondition (€ 1/kWh). Pris € 4 389 for 3.–10. juli 2027 (de andre juliukene ikke ledige); august € 4 389. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  },
  {
    "id": "iv-227728",
    "name": "La Cerqua – Gualdo Cattaneo",
    "url": "https://www.italy-villas.com/vacation_rentals/227728/",
    "image_url": "https://images.italy-villas.com/vacation_rentals/227728/xxxlarge/637593564840689171.jpg",
    "location": "Gualdo Cattaneo, Umbria (Montefalco)",
    "price_week": 62031,
    "beds": 8,
    "bedrooms": 4,
    "beach_m": null,
    "lat": 42.8949912,
    "lng": 12.4702554,
    "pool": true,
    "description": "Steinhus midt i en park på 1 hektar med olivenlund og utsikt over landsbyene rundt Montefalco. Basseng 13×6 m på egen terrasse 50 m unna (60 trinn), stor pergola med spiseplass og sofagruppe, mobil grill. Lyst, klassisk interiør; 4 soverom, 5 bad, aircondition. Plass til 8. Ingen depositum. Pris € 5 852 per uke i juli 2027 (€ 5 737 for 3.–10. juli); juni € 4 574. Kilde: italy-villas.com, priser sjekket 22.11.2026 (kurs 10,60 kr/€)."
  }
];

export const UTKAST_HUS = [...UTKAST_1, ...UTKAST_2];
