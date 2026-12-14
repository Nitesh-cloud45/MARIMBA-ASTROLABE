import { AcousticDampenerField, CrumblingFloor } from "../js/hazards.js";
import { CelestialCircuit } from "../js/circuit.js";
import { Game } from "../js/game.js";
import { LEVELS } from "../js/levels.js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function runMechanicsAudit() {
  const checks = [];
  for (const level of LEVELS) {
    for (const [index, configuration] of level.circuits.entries()) {
      const circuit = new CelestialCircuit(configuration);
      assert(!circuit.complete, `Level ${level.id} circuit ${index + 1} starts solved.`);
      if (level.id >= 3) {
        assert(configuration.sources.length > 1 && configuration.destinations.length > 1,
          `Level ${level.id} must require multiple sources and destinations.`);
      }
      for (let node = 0; node < configuration.nodes.length; node += 1) {
        if (configuration.nodes[node].locked) continue;
        while (!circuit.complete && circuit.rotations[node] !== 0) {
          circuit.rotate(node, 1);
          assert(circuit.lastAction !== "overload", `Level ${level.id} overloads on a direct solution.`);
        }
      }
      assert(circuit.complete, `Level ${level.id} circuit ${index + 1} has no valid route solution.`);
      assert(circuit.getMetrics().completeRoutes === circuit.routes.length, `Level ${level.id} has an incomplete source route.`);
      assert(circuit.getFlowDirections().size > 0, `Level ${level.id} has no directional energy flow.`);

      const reset = new CelestialCircuit(configuration);
      const initialRotations = [...reset.rotations];
      assert(reset.addInstability(100), "Maximum circuit instability must trigger a reset.");
      assert(reset.overloadCount === 1 && reset.instability === 0, "Overload recovery must clear instability.");
      assert(reset.rotations.every((turn, nodeIndex) => turn === initialRotations[nodeIndex]), "Overload must restore only the initial circuit state.");
      checks.push(`Level ${level.id} circuit ${index + 1}`);
    }
  }

  const floorConfiguration = LEVELS[3].floorRoute;
  const floor = new CrumblingFloor(floorConfiguration);
  const tile = floor.tiles[0];
  const player = { x: tile.x + tile.width / 2, y: tile.y + tile.height / 2, radius: 16 };
  assert(floor.update(0.016, player).some((event) => event.type === "warning"), "Stepping on a tile must start its warning.");
  player.x = floorConfiguration.spawn.x;
  floor.update(1, player);
  assert(tile.state === "warning", "A tile must remain safe for less than two seconds.");
  floor.update(1.01, player);
  assert(tile.state === "collapsed", "A tile must collapse after the configured two-second delay.");
  player.x = tile.x + tile.width / 2;
  assert(floor.update(0, player).some((event) => event.type === "fall"), "Entering a collapsed tile must cause a fall.");
  checks.push("Two-second floor collapse");

  const field = new AcousticDampenerField(LEVELS[1].dampeners);
  const initialAngle = field.getMarkers()[0].angle;
  assert(field.getMarkers()[0].state === "active", "The dampener beat should begin with a readable active window.");
  field.update(0.5);
  assert(field.getMarkers()[0].angle !== initialAngle, "Dampener markers must follow their configured movement pattern.");
  assert(field.getBeatState() !== "DAMPENER · CLEAR", "The active/warning beat must be visible to the player.");
  checks.push("Dampener beat and movement");

  const noInput = {
    consume: () => false,
    consumePointerPress: () => false,
    isDown: () => false,
    endFrame() {},
    mouse: { down: false, x: 0, y: 0 },
  };
  const noAudio = new Proxy({}, { get: () => () => {} });
  const createGame = (level) => {
    const game = new Game(noInput, { draw() {}, emitBurst() {} }, noAudio, { update() {} });
    game.level = level;
    game.levelNumber = level.id;
    game.unlockedLevel = LEVELS.length;
    game.initializeLevelHazards();
    game.beginStage(0, false);
    game.setState("running");
    return game;
  };

  for (const level of LEVELS) {
    const game = createGame(level);
    while (game.state !== "won" && game.state !== "campaignWon") {
      game.completeStage();
      if (game.state === "circuit") {
        game.circuit.rotations.fill(0);
        game.circuit.complete = game.circuit.isComplete();
        assert(game.continueCircuit(), `Level ${level.id} circuit should unlock its next stage.`);
      }
      if (game.state === "traverse") {
        game.player.x = level.floorRoute.exitX;
        game.updateTraversal(0.016);
      }
    }
    assert(game.state === (level.id === LEVELS.length ? "campaignWon" : "won"),
      `Level ${level.id} campaign progression did not reach its correct ending.`);
    checks.push(`Level ${level.id} stage progression`);
  }

  const checkpointGame = createGame(LEVELS[3]);
  checkpointGame.beginFloorTraversal();
  const checkpointTile = checkpointGame.floor.tiles[0];
  checkpointGame.player.x = checkpointTile.x + checkpointTile.width / 2;
  checkpointGame.updateTraversal(0.016);
  checkpointGame.updateTraversal(2.01);
  assert(checkpointGame.player.x === LEVELS[3].floorRoute.spawn.x
    && checkpointGame.floor.tiles.every((floorTile) => floorTile.state === "stable"),
  "A floor fall must restore the local checkpoint and reset only the floor run.");
  checks.push("Local floor checkpoint recovery");

  return { passed: checks.length, checks };
}
