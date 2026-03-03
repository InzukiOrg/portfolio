function updateSidebarActive(activePage) {
  var links = document.querySelectorAll('#xp-sidebar .sb-body a');
  links.forEach(function (a) {
    a.classList.toggle('active', a.getAttribute('href') === activePage);
  });
}

document.addEventListener('DOMContentLoaded', function () {
  var sidebar = document.getElementById('xp-sidebar');
  if (!sidebar) return;

  var currentPage = location.pathname.split('/').pop() || 'index.html';

  var links = [
    { href: 'index.html', icon: 'fa-house', text: 'Главная' },
    { href: 'about.html', icon: 'fa-user', text: 'Обо мне' },
    { href: 'experience.html', icon: 'fa-briefcase', text: 'Опыт' },
    { href: 'skills.html', icon: 'fa-code', text: 'Скиллы' },
    { href: 'projects.html', icon: 'fa-diagram-project', text: 'Проекты' },
  ];

  var navHtml = links
    .map(function (l) {
      var cls = l.href === currentPage ? ' class="active"' : '';
      return '<a href="' + l.href + '"' + cls + '><i class="fa-solid ' + l.icon + ' fa-fw"></i> ' + l.text + '</a>';
    })
    .join('');

  sidebar.innerHTML =
    '<div class="avatar-area">' +
      '<img src="img/photo.png" alt="InZuKi">' +
      '<p>25 лет</p>' +
    '</div>' +
    '<div class="sb-section">' +
      '<div class="sb-header">Navigation</div>' +
      '<div class="sb-body">' + navHtml + '</div>' +
    '</div>' +
    '<div class="sb-section">' +
      '<div class="sb-header">Status</div>' +
      '<div class="status-box">' +
        '<span class="status-online">&#9679; Активно ищу работу</span><br>' +
        'Формат: удалённо' +
      '</div>' +
    '</div>';
});
