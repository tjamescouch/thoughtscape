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
- `engine/spin-ball.mjs`: `ballDrag(kind, re, s)`, `ballLift(kind, re, s)`, `stepBall(ball, kind, wind, t, dt)` with `kind` `smooth` or `dimpled`, `re` the Reynolds number and `s` surface speed over air speed [not-implemented: planned]
- `engine/rigid-flight.mjs`: `makeShell({ calibre, length, nose, density })` as a cone on a cylinder, `gyroStability(shell, spin, speed, airDensity)`, `stepShell(shell, wind, t, dt)`, `fireBore(random, shell, { twist, speed })` with `twist` in calibres for one turn, or none [not-implemented: planned]
- `engine/check-spin.mjs` [not-implemented: planned]
- `examples/golf-drive/`: a dimpled and a smooth ball struck alike, over and over, their paths left in the air [not-implemented: planned]
- `examples/smooth-and-rifled/`: a round ball, a spun shell and an unspun shell fired at the same speed, over and over [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), and any wind and ground [not-implemented: planned]

## invariants

- every coefficient names its published source beside it in `.sel`. the sources are listed in [the port plan](../../docs/hair-trigger-port.md#published-figures-the-spin-and-tunnel-parts-use) [not-implemented: planned]
- outside the measured range of speed and spin the nearest measured value is used, and the result says so [not-implemented: planned]
- lift of a dimpled ball follows Smits and Smith [unclear: the power of the spin in their lift formula has been seen only second-hand; who can read the 1994 paper?]
- lift of a smooth ball follows published measurements, which turn negative near `Re = 2 x 10^5` [not-implemented: only a few points have been found, not a full table]
- a smooth ball's drag falls at a Reynolds number at least twice that of a dimpled one [not-implemented: planned]
- struck alike at `70 m/s` with backspin of `2,700 rpm`, the dimpled ball carries at least one and a half times as far as the smooth one [not-implemented: planned]
- sidespin turns a dimpled ball toward the side its front is turning to. a smooth ball turns the other way where the published lift is negative [not-implemented: planned]
- a spun shell keeps its nose forward exactly when the textbook stability factor `(Ix p)² / (2 rho Iy S d V² Cma)` is above `1`; below it the shell tumbles. `Ix` and `Iy` are its moments of inertia, `p` its spin, `S` and `d` its cross-section and width, `Cma` its overturning coefficient [not-implemented: planned]
- `Cma` comes from slender-body theory for the cone and cylinder. no measurements of a real weapon are used [not-implemented: planned]
- the coefficients that damp the wobble decide how fast it dies away [unclear: which published figures for a plain cone and cylinder should be used?]
- with right-hand twist a stable shell drifts right, by the textbook yaw-of-repose amount within `10%` [not-implemented: planned]
- with no air, a spinning shell wobbles at the textbook rate within `0.1%`, and its angular momentum and energy stay within `1e-6` over `10 s` [not-implemented: planned]
- the step is at most one fortieth of the shorter of one spin and one fast wobble. for a `20 mm` shell at `300 m/s` with one turn in `30` calibres that is `1/500 s` and about `1/35 s`, so at most `50` millionths of a second; halving it moves the landing point by less than `1 cm` [not-implemented: planned]
- random spin comes from the seed, so the same shot lands in the same place [not-implemented: planned]
- the simple shell in [flight-and-effects](flight-and-effects.md) stays as it is [not-implemented: planned]
