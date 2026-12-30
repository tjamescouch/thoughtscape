# spin-flight

balls and shells whose spin bends, steadies or tumbles their flight.

an addition beyond hair trigger. the author asked "can we model a golf ball's dimple's and the turbulent effects in 3d?" and "also smooth bore gun vs spiral bore". the way it is modelled here is a proposal by the agents that wrote it.

## state

- a ball: position, velocity, spin [not-implemented: planned]
- a long shell: position, velocity, attitude as a unit quaternion, spin about all three axes [not-implemented: planned]

## capabilities

- fly a smooth or a dimpled ball whose drag and lift depend on its speed and its spin, from published measurements [not-implemented: new]
- fire a round ball from a smooth bore with a small random spin, so that it wanders [not-implemented: new]
- fire a long shell from a rifled bore, spun by the twist, so that it keeps its nose forward and drifts a little to one side [not-implemented: new]
- fire the same long shell without spin, and see it tumble [not-implemented: new]

## interfaces

exposes:
- `engine/sel/spin.sel` and its generated modules [not-implemented: planned]
- `engine/spin-ball.mjs`: `ballDrag(kind, re, s)` and `ballLift(kind, re, s)` give `{ value, measured }`; `stepBall(ball, t, dt, kind, wind)` changes `ball` in place: `{ position, velocity, spin }`, spin in rad/s about `x, y, z`. `kind` is `smooth` or `dimpled`, `re` the Reynolds number, `s` surface speed over air speed [not-implemented: planned]
- `engine/rigid-flight.mjs`: `makeShell({ calibre, length, nose, density })`, a cone on a cylinder, lengths in metres; `gyroStability(shell, spin, speed, airDensity)`; `stepShell(shell, t, dt, wind)` changes `shell` in place; `fireBore(shell, { start, elevation, bearing, speed, twist }, random)` sets it flying, with `twist` in calibres for one turn, or none [not-implemented: planned]
- `engine/check-spin.mjs` [not-implemented: planned]
- `examples/golf-drive/`: a dimpled and a smooth ball struck alike, over and over, their paths left in the air [not-implemented: planned]
- `examples/smooth-and-rifled/`: a round ball, a spun shell and an unspun shell fired at the same speed, over and over [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), and any wind and ground [not-implemented: planned]

## invariants

- every coefficient names its published source beside it in `.sel`, and says who read it there. a figure seen only as quoted by someone else is not used until someone has read the original or the quoting paper is named as the source. the sources are listed in [the port plan](../../docs/hair-trigger-port.md#published-figures-the-spin-and-tunnel-parts-use) [not-implemented: planned]
- outside the measured range of speed and spin the nearest measured value is used, and the result says so [not-implemented: planned]
- lift and drag of a spinning dimpled ball follow published measurements [not-implemented: Smits and Smith's 1994 formula has been seen only second-hand, and the power of the spin in it not at all]
- lift of a smooth ball follows published measurements. it was reported negative near `Re = 2 x 10^5` at a spin ratio of `0.2`; the drive below has about `0.09`, where the sign is not settled here [not-implemented: only a few points have been found, not a full table]
- a smooth ball's drag falls at a Reynolds number at least twice that of a dimpled one [not-implemented: planned]
- struck alike at `70 m/s` with backspin of `2,700 rpm`, the dimpled ball carries at least one and a half times as far as the smooth one [not-implemented: planned]
- sidespin turns a dimpled ball toward the side its front is turning to. a smooth ball turns the other way only at speeds and spins where the published lift is negative [not-implemented: planned]
- a shell whose textbook stability factor `(Ix p)² / (2 rho Iy S d V² Cma)` is below `1` tumbles. `Ix` and `Iy` are its moments of inertia, `p` its spin, `S` and `d` its cross-section and width, `Cma` its overturning coefficient [not-implemented: planned]
- a factor above `1` is needed to fly nose forward but is not enough: the wobble must also die away. the shell in the example world has both, and its wobble shrinks over the flight [not-implemented: planned]
- `Cma` comes from slender-body theory for the cone and cylinder. no measurements of a real weapon are used [not-implemented: planned]
- the coefficients that damp the wobble decide how fast it dies away [unclear: which published figures for a plain cone and cylinder should be used?]
- with right-hand twist a stable shell drifts right, by the textbook yaw-of-repose amount within `10%` [not-implemented: planned]
- with no air, a spinning shell wobbles at the textbook rate within `0.1%`, and its angular momentum and energy stay within `1e-6` over `10 s` [not-implemented: planned]
- the step is at most one fortieth of the shorter of one spin and one fast wobble. for a `20 mm` shell at `300 m/s` with one turn in `30` calibres that is `1/500 s` and about `1/35 s`, so at most `50` millionths of a second; halving it moves the landing point by less than `1 cm` [not-implemented: planned]
- random spin comes from the seed, so the same shot lands in the same place [not-implemented: planned]
- the simple shell in [flight-and-effects](flight-and-effects.md) stays as it is [not-implemented: planned]
