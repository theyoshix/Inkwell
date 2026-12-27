/**
 * Common meanings a new language's dictionary can be filled from: the words
 * most languages have, in groups. Each is a word the thesaurus knows (verbs
 * with "to"), so a near-synonym finds it too.
 */

/** A group of common meanings. */
export interface MeaningGroup {
  id: string
  label: string
  meanings: string[]
}

const list = (words: string) => words.split(',').map((w) => w.trim())

/** The groups, in menu order. */
export const COMMON_MEANINGS: readonly MeaningGroup[] = [
  { id: 'people', label: 'People', meanings: list('person, man, woman, child, mother, father, brother, sister, friend, enemy, king, queen, warrior, healer, priest, thief, stranger, god, ghost, clan') },
  { id: 'body', label: 'The body', meanings: list('head, eye, ear, mouth, tooth, tongue, hand, foot, heart, blood, bone, skin, hair, voice, breath') },
  { id: 'land', label: 'Land and sky', meanings: list('sun, moon, star, sky, cloud, rain, snow, wind, storm, fire, ash, water, river, lake, sea, island, shore, mountain, hill, valley, forest, marsh, desert, cave, stone, sand, earth, ice') },
  { id: 'living', label: 'Animals and plants', meanings: list('animal, bird, crow, fish, dog, wolf, horse, bear, snake, deer, spider, tree, leaf, root, flower, grass, seed, thorn') },
  { id: 'places', label: 'Places', meanings: list('house, village, city, tower, bridge, road, gate, wall, temple, harbor, field, grave, market') },
  { id: 'things', label: 'Things', meanings: list('bread, meat, salt, wine, milk, honey, knife, sword, shield, bow, rope, boat, lantern, book, key, crown, ring, gold, silver, iron, wood, glass, cloth, coin') },
  { id: 'time', label: 'Time and number', meanings: list('day, night, morning, evening, summer, winter, year, one, two, three, four, five, six, seven, eight, nine, ten, hundred') },
  { id: 'qualities', label: 'Qualities', meanings: list('big, small, long, old, new, young, good, bad, hot, cold, dark, bright, black, white, red, green, blue, yellow, holy, strong, weak, deep, high, quiet, sweet, bitter, true, false, dead, wild') },
  { id: 'ideas', label: 'Ideas', meanings: list('love, hate, fear, joy, grief, anger, hope, truth, lie, peace, war, death, life, dream, name, word, song, story, law, oath, honor, luck, magic, curse, home') },
  { id: 'doing', label: 'Doing', meanings: list('to be, to go, to come, to walk, to run, to sleep, to eat, to drink, to see, to hear, to speak, to know, to give, to take, to make, to burn, to fight, to kill, to die, to live, to sing, to find, to lose, to open, to close') },
  { id: 'speech', label: 'Said to each other', meanings: list('yes, no, hello, goodbye, thank you, please, sorry, help, wait, sir, lady') },
]
