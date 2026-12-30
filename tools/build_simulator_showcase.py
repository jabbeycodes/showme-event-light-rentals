"""Generate a read-only landing-page showcase from the exact simulator model and canvas renderer."""
from pathlib import Path
root=Path(__file__).resolve().parents[1]
source=(root/'event-day-simulator.js').read_text()
model=source[:source.index('  window.ShowmeSim =')]
renderer=source[source.index('  function settle(dt) {'):source.index('  /* Touch: sideways turns,')].replace('  let lastEye = null;','')
mount=(root/'tools/simulator-showcase-mount.js').read_text()
(root/'simulator-showcase.js').write_text('/* Generated from event-day-simulator.js by tools/build_simulator_showcase.py. Do not edit. */\n'+model+'\n  (() => {\n'+mount+'\n'+renderer+'\n  })();\n})();\n')
