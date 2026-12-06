# Machine and prop definitions

One module per family of equipment. `build_machines.py` imports every `*.py` here (names starting with `_` are
skipped) and builds what each lists:

```python
MACHINES = [hack_squat, pendulum_squat]   # builders returning a lib.Machine of kind "machine"
PROPS = [prop_dip_belt]                   # builders returning a lib.Machine of kind "prop"
```

Shared pieces live in `../lib.py` (primitives, anchors, materials) and `../assemblies.py` (weight stacks, pads,
frames). Add to those only what a second family needs: two branches editing them is the one place machine work
conflicts.
