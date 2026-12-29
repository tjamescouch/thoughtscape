# engine

the world a thoughtscape game is played in: a height map, a 3d wind field and a cloud field, all written in sel.

a game reads these. it never writes its own copy of them.

## state

- field: the ground, the wind and the cloud water at any point and moment. nothing is stored: every value is computed from where and when it is asked for.
- clock: seconds since the world started, the only thing that moves the field

## capabilities

- give the height of the ground anywhere, and its slope, from sel's own derivatives
- give the wind as a 3d vector anywhere in the air, and its speed
- turn air that blows at a slope upwards, so the hill has a windward side and a lee
- lift warm air over the sunlit top of the hill
- give the cloud water anywhere, carried along by the prevailing wind and thickened over the hill
- hand the same numbers to the picture, the sound and the rules

## interfaces

exposes:
- `sel/field.sel` - the fields, in sel. the only place the maths is written.
- `field.mjs` - the browser's copy of that file, function for function
- `check.mjs` - solves the same values with sel itself and compares

## invariants

- `sel/field.sel` is the source. `field.mjs` is derived from it and never edited on its own.
- every function in `field.mjs` names the sel line it came from
- the browser copy agrees with sel to floating-point rounding, gradients included
- the wind never blows into the hill: at the ground the flow follows the slope
- cloud water is never negative
- the field is the same for everyone and does not remember being looked at

## constraints

- adapted from hair trigger's `src/sel/hair_trigger_ballistics.sel`, by the same author, mit
- a game or example reads the engine. the engine never reads a game.
- plain javascript modules, no dependencies to install
- the fields are sel. drawing, input and the clock are ordinary code.
- [not-implemented: the shallow-water ocean and the nurbs mesher hair trigger has. the kite does not need water.]
