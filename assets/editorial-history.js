const controls = document.querySelector('.editorial-history');
if (controls) {
  controls.hidden = false;
  controls.querySelector('[data-history="back"]').addEventListener('click', () => history.back());
  controls.querySelector('[data-history="forward"]').addEventListener('click', () => history.forward());
}
