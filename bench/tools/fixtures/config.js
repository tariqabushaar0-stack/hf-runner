// Fixed config for the scene-library regression run. Deliberately NOT generated: every
// value is a constant so the reference hashes can only change when a library component
// changes. fps/lead/staticBg/zoomSteps match what the real projects build with.
const CFG = {
  "fps": 24,
  "dur": [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  "lead": 0.1,
  "captions": [
    [["uiList", 0.1, 1.6]],
    [["planPicker", 0.1, 1.6]],
    [["codeTyping", 0.1, 1.6]],
    [["tableEvents", 0.1, 1.6]],
    [["mapCard", 0.1, 1.6]],
    [["timelineDots", 0.1, 1.6]],
    [["progressiveCards", 0.1, 1.6]],
    [["dotArmy", 0.1, 1.6]],
    [["personChips", 0.1, 1.6]],
    [["statCards", 0.1, 1.6]]
  ],
  "cues": [],
  "scenes": ["uiList", "planPicker", "codeTyping", "tableEvents", "mapCard", "timelineDots", "progressiveCards", "dotArmy", "personChips", "statCards"],
  "logos": {},
  "staticBg": true,
  "zoomSteps": 60
};
