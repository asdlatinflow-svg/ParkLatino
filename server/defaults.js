export const defaults={
  "stages": [
    {
      "id": "heels",
      "time": "16:30 – 17:30",
      "title": "Heels",
      "teacher": "Giorgia de Vellis · Fama Dance Studio",
      "type": "WORKSHOP"
    },
    {
      "id": "reggaeton",
      "time": "17:30 – 18:30",
      "title": "Reggaeton",
      "teacher": "Febo · Fama Dance Studio",
      "type": "WORKSHOP"
    },
    {
      "id": "flow",
      "time": "18:30 – 19:30",
      "title": "Bachata Sensual",
      "teacher": "Federico e Alice · Fama Dance Studio",
      "type": "WORKSHOP"
    },
    {
      "id": "dinner",
      "time": "19:30 – 20:00",
      "title": "Buffet pizza",
      "teacher": "Il Sagittario 2.0 · Su prenotazione",
      "type": "BUFFET"
    },
    {
      "id": "party",
      "time": "20:00 – 24:00",
      "title": "Social Party · Salsa & Bachata",
      "teacher": "DJ Markino",
      "type": "SALSA & BACHATA"
    }
  ],
  "passes": [
    {
      "id": "evening",
      "name": "Ingresso + drink",
      "price": 10,
      "desc": "Tutti gli stage e la serata, dal pomeriggio a mezzanotte. La quota resta la stessa anche se esci e rientri.",
      "items": [
        "Tutti e 3 gli stage",
        "Un drink",
        "Social party · 20:00 – 24:00",
        "Uscita e rientro inclusi"
      ],
      "stages": [
        "heels",
        "reggaeton",
        "flow"
      ]
    },
    {
      "id": "full",
      "name": "Ingresso + drink + buffet pizza",
      "price": 18,
      "desc": "Lo stesso ingresso da 10 €, con cena buffet di pizza a 8 € in più, su prenotazione.",
      "items": [
        "Tutti e 3 gli stage",
        "Un drink",
        "Social party · 20:00 – 24:00",
        "Buffet pizza · 19:30 – 20:00"
      ],
      "stages": [
        "heels",
        "reggaeton",
        "flow"
      ]
    }
  ],
  "pricingModel": "entry-pizza-v1",
  "eventDate": "2026-12-27"
};
