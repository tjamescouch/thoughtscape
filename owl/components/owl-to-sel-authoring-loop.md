# owl-to-sel-authoring-loop

plain-english specification authoring workflow, live restatement preview, and world approval runtime linking owl sentences bidirectionally to `.sel` programs.

## state

- world folder state: plain-English `product.md` specification, generated or hand-authored `.sel` modules, sentence-to-`.sel` provenance links, and player approval ledger [partial: world folder layout and manual sentence-linked .sel files exist in engine/ and examples/kite/, while automated approval ledger persistence is not yet built]
- player slot descriptors binding identical world entities to a human player, deterministic script, or external AI model [partial: human keyboard control and .sel argmin behavior run in examples/kite/, while multi-slot person/script/model runtime loading and WebXR headset controls are not yet extracted into engine/]

## capabilities

- trace every browser physical function back to its exact `.sel` definition and corresponding plain-English specification rule (`engine/field.mjs`, `examples/kite/kite.mjs`) [partial: every function names its `.sel` line, but the engine's name no English sentence, and nothing leads from a sentence to its `.sel`]
- translate an edited plain-English OWL sentence automatically into `.sel` mathematics via an LLM, check compilation, the limits the sentence names, and frame-time budgets, present a plain-English restatement alongside a small moving preview, and commit the change only upon player approval [not-implemented: live LLM OWL-sentence-to-.sel compiler, moving diff preview, and approval gate UI]
- decide for each sentence whether it is maths, written in `.sel`, or bookkeeping, written in ordinary code [not-implemented: waits on the compiler above]
- rebuild only what came from a sentence when that sentence changes [not-implemented: waits on the compiler above]
- when a sentence can be read two ways, ask which, with a preview of each; when it has no solution, say so and keep the last approved piece; when its piece is too slow for the time step, refuse it and name the sentence [not-implemented: waits on the compiler above]. a sentence may spend at most `2 ms` of a step, and all of a world's sentences together at most `8 ms` (proposed, decided in review)
- open any saved Thoughtscape world folder in a generic runtime shell where a player can walk, fly and look, supporting desktop screen controls, WebXR VR headsets, and interchangeable human/script/model player slots [not-implemented: generic world-folder loader with WebXR locomotion and pluggable human/script/model player slots]

## interfaces

exposes:
- convention for Thoughtscape world directories pairing a plain-English `product.md` with `.sel` mathematical definitions and static ES modules

depends on:
- [physical-field-engine](physical-field-engine.md)
- upstream `sel` compiler toolchain and (during world authoring only) an external or in-browser language model: an external one first, an in-browser one perhaps later, and neither ever at play time (decided in review)

## invariants

- the owl is the source: a person never has to read or edit `.sel`, and always may
- every piece of `.sel` names the sentence it came from [partial: the comments in `field.sel` describe each group of functions, without naming a sentence]
- approved worlds execute deterministically with zero LLM calls at play time
- unapproved `.sel` candidates never mutate an active world outside their isolated preview [not-implemented: there is no approval or preview yet]
- compilation or constraint failures during authoring are reported in the words of the originating OWL sentence rather than raw internal stack traces [not-implemented: waits on the compiler above]
