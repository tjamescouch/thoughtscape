# thoughtscape

A game engine where you describe a world in plain English and it becomes maths that runs.

You write [owl](https://github.com/tjamescouch/owl). An LLM turns the parts that are maths into
[sel](https://github.com/tjamescouch/sel). Compilers turn the sel into code the browser runs.
You never have to read the sel.

Nothing is extracted yet. What exists is the spec, [product.md](product.md), and one world built its way.

## worlds/kite

A windy hill, a kite and a string you hold. Every sentence of
[its spec](worlds/kite/product.md) that is maths lives in [wind.sel](worlds/kite/wind.sel);
[sel.mjs](worlds/kite/sel.mjs) is the browser's copy of that file, and nothing else does maths.

```bash
cd worlds/kite && python3 -m http.server 5392
```

Then open http://localhost:5392. Walk with the arrow keys, change the string with `[` and `]`,
and press `S` to switch between the strongest and the calmest wind.

`npm test` checks the invariants of the spec; `npm run check` solves the same choices with sel
itself and compares: eight cases, all agreeing within 0.0001 m.
