//the main script
//https://github.com/prof3ssorSt3v3/stunning-invention
document.addEventListener('DOMContentLoaded', init);
const log = console.log;

function init() {
  //on document ready start things running
  registerSW();
}
function registerSW() {
  //register our service worker
  //path is relative to the HTML file that loaded this script
  navigator.serviceWorker.register('./sw.js', { type: 'module' }).then((reg) => {
    log('Service worker is registered');
  });
  //type: module allows the service worker to do import statements
}
