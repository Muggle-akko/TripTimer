import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/desktopWindow.ts", import.meta.url), "utf8");
const appSource = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const styleSource = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const cargoTomlSource = readFileSync(new URL("../src-tauri/Cargo.toml", import.meta.url), "utf8");
const tauriMainSource = readFileSync(new URL("../src-tauri/src/main.rs", import.meta.url), "utf8");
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
assert.equal(packageJson.version, "0.1.95");
assert.equal(tauriConfig.version, "0.1.95");
assert.match(cargoTomlSource, /version = "0\.1\.95"/);
assert.deepEqual(tauriConfig.bundle.targets, ["app"]);
assert.ok(mainWindow, "main Tauri window must exist");
assert.equal(mainWindow.minWidth, desktopWidthBounds.min);
assert.equal(mainWindow.minHeight, desktopHeightBounds.collapsed.min);
assert.equal(mainWindow.width, 360);
assert.ok(mainWindow.width >= desktopWidthBounds.min);
assert.ok(mainWindow.width <= desktopWidthBounds.max);
assert.equal(mainWindow.height, estimateDesktopHeight(mainWindow.width, "collapsed"));
assert.equal(mainWindow.alwaysOnTop, true);
assert.equal(mainWindow.visibleOnAllWorkspaces, true);
assert.match(tauriMainSource, /fn apply_native_workspace_behavior/);
assert.match(tauriMainSource, /fn inspect_desktop_window_behavior/);
assert.match(tauriMainSource, /fn quit_app/);
assert.match(tauriMainSource, /inspect_native_workspace_behavior_to_string/);
assert.match(tauriMainSource, /recv_timeout/);
assert.match(tauriMainSource, /run_on_main_thread/);
assert.match(tauriMainSource, /RunEvent::Ready/);
assert.match(tauriMainSource, /NSWindowCollectionBehavior::CanJoinAllSpaces/);
assert.match(tauriMainSource, /NSWindowCollectionBehavior::CanJoinAllApplications/);
assert.match(tauriMainSource, /NSWindowCollectionBehavior::FullScreenAuxiliary/);
assert.match(tauriMainSource, /ActivationPolicy::Accessory/);
assert.match(tauriMainSource, /ActivationPolicy::Regular/);
assert.match(tauriMainSource, /set_activation_policy/);
assert.match(tauriMainSource, /setCanHide/);
assert.match(tauriMainSource, /setHidesOnDeactivate/);
assert.match(tauriMainSource, /orderFrontRegardless/);
assert.match(tauriMainSource, /setCollectionBehavior/);
assert.match(appSource, /desktopBehaviorReplayDelays = \[180, 900, 2400, 5200\]/);
assert.match(appSource, /desktopBehaviorDiagnosticDelays = \[360, 1250, 5600\]/);
assert.match(appSource, /desktopBehaviorKeepAliveMs = 12000/);
assert.match(appSource, /setInterval\(syncDesktopWindowBehavior, desktopBehaviorKeepAliveMs\)/);
assert.doesNotMatch(appSource, /Sparkles/);
assert.match(appSource, /\(\["train", "dot"\] as const\)\.map/);
assert.match(appSource, /controlPanelNoticeThresholdMinutes = 10/);
assert.match(appSource, /function serviceCode\(preset: JourneyPreset, date: Date, presets: JourneyPreset\[\]\)/);
assert.match(appSource, /const dateCode = `\$\{month\}\$\{day\.toString\(\)\.padStart\(2, "0"\)\}`/);
assert.match(appSource, /return `\$\{prefix\}\$\{dateCode\}-\$\{sequence\}`/);
assert.match(appSource, /buildControlPanelMessages/);
assert.match(appSource, /minutesUntilBreak <= controlPanelNoticeThresholdMinutes/);
assert.match(appSource, /minutesUntilReminder <= controlPanelNoticeThresholdMinutes/);
assert.match(appSource, /className="route-control-panel"/);
assert.match(appSource, /await invoke\("quit_app"\)/);
assert.match(appSource, /确认退出/);
assert.match(appSource, /appReleaseLabel = "v0\.1\.95 · V95"/);
assert.match(appSource, /data-reminder-pulse=\{isReminderPulsing\}/);
assert.match(appSource, /window\.setTimeout\(\(\) => setReminderPulsing\(false\), 5000\)/);
assert.doesNotMatch(appSource, /formatReminderToastText/);
assert.match(appSource, /已本地保存 · \{appReleaseLabel\}/);
assert.match(styleSource, /\.vehicle \{\n[\s\S]*?width: 18px;\n[\s\S]*?height: 18px;\n[\s\S]*?border-radius: 50%;/);
assert.match(styleSource, /@media \(max-width: 360px\) \{[\s\S]*?\.vehicle,[\s\S]*?width: 12px;\n[\s\S]*?height: 12px;/);
assert.match(styleSource, /\.route\[data-vehicle="dot"\] \.vehicle::before \{\n[\s\S]*?width: 7px;\n[\s\S]*?box-shadow:/);
assert.doesNotMatch(styleSource, /data-mode="scenic"]\[data-vehicle="train"] \.vehicle/);
assert.match(styleSource, /\.route-control-panel \{/);
assert.match(styleSource, /\.service-mainline > \.route-control-panel/);
assert.match(styleSource, /\.journey-widget:not\(\[data-expanded="true"\]\) \.service-mainline,[\s\S]*?--control-panel-width: 108px;[\s\S]*?grid-template-columns: minmax\(0, 1fr\) auto;/);
assert.match(styleSource, /\.service-mainline > \.route-control-panel \{[\s\S]*?left: 50%;[\s\S]*?width: var\(--control-panel-width\);[\s\S]*?transform: translate\(-50%, -50%\);/);
assert.match(styleSource, /\.route-control-panel:not\(\[data-scrolling="true"\]\) \.control-panel-track \{[\s\S]*?justify-content: center;/);
assert.match(styleSource, /@keyframes controlPanelScroll/);
assert.match(styleSource, /\.journey-widget\[data-reminder-pulse="true"\] \{\n\s+animation: reminderOuterGlow 1000ms ease-in-out 5;/);
assert.match(styleSource, /@keyframes reminderOuterGlow/);
assert.match(styleSource, /@keyframes dotBreath/);
assert.match(styleSource, /\.route\[data-state="resting"\] \.vehicle \{\n\s+animation: none;/);
assert.match(styleSource, /@keyframes restingHalo/);
assert.doesNotMatch(styleSource, /restingPulse/);
assert.match(styleSource, /\.widget-actions button\[data-danger="true"\]/);
assert.match(styleSource, /\.journey-widget\[data-expanded="true"\] \{[\s\S]*?-webkit-mask-image: -webkit-radial-gradient/);
assert.match(styleSource, /\.island-expanded-panel \{[\s\S]*?backdrop-filter: none;[\s\S]*?-webkit-backdrop-filter: none;/);
assert.match(styleSource, /\.journey-widget:not\(\[data-expanded="true"\]\) \.route-line,[\s\S]*?margin: 0 var\(--route-safe-inset, 56px\);/);
assert.match(styleSource, /@media \(max-width: 360px\) \{[\s\S]*?--route-safe-inset: 46px;[\s\S]*?\.route-line,[\s\S]*?margin: 0 var\(--route-safe-inset, 46px\);/);
assert.doesNotMatch(styleSource, /clip-path: inset\(0 round/);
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
