// Okna města (obchody, kasino...): bez tohohle by hra po kliknutí nejdřív ukázala tlačítko "v ruce", než odpoví server.
// Položky oken mají značku bb_okno. Klik na ně se na straně hráče jen pošle serveru a nic se nebere na kurzor.
const jeZOkna = s => { try { return !s.isEmpty() && String(s.get('minecraft:custom_data')).indexOf('bb_okno') >= 0 } catch (e) { return false } }
NativeEvents.onEvent('net.neoforged.neoforge.event.ItemStackedOnOtherEvent', event => {
  if (jeZOkna(event.getStackedOnItem()) || jeZOkna(event.getCarriedItem())) event.setCanceled(true)
})
