// Educational Anti Cheat: basic client-side filtering, not a security boundary.
// Keyboard and assistive-technology events remain supported.
const EAC = Object.freeze({
  accepts(event) {
    return event.isTrusted === true;
  },
});
