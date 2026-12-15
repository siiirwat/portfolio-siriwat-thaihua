function getDriveId(text) {
  if (!text) return null;
  text = text.trim();

  let match = text.match(/\/d\/([\w-]{10,})/);
  if (match) return match[1];

  match = text.match(/[?&]id=([\w-]{10,})/);
  if (match) return match[1];

  if (/^[\w-]{10,}$/.test(text)) return text;

  return null;
}

function driveImageUrl(id, width = 1200) {
  return `https://lh3.googleusercontent.com/d/${id}=w${width}`;
}

function driveThumbnailUrl(id, width = 1200) {
  return `https://drive.google.com/thumbnail?id=${id}&sz=w${width}`;
}

function markImageError(img) {
  const frame = img.closest('.img-frame');
  if (frame) frame.classList.add('img-error');
}

document.querySelectorAll('.img-frame img').forEach((img) => {
  const driveId = getDriveId(img.dataset.drive);

  img.addEventListener('error', () => {
    if (driveId && !img.dataset.triedBackup) {
      img.dataset.triedBackup = 'yes';
      img.src = driveThumbnailUrl(driveId);
      return;
    }
    markImageError(img);
    console.warn('โหลดรูปไม่สำเร็จ:', img.dataset.drive || img.getAttribute('src'),
      '→ ถ้าเป็นรูปจาก Drive ให้ตรวจว่าแชร์เป็น "ทุกคนที่มีลิงก์" แล้ว');
  });

  if (driveId) {
    img.src = driveImageUrl(driveId);
  } else if (img.complete && img.naturalWidth === 0) {
    markImageError(img);
  }
});

const root = document.documentElement;
const themeBtn = document.getElementById('themeToggle');

function applyTheme(theme) {
  root.dataset.theme = theme;
  const isDark = theme === 'dark';
  themeBtn.textContent = isDark ? '☀️' : '🌙';
  themeBtn.setAttribute('aria-label', isDark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด');
}

let savedTheme = null;
try {
  savedTheme = localStorage.getItem('theme');
} catch (error) {
  savedTheme = null;
}

const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
applyTheme(savedTheme || (systemPrefersDark ? 'dark' : 'light'));

themeBtn.addEventListener('click', () => {
  const newTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(newTheme);
  try {
    localStorage.setItem('theme', newTheme);
  } catch (error) {}
});

const menuBtn = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

function setMenu(open) {
  navLinks.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'ปิดเมนู' : 'เปิดเมนู');
}

menuBtn.addEventListener('click', () => {
  setMenu(!navLinks.classList.contains('open'));
});

navLinks.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});

const typingEl = document.getElementById('typing');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function splitLetters(word) {
  if (window.Intl && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter('th', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(word), (part) => part.segment);
  }
  return Array.from(word);
}

if (typingEl) {
  const words = typingEl.dataset.words
    .split(',')
    .map((word) => word.trim())
    .filter((word) => word !== '');

  const TYPE_SPEED = 90;
  const DELETE_SPEED = 45;
  const PAUSE = 1600;

  let wordIndex = 0;
  let letterCount = 0;
  let isDeleting = false;

  function typeLoop() {
    const letters = splitLetters(words[wordIndex]);

    letterCount += isDeleting ? -1 : 1;
    typingEl.textContent = letters.slice(0, letterCount).join('');

    let delay = isDeleting ? DELETE_SPEED : TYPE_SPEED;

    if (!isDeleting && letterCount === letters.length) {
      isDeleting = true;
      delay = PAUSE;
    } else if (isDeleting && letterCount === 0) {
      isDeleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      delay = 400;
    }

    setTimeout(typeLoop, delay);
  }

  if (words.length > 0) {
    if (reduceMotion) {
      typingEl.textContent = words[0];
    } else {
      typeLoop();
    }
  }
}

const skills = document.querySelectorAll('.skill');

function getLevel(skill) {
  const level = Number(skill.dataset.level) || 0;
  return Math.min(100, Math.max(0, level));
}

skills.forEach((skill) => {
  const level = getLevel(skill);
  skill.querySelector('.skill-num').textContent = level + '%';

  const bar = skill.querySelector('.skill-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-valuenow', level);
  bar.setAttribute('aria-valuemin', 0);
  bar.setAttribute('aria-valuemax', 100);
  bar.setAttribute('aria-label', skill.querySelector('.skill-head span').textContent);
});

const skillObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const fill = entry.target.querySelector('.skill-fill');
      fill.style.width = getLevel(entry.target) + '%';
      skillObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

skills.forEach((skill) => skillObserver.observe(skill));

const filterBtns = document.querySelectorAll('.filter-btn');
const workCards = document.querySelectorAll('.work-card');

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((other) => {
      other.classList.remove('active');
      other.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');

    const filter = btn.dataset.filter;
    workCards.forEach((card) => {
      const show = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('hide', !show);
    });
  });
});

const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');

document.querySelectorAll('.work-image').forEach((button) => {
  button.addEventListener('click', () => {
    const img = button.querySelector('img');
    if (button.classList.contains('img-error')) return;

    const title = button.closest('.work-card').querySelector('h3').textContent;
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = title;
    lightbox.showModal();
  });
});

lightboxClose.addEventListener('click', () => lightbox.close());

lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});

const toast = document.getElementById('toast');
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

const copyBtn = document.getElementById('copyEmail');
const emailLink = document.getElementById('emailLink');

if (copyBtn && emailLink) {
  copyBtn.addEventListener('click', async () => {
    const email = emailLink.textContent.trim();
    try {
      await navigator.clipboard.writeText(email);
      showToast('คัดลอกอีเมลแล้ว ✅');
    } catch (error) {
      showToast('คัดลอกไม่ได้ ลองลากคลุมอีเมลแล้วกด Ctrl+C');
    }
  });
}

const header = document.querySelector('.site-header');
const backToTop = document.getElementById('backToTop');

window.addEventListener('scroll', () => {
  const y = window.scrollY;
  header.classList.toggle('scrolled', y > 10);
  backToTop.classList.toggle('show', y > 600);
}, { passive: true });

const menuAnchors = document.querySelectorAll('.nav-links a');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const id = '#' + entry.target.id;
      menuAnchors.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === id);
      });
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });

document.querySelectorAll('main section[id]').forEach((section) => {
  sectionObserver.observe(section);
});

const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = new Date().getFullYear() + 543;
}
