// Marks the page as JS-driven so [data-reveal] blocks start hidden and fade up
// on scroll (no flash of the final layout). Failsafe: if script.js never runs,
// show everything anyway.
// Loaded synchronously in <head>; kept external so the CSP can forbid inline scripts.
document.documentElement.classList.add('js');
setTimeout(function () {
  if (!window.soilinkReady) document.documentElement.classList.remove('js');
}, 2500);
