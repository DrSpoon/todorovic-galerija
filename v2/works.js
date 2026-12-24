// Everything the visitor reads is in this file.
// Each painting has three pictures in img/: id.webp, id-l.webp (large) and id-s.webp (small).
// "ratio" is the width of the painting divided by its height.
// "standin" is the small note under the story. Delete that line once the text is final.
const draft = 'Draft text. Aleksandar’s own title and story will go here.';
const named = 'The title is written on the painting. The story is a draft until Aleksandar tells his own.';

export const painter = {
  name: ['Aleksandar', 'Todorović'],
  place: 'Arilje',
};

export const works = [
  { id: 'reka', ratio: 1.2097, title: 'River between white rocks', facts: 'Oil', standin: draft, story: [
    'A mountain river slows down between boulders. The water is green and brown, and the light has all gone into the stones.'] },
  { id: 'crkva', ratio: 1.3965, title: 'The church above Arilje', facts: '2015, oil', standin: draft, story: [
    'The church of Saint Achillius has stood above the town since the 13th century.',
    'A path leads through the stone gate, and a few dark figures give the building its size.'] },
  { id: 'put-roge', ratio: 0.7744, title: 'The path, Roge', facts: '2007, oil', standin: named, story: [
    'Pines in full sun. The trunks are almost black, and the shadows on the path turn violet and pink.'] },
  { id: 'kolski-put', ratio: 1.4365, title: 'Cart track', facts: '2012, oil', standin: draft, story: [
    'Two thin pines lean over a rutted track. Behind them the hills fade out one after another until only sky is left.'] },
  { id: 'kuca', ratio: 0.6565, title: 'House with a blue chair', facts: '2007, oil', standin: draft, story: [
    'A white house under a heavy tiled roof, half hidden by its own garden. Look for the blue chair by the window.'] },
  { id: 'krovovi', ratio: 0.7554, title: 'Red roofs', facts: '2007, oil', standin: draft, story: [
    'The town seen from above, roof against roof. Washing hangs between the houses, and the hill behind is still bare.'] },
  { id: 'brda', ratio: 1.3459, title: 'Green hills', facts: 'Oil', standin: draft, story: [
    'Rounded hills under a moving sky. A few dark firs hold down the left side while the meadow opens to the right.'] },
  { id: 'maslina', ratio: 1.4116, title: 'Old trees', facts: 'Oil', standin: draft, story: [
    'Two twisted trunks grow from the same patch of ground. Their shade is cool, and the field behind them glows with heat.'] },
  { id: 'beograd', ratio: 1.4368, title: 'Belgrade at night', facts: 'Oil', standin: draft, story: [
    'The old town from across the river, with the lit tower of the cathedral at its centre. The water at the bottom keeps a few of the lights.'] },
  { id: 'crvena-kuca', ratio: 0.8424, title: 'Bird over the red house', facts: '2020, oil', standin: draft, story: [
    'A bird’s head fills the sky above a house with dark windows. Yellow, white and red are laid on flat and left rough at the edges.'] },
  { id: 'perunike', ratio: 1.3421, title: 'Irises', facts: 'Oil', standin: draft, story: [
    'Violet irises on red earth, in conversation with the irises Vincent van Gogh painted in 1889.'] },
  { id: 'zlatna-ptica', ratio: 0.8071, title: 'Golden bird', facts: 'Oil', standin: draft, story: [
    'A bird bends over a gateway. The gold is built up in relief, and the doorway is the only cool light in the picture.'] },
  { id: 'crvena-ptica', ratio: 0.7971, title: 'Red bird', facts: '2020, oil', standin: draft, story: [
    'One round eye, one long curved beak. Under its arc stands a small town of red and dark windows.'] },
  { id: 'plava-ptica', ratio: 0.8037, title: 'Blue bird', facts: '2018, oil', standin: draft, story: [
    'The same bird in deep blue. The paint is thick enough to cast its own shadows, most of all around the eye.'] },
  { id: 'kesten', ratio: 0.8022, title: 'Chestnut', facts: '2009, oil', standin: named, story: [
    'Chestnut blossom in a white vase against a crimson wall. The leaves carry as much weight as the flowers.'] },
  { id: 'suma', ratio: 0.7506, title: 'Forest', facts: '2008, oil', standin: named, story: [
    'Two dark walls of trees and a gap of pale sky between them. The slope below is made of quick strokes of rust and ochre.'] },
  { id: 'borovi', ratio: 0.7963, title: 'Pines at dusk', facts: '2009, oil', standin: draft, story: [
    'The last grey light comes through the branches. The ground is already dark.'] },
  { id: 'svrackovo', ratio: 0.7515, title: 'Svračkovo', facts: '2009, oil', standin: named, story: [
    'A quiet slope with pines on both sides and an old fence in the grass. The sky is left almost empty.'] },
  { id: 'sveti-ahilije', ratio: 1.2618, title: 'Saint Achillius', facts: 'Oil', standin: draft, story: [
    'The same church as in the first room, this time alone. Mist takes away the town, the hill and the people.'] },
];
