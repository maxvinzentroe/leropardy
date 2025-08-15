/* questions.js
   Enthält den kompletten Fragenkatalog als global verfügbare Variable `QUIZ_ROUNDS`.
   Struktur:
   QUIZ_ROUNDS = [
     {
       name: "Runde 1",
       points: [100,200,300,400,500],
       questions: [
         { category: "Kategorie", qs: [{ q:"Frage", a:"Antwort" }, ...] },
         ...
       ]
     },
     { ... Runde 2 ... }
   ]
*/

const QUIZ_ROUNDS = [
  {
    name: "Runde 1",
    points: [100, 200, 300, 400, 500],
    questions: [
      {
        category: "Allgemein",
        qs: [
          { q: "Wie viele Kontinente gibt es?", a: "7" },
          { q: "Hauptstadt von Italien?", a: "Rom" },
          { q: "Größtes Tier der Welt?", a: "Blauwal" },
          { q: "Welche Farbe hat Chlorophyll?", a: "Grün" },
          { q: "Wie viele Zähne hat ein Erwachsener?", a: "32" }
        ]
      },
      {
        category: "Gaming",
        qs: [
          { q: "In welchem Spiel gibt es Creeper?", a: "Minecraft" },
          { q: "Wie heißt die Konsole vor PS5?", a: "PS4" },
          { q: "Welches Studio macht GTA?", a: "Rockstar" },
          { q: "Wie viele Pokémon Gen 1?", a: "151" },
          { q: "Welches Game hat das Master-Schwert?", a: "Zelda" }
        ]
      },
      {
        category: "Mathe",
        qs: [
          { q: "Was ist 9x7?", a: "63" },
          { q: "Wie viele Grad hat ein Kreis?", a: "360" },
          { q: "Wurzel aus 81?", a: "9" },
          { q: "Was ist Pi (2 Dez.)?", a: "3.14" },
          { q: "12² = ?", a: "144" }
        ]
      },
      {
        category: "Musik",
        qs: [
          { q: "Wer sang 'Shape of You'?", a: "Ed Sheeran" },
          { q: "Was ist das höchste C auf Klavier?", a: "C8" },
          { q: "Was ist ein Akkord?", a: "Mehrere Töne zusammen" },
          { q: "Welcher Rapper: 'Ahnma'?", a: "Beginner" },
          { q: "Wie viele Saiten Gitarre?", a: "6" }
        ]
      },
      {
        category: "Memes",
        qs: [
          { q: "Berühmter grüner Frosch?", a: "Pepe" },
          { q: "Was sagt 'doge'?", a: "Wow" },
          { q: "Welches Meme: Shrek?", a: "Get out my swamp" },
          { q: "Meme mit Disco-Tänzer?", a: "Dancing Pallbearers" },
          { q: "Wer ist 'Hide the Pain'?", a: "Harold" }
        ]
      }
    ]
  },
  {
    name: "Runde 2",
    points: [200, 400, 600, 800, 1000],
    questions: [
      {
        category: "Allgemein",
        qs: [
          { q: "Hauptstadt von Australien?", a: "Canberra" },
          { q: "Wie viele Planeten im Sonnensystem?", a: "8" },
          { q: "Wofür steht WHO?", a: "World Health Organization" },
          { q: "Wann ist Schaltjahr?", a: "Alle 4 Jahre" },
          { q: "Wie viele Sekunden hat 1h?", a: "3600" }
        ]
      },
      {
        category: "Gaming",
        qs: [
          { q: "First-Person Shooter mit 'Dust2'?", a: "CS:GO" },
          { q: "In welchem Game ist 'Vault-Tec'?", a: "Fallout" },
          { q: "Welche Farbe hat Mario?", a: "Rot" },
          { q: "Pokémon mit Nr. 25?", a: "Pikachu" },
          { q: "Wer entwickelt League of Legends?", a: "Riot" }
        ]
      },
      {
        category: "Mathe",
        qs: [
          { q: "Was ist 15x6?", a: "90" },
          { q: "Wurzel aus 100?", a: "10" },
          { q: "Wie viel sind 1/4 von 200?", a: "50" },
          { q: "Fakultät von 5?", a: "120" },
          { q: "Was ist 11 hoch 2?", a: "121" }
        ]
      },
      {
        category: "Musik",
        qs: [
          { q: "Wer sang 'Blinding Lights'?", a: "The Weeknd" },
          { q: "Welches Instrument hat Tasten und Saiten?", a: "Klavier" },
          { q: "Größte Rockband 60er?", a: "The Beatles" },
          { q: "Was ist ein Beat?", a: "Takt" },
          { q: "Welches Instrument spielt Cro?", a: "Klavier" }
        ]
      },
      {
        category: "Memes",
        qs: [
          { q: "Legendäres Meme-Video mit Flöte?", a: "Epic Sax Guy" },
          { q: "Meme: 'This is fine' – was brennt?", a: "Haus" },
          { q: "Wer ist Cheems?", a: "Shiba Inu" },
          { q: "Wer ist 'Giga Chad'?", a: "Sehr muskulöser Mann" },
          { q: "Bekanntes Meme mit rotem Knopf?", a: "Will it Blend" }
        ]
      }
    ]
  }
];

// global verfügbar machen (wichtig, weil app.js es direkt nutzt)
window.QUIZ_ROUNDS = QUIZ_ROUNDS;
