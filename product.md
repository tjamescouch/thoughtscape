# thoughtscape

a game engine where you describe a world in plain english and it becomes maths that runs.

you write owl. an llm turns the parts that are maths into sel. compilers turn the sel into code the browser runs. you never have to read the sel.

## state

- world: an owl spec, the sel written from it, and the player's approval of each piece
- clock: one fixed time step, shared by everything that moves
- players: who is in the world, and whether each is a person, a script or a model

## capabilities

- turn one owl sentence into sel, and link the two so either can be found from the other
- say back in plain english what the sel does, with a small moving preview, before it is used
- change one sentence and rebuild only what came from it
- explain a failure in the words of the owl sentence, not in sel
- give a world ground, wind, water and moving things
- place sounds in the world, for headphones
- let a player walk, fly and look, on a screen or in a vr headset
- let a person, a script or a model fill the same player slot

## flow

1. a person writes or changes a sentence of owl.
2. an llm decides whether it is maths (sel) or bookkeeping (ordinary code), and writes it.
3. checks run: it compiles, it stays within the limits the sentence names, and it fits the time step.
4. the person sees the restatement and the preview, and approves or rewords.
5. the approved piece is saved with the world and runs.

## failure modes

- the sentence can be read two ways: ask which, and show both previews
- no answer exists, such as nowhere left to hide: say so in plain english and keep the last approved piece
- a piece is too slow for the time step: refuse it and say which sentence it came from

## interfaces

exposes:
- a world folder: `product.md`, the sel, and the saved approvals
- a page that opens a world folder and plays it

depends on:
- sel, and its compilers to browser code
- an llm, only while a world is being written [unclear: which one, and does it run in the browser or outside?]

## invariants

- the owl is the source. a person never has to edit sel, and always may.
- an approved world plays with no llm present, and plays the same each time from the same start and inputs
- nothing unapproved runs in a world, except in its own preview
- maths is written in sel once. the picture, the sound and the rules all read that one version.
- every piece of sel names the sentence it came from
- what is drawn is what happened

## constraints

- sel is for ground, wind, water, motion, sound and choosing the best of something. turns, scores, menus and saving are ordinary code.
- running, training and choosing ai models is outside the engine. it only defines the player slot.
- hair trigger keeps working after each part moved out of it
- pitch dark and hair trigger are games made with the engine, not part of it
- `examples/` holds small worlds, one per thing the engine can do. they are read beside their specs, and they are not projects of their own.

## first proof

one tiny world, from owl to playing, before any engine is extracted.

> a kite flies on a windy hill. you hold the string. the wind is stronger near the top of the hill. the kite looks for the strongest wind its string can reach.

- it is right when a person can change "strongest" to "calmest", approve it, and see the kite move somewhere else
- [unclear: is a kite the world to start with?]
