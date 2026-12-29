# thoughtscape

A game engine where you describe a world in plain English and it becomes maths that runs.

You write [owl](https://github.com/tjamescouch/owl). An LLM turns the parts that are maths into
[sel](https://github.com/tjamescouch/sel). Compilers turn the sel into code that runs.
You never have to read the sel.

[product.md](product.md) is the engine's own owl spec.

## engine

The world a game is played in: a height map, a 3D wind field and a cloud field, all in
[sel/field.sel](engine/sel/field.sel), adapted from
[hair trigger](https://github.com/tjamescouch/hair-trigger)'s `hair_trigger_ballistics.sel`.
[field.mjs](engine/field.mjs) is the browser's copy of that file, function for function, and
[check.mjs](engine/check.mjs) asks sel itself for the same 136 values and compares. The terrain
slopes the wind reads are sel's own derivatives (`'[x]`), written out by hand on the browser side
and checked against them.

```bash
cd engine && node check.mjs
```

## worlds/kite

A windy hill, a kite and a string you hold. Every sentence of [its spec](worlds/kite/product.md)
that is maths lives in sel: the hill, the wind and the clouds in the engine, the kite's own choice
of where to fly in [kite.sel](worlds/kite/kite.sel).

```bash
cd worlds/kite && npm start
```

Then open http://localhost:5393/worlds/kite/. Walk with the arrow keys, change the string with
`[` and `]`, drag to look around, and press `S` to switch between the strongest and the calmest
wind. That one word is one sign in the sel, and the kite goes somewhere else.

- `npm test` — the invariants of the spec: the string never stretches, the kite keeps clear of the
  hill, the wind never blows into the slope, the flight repeats exactly.
- `npm run check` — solves the kite's choice with sel itself and compares. The browser's search must
  never find worse wind than sel's own; sel's witness says when its seeds disagree with each other.

## License

MIT.
