const body = document.body;
const themeToggle = document.getElementById("themeToggle");
const installButton = document.getElementById("installButton");
const pages = [...document.querySelectorAll(".page")];
const navButtons = [...document.querySelectorAll("[data-nav]")];
const desktopLinks = [...document.querySelectorAll(".nav-link")];
const dots = [...document.querySelectorAll(".dot")];
const toggleLabel = document.querySelector(".toggle-label");

let activeIndex = 0;
let touchStartX = 0;
let touchStartY = 0;
let deferredInstallPrompt = null;
let isTransitioning = false;

const setTheme = (theme) => {
  body.dataset.theme = theme;
  localStorage.setItem("vince-theme", theme);
  if (toggleLabel) {
    toggleLabel.textContent = theme === "dark" ? "Dark" : "Light";
  }
  const themeColor = theme === "dark" ? "#0e141d" : "#f6ebdf";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor);
};

const goToPage = (index) => {
  if (isTransitioning) {
    return;
  }

  isTransitioning = true;
  const nextIndex = (index + pages.length) % pages.length;
  const changed = nextIndex !== activeIndex;
  activeIndex = nextIndex;

  pages.forEach((page, pageIndex) => {
    page.classList.toggle("is-active", pageIndex === activeIndex);
  });

  desktopLinks.forEach((link, linkIndex) => {
    link.classList.toggle("is-active", linkIndex === activeIndex);
  });

  dots.forEach((dot, dotIndex) => {
    dot.classList.toggle("is-active", dotIndex === activeIndex);
  });

  if (changed && pages[activeIndex]) {
    pages[activeIndex].scrollTop = 0;
  }

  window.setTimeout(() => {
    isTransitioning = false;
  }, 650);
};

const nextPage = (direction) => {
  goToPage(activeIndex + direction);
};

const savedTheme = localStorage.getItem("vince-theme");
if (savedTheme) {
  setTheme(savedTheme);
}

themeToggle?.addEventListener("click", () => {
  const nextTheme = body.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);
});

navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const target = Number(button.dataset.nav);
    if (!Number.isNaN(target)) {
      goToPage(target);
    }
  });
});

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight" || event.key === "PageDown") {
    nextPage(1);
  }

  if (event.key === "ArrowLeft" || event.key === "PageUp") {
    nextPage(-1);
  }
});

window.addEventListener(
  "wheel",
  (event) => {
    if (Math.abs(event.deltaY) < 18) {
      return;
    }

    const activePage = pages[activeIndex];
    if (activePage) {
      const canScroll = activePage.scrollHeight - activePage.clientHeight > 2;
      if (canScroll) {
        const atTop = activePage.scrollTop <= 0;
        const atBottom = activePage.scrollTop + activePage.clientHeight >= activePage.scrollHeight - 1;
        const goingDown = event.deltaY > 0;
        const goingUp = event.deltaY < 0;

        // Let users scroll within the page. Only change pages when they hit the edge.
        if ((goingDown && !atBottom) || (goingUp && !atTop)) {
          return;
        }
      }
    }

    nextPage(event.deltaY > 0 ? 1 : -1);
  },
  { passive: true }
);

window.addEventListener("touchstart", (event) => {
  touchStartX = event.changedTouches[0].clientX;
  touchStartY = event.changedTouches[0].clientY;
}, { passive: true });

window.addEventListener("touchend", (event) => {
  const touchEndX = event.changedTouches[0].clientX;
  const touchEndY = event.changedTouches[0].clientY;
  const deltaX = touchStartX - touchEndX;
  const deltaY = touchStartY - touchEndY;

  const mostlyHorizontal = Math.abs(deltaX) > Math.abs(deltaY) * 1.2;
  if (mostlyHorizontal && Math.abs(deltaX) > 50) {
    nextPage(deltaX > 0 ? 1 : -1);
  }
}, { passive: true });

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.hidden = false;
  installButton.textContent = "Download App";
});

installButton?.addEventListener("click", async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installButton.textContent = "App Ready";
    return;
  }

  const blob = new Blob(
    [
      "Vince Designs\n",
      "Install this website from your browser menu if the app prompt is not available.\n",
      "WhatsApp: 03425083536\n"
    ],
    { type: "text/plain;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement("a");
  downloadLink.href = url;
  downloadLink.download = "vince-designs-info.txt";
  downloadLink.click();
  URL.revokeObjectURL(url);
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

goToPage(0);
