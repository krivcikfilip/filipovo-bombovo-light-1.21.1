// Filipovo Bombovo 2 - platidlo spawnu (2026-12-29)
// Groš = 1, zlatý dukát = 10 grošů. Bez receptu schválně: groše jsou jen z výprav, zakázek města a arény.
// Tenhle soubor musí mít server i všichni hráči.
StartupEvents.registry('item', event => {
  event.create('bombovo:gros').displayName('Groš').rarity('uncommon')
    .tooltip(Text.gray('Platidlo města. Najdeš ho v truhlách na výpravách,'))
    .tooltip(Text.gray('dostaneš za zakázky města a za výhry v aréně.'))
  event.create('bombovo:dukat').displayName('Zlatý dukát').rarity('rare')
    .tooltip(Text.gray('Má hodnotu 10 grošů. Vymění ho směnárník na tržišti.'))
})

global.bbPrikazy = {}   // sem si server_scripts/bombovo_mesto.js ukládá těla příkazů
