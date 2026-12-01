// Each category has 5 questions; every game picks 10 categories and 3 questions from each.
// a[0] is the display answer, the rest are also accepted. Typos are forgiven automatically.
// Image questions: use `emoji: "🦒"` OR `img: "https://.../photo.jpg"` (or a file in /public).
module.exports = [
  { name: 'Geography', icon: '🌍', qs: [
    { q: 'What is the capital of Australia?', a: ['Canberra'] },
    { q: 'What is the smallest country in the world by area?', a: ['Vatican City', 'Vatican', 'The Vatican'] },
    { q: 'Mount Kilimanjaro is found in which country?', a: ['Tanzania'] },
    { q: 'What is the largest hot desert in the world?', a: ['Sahara', 'The Sahara', 'Sahara Desert'] },
    { q: 'What is the capital of Canada?', a: ['Ottawa'] },
  ]},
  { name: 'Science', icon: '🔬', qs: [
    { q: 'What is the chemical symbol for gold?', a: ['Au'] },
    { q: 'How many bones are in the adult human body?', a: ['206'] },
    { q: 'Which planet is known as the Red Planet?', a: ['Mars'] },
    { q: 'Which gas do plants absorb from the air for photosynthesis?', a: ['Carbon dioxide', 'CO2'] },
    { q: 'Which organelle is known as the powerhouse of the cell?', a: ['Mitochondria', 'Mitochondrion'] },
  ]},
  { name: 'Movies & TV', icon: '🎬', qs: [
    { q: 'Which 1997 film features Jack and Rose aboard a doomed ship?', a: ['Titanic'] },
    { q: 'What is the name of the fictional African nation in Black Panther?', a: ['Wakanda'] },
    { q: 'In which Pixar film does a clownfish named Marlin search for his son?', a: ['Finding Nemo', 'Nemo'] },
    { q: 'Which actor plays Iron Man in the Marvel films?', a: ['Robert Downey Jr', 'Robert Downey Junior', 'Downey', 'RDJ'] },
    { q: 'In which TV show does a chemistry teacher become a drug manufacturer?', a: ['Breaking Bad'] },
  ]},
  { name: 'Music', icon: '🎵', qs: [
    { q: 'Which singer is known as the "Queen of Pop"?', a: ['Madonna'] },
    { q: 'Which Nigerian artist released the album "Twice as Tall"?', a: ['Burna Boy', 'Burna'] },
    { q: 'How many strings does a standard guitar have?', a: ['6', 'Six'] },
    { q: 'Which band recorded "Bohemian Rhapsody"?', a: ['Queen'] },
    { q: 'Who sang the 2007 hit "Umbrella"?', a: ['Rihanna'] },
  ]},
  { name: 'Food Pics', icon: '🍔', qs: [
    { q: 'What food is this?', emoji: '🍣', a: ['Sushi'] },
    { q: 'What fruit is this?', emoji: '🍍', a: ['Pineapple'] },
    { q: 'What food is this?', emoji: '🌮', a: ['Taco', 'Tacos'] },
    { q: 'What is this?', emoji: '🥑', a: ['Avocado'] },
    { q: 'What pastry is this?', emoji: '🥐', a: ['Croissant'] },
  ]},
  { name: 'Animal Pics', icon: '🦁', qs: [
    { q: 'What animal is this?', emoji: '🦒', a: ['Giraffe'] },
    { q: 'What animal is this?', emoji: '🐘', a: ['Elephant'] },
    { q: 'What animal is this?', emoji: '🦈', a: ['Shark'] },
    { q: 'What bird is this?', emoji: '🦉', a: ['Owl'] },
    { q: 'What sea creature is this?', emoji: '🐙', a: ['Octopus'] },
  ]},
  { name: 'Sports', icon: '⚽', qs: [
    { q: 'How many players per side are on the pitch in a football (soccer) match?', a: ['11', 'Eleven'] },
    { q: 'Which country won the 2022 FIFA World Cup?', a: ['Argentina'] },
    { q: 'In which sport would you perform a slam dunk?', a: ['Basketball'] },
    { q: 'Wimbledon is held in which country?', a: ['England', 'UK', 'United Kingdom', 'Britain', 'Great Britain'] },
    { q: 'How many rings are on the Olympic flag?', a: ['5', 'Five'] },
  ]},
  { name: 'History', icon: '📜', qs: [
    { q: 'Who was the first President of the United States?', a: ['George Washington', 'Washington'] },
    { q: 'In which year did humans first land on the Moon?', a: ['1969'] },
    { q: 'Which empire built Machu Picchu?', a: ['Inca', 'Incas', 'Inca Empire'] },
    { q: 'In which year did World War II end?', a: ['1945'] },
    { q: 'Which Ancient Wonder of the World in Egypt still stands today?', a: ['Great Pyramid of Giza', 'Great Pyramid', 'Pyramid of Giza', 'Pyramids', 'The Pyramids', 'Pyramid'] },
  ]},
  { name: 'Tech & Games', icon: '🎮', qs: [
    { q: 'Which company makes the iPhone?', a: ['Apple'] },
    { q: 'Who created the Linux kernel?', a: ['Linus Torvalds', 'Linus'] },
    { q: 'In which game do you mine and craft blocks in a blocky open world?', a: ['Minecraft'] },
    { q: 'What does HTML stand for?', a: ['Hypertext Markup Language', 'Hyper Text Markup Language'] },
    { q: "Which Nintendo mascot is a plumber in a red cap?", a: ['Mario', 'Super Mario'] },
  ]},
  { name: 'Africa', icon: '🌴', qs: [
    { q: 'What is the capital of Nigeria?', a: ['Abuja'] },
    { q: 'Which East African country defeated Italy at the Battle of Adwa in 1896?', a: ['Ethiopia'] },
    { q: 'What is the largest country in Africa by area?', a: ['Algeria'] },
    { q: 'Which river flows through Cairo?', a: ['Nile', 'The Nile', 'River Nile'] },
    { q: 'Which country is nicknamed the "Rainbow Nation"?', a: ['South Africa'] },
  ]},
  { name: 'Math & Logic', icon: '➗', qs: [
    { q: 'What is 12 × 12?', a: ['144'] },
    { q: 'What is the square root of 169?', a: ['13'] },
    { q: 'How many sides does a hexagon have?', a: ['6', 'Six'] },
    { q: 'What is pi to two decimal places?', a: ['3.14'] },
    { q: 'What is the next prime number after 7?', a: ['11', 'Eleven'] },
  ]},
  { name: 'Guess the Pic', icon: '🖼️', qs: [
    { q: 'What landmark is this?', emoji: '🗽', a: ['Statue of Liberty', 'Liberty', 'Lady Liberty'] },
    { q: 'What natural feature is this?', emoji: '🌋', a: ['Volcano'] },
    { q: 'What building is this?', emoji: '🏰', a: ['Castle'] },
    { q: 'What is this?', emoji: '🛸', a: ['UFO', 'Flying saucer', 'Alien spaceship', 'Spaceship'] },
    { q: 'What famous statue is this?', emoji: '🗿', a: ['Moai', 'Easter Island head', 'Easter Island statue', 'Easter Island'] },
  ]},
];
