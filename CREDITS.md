# Credits

## Music

The nine songs in `public/tracks/` were downloaded from [Pixabay Music](https://pixabay.com/music/)
under the [Pixabay Content License](https://pixabay.com/service/license-summary/). The number at the
end of each original file name is the track's Pixabay ID. Add each track's page URL in the last column.

Song titles are taken from the file names, because the MP3s carry no tags.

| Song | Artist | File | Used on | Source page |
|---|---|---|---|---|
| Synth Pop | The_Mountain | `the-mountain-synth-pop.mp3` | Midnight Drive, side A | _add URL_ |
| Pop Barcelona | VibeMode | `vibemode-pop-barcelona.mp3` | Midnight Drive, side B | [Pixabay](https://pixabay.com/fr/music/pop-pop-barcelona-545899/) |
| Halloween Waltz | BombinSound | `bombinsound-halloween-waltz.mp3` | The Witching Hour, side A | _add URL_ |
| Horror Music | KiraVale | `kiravale-horror-music.mp3` | The Witching Hour B, Ghost Static B | [Pixabay](https://pixabay.com/fr/music/sc%C3%A8ne-dhorreur-horror-music-593677/) |
| Phonk | Solarflex | `solarflex-phonk.mp3` | Ghost Static, side A | [Pixabay](https://pixabay.com/fr/music/phonk-phonk-577924/) |
| Pop Music | Gr0za | `gr0za-pop.mp3` | Phantom Frequencies, side A | [Pixabay](https://pixabay.com/fr/music/pop-pop-pop-music-637358/) |
| Indie Pop Music | Danyvin | `danyvin-indie-pop.mp3` | Phantom Frequencies, side B | _add URL_ |
| Country Music | TataMusic | `tatamusic-country.mp3` | Dead Air, side A | [Pixabay](https://pixabay.com/fr/music/pays-moderne-country-country-music-644596/) |
| Christmas Tune | Twisterium | `twisterium-christmas-tune.mp3` | Dead Air, side B | [Pixabay](https://pixabay.com/fr/music/no%C3%ABl-christmas-tune-645249/) |

### License note

The audio is **not** covered by this project's MIT license. Each song stays under its original
license. Pixabay's content license allows free use in projects, including commercial ones, but does
not allow distributing the files on their own, as they are. They are included here only as part of
the app. Please do not extract and redistribute them.

To remove or replace a song, edit `SONGS` in `src/data/tapes.js` and delete the file from
`public/tracks/`. A test checks that every referenced file exists and no unused file is left behind.

## Interface sounds

The click, power and cassette sounds in `public/sounds/` come from the same kind of free library
(file names suggest creators `universfield`, `soundreality` and `freesound_community`).
Add the exact source pages here too.

## Fonts

- Bebas Neue (Ryoichi Tsunekawa), SIL Open Font License, via Google Fonts
- VT323 (Peter Hull), SIL Open Font License, via Google Fonts

## Built with

React, Vite, Tone.js, lz-string, Vitest and fast-check. Built with Kiro for the Kiroween 2026 hackathon.
