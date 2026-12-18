/* NIKA · muzică de fundal din YouTube, în surdină.
   Butonul-difuzor din colțul de sus pornește pe mut. La apăsare cântă încet.
   A doua apăsare o oprește. Folosește YouTube IFrame API (embed audio-only). */
(function () {
  "use strict";

  var VIDEO_ID = "753nXdCVYuk";
  var player = null, playerReady = false, on = false, wasOn = false;
  var VOLUME = 30; // 0-100, discret în surdină

  // Injectăm YouTube IFrame API o singură dată
  function loadYTApi() {
    if (window.YT || document.getElementById("yt-iframe-api")) return;
    var tag = document.createElement("script");
    tag.id = "yt-iframe-api";
    tag.src = "https://www.youtube.com/iframe_api";
    var first = document.getElementsByTagName("script")[0];
    first.parentNode.insertBefore(tag, first);
  }

  // Creăm un iframe YouTube ascuns
  function createPlayer() {
    if (player) return;
    var div = document.createElement("div");
    div.id = "nika-yt-player";
    div.style.cssText = "position:fixed;width:1px;height:1px;top:-9999px;left:-9999px;opacity:0;pointer-events:none;";
    document.body.appendChild(div);

    player = new window.YT.Player("nika-yt-player", {
      videoId: VIDEO_ID,
      playerVars: {
        autoplay: 0,
        loop: 1,
        playlist: VIDEO_ID,
        controls: 0,
        disablekb: 1,
        fs: 0,
        modestbranding: 1,
        rel: 0,
        origin: window.location.origin
      },
      events: {
        onReady: function (e) {
          playerReady = true;
          e.target.setVolume(VOLUME);
          e.target.mute(); // începe mut
        },
        onStateChange: function (e) {
          // Dacă s-a terminat clipul (nu ar trebui cu loop) — repornește
          if (e.data === window.YT.PlayerState.ENDED) {
            e.target.playVideo();
          }
        }
      }
    });
  }

  // Callback global cerut de YouTube API
  window.onYouTubeIframeAPIReady = function () {
    // Playerul se crează la prima apăsare, nu acum, ca să nu consume resurse
  };

  function paint() {
    var all = document.querySelectorAll(".mus-btn");
    for (var i = 0; i < all.length; i++) {
      all[i].setAttribute("aria-pressed", on ? "true" : "false");
      all[i].setAttribute("aria-label", on ? "Oprește muzica" : "Pornește muzica");
      all[i].title = on ? "Oprește muzica" : "Pornește muzica";
      all[i].classList.toggle("on", on);
      all[i].innerHTML = icon();
    }
  }

  function icon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>' +
      (on ? '<path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/>' : '<path d="M4 4l16 16"/>') + '</svg>';
  }

  function start() {
    loadYTApi();

    var doStart = function () {
      if (!player || !playerReady) {
        createPlayer();
        // Dacă playerul tocmai s-a creat, așteptăm onReady
        var wait = setInterval(function () {
          if (playerReady) {
            clearInterval(wait);
            doStart();
          }
        }, 200);
        return;
      }
      on = true;
      paint();
      player.unMute();
      player.setVolume(VOLUME);
      player.playVideo();
    };

    if (window.YT && window.YT.Player) {
      doStart();
    } else {
      // YT API nu e încă încărcată — așteptăm
      var origCb = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (origCb) origCb();
        doStart();
      };
    }
  }

  function stop() {
    on = false;
    paint();
    if (player && playerReady) {
      player.mute();
      // Oprim și video-ul ca să nu consume baterie
      setTimeout(function () { if (!on && player) player.pauseVideo(); }, 800);
    }
  }

  window.NikaMusic = {
    get on() { return on; },
    btn: function () {
      return '<button type="button" class="mus-btn' + (on ? " on" : "") + '" aria-pressed="' + on +
        '" aria-label="' + (on ? "Oprește muzica" : "Pornește muzica") +
        '" title="' + (on ? "Oprește muzica" : "Pornește muzica") + '">' + icon() + '</button>';
    },
    start: start,
    stop: stop
  };

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".mus-btn");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    on ? stop() : start();
  }, true);

  // Se oprește când pornește alt sunet (predici, radio, video)
  document.addEventListener("play", function (e) {
    var n = e.target && e.target.tagName;
    if (on && (n === "AUDIO" || n === "VIDEO")) stop();
  }, true);

  // Pauză când app-ul nu e pe ecran, repornire la revenire
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") {
      wasOn = on;
      if (on) stop();
    } else if (wasOn) {
      wasOn = false;
      start();
    }
  });
})();
