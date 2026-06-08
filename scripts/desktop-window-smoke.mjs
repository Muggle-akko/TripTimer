import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/desktopWindow.ts", import.meta.url), "utf8");
const tauriConfig = JSON.parse(readFileSync(new URL("../src-tauri/tauri.conf.json", import.meta.url), "utf8"));
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    verbatimModuleSyntax: false,
  },
});

const moduleContext = { exports: {} };
vm.runInNewContext(
  outputText,
  {
    module: moduleContext,
    exports: moduleContext.exports,
  },
  { filename: "desktopWindow.js" }
);

const {
  clampDesktopWidth,
  containWindowInWorkArea,
  desktopHeightBounds,
  desktopWidthBounds,
  estimateDesktopHeight,
  hasDesktopPositionChanged,
  resolveDesktopHeight,
} = moduleContext.exports;

function plainPosition(position) {
  return { x: position.x, y: position.y };
}

assert.equal(estimateDesktopHeight(300, "collapsed"), 78);
assert.equal(estimateDesktopHeight(340, "collapsed"), 78);
assert.equal(estimateDesktopHeight(360, "collapsed"), 78);
assert.equal(estimateDesktopHeight(420, "collapsed"), 80);
assert.equal(estimateDesktopHeight(380, "expanded"), 372);
assert.equal(estimateDesktopHeight(560, "expanded"), 410);
assert.equal(estimateDesktopHeight(420, "sheet"), 560);
assert.equal(estimateDesktopHeight(560, "sheet"), 717);

assert.equal(clampDesktopWidth(294), 300);
assert.equal(clampDesktopWidth(305), 310);
assert.equal(clampDesktopWidth(563), 560);

const mainWindow = tauriConfig.app.windows.find((window) => window.label === "main");
assert.ok(mainWindow, "main Tauri window must exist");
assert.equal(mainWindow.minWidth, desktopWidthBounds.min);
assert.equal(mainWindow.minHeight, desktopHeightBounds.collapsed.min);
assert.equal(mainWindow.width, 360);
assert.ok(mainWindow.width >= desktopWidthBounds.min);
assert.ok(mainWindow.width <= desktopWidthBounds.max);
assert.equal(mainWindow.height, estimateDesktopHeight(mainWindow.width, "collapsed"));
assert.equal(
  resolveDesktopHeight({
    measuredHeight: mainWindow.height - desktopHeightBounds.collapsed.padding,
    state: "collapsed",
    width: mainWindow.width,
  }),
  mainWindow.height
);

assert.equal(resolveDesktopHeight({ measuredHeight: 76, state: "collapsed", width: 420 }), 90);
assert.equal(resolveDesktopHeight({ measuredHeight: 404, state: "expanded", width: 420 }), 410);
assert.equal(resolveDesktopHeight({ measuredHeight: 800, state: "sheet", width: 420 }), 720);
assert.equal(resolveDesktopHeight({ measuredHeight: null, state: "sheet", width: 420 }), 560);

const workArea = { x: 0, y: 0, width: 1440, height: 900 };
assert.deepEqual(
  plainPosition(containWindowInWorkArea({
    margin: 10,
    position: { x: 40, y: 30 },
    windowSize: { width: 420, height: 430 },
    workArea,
  })),
  { x: 40, y: 30 }
);
assert.deepEqual(
  plainPosition(containWindowInWorkArea({
    margin: 10,
    position: { x: 1300, y: 820 },
    windowSize: { width: 420, height: 430 },
    workArea,
  })),
  { x: 1010, y: 460 }
);
assert.deepEqual(
  plainPosition(containWindowInWorkArea({
    margin: 10,
    position: { x: -20, y: -12 },
    windowSize: { width: 420, height: 430 },
    workArea,
  })),
  { x: 10, y: 10 }
);
assert.deepEqual(
  plainPosition(containWindowInWorkArea({
    margin: 20,
    position: { x: -80, y: 1000 },
    windowSize: { width: 500, height: 300 },
    workArea: { x: -1920, y: 0, width: 1920, height: 1080 },
  })),
  { x: -520, y: 760 }
);
assert.deepEqual(
  plainPosition(containWindowInWorkArea({
    margin: 10,
    position: { x: 120, y: 80 },
    windowSize: { width: 500, height: 260 },
    workArea: { x: 0, y: 0, width: 300, height: 200 },
  })),
  { x: 10, y: 10 }
);

assert.equal(hasDesktopPositionChanged({ x: 10, y: 10 }, { x: 11, y: 11 }), false);
assert.equal(hasDesktopPositionChanged({ x: 10, y: 10 }, { x: 12, y: 10 }), true);

console.log("desktop window smoke tests passed");
