/* ============================================
   Landing Page — Premium Interactions
   ============================================ */

'use strict';

/* ------------------------------------------
   Particle System
   ------------------------------------------ */
class ParticleSystem {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.mouse = { x: -1000, y: -1000 };
    this.init();
  }

  init() {
    this.resize();
    this.createParticles();
    this.bindEvents();
    this.animate();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  createParticles() {
    const area = window.innerWidth * window.innerHeight;
    const count = Math.min(Math.floor(area / 10000), 100);
    this.particles = Array.from({ length: count }, () => ({
      x: Math.random() * this.canvas.width,
      y: Math.random() * this.canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3 - 0.1,
      size: Math.random() * 2 + 0.3,
      alpha: Math.random() * 0.4 + 0.08,
    }));
  }

  bindEvents() {
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        this.resize();
        this.createParticles();
      }, 150);
    });

    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });

    window.addEventListener('mouseleave', () => {
      this.mouse.x = -1000;
      this.mouse.y = -1000;
    });
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < -10) p.x = this.canvas.width + 10;
      if (p.x > this.canvas.width + 10) p.x = -10;
      if (p.y < -10) p.y = this.canvas.height + 10;
      if (p.y > this.canvas.height + 10) p.y = -10;

      const dx = this.mouse.x - p.x;
      const dy = this.mouse.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 150) {
        const force = (150 - dist) / 150;
        p.vx -= (dx / dist) * force * 0.008;
        p.vy -= (dy / dist) * force * 0.008;
      }

      p.vx *= 0.999;
      p.vy *= 0.999;

      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
      this.ctx.fill();

      for (const other of this.particles) {
        if (p === other) continue;
        const dx2 = p.x - other.x;
        const dy2 = p.y - other.y;
        const dist2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
        if (dist2 < 120) {
          this.ctx.beginPath();
          this.ctx.moveTo(p.x, p.y);
          this.ctx.lineTo(other.x, other.y);
          this.ctx.strokeStyle = `rgba(255, 255, 255, ${0.03 * (1 - dist2 / 120)})`;
          this.ctx.lineWidth = 0.5;
          this.ctx.stroke();
        }
      }
    }

    requestAnimationFrame(() => this.animate());
  }
}

/* ------------------------------------------
   Navbar Controller
   ------------------------------------------ */
class Navbar {
  constructor(navId) {
    this.nav = document.getElementById(navId);
    if (!this.nav) return;
    this.toggle = document.getElementById('navToggle');
    this.links = document.getElementById('navLinks');
    this.init();
  }

  init() {
    this.handleScroll();
    this.handleToggle();
  }

  handleScroll() {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          this.nav.classList.toggle('nav--scrolled', window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  handleToggle() {
    if (!this.toggle || !this.links) return;

    this.toggle.addEventListener('click', () => {
      this.toggle.classList.toggle('nav-toggle--active');
      this.links.classList.toggle('nav-links--open');
    });

    this.links.querySelectorAll('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        this.toggle.classList.remove('nav-toggle--active');
        this.links.classList.remove('nav-links--open');
      });
    });

    document.addEventListener('click', (e) => {
      if (
        this.links.classList.contains('nav-links--open') &&
        !this.nav.contains(e.target)
      ) {
        this.toggle.classList.remove('nav-toggle--active');
        this.links.classList.remove('nav-links--open');
      }
    });
  }
}

/* ------------------------------------------
   Mouse Parallax Effect
   ------------------------------------------ */
class Parallax {
  constructor(cardId) {
    this.card = document.getElementById(cardId);
    if (!this.card) return;
    this.bounds = null;
    this.init();
  }

  init() {
    this.updateBounds();
    window.addEventListener('resize', () => this.updateBounds());

    window.addEventListener('mousemove', (e) => {
      if (!this.bounds) return;
      const rect = this.bounds;
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;

      this.card.style.setProperty('--mouse-x', `${x * 100}%`);
      this.card.style.setProperty('--mouse-y', `${y * 100}%`);

      const rotateX = (y - 0.5) * -4;
      const rotateY = (x - 0.5) * 4;

      this.card.style.transform =
        `translateY(0) perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    window.addEventListener('mouseleave', () => {
      this.card.style.transform =
        'translateY(0) perspective(800px) rotateX(0deg) rotateY(0deg)';
      this.card.style.transition = 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)';
      setTimeout(() => {
        this.card.style.transition = '';
      }, 600);
    });
  }

  updateBounds() {
    this.bounds = this.card.getBoundingClientRect();
  }
}

/* ------------------------------------------
   Button Ripple Effect
   ------------------------------------------ */
class Ripple {
  constructor(selector) {
    this.buttons = document.querySelectorAll(selector);
    this.init();
  }

  init() {
    this.buttons.forEach((btn) => {
      btn.addEventListener('click', function (e) {
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;

        const ripple = document.createElement('span');
        ripple.className = 'btn-ripple';
        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${x}px`;
        ripple.style.top = `${y}px`;

        this.appendChild(ripple);

        requestAnimationFrame(() => {
          ripple.classList.add('btn-ripple--animate');
        });

        ripple.addEventListener('animationend', () => ripple.remove());
      });
    });
  }
}

/* ------------------------------------------
   Smooth Scroll for anchor links
   ------------------------------------------ */
class SmoothScroll {
  constructor() {
    this.init();
  }

  init() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const target = document.querySelector(anchor.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }
}

/* ------------------------------------------
   Initialize Everything
   ------------------------------------------ */
document.addEventListener('DOMContentLoaded', () => {
  new ParticleSystem('particles');
  new Navbar('nav');
  new Parallax('heroCard');
  new Ripple('.btn');
  new SmoothScroll();
});
