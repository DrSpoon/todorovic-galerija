// Everything the visitor reads is in this file.
// Each painting has three pictures in img/: id.webp, id-l.webp (large) and id-s.webp (small).
// "standin" is the small note under the story. Delete that line once the text is final.
const draft = 'Draft text. Aleksandar’s own title and story will go here.';
const named = 'The title is written on the painting. The story is a draft until Aleksandar tells his own.';

export const painter = {
  name: ['Aleksandar', 'Todorović'],
  place: 'Arilje',
};

export const works = [
  { id: 'reka', title: 'River between white rocks', facts: 'Oil', standin: draft, story: [
    'A mountain river slows down between boulders. The water is green and brown, and the light has all gone into the stones.'] },
  { id: 'crkva', title: 'The church above Arilje', facts: '2015, oil', standin: draft, story: [
    'The church of Saint Achillius has stood above the town since the 13th century.',
    'A path leads through the stone gate, and a few dark figures give the building its size.'] },
  { id: 'put-roge', title: 'The path, Roge', facts: '2007, oil', standin: named, story: [
    'Pines in full sun. The trunks are almost black, and the shadows on the path turn violet and pink.'] },
  { id: 'kolski-put', title: 'Cart track', facts: '2012, oil', standin: draft, story: [
    'Two thin pines lean over a rutted track. Behind them the hills fade out one after another until only sky is left.'] },
  { id: 'kuca', title: 'House with a blue chair', facts: '2007, oil', standin: draft, story: [
    'A white house under a heavy tiled roof, half hidden by its own garden. Look for the blue chair by the window.'] },
  { id: 'krovovi', title: 'Red roofs', facts: '2007, oil', standin: draft, story: [
    'The town seen from above, roof against roof. Washing hangs between the houses, and the hill behind is still bare.'] },
  { id: 'brda', title: 'Green hills', facts: 'Oil', standin: draft, story: [
    'Rounded hills under a moving sky. A few dark firs hold down the left side while the meadow opens to the right.'] },
  { id: 'maslina', title: 'Old trees', facts: 'Oil', standin: draft, story: [
    'Two twisted trunks grow from the same patch of ground. Their shade is cool, and the field behind them glows with heat.'] },
  { id: 'beograd', title: 'Belgrade at night', facts: 'Oil', standin: draft, story: [
    'The old town from across the river, with the lit tower of the cathedral at its centre. The water at the bottom keeps a few of the lights.'] },
  { id: 'crvena-kuca', title: 'Bird over the red house', facts: '2020, oil', standin: draft, story: [
    'A bird’s head fills the sky above a house with dark windows. Yellow, white and red are laid on flat and left rough at the edges.'] },
  { id: 'perunike', title: 'Irises', facts: 'Oil', standin: draft, story: [
    'Violet irises on red earth, in conversation with the irises Vincent van Gogh painted in 1889.'] },
  { id: 'zlatna-ptica', title: 'Golden bird', facts: 'Oil', standin: draft, story: [
    'A bird bends over a gateway. The gold is built up in relief, and the doorway is the only cool light in the picture.'] },
  { id: 'crvena-ptica', title: 'Red bird', facts: '2020, oil', standin: draft, story: [
    'One round eye, one long curved beak. Under its arc stands a small town of red and dark windows.'] },
  { id: 'plava-ptica', title: 'Blue bird', facts: '2018, oil', standin: draft, story: [
    'The same bird in deep blue. The paint is thick enough to cast its own shadows, most of all around the eye.'] },
  { id: 'kesten', title: 'Chestnut', facts: '2009, oil', standin: named, story: [
    'Chestnut blossom in a white vase against a crimson wall. The leaves carry as much weight as the flowers.'] },
  { id: 'suma', title: 'Forest', facts: '2008, oil', standin: named, story: [
    'Two dark walls of trees and a gap of pale sky between them. The slope below is made of quick strokes of rust and ochre.'] },
  { id: 'borovi', title: 'Pines at dusk', facts: '2009, oil', standin: draft, story: [
    'The last grey light comes through the branches. The ground is already dark.'] },
  { id: 'svrackovo', title: 'Svračkovo', facts: '2009, oil', standin: named, story: [
    'A quiet slope with pines on both sides and an old fence in the grass. The sky is left almost empty.'] },
  { id: 'sveti-ahilije', title: 'Saint Achillius', facts: 'Oil', standin: draft, story: [
    'The same church as in the first room, this time alone. Mist takes away the town, the hill and the people.'] },
];
