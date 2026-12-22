// Everything the visitor reads is in this file.
// To put in a real painting: replace the three pictures in img/ (id.webp, id-l.webp, id-s.webp)
// and edit the entry here. "standin" is removed once the painting is the painter's own.
const cezanne = 'Stand-in picture: a painting by Paul Cézanne, shown until Aleksandar’s own work is photographed.';

export const painter = {
  name: ['Aleksandar', 'Todorović'],
  place: 'Arilje',
};

export const works = [
  { id: 'gardanne', title: 'Gardanne', facts: 'Around 1886, oil on canvas, 80 × 64 cm', standin: cezanne, story: [
    'The town climbs the hill one roof at a time until it reaches the church. Cézanne lived here for about a year and painted it three times.',
    'He never finished this one. In the lower left the houses are only outlined, and the bare canvas does the work of sunlight.'] },
  { id: 'viaduct', title: 'Mont Sainte-Victoire and the viaduct', facts: '1882 to 1885, oil on canvas, 65 × 82 cm', standin: cezanne, story: [
    'The mountain stood on the horizon of his whole life, and he painted it again and again.',
    'Here a single pine cuts the valley in two. The railway viaduct behind it was modern, but he let it look as old as a Roman aqueduct.'] },
  { id: 'cracked', title: 'The house with the cracked walls', facts: '1892 to 1894, oil on canvas, 80 × 64 cm', standin: cezanne, story: [
    'An empty house in the hills, split from roof to ground. One black window, no door in sight.',
    'The rock beneath it is painted with more care than the house, as if the hill were slowly taking it back.'] },
  { id: 'pool', title: 'Trees and pool at the family house', facts: '1885 to 1886, oil on canvas, 65 × 81 cm', standin: cezanne, story: [
    'His father bought this estate outside Aix when Cézanne was twenty. The garden became his open-air studio for the next forty years.',
    'The two chestnut trees hold the picture like a door frame. Everything else happens in the gap between them.'] },
  { id: 'estaque', title: 'The gulf from L’Estaque', facts: 'Around 1885, oil on canvas, 73 × 100 cm', standin: cezanne, story: [
    '“It is like a playing card,” he wrote to a friend about this view. “Red roofs over the blue sea.”',
    'There is almost no movement in the water. He gives the sea the same weight as the land and lets the two press against each other.'] },
  { id: 'cards', title: 'The card players', facts: '1890 to 1892, oil on canvas, 65 × 82 cm', standin: cezanne, story: [
    'The players worked on his family’s farm. He drew them one by one before he ever sat them at the same table.',
    'Nobody speaks and nobody is winning. The man standing at the back has been waiting for this hand to end since 1892.'] },
  { id: 'reddress', title: 'Madame Cézanne in a red dress', facts: '1888 to 1890, oil on canvas, 117 × 90 cm', standin: cezanne, story: [
    'Hortense Fiquet sat for her husband more often than anyone else. She knew how to keep still, which was the only thing he asked of a sitter.',
    'The chair tilts, the curtain leans, the wall slides away. She is the one steady thing in the room.'] },
  { id: 'primroses', title: 'Apples and a pot of primroses', facts: 'Around 1890, oil on canvas, 73 × 92 cm', standin: cezanne, story: [
    'He rarely painted flowers. They wilted before he was done with them, and apples were more patient.',
    'This canvas once belonged to Claude Monet, who knew something about flowers himself.'] },
  { id: 'ginger', title: 'Ginger jar and eggplants', facts: '1893 to 1894, oil on canvas, 72 × 91 cm', standin: cezanne, story: [
    'The same jar, the same blue cloth and the same plate come back in picture after picture. He moved them the way another painter would move models.',
    'Look at the plate: it should slide off the table. It stays because the colours hold it there.'] },
  { id: 'apples', title: 'Apples', facts: '1877 to 1879, oil on canvas, 23 × 33 cm', standin: cezanne, story: [
    'The smallest picture in the room, hardly bigger than a sheet of paper. Step close.',
    'Each apple is built from short strokes of pure colour laid side by side, with no outline to hold them.'] },
];
