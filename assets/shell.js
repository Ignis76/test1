(() => {
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const cover = document.querySelector('.shell-hero');
  const gallery = document.querySelector('.shell-gallery');
  let photos = [...gallery.querySelectorAll('.shell-gallery-stage > img')];
  let thumbnails = [...gallery.querySelectorAll('.shell-thumbnails button')];
  const caption = gallery.querySelector('#shell-caption');
  const counter = gallery.querySelector('#shell-counter');
  let current = 0;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    photos.forEach((photo, i) => {
      photo.classList.toggle('is-active', i === current);
      photo.setAttribute('aria-hidden', String(i !== current));
      thumbnails[i].setAttribute('aria-pressed', String(i === current));
    });
    const strip = thumbnails[current].parentElement;
    const delta = thumbnails[current].getBoundingClientRect().top - strip.getBoundingClientRect().top;
    if (delta < 0 || delta + thumbnails[current].offsetHeight > strip.clientHeight) strip.scrollTop += delta;
    caption.textContent = photos[current].alt;
    counter.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(photos.length).padStart(2, '0');
  }

  function bindAlbum(){
    photos = [...gallery.querySelectorAll('.shell-gallery-stage > img')];
    thumbnails = [...gallery.querySelectorAll('.shell-thumbnails button')];
    thumbnails.forEach((button,i)=>button.onclick=()=>showPhoto(i));
    showPhoto(0);
  }
  document.addEventListener('albumready',bindAlbum);
  bindAlbum();
  gallery.querySelector('.shell-prev').addEventListener('click', () => showPhoto(current - 1));
  gallery.querySelector('.shell-next').addEventListener('click', () => showPhoto(current + 1));
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  const stage = gallery.querySelector('.shell-gallery-stage');
  function enableSwipe(stage, change) {
  let touchStart = null;
  stage.addEventListener('touchstart', event => {
    touchStart = event.changedTouches[0];
  }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const distanceX = touch.clientX - touchStart.clientX;
    const distanceY = touch.clientY - touchStart.clientY;
    if (Math.abs(distanceX) > Math.max(50, Math.abs(distanceY))) {
      change(distanceX < 0 ? 1 : -1);
    }
    touchStart = null;
  }, { passive: true });
  }
  enableSwipe(stage, step => showPhoto(current + step));
  const viewer = document.querySelector('.photo-viewer');
  if (viewer) {
    const image = viewer.querySelector('img');
    const label = viewer.querySelector('span');
    const [previous, next] = viewer.querySelectorAll('.viewer-controls button');
    function viewPhoto(step) {
      showPhoto(current + step);
      image.src = photos[current].src;
      image.alt = photos[current].alt;
      label.textContent = caption.textContent + ' · ' + counter.textContent;
    }
    gallery.querySelector('.expand-photo').addEventListener('click', () => {
      viewPhoto(0);
      viewer.showModal();
    });
    enableSwipe(image, viewPhoto);
    viewer.querySelector('.viewer-close').onclick = () => viewer.close();
    previous.onclick = () => viewPhoto(-1);
    next.onclick = () => viewPhoto(1);
    viewer.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight') viewPhoto(1);
      if (event.key === 'ArrowLeft') viewPhoto(-1);
    });
  }
  showPhoto(0);



  if ('IntersectionObserver' in window) {
    const targets = document.querySelectorAll('[data-shell-reveal]');
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('shell-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.1 });

    targets.forEach(element => {
      element.classList.add('shell-pending');
      revealObserver.observe(element);
    });

    const hero = cover;
    const panorama = document.querySelector('.shell-panorama');
    let framePending = false;

    function animateScroll() {
      framePending = false;
      if (motionPreference.matches) {
        hero.style.removeProperty('--hero-drift');
        panorama.style.removeProperty('--panorama-drift');
        return;
      }
      const heroBounds = hero.getBoundingClientRect();
      if (heroBounds.bottom > 0) {
        hero.style.setProperty('--hero-drift', Math.min(130, -heroBounds.top * 0.18) + 'px');
      }
      const panoramaBounds = panorama.getBoundingClientRect();
      if (panoramaBounds.bottom > 0 && panoramaBounds.top < innerHeight) {
        const drift = (innerHeight / 2 - panoramaBounds.top - panoramaBounds.height / 2) * 0.07;
        panorama.style.setProperty('--panorama-drift', Math.max(-35, Math.min(35, drift)) + 'px');
      }
    }

    addEventListener('scroll', () => {
      if (framePending) return;
      framePending = true;
      requestAnimationFrame(animateScroll);
    }, { passive: true });
    motionPreference.addEventListener('change', animateScroll);
    addEventListener('resize', animateScroll);
    animateScroll();
  }
})();
