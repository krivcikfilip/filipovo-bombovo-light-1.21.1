// MineColonies plodiny (rýže, rajčata, kukuřice...) jdou normálně zasadit jen v určitém typu biomu
// (tagy minecolonies:coldbiomes / temperatebiomes / humidbiomes / drybiomes).
// Přidáme do všech čtyř tagů úplně všechny biomy => každá plodina jde zasadit kdekoliv.
ServerEvents.tags('worldgen/biome', event => {
  for (const tag of ['minecolonies:coldbiomes', 'minecolonies:temperatebiomes', 'minecolonies:humidbiomes', 'minecolonies:drybiomes']) {
    event.add(tag, /.*/)
  }
})
