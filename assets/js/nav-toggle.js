// Menú móvil compartido para las subpáginas de planes (misma lógica que index.html).
function toggleNav() {
  var t = document.getElementById('nav-toggle');
  var m = document.getElementById('nav-mobile');
  if (t) t.classList.toggle('open');
  if (m) m.classList.toggle('open');
}
function cerrarNav() {
  var t = document.getElementById('nav-toggle');
  var m = document.getElementById('nav-mobile');
  if (t) t.classList.remove('open');
  if (m) m.classList.remove('open');
}
