// A waiting worker replaces the entire bundle after the last open game closes.
const version = 'way-run-100';
const pulseMaster='assets/entrance/first-pulse.mp3';
const optional=[pulseMaster,'assets/entrance/first-pulse-motion.json'];
const files = [
  'myboy.html','myboy.js','score100.js','caldera100.js','magma100.js','divas100.js','tracks/myboy/poster.jpg',
  'screen-awake.js','formats.js','pulse-art.js','pulse-menu.js','pulse-cache.js',
  'barrel.js','rues93.js','arche93.js','couronne93.js','place93.js',
  'iris89.js','iris89-score.js','platforms89.js','theatre90.js','hands90.js','loges90.js','drape90.js','coulisses92.js','soleil92.js','roue92.js','ruban92.js','stations91.js','viaduc91.js','pont91.js','orch89.js','orch89-score.js',
  ...['place93','arche93','couronne93','rues93'].flatMap(n=>['json','bin'].map(e=>'tracks/boss1/'+n+'.'+e)),
  'resonators.js','tracks/attraction2/resonators.json','cosmos.js','cosmos-motion.js','tracks/attraction2/tides.json',
  ...['globe89','socket90','hands90','loges90','drape90','soleil92','roue92','ruban92','foyer92'].flatMap(n=>['json','bin'].map(e=>'tracks/attraction2/'+n+'.'+e)),
  'solar.js','tracks/finalbattle/solar.json','tracks/finalbattle/solar.bin',
  'ensemble.js','accents.js',
  'player.js','player.css', 'cards/chrono.webm','cards/chrono.webp','cards/live.webm','cards/live.webp','cards/classic.webm','cards/classic.webp','cards/zen.webm','cards/zen.webp',
  'chrono/city.js','chrono/run.js','chrono/hero.js','chrono/sculpt.js','chrono/enemies.js',
  'flight-tricks.js','flight-editor.js','tracks/boss1/deck-bands.json','flight-physics.js','flight-path.js','rhythm-flight.js','flight-course.js','tracks/boss1/flight.json',
  'boss-pulse.js',
  'flight-world.js','cockpit.js','three.js','pilot-city.js','pilot-fleet.js','assets/pilot/structures.json','assets/pilot/structures-lite.json',
  'stage.js','stage.css','pilot-ship.js','live-show.js','live-audio.js',
  'tracks/boss1.json',
  'tracks/boss1/music.mp3',
  'tracks/boss1/analysis.json',
  'long-flows.js', 'flow-lines.json',
  'boss1.js',
  'tracks/boss1/arrangements.json',
  'tracks/boss1/voices.json',
  'tracks/boss1/voyage.rift.json',
  'tracks/boss1/reference.rift.json',
  'atelier.css',
  'index.html',
  'install.html',
  'audio.js',
  'take.js',
  'arrange-worker.js', 'recovery.js',
  'attraction.js', 'layers.js', 'source-rack.js', 'workbench.js', 'workbench.css', 'midi-import.js', 'arrange.js',
  'music-map.js', 'conductor.js', 'conductor.css',
  'setlist.js', 'mixer.js',
  'biomes.js', 'ribbon.js', 'ghost.js', 'progression.js', 'progression.css','mix.css','mix-phrases.json',
  'release.js', 'app-actions.js', 'update.css',
  'rift.css',
  'covers.webp',
  'tracks/attraction2/cover.webp',
  'tracks/finalbattle/cover.webp',
  'orchestra.js','rig.js','city.js','metropolis.js','tracks/boss1/bays.bin','tracks/boss1/bays.json','city-score.js','tracks/boss1/city-motion.json','tracks/boss1/city.bin','tracks/boss1/city.json','tracks/boss1/orchestra.json',
  'precinct.js','sanctuary.js','sacred-score.js','tracks/finalbattle/sacred.json','tracks/finalbattle/sanctuary.bin','tracks/finalbattle/sanctuary.json',
  'sentinels.js','tracks/finalbattle/atlas.bin','tracks/finalbattle/choir.json',
  'sky-boss1.webp',

  'shelf.css',
  'shelf.js','ident.js','entrance-sound.js','guide.js','guide.css',
  'rift.js','lesson.js',
  'resonance.js',
  'atelier.js',
  'analysis.js',
  'sync.js',
  'orbs.js',
  'performance.js',
  'tunnel.js',
  'voyage.js',
  'itinerary.js',
  'landmarks.js',
  ...Array.from({ length: 5 }, (_, i) => 'tracks/boss1/scenes/' + i + '.webp'),
  'worlds.js',
  'spectrum.js',
  'rift.png',
  'orb.png',
  'barlow.woff2',

  'rift-192.png',
  'rift-512.png',
  'manifest.webmanifest',
];
// Regenerate with node offline/cache-index.cjs before each release.
// BEGIN GENERATED
const hashes={
  "accents.js": "VK7XNUYZ1XxSHzTtisFWqR/fdVoXiwzm2x8yYyY2ah0=",
  "analysis.js": "eROmFdkvNiIaejXtDhDU9OoS7VQQRDrSoVM1CTpp7uY=",
  "app-actions.js": "S2BSw0S/0u2qqbuXgCbgtL3/8RzubPe3sq6Re5JlelI=",
  "arche93.js": "HeC3Z97j1Ag5bTeswAzmZGH4nTjktfiVixSI3WSrlak=",
  "arrange-worker.js": "z+da9UFFjjHEihI4EWbM+chy20wYZpeoEbSeLA1+2Ow=",
  "arrange.js": "2WRrUsoU9ME95WaxA8XOXh3iKk1oClWbKgfoqFn8LLQ=",
  "assets/entrance/first-pulse-motion.json": "OPyBHBOPujaTHPbHGfyp3rwA9sS94u74XFH4IAvfHTs=",
  "assets/entrance/first-pulse.mp3": "sUd1VfNqYe3y21OUQDJFeu3uZH8zPvhWNFiXps8ehqM=",
  "assets/pilot/structures-lite.json": "E5KTpoSeXEFtujkuHTi/GDIWhHiVRNfie0rVS4yNH9w=",
  "assets/pilot/structures.json": "PbCr9kIrpN9Gzvhz/xZNtUKiETjrVR+1Z3cAUQWSUTc=",
  "atelier.css": "W1NoS1d74VP5RfmXMDLFhb95/r7WBpVwCgTvPVs4JOc=",
  "atelier.js": "LrMyaOSYr24Zd7l+q9X5/6SQjSuKR0ACvNfIIE8UXAA=",
  "attraction.js": "cnctiosndpBIeivIIU4x5HDtoz2uDmI3XbAaw9P2WRI=",
  "audio.js": "QhqtPG3EFmYh0gBdrduaIJ05FHZ1nrA0p46+hQQXiB4=",
  "barlow.woff2": "N4elpBkXFjDmiQz6R8TaBnR00AXND/jcEewJD9w+4rg=",
  "barrel.js": "c2/fbJnDLlAyG/WoJP7DsIW/9+kAWH5QUUffkg4+Fvw=",
  "biomes.js": "XvkCYGNKxoIxmmf4T6nnQ/YHMNTK9NFIDM2j7+SBSBU=",
  "boss-pulse.js": "IlaSkWrJJgAYiUvacnTVTLVA+W2y/cEoOCwCjhduB4c=",
  "boss1.js": "UetKiprb3BlXDE5Zjr0VwLUbx86Ul9LoGx6BX2zIJRo=",
  "caldera100.js": "95nq9wijH6430bgJUxwkZKzK4Mfaa5lhpcSjQ/baYSc=",
  "cards/chrono.webm": "ztbDLUIYngkI7x/MDneS7GqJldC1otZmrayndubIRGk=",
  "cards/chrono.webp": "Kvj/NBdkraw5xhF6rLla/7a5sgh+5VysQrfyaH5Tjmc=",
  "cards/classic.webm": "qiVOSeSM0XdDNy/LZXPlmaPGWDybAGZhNu0qW4Q8yUs=",
  "cards/classic.webp": "ys5wIXMhqRjAEQyr1X/8wG3ewxQNyRJOfQIhDGB1RLU=",
  "cards/live.webm": "eT0HMx/n9j01gBBMmfU1FEUaiVaEch2XA5s/uZnWa7M=",
  "cards/live.webp": "zAMbWtMAXxTdysRhE1+ymw3vYQAm3aZDFZpyB5U5lbk=",
  "cards/zen.webm": "NZsAVUQj+NwOKvumkzKWw3hFocuVKwqfjO7pNsd8Plc=",
  "cards/zen.webp": "ovxMgFpUvTqRzTocbR0ySMk0mx9KE28MKiV4arEZHtE=",
  "chrono/city.js": "ptlsYcmtq2omM2RUkTItGEk3FWhIMN/lJXPN0J+2wMM=",
  "chrono/enemies.js": "YrqiISTq9mX78DaLzxc3SyOwL2oVRCyokVV0BO9dtFQ=",
  "chrono/hero.js": "4Qq7xeZfO/p2KZ8Rd/xo2gcdebfukvPgFzpWkM6jjQk=",
  "chrono/run.js": "K/zrosmh5dAHhwA+p0CRezOIVbZ36iqPT3VQ0wyd/Co=",
  "chrono/sculpt.js": "6+DfFpvgtJ44iK+wDDIE5XpLlNAtJ7hMS7ocqdnNOY0=",
  "city-score.js": "lOUVgCT+YiV3yJwb9gSKFQjdy8szR3wyTMn/u/k9800=",
  "city.js": "KhWqevIwShGEg89UrHuY7Pkfun729abKCPq/fzHujHE=",
  "cockpit.js": "J8DUTkBwr/7tQDQ7cC/LYEh6oboA17SH2lM/Ci2MWWE=",
  "conductor.css": "zi92r3XHoKe+pLx81zVNRF2wyNGcdYu/uWeq6g5GQO0=",
  "conductor.js": "pAm+xnhmJ9I0U60zVBdILOQXfaxfVeZ7NfeNufd943Y=",
  "cosmos-motion.js": "Ka4LLR9ipWtqW7HY3SzfIW9/GkV7YLM/ihb+e9bN3m8=",
  "cosmos.js": "V3CSo8HAT+T8lvTH+Ypqzw2eDXeUV3KhvAEwPQgqXY8=",
  "coulisses92.js": "LwLr8V47whWPOFZ5K7TEvtKo05s85SMrsqYX7f+y4IY=",
  "couronne93.js": "UDyzl1lA0add5MTPhcGnFNtayQD1kruH9ApjCoKmxIQ=",
  "covers.webp": "gc+bkNosjJHRUFuvoZJNzH7KC3x+XnxkxD5sUROe0kU=",
  "divas100.js": "BFxECUL0S33UYSlV9fgUfRARlqUYCPP5pLjFxMhVMSQ=",
  "drape90.js": "pqKWL2lWa7y8IZI+UOq4R2VIB3s3EO7BjpkSdO+ahB8=",
  "ensemble.js": "rC1MUCUNkIq6ZwSf2swfoaugRQes2sQ9TxyQtACylEc=",
  "entrance-sound.js": "jjmif9j0Tb0iAIlEBnJNad6p4wHuWJioW7CtA/inxOM=",
  "flight-course.js": "f8xe9pGKXAvLH+MR2k57+ssTlSmk16KeOqDevV3qt3Y=",
  "flight-editor.js": "PnA/A8x82FF/vqm6kddPH4JNlH0WuMoBetcrrh0YE3Y=",
  "flight-path.js": "KbVsD3+vMxTvYov9adhlBrPqt7pEpJcHnR5gDofWFiA=",
  "flight-physics.js": "4UeMCJ55zBKpppIzFYxG/x7D3dUbBx1QTu3ImZIHMso=",
  "flight-tricks.js": "+bCMQnrt5qjvCJSKYtJc19rCuFzfIxOG82AECKFy78w=",
  "flight-world.js": "eLKFi+xuQ1jvXXVHsw+r2nQsLBT0/flnvrbF6DiOX+4=",
  "flow-lines.json": "Iz5+15POBg62LXnSC9xdNMDfBOH8jdQhAk9nVel7oak=",
  "formats.js": "WV/Ai4N7xYEXt/CdZSzkSRIPxblYtImXMKuSBQe4XGw=",
  "ghost.js": "VZuY/ltaKk9uh39PS4yDA/deshUUMlK0ojVzm1sm8gE=",
  "guide.css": "Z6G+lIqlhPf+JlNCUSjLU743mHPVzcrKnbCoU3PGS+M=",
  "guide.js": "BEZniV4HR3qLZyFahsIcchsACkRFqwfXYbPXV2BzvSM=",
  "hands90.js": "ptkyciy4emNQefvdUYRjccZTYsKvc1ibO62MzPTGmZM=",
  "ident.js": "huSZb4OIqnaBHlAP5qDIdTQWMn7XnK6QKJdP9nuUptI=",
  "index.html": "xewTc3ah/q1x7ovWyuEWN+5pcx7vaMkdk11rbrAOtYM=",
  "install.html": "9j8uGLhnWKGGFwrVM6sG8JbcqPpKoccJBfuUbUc4FNA=",
  "iris89-score.js": "fqoaUD7KkFALFMk/oKGdvShxpnkope1gGiN5rSf4Vns=",
  "iris89.js": "lqjxosYMv9giE9Yag2fRjRbfVbiRrtO9jrA5k9Wsq8Q=",
  "itinerary.js": "dYry/CeXTsuys5DLEi6le6oxZadBcJVmxDGj2cqhGHk=",
  "landmarks.js": "YJZUj1UPQZWnskR0A2aSuSokmCmoSIRgaWaCsNGMtOY=",
  "layers.js": "LjpaBZlsgy94ibtsDKzZ7Qi/qdyzVJEoZY2pgJPXLq4=",
  "lesson.js": "LqdwllT9zXxy/SUYNEheHBppB9Dv1/2hmeUHeHNKjgo=",
  "live-audio.js": "B5AgYJKht729Tynb/yamOL0JdSIzkPUsclV4XmdI0jI=",
  "live-show.js": "ygiTiU477A6OedLsK8QguuX0QNpSv3z5unXDL4QigNc=",
  "loges90.js": "BT6qmYDsj4XZ58MO+UYqwFTvx3qJWZKaqnQyL+7gUJI=",
  "long-flows.js": "3GctggmzUg33eXAT4lR5D9OfUn+gf06V4Zts8hsaS0o=",
  "magma100.js": "sewhSslOXvFhnuGx5HiwFFoS4kYHS9Ap1P5qCFiAuCI=",
  "manifest.webmanifest": "tGhFrx2KKERZVedKVLi8hH+aSPUIWk7L3gWzNYZ0/r0=",
  "metropolis.js": "OasGIVvfAhcyRz2LBmZZOGex3qGMHGp4IeM+hZ51Dt0=",
  "midi-import.js": "azvU/TfH4ymMOySK+JxR7QIWc2+bhBhv3uXO4UpG7o8=",
  "mix-phrases.json": "YjM7Mrun8VANKTw0D1OCCuVvzo4xmKUAFXMMwEE8dNw=",
  "mix.css": "dd+bpcN4d+SVTAhaYOJnQ5sE7jk1p8YD2ABjWo57UDw=",
  "mixer.js": "Y9uKFe9fyb6r2S9+jhWNnLFIDeCt4lf5d/WeCnQTZJ4=",
  "music-map.js": "eA9w8toHEomipTOJ17heDhOAsXCI2xEaHyBBsYL7I1M=",
  "myboy.html": "3ac19MEotQ8mVlqjQZCr04wWnWI5ukRWdKPdlEEKAP4=",
  "myboy.js": "0rOCg5bAd7OFxFImoj9k2KEAPHDVYSc2hVFuS8KkvKE=",
  "orb.png": "wIjCuq6XvP/bePrzVxuBllKoybodOBYGe5Isu2Hyzh8=",
  "orbs.js": "IcMVyG5kkI6ak9jCMH/hK3en7pyQXhLJ4tgld0eNtrA=",
  "orch89-score.js": "8v39uzrpi8Ph+AWYzhsYW6ZvnGicTAFJwrdvUfkUFJc=",
  "orch89.js": "ym5cU0IcEe4EOeaZBMYs2NHS+wP/3cZ9UnfmLq8xdDI=",
  "orchestra.js": "mX7SxK3gkSyD3xorzsy5djtBTrpSwAP0Bxt5e6C1etM=",
  "performance.js": "lsAod0KoTd3OTOBLYUsgnw9xy+tLj85SBKN62tHFyb0=",
  "pilot-city.js": "IcJw81UlADlrTobxVqWM+1bQN9N4JPMT4MUBMSv+oc0=",
  "pilot-fleet.js": "VBZguJOXtcwQ1ds5hqfwrU272oWox1h+GwDNQ4b74Vg=",
  "pilot-ship.js": "vUJkTCNdwOGQ3wcqX8I9q3/cscU2tuFQFUlv17OPSLc=",
  "place93.js": "31WVFK8TUrzaizVP2XdFoLW0+ugCbn6WXYpoa2gPy9k=",
  "platforms89.js": "io2g+1a3jNN6zclNCVU4X+8OrP91oskthGGnVogY6kU=",
  "player.css": "cv3XEGgw0DIlAwxDhBPPhFIGa/fmhcE7blJNoeyFwLg=",
  "player.js": "VhQpFnCTN7/WTkEAe2NYTyGvSYi71rrKhP1SOx7z9K4=",
  "pont91.js": "QxCS0280UfGJgbA0D9z9pFvgyciGsP8b6rPCeAO5OHo=",
  "precinct.js": "0hjSb44mr+QeOl8GR4bzcGvM1SK2siFj+Y0+6LuhZsU=",
  "progression.css": "VuV/a2a9W6mIzLypHyXhZTcEODb7FTTlhBaDfZnDDcE=",
  "progression.js": "1nK5b84mS8vZDN2jPHsnvldluIC0RaS0w2zi0CrOCos=",
  "pulse-art.js": "CrHJ6oYa0eBD796+oHLzXb5bfbCkqCzDM9bDJfu5zOg=",
  "pulse-cache.js": "QSN9uVSl1iEIz6+RPZy7mpFI7khK2nKWrKCvRHHsGbw=",
  "pulse-menu.js": "QR1EBUC63aTZw4vPRQx6YJBQpNgHYQ3dNNu8abwQ1tc=",
  "recovery.js": "PwoV5GIf5N9O9KKhEBekdb+nN9tiprUBIJUeo6CYXcM=",
  "release.js": "SJy4atc59uJVXO03brQ7s8b6p6LpYEStK88yWbBm0Ic=",
  "resonance.js": "HuoMpA86jGoJmWxftdfeGW94kxTgzuTTDE76gHClzNc=",
  "resonators.js": "MHhNYgLG2FAzsxy23GO/NXF8/lCC+ZMDfPy/aLi/Ikk=",
  "rhythm-flight.js": "/bLwW/KSusGON0at8qi8ezSJCJB9D7rk/GMavG4tLn0=",
  "ribbon.js": "TFVAVCMCLXRIVpAxNRmootwCLyPlTbxYbdD/HZIQ/LE=",
  "rift-192.png": "sKnH9Hv6RTp61IUK2y27ssGKbkdLe/9LIbf2nck89b4=",
  "rift-512.png": "lQIUBvTx2rRFx5d9NVIRAu/XG/j/IwgYwrTlI5UDgG0=",
  "rift.css": "8lTev7KRgidGdYKmSz/W5PIrcDBhobdbW5qUgv3KhYI=",
  "rift.js": "ADUpgwO4CUl1IMd6AqAXwP/XXXyQivecs0J2RF3hCuQ=",
  "rift.png": "Q6ug+30HqB3Ev4A5RWJqXDLPJMibGR934x8p4OQfk2k=",
  "rig.js": "Rut5zwJFNe1RYw6rUefWa/pdqgLYkiqi8FG9FNo/Fgo=",
  "roue92.js": "95IndBOIyWqYhlANzaIH+mRtr/tzjh2WnkAtR4/VdGQ=",
  "ruban92.js": "0RaqX2AZzwrHl8bFYj4gycTlRP8FUCyWZmdqxTiTV5Y=",
  "rues93.js": "vm6czA9z6hXC7P+W8yLlOtgqTEC73Pp0l9WyDVkwRnU=",
  "sacred-score.js": "2Ky3p4JW6fbo2DEg04155bRvqLJJHbJXCBYRNsLzNf0=",
  "sanctuary.js": "iGiQIeUkPnFLnF7WhuotZX4F7oxUI7cHAzHIP3DCBrQ=",
  "score100.js": "EwIQBRhSAY0ajSwAMCnuddCAV7ANKwkNpdBZPBEjJ8A=",
  "screen-awake.js": "oIRAu4wSMjX+KYTMlD+vQFghSy7l4qKFKESLCFiILuQ=",
  "sentinels.js": "hpXcp5YdepEjxlkDqK9XHv/wRlUjdkbbN/c8lkc+7tA=",
  "setlist.js": "48UsjSNdRCrCB66eQtrWATX0CdM7FCqDOn8U3BAsJAg=",
  "shelf.css": "IMCLb/PwFIJg/jYEcZe2T8/IyXWqz4Q+fJ5Oo3zLweg=",
  "shelf.js": "Tk15Rg/48Sn/qtF1rR6ivcX+ufrSbx5IdH9r9H36bvw=",
  "sky-boss1.webp": "WjUgFDlECQZrdMQpxqC50W9Wm5wSX3cN3xQQylR3tp0=",
  "solar.js": "Ph2MHxETgfSnKlhBH3+T7a3PYV+emICPbeSW0v4rTFA=",
  "soleil92.js": "xPVLt7lXGrJ4xEql9X5GLTosg2xUNdXH3Aq3jx5zNbI=",
  "source-rack.js": "tPbsi6lYfl78ExIJua+LezeUvFAjgES/BDOULSLK9lg=",
  "spectrum.js": "WM/W1i5PMr+z9iIVWwRnmYS/H7OQVN3ZOdjA9KC3riU=",
  "stage.css": "KYrWlfRzcxYbc5Pw5Jwup9XEPIeU/ghXhn7fxMjOcNA=",
  "stage.js": "7QxerZRekCoEDHz1O/gFpWdIhs8fz0Y/bMs2vKp5WYI=",
  "stations91.js": "1933fKXbxrhs67Jx39vfHqG/jigmqzJ0R9wj0CQrJFY=",
  "sync.js": "PsCBleHROVF8V6VFlhl+M+3xqyg6K6X3IDdSfmgk+yE=",
  "take.js": "YdKweLKtvD2T/1lfM9x8a7fx3fVZXc6sG54I5osIvIU=",
  "theatre90.js": "mb/1gmlvdlURcUm8L/15GxdecrZON7OC82P8nLxnrKE=",
  "three.js": "987jx1M0SaFQXMEstRKLiePU/T1+pisF+fVGSiF0cu4=",
  "tracks/28012022/accessible.rift.json": "Rj2Qax71DlH3BC7/a/Ljpza0cdqfdeFuyYpsRq+ACSs=",
  "tracks/28012022/analysis.json": "ykIimdUkacL7mpZh6VFslLtBUn+OBw6rRvqUAhJ4B0E=",
  "tracks/28012022/expert.rift.json": "mTcx6k62vhMxtw0nWTiYJRs4TW0O03jY2bmixEo2nQs=",
  "tracks/28012022/music.mp3": "WgyocFmMh5B6y6j4ojt64o2uPDJhkyIMhPDrePuMt24=",
  "tracks/28012022/normal.rift.json": "GELdRf8WekFvTzTpirpb0asgNrwy21Q+swu2nFy7up0=",
  "tracks/28012022/scenes/0.webp": "2pxIUby1ASnaa8TknS8fHCLCcpTJHFmKadVQV9r5XYA=",
  "tracks/28012022/scenes/1.webp": "pYtymaHjYyaZKu1+xAJnYCRYMqdXh35k0ntfg+AiM5E=",
  "tracks/28012022/scenes/2.webp": "sWeIMO7E0NBsnEt7VW0GIPdZXw9X2ncHPPruoLYsXKk=",
  "tracks/28012022/scenes/3.webp": "C1mwa0DENlUVz9NIzOEO6diA+AkdMLM/iqsP/EGDAxk=",
  "tracks/28012022/scenes/4.webp": "Q+2eJftn4nyJvBBjtF3HeJkq2h4yQr62+L0AUhPFt6w=",
  "tracks/28012022/solo/accessible.rift.json": "Qa+Of2hDp2lh7hccIRml2U91LIpK/0FyJE4VQxTWDJs=",
  "tracks/28012022/solo/expert.rift.json": "8ZHkiHEJvZooTlyUK5cwHD046qnQQh6+M+DwXnhviwo=",
  "tracks/28012022/solo/normal.rift.json": "BPv3n8Z3RRpotzO1j6RCpXLq4UWnYHLi1LyrX5WrEEg=",
  "tracks/28012022/solo/rift.rift.json": "LLA9m3JczXtI+EH0XgONgv6izMAGu1pjZl3dZeFYIHE=",
  "tracks/28012022/v30/accessible.rift.json": "25EjKstTXylRYYDgTBrU9vS7VLFpe7C5qL22NyPWKNw=",
  "tracks/28012022/v30/expert.rift.json": "BHr/edsHn3FcjUsVplPeP8ZX1GeSIpikmIhtj9eB01Q=",
  "tracks/28012022/v30/normal.rift.json": "vjj8j2l6X6dz5UM/HeEG2VTVwbug8umRqVr8t3fZktE=",
  "tracks/28012022/v30/rift.rift.json": "LTAD9GxwpVxuMTISur/HMOdRK1aKgXLswpupKmmAwSU=",
  "tracks/attraction2/accessible.rift.json": "y6Tbz9bObTVXQKS/nGKt/8uvPlt2odR7y0S2db29yJY=",
  "tracks/attraction2/analysis.json": "f/cfVVGKOaFTHNUdCchqjiuSDDbFwABQ/28XC7S6UVg=",
  "tracks/attraction2/chimes84.bin": "eWMD2ztyPHNhmWHfCV7TsCPURtFTJxr+9EjqpRmiImc=",
  "tracks/attraction2/chimes84.json": "yxZwJ3UKfpDBAs5/1YWJqAn/mN+XacsHKI0mh04cvL4=",
  "tracks/attraction2/cover.webp": "I03B/HXaJwbTd8Qktg+cwljl79b0boyHCW04uYhesfA=",
  "tracks/attraction2/drape90.bin": "IftC0yU3ablQ/YPLcn4u/+3CuXLlXEdIcvWXkjUWDOg=",
  "tracks/attraction2/drape90.json": "qIQYKjWpWIVLLSJOxSdwYuyEHxz0lStdAag3N4puMZI=",
  "tracks/attraction2/expert.rift.json": "bpCSXxlu4JwS9ba3freYXuktK9rt5STW95KJ3iS8ELM=",
  "tracks/attraction2/foyer92.bin": "7qAAxInj+X8nfyhSWzF1uD7QMIpXVU+LVpz7mr6yvPc=",
  "tracks/attraction2/foyer92.json": "ZncR8ctaXnbLv34K2/51ECZGW2ZMpeGAJ8XUQDF6QYQ=",
  "tracks/attraction2/globe89.bin": "BQ4YT6iC70sW5pq+D5X1kBjroNe8mfSr+CplsQDS4nk=",
  "tracks/attraction2/globe89.json": "PVDcyEx6wr9rRGjkl3pQDwYIDs2Q4GUkxvuLIaImOBE=",
  "tracks/attraction2/hands90.bin": "CEi4xmGeskJeVUm/wj+rgIVB31LNkp4B1hdvF3Efi2o=",
  "tracks/attraction2/hands90.json": "+Tz2C/QMXlPDFjSht+Ji37ppz3HjACl+qqlQ/4PpAYc=",
  "tracks/attraction2/instruments.json": "SY1TA+tRnxTYCs4ykfcDKfNhGlvmnEemy+WzibaGkKY=",
  "tracks/attraction2/iris83.bin": "hPb2vC4j7mJAicg9oRGd/PK2mVd0rlH2b4p1h7FauHk=",
  "tracks/attraction2/iris83.json": "lMOAQVWG6S0yaY9aoXZimkICG6tGgItpDUSbutVYO+g=",
  "tracks/attraction2/iris89.bin": "nMBOcv3dwwICkPV3XaNwM/l0oBn3E5o6w3lyBb6010I=",
  "tracks/attraction2/iris89.json": "QDEOxIHsAghFnMpzxjWLmZh21vyMJ95+qUvOeAftTww=",
  "tracks/attraction2/loges90.bin": "1Id8E6zw3yaqKgqz8sm2WUmRFm3xfNVY80bBc7bgYIo=",
  "tracks/attraction2/loges90.json": "XTKKrlW0l6DmowPlR8X27SIMCoP4LJdTXLiindU3dXg=",
  "tracks/attraction2/music.mp3": "U08EE7tSPj07Y/xtBwwWeT2ZaYpUWv7od9dcgdv1t1w=",
  "tracks/attraction2/normal.rift.json": "47k4Zvb7GNyAh7ssVwVa6YVObqnYj145YeckBbLvcMw=",
  "tracks/attraction2/partners83.bin": "YwBUDvzyuoFQl3iILtTXZ7+f7gt/AyOSJ96R26tEVv8=",
  "tracks/attraction2/partners83.json": "uxWDzA9G+pSnBUQfmRuE1jvHwNWnJa1vA0kr4vO5t/s=",
  "tracks/attraction2/partners89.bin": "NC7AoYumnjydx2Ge08Add0Q+1PMvoUFmz/P8BKtoF0Y=",
  "tracks/attraction2/partners89.json": "2OmxxHYEXlJy+whOVydmjGuBj1FQe6OtcyQwSROoVwc=",
  "tracks/attraction2/performance.json": "HdZejMeFQzDHvDVVIYBakNoj3eWWzs1jn+duXARJkvY=",
  "tracks/attraction2/reefs83.bin": "+aRHLk3miXkH7boURS4fbWbrJux4fXgXQKK1zy+eGQA=",
  "tracks/attraction2/reefs83.json": "jJaIOVCshA2+U7ZrILH2vAIw8R52AtbEldixJ+jEKCE=",
  "tracks/attraction2/resonators.json": "9xgRgB7wh4X3XVaCcEN42Rcq38nMhC5DviCMKo4EdsA=",
  "tracks/attraction2/roue92.bin": "tNF6zSbEpwTk3yNp8X7UeM+5eGdlpGEuKOlUJx8WCjA=",
  "tracks/attraction2/roue92.json": "B6FXTevvGyGMRFcneCTv++x2xo5RNwOXDcyXEa6xFE8=",
  "tracks/attraction2/ruban92.bin": "K7uUnZ+g/6Fb4/s2rqhB6U078ngpzu59OfdBSPsqBF0=",
  "tracks/attraction2/ruban92.json": "gp0EMt2OnTCqLO3TTcX88v0R3I1zkpneGsdohjZQ7tg=",
  "tracks/attraction2/scenes/0.webp": "8hAaxwNo48JunQq7/VMDgay5LkqtwunYZ3vkOq5gRE8=",
  "tracks/attraction2/scenes/1.webp": "Mh3Bf5zOtDx0p9IwtFnPvCZezYF/WpiSJOTmM1iXc1w=",
  "tracks/attraction2/scenes/2.webp": "G8s5EiUCDstAXIa106JdaXr+wXznE9rZkpInIprUYFc=",
  "tracks/attraction2/scenes/3.webp": "MmdgRvbWBKQMS6vyqa23vvWyHoOKOXberX6CwHWX6Ms=",
  "tracks/attraction2/scenes/4.webp": "MIVMntChGwCsr/EZejCwI4BDHc4cSGpv9xKx2ZvphPw=",
  "tracks/attraction2/socket90.bin": "3mTdOLuol790Rw+tC3sCR0yg6I3ezCyIfSpzGOF0MKI=",
  "tracks/attraction2/socket90.json": "+VAMoHSbUJcpGAqHGQ8v2Wyd7gAn42cm9RsjE6E/VFM=",
  "tracks/attraction2/soleil92.bin": "lfwZdFMOXQ0ZtMGzAPi8U/L4+77V6VSpouBI60jYcmg=",
  "tracks/attraction2/soleil92.json": "qGo2Of+eVP+nhwxW23DCfxRgZsJmwf6Bp+PeKpgCgB8=",
  "tracks/attraction2/solo/accessible.rift.json": "n4cqMbMiClndFmOvGgciljATpvkQ+YbzWGF+6XbWedk=",
  "tracks/attraction2/solo/expert.rift.json": "icH0Qp0uNcP2EHxpk2ko/EGZm/MlhrjoK+GoGAWBlHQ=",
  "tracks/attraction2/solo/normal.rift.json": "pPY5sFoWIKARv1BQ9hnQx2xnOOyiIAJkQQ+gRXUqjww=",
  "tracks/attraction2/solo/rift.rift.json": "/HSaIlHeLyzAc67Ch4S5GA5qS4rf4GqSkKPh3585GJE=",
  "tracks/attraction2/tides.json": "O2gMhT9Kf90Z6opG3z0dTNCwi67grGZ+GXdE0XUts90=",
  "tracks/attraction2/v30/accessible.rift.json": "oqLLeYid/oi+A+i/uU81b8uUGBpezR2Pqyg2tTKwOhI=",
  "tracks/attraction2/v30/expert.rift.json": "j6ep0iEH3JlxnTt/BsTxKtzUFbl9u4/fFQYu1Tdbd1s=",
  "tracks/attraction2/v30/normal.rift.json": "CY1uSh2Ca8IHj/yiqbRGQxVfy0w1ylH6pe+NecTX47E=",
  "tracks/attraction2/v30/rift.rift.json": "UciWbCWR6DsSOgjf/ML+o0tDpRF/nY65KqPnWhPKDHM=",
  "tracks/attraction2/voices.json": "XKJ4KZNF8WsaBWennEZkTBvFuiyY29stEIVV4ZbY2yw=",
  "tracks/attraction2/voyage.rift.json": "2iVjxd5tqN1qG3hcH5l5hWj0e9WGP9YtJDjqSDhUihQ=",
  "tracks/boss1.json": "b4aTyK72Wf0j+qw66WNZ8KkDItdoGCwfblw9UOsuTlY=",
  "tracks/boss1/accessible.rift.json": "WpxICDAbtCgNu4TI0VKp6TKC64gHT3kT6pmCcVYHLLE=",
  "tracks/boss1/analysis.json": "kLsvJWYOjw8TFWzQkKqpn1xb9aNtTnM59t1hLUkKXVI=",
  "tracks/boss1/arche93.bin": "oJMy0keT3+5ZXgNF5QP+w2LhiPZZGvnN5PaNDvhPTnY=",
  "tracks/boss1/arche93.json": "XC7mBmU6YIQYf+Z7kzlhzHRcwe+33ND8uryM7EX6v14=",
  "tracks/boss1/arrangements.json": "bEAtwuJAt87LNZdiPZne2Ykppn3xPHnVm2xTcTsfStw=",
  "tracks/boss1/bays.bin": "JveNJ7gSicT8I0kHxTw+rMwok0vUeVmf6YktnZiPtZg=",
  "tracks/boss1/bays.json": "9XTcXu3foIKbZUTXx+Eh1N7hSIlev5/eYas2ui8/PMU=",
  "tracks/boss1/city-motion.json": "HI3MSeAw6zhuMA+apK8Y9V9RsH4VZ0sVt4MoCqElja8=",
  "tracks/boss1/city.bin": "Y+tGjkn4H+F9xw8eRubw0fPD2stGFLcOy8AvLA6bTWg=",
  "tracks/boss1/city.json": "yb/WgBPcA+MCC4pVSlNwK68GrG12oU84bAon59NqmTM=",
  "tracks/boss1/couronne93.bin": "efrsVqkfmCX7DVkiFv18VRXdxnBi/0ififpA+OmVs+k=",
  "tracks/boss1/couronne93.json": "YiqUw6GwnO5tVTquicLxVkxFYzykvsh3rOaE5n4JAFo=",
  "tracks/boss1/deck-bands.json": "Og+y79nWSVuS0gXwro4A6iNZoL26GLOUVSMmJ02D2jQ=",
  "tracks/boss1/expert.rift.json": "aTtdqVe8vIX9UMgUWteQYobep9idKYJ8ciJkT/UUSI8=",
  "tracks/boss1/flight.json": "g/6zC9GfsvTcZk/B504/L6xUVLyZGcY8rdy1htLc+tU=",
  "tracks/boss1/flow51.json": "UB2oZV0EoW+8aErc9DWWC/oAxvVmaImY60f8SqNwpmg=",
  "tracks/boss1/live/air-0.ogg": "HSxYvp8hsqffEfZPTlWGoUa0YfPoHwSevr4VBtjOK7Q=",
  "tracks/boss1/live/air-1.ogg": "rigmyNP4QNnr4gpBK5qc06GuiHwld8yVK5OgZJwbPZo=",
  "tracks/boss1/live/air-2.ogg": "OPIwnGBIevV3dHsfiYBwj/0lEir1S80PDsFYkQaQHuI=",
  "tracks/boss1/live/air-3.ogg": "FqbynsHznyQ+HQxSLbDg4tZAnm4hw/b0aaIqwuCygDE=",
  "tracks/boss1/live/bass-0.ogg": "cTbmhZNhZTZtKr6E7U+Uhf4NoPRa9xr/U9lVfHq1so4=",
  "tracks/boss1/live/drums-0.ogg": "wXTzS7pFgi/sHEjC6kVY+splQC64dHQWvvZ/HcYw+SA=",
  "tracks/boss1/live/keys-0.ogg": "lcwNbjS9OURGOFbLZ2CAdtZKAsLBvu3iyWHxyslqjmA=",
  "tracks/boss1/live/lead-0.ogg": "zM+mBOX7Ep9mzcY7XWm3yL12JVseudJZLWNVAslksBY=",
  "tracks/boss1/live/manifest.json": "IoKs44mpdoZbIXZUTOlQTl9ioxjg4h+5OGRsTE0ByBc=",
  "tracks/boss1/live/strings-0.ogg": "eLlGd5pYScpgpUH5hU+BoI4glJIuvMYSa/nIBuYTGsA=",
  "tracks/boss1/live/strings-1.ogg": "+e59tNPjoD2UzXDTZ8FNHMcb+PfbCKElsCbf0ZuSs2s=",
  "tracks/boss1/maestro89.bin": "eNNrGvBBmw1hT8yeyJpOeI/sjGWhhbBEkgHFJiRz6c0=",
  "tracks/boss1/maestro89.json": "1ySvfksSJH59c1/L158VGF/yPAS9tJhi4IUKDKbLzec=",
  "tracks/boss1/music.mp3": "IvXemNZ6+EDmpI5Fy0FPXtoGaRh3S0hcvVZya3OrRKo=",
  "tracks/boss1/normal.rift.json": "YRGkapJ5rfMq0KQFGnUvMoH0aEiPUcMafiTXlVo4sq0=",
  "tracks/boss1/orch89.bin": "aWkQOOvMQHpbILlGGbuWY7a8qxHrR3MdeHkdHJCZCYw=",
  "tracks/boss1/orch89.json": "hXnAcX++PMDStJvxK8iNB6Yc0yk9OQCd8Mjta1kViK8=",
  "tracks/boss1/orchestra.bin": "9N6swnoEDlMraxeBnL6KdGr2prmDXBGB+wtChm7wpBI=",
  "tracks/boss1/orchestra.json": "cfmZD/Hc/DfS0vDiUuJqiRxkm2l//AF7wjCLA/a5n7c=",
  "tracks/boss1/place93.bin": "SuPcZ+Bnd2FEHIS+ehcrydrUE1dIp7+QgYF4KYtOPwQ=",
  "tracks/boss1/place93.json": "OWVY2UVAwsPlpGUjfJYZfPr0vRwW5ORuHpLe/DGmzlg=",
  "tracks/boss1/polyphony.json": "VU78/Q5U+7ztS93Zq1cH4+AaN+JNnAoFbwcRvDrkGBY=",
  "tracks/boss1/pont91.bin": "H4M91P87lgCmXvvxTda17mtYXaJhx/UNZCVH1MaU8HI=",
  "tracks/boss1/pont91.json": "u0Tni5s3zJwdVU1Qk49zDsM2+C82l9JGVOZug3Dwp8I=",
  "tracks/boss1/reference.rift.json": "qhA09+PsfF8fG/kGHdUKPtmh1s19L85b/t4lxDi7mPQ=",
  "tracks/boss1/rues93.bin": "Oh6w0CYzz+iEnb83puAQtDP7tCNpZzZKO5bB1Y5LF6Y=",
  "tracks/boss1/rues93.json": "l3KbyODmylbC0LfhgXK782bSdvMjKhCPVoxj/R1PeDw=",
  "tracks/boss1/scenes/0.webp": "+PpOXjPcc2Wuv1jltMkawJ/QR6Y3dLClSx7ey9fLpXk=",
  "tracks/boss1/scenes/1.webp": "zYVqGmMxMz/9Z6wwr2sOjt0p2xwF8BJIfNeMkXk85mw=",
  "tracks/boss1/scenes/2.webp": "wPuFikwsuBYjvT5A65Fd1Yd38vTdN148IQ6yQUjovAo=",
  "tracks/boss1/scenes/3.webp": "1agfLLLsKt42T3u/7LQyqNnX01Tjvtbx7KlC9XEVGJs=",
  "tracks/boss1/scenes/4.webp": "/KMx/+8kUdBKMRtSYq4Myg9C12YZiWC4toyIiXAHT/k=",
  "tracks/boss1/siege91.bin": "0okpuQ9COJrXRNpcs8QtfQSfW0MAA0qmZ4yIZJYivV8=",
  "tracks/boss1/siege91.json": "X8Rbs/XqH6c5ZYYpklNJh0QDP+EcFtYxwjYNiczeQkM=",
  "tracks/boss1/solo/accessible.rift.json": "QBGIIfTL4AxjdKPplrhNysPRFEm4uY3s6VnCcw4pzqo=",
  "tracks/boss1/solo/expert.rift.json": "AFXV9QK7dd8qX0ZMOIJHZuhVT78D0cD+m68o8bAL6MQ=",
  "tracks/boss1/solo/normal.rift.json": "QfsRWDhVNt+QscH/afAFyMF0hzGa/Iy2FV5mb+v1EvI=",
  "tracks/boss1/solo/rift.rift.json": "JyyH9qU+1q+Cctoog0eXSr+JaS1oFoUeEIB8H7gRrT0=",
  "tracks/boss1/v30/accessible.rift.json": "VKSxj4JC5tWADRjnN7sZamOWPjtbCqHMZTcVikqAsB4=",
  "tracks/boss1/v30/expert.rift.json": "Orpua2hM0LOrSJg3EP9jHAAsDqkeRizsUt64w4Vqjrs=",
  "tracks/boss1/v30/normal.rift.json": "m/cOI7WNe2zwfRV3hBM9GJY2yGFnouy4cDysdqOI9jc=",
  "tracks/boss1/v30/rift.rift.json": "EKRcvUpvEy/AYsceBikoLjXR76+Wcz6Z3KZ9fWchW6k=",
  "tracks/boss1/viaduc91.bin": "6k4S65jFs5+zokUWrmCcFz6kH0UO+zVP4IouUmocQm4=",
  "tracks/boss1/viaduc91.json": "w/k5x25EbORuzxQX9RY94ryBBhMwXMTufmHH95Rp8fM=",
  "tracks/boss1/voices.json": "rjISDdfqLxA4sga3bFHfkyYWBdVMOtAOSXhOcdgQBJg=",
  "tracks/boss1/voyage.rift.json": "tax3NEhWQoBKvCnGWjJEtmNZ8UCrs4xw/k3GZ5GvbCY=",
  "tracks/boss3/accessible.rift.json": "2c/7cs4rpa7grCGLEVe912ESUvCZU0mKvyqIJfpW0cQ=",
  "tracks/boss3/analysis.json": "yenkRjneZsPi3SU5U2ceNZ1zP7iNiNZhBibyLPcsk7Y=",
  "tracks/boss3/expert.rift.json": "MpSAoaCboBWt7tqEZZsKScAoE0xgmeSHXYoQCHecLcI=",
  "tracks/boss3/music.mp3": "sk8va8F5UwoQ4lW6MOiapxNhny/qBnP123Ytnpa75u4=",
  "tracks/boss3/normal.rift.json": "wopJe17Wo5k+XZ1vlfD6GvNrBZtLdyA3RXeCrYiFIEk=",
  "tracks/boss3/scenes/0.webp": "1nLszvrPf46PvcAbwU5cVWAu2GrHYWdeaVLn5WNNCL8=",
  "tracks/boss3/scenes/1.webp": "Ql1kwQAAL9s/dORiQAlXZpAMX1Uu2+gSAAym8L4/OoA=",
  "tracks/boss3/scenes/2.webp": "LZAk9cNZebul4tHhmgOC6xZzzdS0Wa48TI2S9txx3PE=",
  "tracks/boss3/scenes/3.webp": "liqCJdwmM/jxkt8wMBM1OwOBCkb+tatSHBe9Jy9CaUc=",
  "tracks/boss3/scenes/4.webp": "Wu0ulEnUhs+5sEulYj9QjqSeIl+7GsTZEOQis+l8QOE=",
  "tracks/boss3/solo/accessible.rift.json": "2WDmo3g3IgiliwXoMUf7Lxz7r0dmX0SDifK/ph8TXJ8=",
  "tracks/boss3/solo/expert.rift.json": "wjvnkhDPJ3Z0AXs+wmg9yKWNYT0+sL/oIqHUOU4uQyA=",
  "tracks/boss3/solo/normal.rift.json": "0HW27iA4Np6HLEYuPSxX/HOYV5Lb99Xq3jiHR8EgITM=",
  "tracks/boss3/solo/rift.rift.json": "lr9p4vMlO39lFSBraSgVfAVCLWRoi6GSbaIfXggnRgw=",
  "tracks/boss3/v30/accessible.rift.json": "fNyXnmcqB0076P2L9pOd7085g3vwFqJIwxFU5wmPfPs=",
  "tracks/boss3/v30/expert.rift.json": "F+xLaIRJIA1e1scAX2lG5usOaQJ40VaEptG8suVFENE=",
  "tracks/boss3/v30/normal.rift.json": "NYxQuewy10EssX/WpNm+c0UqZ8hiDkP0Kp6HYvyrK2I=",
  "tracks/boss3/v30/rift.rift.json": "Iz6XEkbxlvPp0BrpDoUAi5t9yls9H5qwDHbRhKHAsQI=",
  "tracks/desert3/accessible.rift.json": "YgSRer08M0+K1ptLdSc0UeFuew9QOKBD9bi3ctOrfk0=",
  "tracks/desert3/analysis.json": "m9dW15Es/zC98FQJu9rxZwdUIP+G6Il56WvXneAmfwI=",
  "tracks/desert3/cover.webp": "HfNF4nuHxHy2/Ioag+MixIV71hIlRO9tHsZ06ZeM5BA=",
  "tracks/desert3/expert.rift.json": "h1IzhIO6pDzyWeumdrp8UgAGglxrpV+kbPVfSTXmKfU=",
  "tracks/desert3/music.mp3": "ZFDsUsE7KEAoJL6xMAv7zGAlCMLsifuFwULvmJ+3j/g=",
  "tracks/desert3/normal.rift.json": "Q60HsGz0LCG6fY9ZNzPUwEmcxKUNnc2RCGfJqv/VjY8=",
  "tracks/desert3/scenes/0.webp": "68od4q43rSu6e2bvaNPpcRnDaXEpG85CXPLGuj5DZGo=",
  "tracks/desert3/scenes/1.webp": "rltbT8t1YsN6f9E57i3fljFuLozcKUFJn1ARe6TjzSo=",
  "tracks/desert3/scenes/2.webp": "3yY1PaR1YRBne+9QEn4J4Y+/UnJIogmUdt20ar33nKE=",
  "tracks/desert3/scenes/3.webp": "z4lKdN0ERpPrCzYlTA60WkkT2aD2S+wOyNnNp0LCi38=",
  "tracks/desert3/scenes/4.webp": "sqO8OJyOxqxCTOKDrmSGiorm008o3FbxAPL0wxBOYP8=",
  "tracks/desert3/solo/accessible.rift.json": "Iq2xxUJgvwhNHgAOU1b+824dWL03MmubCaYaGlv/sIg=",
  "tracks/desert3/solo/expert.rift.json": "N0BlwpWEcXT+VF5BwfMrHdS0Lx4Zx+PpGdri3H29zDQ=",
  "tracks/desert3/solo/normal.rift.json": "eJCftDISIrJgKnCulX8VyqaCysBwnVP5xEa3JByP9M4=",
  "tracks/desert3/solo/rift.rift.json": "5lN8vQgVf13WYFMmdhzeeq32/yhugzkzfdQpFLFftQM=",
  "tracks/desert3/v30/accessible.rift.json": "JdIOhoLRRdXab5KCpFQB2VFA5/I6oJnxlqsa04D2bbY=",
  "tracks/desert3/v30/expert.rift.json": "6qn3f76+TUQUrJECX3Nq3lJBMofU4xUUM4tDiRNaL6s=",
  "tracks/desert3/v30/normal.rift.json": "c7n9Pg0Fx7dGOdXYA0vOuqJ0JC4EJjm23sJYw7Qt+EY=",
  "tracks/desert3/v30/rift.rift.json": "HXX1nPTEa2ccQlUGetcNSbcXTrA641XOX1CDvWYICAg=",
  "tracks/evi6/accessible.rift.json": "aJlPqxz+74Vha59D6Sq+A/pVsHr5578ceAN+o8i7vwU=",
  "tracks/evi6/analysis.json": "86p4zF4B5ng5aUnBZk/hw/zwDKoBFYxTg2OYX1AInwQ=",
  "tracks/evi6/cover.webp": "BRT1NPIoySWaqgPOpHPd7aMyXsFr9D13JYo9Lzl742w=",
  "tracks/evi6/expert.rift.json": "x5eCmAja3abq7jLWO8+NAwllljQuLPnWalpSD/k8wco=",
  "tracks/evi6/music.mp3": "XTEERKweHt4rr20qKWkUw7s+QMbypln7FNmGLCFaKjM=",
  "tracks/evi6/normal.rift.json": "GS0kK2Ka9KGwpAiV64KApNOwxmAvf3iWcWOLEpY5f6s=",
  "tracks/evi6/scenes/0.webp": "QH+E1L7SzQUN+JNhsj4COFU1kTiJZpdApMu9TxWngsA=",
  "tracks/evi6/scenes/1.webp": "xCZZG5iuQYU7f31Cxh1YmBOfwUJIcV5dVy/J4ec2Too=",
  "tracks/evi6/scenes/2.webp": "uiKs0JZ89s5H21durPfPANgKtIBL7MjPF/WkGYdPmvw=",
  "tracks/evi6/scenes/3.webp": "UAi2wFbkutZoDD8pxo+TTVPLltyGOUnwBEQqs+5zw8M=",
  "tracks/evi6/scenes/4.webp": "1Ux69GeVE6t3GtOSR6XthBO07lr9HZfiFhAL6S/2XYQ=",
  "tracks/evi6/solo/accessible.rift.json": "zHZsGTw5RrzumKZcZvZQtKjYDKKFRzJgbkvcybyWjtY=",
  "tracks/evi6/solo/expert.rift.json": "u9iiUjLcBixMr+oeVb0k9TeqcSOPMRxgZysB9SRgAqw=",
  "tracks/evi6/solo/normal.rift.json": "pk8/VKlOsyINA/yav08SvIjqdJgvyUX0apNIbBD5o5w=",
  "tracks/evi6/solo/rift.rift.json": "5YrZr1oKCnsI4fVc3Y3otI6dyyId8OyA2GIz7OEbh1A=",
  "tracks/evi6/v30/accessible.rift.json": "QJ7o9ofjp0noNQmMB53DVr3xEQMHnybe252mIPHIaG0=",
  "tracks/evi6/v30/expert.rift.json": "ofczklcyc+yxeeZvsylxW5uGUO1D3B3AGWGrfXrftEk=",
  "tracks/evi6/v30/normal.rift.json": "YEU/2Nhlom4UYLkN5vHDX6tgS6NYrOqim4WiNsHIZSk=",
  "tracks/evi6/v30/rift.rift.json": "/yJ6jusrkkbsUFS0RQiOG2IhdXWDdKm8toHxgmHmllU=",
  "tracks/finalbattle/analysis.json": "oK2It+ndPzFfY5k3lY4dnyzzk0SWmDOxaA4ABwwvMtc=",
  "tracks/finalbattle/atlas.bin": "qm5xMn/Yf97GaeUAyomEBu5NeuMUq4YOi4Ja1n88BRw=",
  "tracks/finalbattle/choir.json": "dmq/H/bTrLTSwC0kaNowLrE1q8JJVTeMZz9wqEMTjtk=",
  "tracks/finalbattle/cover.webp": "c94WwojOaB6McNNfOtuaDUme318MmZF/ZQM+Bj3KuK0=",
  "tracks/finalbattle/instruments.json": "5sLJKZJ7pW2qmxUXTr8b4X+Oo5C4Tv09+EJOVEbASlA=",
  "tracks/finalbattle/music.mp3": "O0NaLDAJ5LGoZRMehVyr+EcQShNwDztN9h68MUW9eOQ=",
  "tracks/finalbattle/normal.rift.json": "xZi5it6CyGZ8kJ4AbanNZtyXeAT6D6XSc9X38J+JbRI=",
  "tracks/finalbattle/sacred.json": "KMJ3CorrZdUBh5rPvcyX7qrPniN2OuDPzfW9uUSrCg8=",
  "tracks/finalbattle/sanctuary.bin": "+OxVR2ScTAjHf+oZ6+BDQoReaFviilSTSCK+42+IlWg=",
  "tracks/finalbattle/sanctuary.json": "Vo/gTqN+lmyaMr+CL/FzCQ9QSRpXXV6X6JUPeuD8fH8=",
  "tracks/finalbattle/scenes/0.webp": "Wtrt+o0FAe05vyWPBLtK41j4RAUDnlRmo4O6ABMZfl0=",
  "tracks/finalbattle/scenes/1.webp": "ErFdZJ+QVIkfGtayh3w58D2qq9juPLZ1keFZ9szTSlo=",
  "tracks/finalbattle/scenes/2.webp": "TXGzE1tQ2Hb7PxTxZtzTVPT7NugYL4YZfwz+JZ3DvYA=",
  "tracks/finalbattle/scenes/3.webp": "uLNkBB/ySOKqaLHdoAruqMKkcyQO57Vrh53iP0HydE0=",
  "tracks/finalbattle/scenes/4.webp": "LBxBofWRO50gO82aE7/CUl3ro5R5zxkQAAufy+iYKng=",
  "tracks/finalbattle/solar.bin": "N4KNaIHWKKWsPSY3+jGlKRFih4V5QI+1ZZElb4aKzRs=",
  "tracks/finalbattle/solar.json": "RdZPB+/Qy6fMTnF2+8a2+2S0fhhYgg5ehTgST6Mk64o=",
  "tracks/finalbattle/v30/accessible.rift.json": "HLUdB3QoSgB7ev4Jkk2jUMF1LYUub3btFRpmJTy9WWk=",
  "tracks/finalbattle/v30/expert.rift.json": "tsMy7W91rZu6a9UMhpJxFoIexdrwSaMtJnzd0bJ+WCg=",
  "tracks/finalbattle/v30/normal.rift.json": "xZi5it6CyGZ8kJ4AbanNZtyXeAT6D6XSc9X38J+JbRI=",
  "tracks/finalbattle/v30/rift.rift.json": "zkB5CKizi36Gbipih2Um4M2niuYUe8Ylx55ypjd8JBo=",
  "tracks/finalbattle/voices.json": "iYPS3LXMQ8VT9P6Y+RxpRXmscH0r4K9//KtU3ggduOk=",
  "tracks/finalbattle/voyage.rift.json": "Yb7sYN14loziN5QcIOlmPjK0Ffr/fYnulLEIUM2IjfI=",
  "tracks/myboy/crust.json": "d4h9vfnwMLAP/1AHRJmg2+9hedGFUxlAitwqMF9W6rU=",
  "tracks/myboy/divas100.bin": "YKjpy0tK/VXAuxuq/X7zZFyynFHYh9RKkAJCUm0IUh4=",
  "tracks/myboy/divas100.json": "kzwcUu0ehWr7cjkyMlgug1bZL8M3Glw7lFvKSjW40w8=",
  "tracks/myboy/divas100lite.bin": "0MmuYJOQagAVq4EfsnfgOwf+vLpkpCYWwVZapBUQ98o=",
  "tracks/myboy/divas100lite.json": "L7zxQLifRAv8rWUcTvCFISGOZKwCWkSvDwkrXHjdksk=",
  "tracks/myboy/magma.bin": "4EcNVeQcB0KQ9MaAnBW61FhPOahPY68Fm+41IW65vro=",
  "tracks/myboy/magma.json": "/bZwVozmRNgCbSl20uQ7nLvhnnjhVvpz8RV/XlHoXHo=",
  "tracks/myboy/music.mp3": "WSD+7HdbKd9oNe+sNr6Ew1Tv/5BlBGEyvwKp0Disa3A=",
  "tracks/myboy/poster.jpg": "lB2sc/Z+DQ/ieRR6mFOxawb6p1q7YbQqIODtQtZTgH4=",
  "tracks/myboy/sync.json": "H/h1uTw3YTcEwb23WgWfA3Uj+pkDWXIex/0EDTp3YZ0=",
  "tracks/mywork/accessible.rift.json": "NhCL+cgthkcSUGXzXHXCUJAEGBL3G5zhXCzT3LvEQ0E=",
  "tracks/mywork/analysis.json": "mwmwJvU9VJq0K7AhGjsQrGVxBMcxyqtSRRaqHtdU4Wk=",
  "tracks/mywork/expert.rift.json": "cnNYITPqvmr+3F3UH1EYefalOv8Ma8zkh++4n1K5ZGs=",
  "tracks/mywork/music.mp3": "nuKaLHbD3I9uTJd/P8lajOXcnvsoyXGqcSpUmpWvus4=",
  "tracks/mywork/normal.rift.json": "/nHNo5sQudFV334sTNaOSUAqGbh9UZlhLYicWVXefy4=",
  "tracks/mywork/scenes/0.webp": "Fd+CFMJffWL8ANP6S9u+YKWDqHr2NrySoGUq1mPxNzg=",
  "tracks/mywork/scenes/1.webp": "LIPbuqkSH+N2tGjdWxiAsTZzcyPVjEb7+FXDrUX6SD4=",
  "tracks/mywork/scenes/2.webp": "RUAIqyv+iSox+NjDeA4nuoWp5V36fD/cswA4BQJHL24=",
  "tracks/mywork/scenes/3.webp": "g6/OCgqNiES8h5LLRJK9C0j2bRPDOVI2lJf4hWpB6Gw=",
  "tracks/mywork/scenes/4.webp": "W0nUrC2KWjsTL5Ke/s043gIb8ntUR0AOsl3yMP4AZhc=",
  "tracks/mywork/solo/accessible.rift.json": "NvVfeOx/jPLOi1X4Tm74SWMfyZ0DuZQaUQjNvT2n//g=",
  "tracks/mywork/solo/expert.rift.json": "rhTSPzcklIFtozGrFv/rQ5L/tVLcJqWDfXOCAbzmEZM=",
  "tracks/mywork/solo/normal.rift.json": "X6JEuYeejUPh7WMivrvvxHE8AkDfseQU38qr9KtnmzI=",
  "tracks/mywork/solo/rift.rift.json": "oN6+F1TM4prG64wr5O0Z9vZb8C66LNH44aPZsls81uE=",
  "tracks/mywork/v30/accessible.rift.json": "iuF59pGhCAEU10TLVhYXDhyA/sbM+OxAN5B4zPPKGuE=",
  "tracks/mywork/v30/expert.rift.json": "3+c/5mf30bQ47W6+B/FEys/Klow2U92PMFiZeJUr+2w=",
  "tracks/mywork/v30/normal.rift.json": "XemJ1/NHiduI3Gl0ybdHzrI2uVhMAv5AuxLwjIYwrog=",
  "tracks/mywork/v30/rift.rift.json": "6bFb9PoZLu0hU9iM0SvuivHLR7dqTv7KDcFcct5hXxA=",
  "tracks/zen/accessible.rift.json": "m6UhSZMpGsLivyARs5cpLOFZO9wplY9oInVVWrjzlkU=",
  "tracks/zen/analysis.json": "zFV3HTizN6/s4cAg1rWRqzhZqsfG6lnSei6eNKvilUE=",
  "tracks/zen/cover.webp": "XtMY6+50/hOjYtInWP4gn9HIp4O9xqNxZjTRea/Am48=",
  "tracks/zen/expert.rift.json": "ppitv7NPrHzrbgikQlJ74nnStzbfQhm+FJFjsAChuM4=",
  "tracks/zen/music.mp3": "75NoFG4AoJ2/+Q1QjidOlG/s3bP4JLSJeY9spHZgfnY=",
  "tracks/zen/normal.rift.json": "ZWM2m1ZeGTgqtaOn5UMaghIlEneeDU79UASz8OVdblA=",
  "tracks/zen/scenes/0.webp": "MP8wmkZvZ41p2pirACRqsPs4hCjAn0/0ciHRsEdvfZ8=",
  "tracks/zen/scenes/1.webp": "4RUNOxy/+6yYJTXSAlIZ8io16qzGrFwJiW+rtsw5P+Q=",
  "tracks/zen/scenes/2.webp": "XFmJ2muG0/YG9TtB4UjA5tDLxkMb0/QzIuyYJRRrouo=",
  "tracks/zen/scenes/3.webp": "tzSFo5Q0NWgCc3SDLxe5VJOq/edfCoRgTRCsWIw908U=",
  "tracks/zen/scenes/4.webp": "P7A+MB+GTcbPVdZ7Vnt+q6LFCE104hJObRyE0BXjan4=",
  "tracks/zen/solo/accessible.rift.json": "P8BVf77paKGifhaa5d2LNZOD0v6xYg+EZFbGQSOel0U=",
  "tracks/zen/solo/expert.rift.json": "/rCVqd90cNGMZqDb8yq1JNiaS9rAP92bKZJRUL/Zmh0=",
  "tracks/zen/solo/normal.rift.json": "Y8/FD3OHTVROrsQvhCKmjWK8Ndu442sXVV4VZsugrmY=",
  "tracks/zen/solo/rift.rift.json": "Y+gtYT5ZwkaNy/21dbWobMpwTtX2Ecs3Mbh7kDy+ktg=",
  "tracks/zen/v30/accessible.rift.json": "9I8kVU00TeAtGMD5YosGSA/4h9p+uGN0vMIATOWZO4U=",
  "tracks/zen/v30/expert.rift.json": "pXF4tGbaH9FHZOTEhCp+QL4nBpPoFNdNWBGieYEY7o0=",
  "tracks/zen/v30/normal.rift.json": "vq+EAJKY59EQMJZKwwHP0E27j56mGK1dZXOeCIsBBow=",
  "tracks/zen/v30/rift.rift.json": "G8YifocQjA4sBkDwg6eb3WbXcR83kKEykl3w65YMt5s=",
  "tunnel.js": "YdfZs3HyxVUPwB03HgtgSEIDPPLurRhUVfeoLxAZCBY=",
  "update.css": "32eIgB4mSSSsPKodAn9fcIy3hsGSIP+ryXMz+jJhBL4=",
  "viaduc91.js": "T1wBImqpfW4Bbb/i6ShCqH/C4+y3hGSux4PsrDQ2dhw=",
  "voyage.js": "NVg/X/IAvRCSrXnUhHsQhxv9Au5+Q0x6qujakPg416I=",
  "workbench.css": "oBR1TKd4MLLjswZw4qF9lnts36gDwPtvZdBOzrd4nPs=",
  "workbench.js": "H3XzCwQCFgK6sDrySYAtoVZDljuIXFcuNXb0wB210u0=",
  "worlds.js": "kKEZCiyBqbKR2Bp4UMTjXsVnoJLkU9/8fTlIKeOZPJs="
};
// END GENERATED
const storageName='rift-content-v1';
const base=self.registration.scope;
const pathOf=url=>new URL(url).pathname.slice(new URL(base).pathname.length)||'index.html';
const key=file=>new URL(file+'?rift='+hashes[file],base).href;
const listeners=new Set();
const progress={type:'RIFT_PROGRESS',version,done:0,total:files.length,reused:0};
async function matches(response,file){
  if(response?.status!==200)return false;
  const bytes=await response.clone().arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))===hashes[file];
}
async function download(){
  const cache=await caches.open(storageName);
  const local=new Set((await cache.keys()).map(req=>req.url));
  const pending=files.filter(file=>!local.has(key(file)));
  progress.done=progress.reused=files.length-pending.length;
  // V95 and earlier have no hashes. Verify once, locally, including any
  // extra tracks the player has already downloaded.
  const legacy=(await caches.keys()).filter(n=>/^way-run-\d+$/.test(n)).at(-1);
  const old=legacy && await caches.open(legacy);
  const previous=new Map();
  if(old){
    for(const req of await old.keys()){
      if(!req.url.startsWith(base))continue;
      const file=pathOf(req.url);
      if(!Object.hasOwn(hashes,file)||local.has(key(file)))continue;
      if(!previous.has(file)&&!files.includes(file))pending.push(file);
      previous.set(file,req);
    }
    progress.total=progress.done+pending.length;
  }
  const controller=new AbortController();
  let index=0;
  async function lane(){
    while(index<pending.length&&!controller.signal.aborted){
      const file=pending[index++];
      const cached=previous.has(file)&&await old.match(previous.get(file));
      if(cached && await matches(cached,file)){
        await cache.put(key(file),cached);
        progress.reused++;
      }else if(files.includes(file)){
        const res=await fetch(key(file),{cache:'no-store',signal:controller.signal});
        if(!await matches(res,file))throw Error('Version incompatible : '+file);
        await cache.put(key(file),res);
      }
      progress.done++;
      for(const client of listeners)client.postMessage(progress);
    }
  }
  // Existing content is never overwritten. Partial downloads can be reused
  // on retry. Only a fully installed worker may prune obsolete entries.
  try{await Promise.all(Array.from({length:6},lane))}
  catch(err){controller.abort();throw err}
}
self.addEventListener('install', event => event.waitUntil(download()));
// Activate only after the startup or manual update check confirms a complete cache.
self.addEventListener('message', e => {
  if (e.data === 'RIFT_VERSION') e.source?.postMessage({type:'RIFT_VERSION',version});
  if (e.data === 'WATCH_UPDATE' && e.source) {
    listeners.add(e.source);
    e.source.postMessage(progress);
  }
  if (e.data === 'APPLY_UPDATE') e.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const cache=await caches.open(storageName);
  const keep=new Set(Object.keys(hashes).map(key));
  await self.clients.claim();
  await Promise.all((await cache.keys()).filter(req=>!keep.has(req.url)).map(req=>cache.delete(req)));
  for(const name of await caches.keys())if(/^way-run-\d+$/.test(name))await caches.delete(name);
})()));
// The content cache contains complete, verified 200s only. Serve media
// seeks from a compressed Blob without decoding six minutes of stereo PCM.
async function partial(hit,range){
  if(!range)return hit;
  const m=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if(!m||(!m[1]&&!m[2]))return hit; // malformed or multipart: ignore Range
  const blob=await hit.blob(),size=blob.size;
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
  if(start>=size||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(blob.slice(start,end+1),{status:206,headers:{
    'Accept-Ranges':'bytes','Content-Type':'audio/mpeg',
    'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1)
  }});
}
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(base))return;
  const file=pathOf(req.url);
  if(!Object.hasOwn(hashes,file))return;
  if(optional.includes(file)&&new URL(req.url).searchParams.has('stream'))return;
  event.respondWith((async()=>{
    const cache=await caches.open(storageName);
    const hit=await cache.match(key(file));
    if(hit)return file===pulseMaster?partial(hit,req.headers.get('Range')):hit;
    const response=await fetch(req);
    try{
      if(await matches(response,file))await cache.put(key(file),response.clone());
    }catch{/* Playback still works if local storage is full. */}
    return response;
  })());
});
