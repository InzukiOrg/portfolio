document.addEventListener('DOMContentLoaded', function () {
  var clockEl = document.getElementById('xp-clock');
  if (!clockEl) return;

  var days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  var months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  function updateClock() {
    var d = new Date();
    var h = String(d.getHours()).padStart(2, '0');
    var m = String(d.getMinutes()).padStart(2, '0');
    clockEl.textContent = h + ':' + m;
  }

  updateClock();
  setInterval(updateClock, 1000);

  // Clock popup
  var popup = document.createElement('div');
  popup.className = 'clock-popup';
  document.body.appendChild(popup);

  var popupInterval = null;

  function updatePopup() {
    var d = new Date();
    var h = String(d.getHours()).padStart(2, '0');
    var m = String(d.getMinutes()).padStart(2, '0');
    var s = String(d.getSeconds()).padStart(2, '0');

    popup.innerHTML =
      '<div class="clock-popup-time">' + h + ':' + m + ':' + s + '</div>' +
      '<div class="clock-popup-separator"></div>' +
      '<div class="clock-popup-day">' + days[d.getDay()] + '</div>' +
      '<div class="clock-popup-date">' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear() + '</div>';
  }

  clockEl.style.cursor = 'pointer';
  clockEl.addEventListener('click', function (e) {
    e.stopPropagation();
    // Close start menu if open
    var startMenu = document.querySelector('.start-menu');
    if (startMenu) startMenu.classList.remove('open');

    popup.classList.toggle('open');
    if (popup.classList.contains('open')) {
      updatePopup();
      popupInterval = setInterval(updatePopup, 1000);
    } else {
      clearInterval(popupInterval);
    }
  });

  document.addEventListener('click', function (e) {
    if (!popup.contains(e.target) && e.target !== clockEl) {
      popup.classList.remove('open');
      clearInterval(popupInterval);
    }
  });
});
