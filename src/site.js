const menu = document.querySelector('.menu');
const links = document.querySelector('#links');
const narrow = window.matchMedia('(max-width: 760px)');

function toggleMenu(open) {
  menu.hidden = !narrow.matches;
  menu.setAttribute('aria-expanded', String(open));
  links.hidden = narrow.matches && !open;
}

toggleMenu(false);
narrow.addEventListener('change', () => toggleMenu(false));
menu.addEventListener('click', () => toggleMenu(links.hidden));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target) && !links.hidden && narrow.matches) toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !links.hidden && narrow.matches) {
    toggleMenu(false);
    menu.focus();
  }
});
