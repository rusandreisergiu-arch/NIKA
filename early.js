/* Rulează înaintea restului paginii: dacă linkul e de la un short, ascunde sigla de pornire și pagina principală (apare direct videoul). */
(function () {
  try {
    var m = location.search.match(/[?&]short=([\w-]{11})/), s = "";
    try { s = sessionStorage.getItem("nika-pending-short") || ""; } catch (e) { }
    if (m || /^[\w-]{11}$/.test(s)) {
      document.documentElement.classList.add("sn-fast");
      setTimeout(function () { document.documentElement.classList.remove("sn-fast"); }, 9000);   // plasă de siguranță
    }
  } catch (e) { }
})();
