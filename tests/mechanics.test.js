import { AcousticDampenerField, CrumblingFloor } from "../js/hazards.js";
import { Game } from "../js/game.js";
import { LEVELS } from "../js/levels.js";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const noInput = {
  consume: () => false,
  consumePointerPress: () => false,
  isDown: () => false,
  endFrame() {},
  mouse: { down: false, x: 0, y: 0 },
};
const noAudio = new Proxy({}, { get: () => () => {} });

function createGame(level) {
  const game = new Game(noInput, { draw() {}, emitBurst() {} }, noAudio, { update() {} });
  game.level = level;
  game.levelNumber = level.id;
  game.dawnSeconds = level.dawnSeconds;
  game.unlockedLevel = level.id;
  game.initializeLevelHazards();
  game.beginStage(0, false);
  game.setState("running");
  return game;
}

function solveCurrentStage(game) {
  const { firstRing, rings, stars } = game.stage;
  const finalRing = firstRing === "outer" ? "inner" : "outer";
  game.astroblade.rings[firstRing].angle = rings[firstRing].target;
  game.checkAlignment();
  assert(game.alignmentPhase === 2, `Level ${game.level.id} did not start its final-ring window.`);
  assert(game.finalRingSeconds === game.level.finalRingSeconds, `Level ${game.level.id} used the wrong final-ring window.`);

  game.astroblade.rings[finalRing].angle = rings[finalRing].target;
  game.checkAlignment();
  assert(game.alignmentPhase === 3, `Level ${game.level.id} did not enter star triangulation.`);
  assert(stars.every((star, index) => game.astroblade.bearingAligned(index)),
    `Level ${game.level.id} has a star target that cannot align with the configured rings.`);

  if (stars.length > 1) {
    assert(!game.astroblade.clickBearing(1).accepted, "Star targets must be sighted in order.");
    assert(game.astroblade.bearingIndex === 0, "An incorrect star must reset the sighting sequence.");
  }
  for (let index = 0; index < stars.length; index += 1) {
    assert(game.astroblade.clickBearing(index).accepted, `Level ${game.level.id} star ${stars[index].name} should align.`);
  }
  game.completeStage();
}

export function runMechanicsAudit() {
  const checks = [];
  assert(LEVELS.length === 5, "The campaign must retain all five levels.");
  assert(LEVELS.every((level) => !("circuits" in level)), "A level still requires circuit data.");
  assert(LEVELS.map((level) => level.objective).every((objective, index, objectives) =>
    objectives.indexOf(objective) === index), "Each level needs its own objective.");
  assert(LEVELS.map((level) => level.stages.length).join(",") === "1,2,3,3,4",
    "The campaign must scale through distinct sequential alignment challenges.");
  checks.push("Circuit-free five-level campaign configuration");

  for (const level of LEVELS) {
    const game = createGame(level);
    let stageCount = 0;
    while (game.state !== "won" && game.state !== "campaignWon") {
      solveCurrentStage(game);
      stageCount += 1;
      if (game.state === "traverse") {
        game.player.x = level.floorRoute.exitX;
        game.updateTraversal(0.016);
      }
      assert(stageCount <= level.stages.length, `Level ${level.id} stage progression did not advance.`);
    }
    assert(stageCount === level.stages.length, `Level ${level.id} skipped or repeated an alignment stage.`);
    assert(game.state === (level.id === LEVELS.length ? "campaignWon" : "won"),
      `Level ${level.id} did not reach its correct ending.`);
    assert(game.completedLevels.has(level.id), `Level ${level.id} did not record completion.`);
    assert(game.unlockedLevel === Math.min(LEVELS.length, level.id + 1),
      `Level ${level.id} did not unlock the next level.`);
    checks.push(`Level ${level.id} timed ring and star sequence`);
  }

  const timedGame = createGame(LEVELS[1]);
  timedGame.astroblade.rings.outer.angle = timedGame.stage.rings.outer.target;
  timedGame.checkAlignment();
  timedGame.update(timedGame.level.finalRingSeconds, 0);
  assert(timedGame.alignmentPhase === 1 && timedGame.finalRingSeconds === null,
    "An expired final-ring window must restart the alignment sequence.");
  checks.push("Final-ring timeout recovery");

  const dampenerLevel = LEVELS[1];
  const dampenerGame = createGame(dampenerLevel);
  const marker = dampenerGame.dampenerField.getMarkers()[0];
  assert(marker.state === "active", "The dampener beat should begin with a readable active window.");
  dampenerGame.astroblade.rings.outer.angle = marker.angle;
  assert(!dampenerGame.rotateSelected(1) && dampenerGame.disruptionSeconds > 0,
    "An active dampener must disrupt an attempted ring adjustment.");
  const field = new AcousticDampenerField(dampenerLevel.dampeners);
  const initialAngle = field.getMarkers()[0].angle;
  field.update(0.5);
  assert(field.getMarkers()[0].angle !== initialAngle, "Dampeners must follow their configured movement pattern.");
  checks.push("Gameplay-linked dampener avoidance");

  const floorConfiguration = LEVELS[3].floorRoute;
  const floor = new CrumblingFloor(floorConfiguration);
  const tile = floor.tiles[0];
  const player = { x: tile.x + tile.width / 2, y: tile.y + tile.height / 2, radius: 16 };
  assert(floor.update(0.016, player).some((event) => event.type === "warning"),
    "Stepping on a tile must start its warning.");
  player.x = floorConfiguration.spawn.x;
  floor.update(1, player);
  assert(tile.state === "warning", "A tile must remain safe for less than two seconds.");
  floor.update(1.01, player);
  assert(tile.state === "collapsed", "A tile must collapse after the configured two-second delay.");
  player.x = tile.x + tile.width / 2;
  assert(floor.update(0, player).some((event) => event.type === "fall"),
    "Entering a collapsed tile must cause a fall.");
  checks.push("Two-second unstable floor");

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
