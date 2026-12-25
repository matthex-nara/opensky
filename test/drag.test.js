const test = require("node:test");
const assert = require("node:assert/strict");
const { modelTool, validate, InvalidPlan } = require("../app/commands");

test("desktop tool exposes drag and validates start/end coordinates", () => {
  const tool = modelTool({});
  const properties = tool.parameters.properties.steps.items.properties;
  assert.ok(properties.action.enum.includes("drag"));
  assert.ok(properties.toX && properties.toY);
  assert.match(tool.description, /drag/i);
  const step = {
    action: "drag",
    x: 320,
    y: 340,
    toX: 680,
    toY: 720,
    effect: "none",
  };
  const steps = [step];
  assert.equal(validate(steps), steps);
});

test("drag accepts fromX/fromY aliases and rejects missing starts", () => {
  const step = {
    fromX: 300,
    fromY: 450,
    toX: 700,
    toY: 450,
    action: "drag",
  };
  validate([step]);
  assert.equal(step.x, 300);
  assert.equal(step.y, 450);
  assert.throws(
    () => validate([{ action: "drag", toX: 700, toY: 450 }]),
    /Invalid position|Invalid drag target/,
  );
});

test("drag rejects end points outside 0-1000", () => {
  assert.throws(
    () => validate([{ action: "drag", x: 10, y: 10, toX: 1001, toY: 20 }]),
    (error) =>
      error instanceof InvalidPlan && /Invalid drag target/.test(error.message),
  );
});
