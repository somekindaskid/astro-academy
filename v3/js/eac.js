// Educational Anti Cheat: basic filtering of script-generated answer inputs.
// Trusted keyboard, pointer and assistive-technology events remain supported.
// This runs entirely in the browser and cannot prevent determined automation.
const EAC = Object.freeze({
  accepts(event) {
    return event.isTrusted === true;
  },
});
