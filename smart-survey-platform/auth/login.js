/* ============================================
   Login Page — Premium Interactions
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
   Navbar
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
      if (this.links.classList.contains('nav-links--open') && !this.nav.contains(e.target)) {
        this.toggle.classList.remove('nav-toggle--active');
        this.links.classList.remove('nav-links--open');
      }
    });
  }
}

/* ------------------------------------------
   Role Toggle (Admin / User)
   ------------------------------------------ */
class RoleToggle {
  constructor() {
    this.toggleAdmin = document.getElementById('toggleAdmin');
    this.toggleUser = document.getElementById('toggleUser');
    this.indicator = document.getElementById('toggleIndicator');
    this.form = document.getElementById('loginForm');
    this.formGroupName = document.getElementById('formGroupName');
    this.btnText = document.getElementById('loginBtnText');
    this.roleInfo = document.getElementById('roleInfo');
    this.roleInfoTitle = document.getElementById('roleInfoTitle');
    this.roleInfoDesc = document.getElementById('roleInfoDesc');
    this.currentRole = 'admin';
    this.init();
  }

  init() {
    if (!this.toggleAdmin || !this.toggleUser) return;
    this.toggleAdmin.addEventListener('click', () => this.switchRole('admin'));
    this.toggleUser.addEventListener('click', () => this.switchRole('user'));
  }

  switchRole(role) {
    if (role === this.currentRole) return;
    this.currentRole = role;

    this.form.classList.add('login-form--switching');

    setTimeout(() => {
      if (role === 'admin') {
        this.toggleAdmin.classList.add('login-toggle-btn--active');
        this.toggleUser.classList.remove('login-toggle-btn--active');
        this.indicator.classList.remove('login-toggle-indicator--user');
        this.formGroupName.style.display = 'flex';
        this.btnText.textContent = 'Sign in as Admin';
        this.roleInfo.className = 'login-role-info login-role-info--admin';
        this.roleInfoTitle.textContent = 'Admin';
        this.roleInfoDesc.textContent = 'Manage forms, polls and responses';
        this.roleInfo.querySelector('.role-info-icon').innerHTML = `
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 00-2 2v16l6-2 6 2V4a2 2 0 00-2-2z"/>
          </svg>
        `;
      } else {
        this.toggleUser.classList.add('login-toggle-btn--active');
        this.toggleAdmin.classList.remove('login-toggle-btn--active');
        this.indicator.classList.add('login-toggle-indicator--user');
        this.formGroupName.style.display = 'none';
        this.btnText.textContent = 'Sign in as User';
        this.roleInfo.className = 'login-role-info login-role-info--user';
        this.roleInfoTitle.textContent = 'User';
        this.roleInfoDesc.textContent = 'Submit forms, vote on polls, and track history';
        this.roleInfo.querySelector('.role-info-icon').innerHTML = `
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 10a4 4 0 100-8 4 4 0 000 8z"/>
            <path d="M2 18a8 8 0 0116 0"/>
          </svg>
        `;
      }

      setTimeout(() => {
        this.form.classList.remove('login-form--switching');
      }, 50);
    }, 200);
  }
}

/* ------------------------------------------
   Password Toggle
   ------------------------------------------ */
class PasswordToggle {
  constructor() {
    this.btn = document.getElementById('passwordToggle');
    this.input = document.getElementById('password');
    if (!this.btn || !this.input) return;
    this.init();
  }

  init() {
    this.btn.addEventListener('click', () => {
      const isPassword = this.input.type === 'password';
      this.input.type = isPassword ? 'text' : 'password';
      this.btn.innerHTML = isPassword
        ? `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 10s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6z"/>
            <path d="M4.22 4.22l11.56 11.56"/>
            <path d="M15.78 4.22L4.22 15.78"/>
          </svg>`
        : `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 10s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6z"/>
            <circle cx="10" cy="10" r="2.5"/>
          </svg>`;
    });
  }
}

/* ------------------------------------------
   Button Ripple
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
        requestAnimationFrame(() => ripple.classList.add('btn-ripple--animate'));
        ripple.addEventListener('animationend', () => ripple.remove());
      });
    });
  }
}

/* ------------------------------------------
   Form Handler — uses Auth module
   ------------------------------------------ */
class FormHandler {
  constructor() {
    this.form = document.getElementById('loginForm');
    this.roleToggle = null;
    if (!this.form) return;
    this.init();
  }

  init() {
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const role = document.getElementById('toggleAdmin').classList.contains('login-toggle-btn--active')
        ? 'admin'
        : 'user';
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const name = document.getElementById('name').value;

      if (!email || !password) return;
      if (role === 'admin' && !name) return;

      let user = Auth.login(email, password);

      if (!user) {
        user = Auth.register({
          name: role === 'admin' ? name : 'User',
          email,
          password,
          role,
        });
      }

      if (!user) {
        alert('This email is already registered with a different role.');
        return;
      }

      if (role === 'admin') {
        window.location.href = '../admin/dashboard/dashboard.html';
      } else {
        window.location.href = '../user/dashboard/dashboard.html';
      }
    });
  }
}

/* ------------------------------------------
   Initialize
   ------------------------------------------ */
document.addEventListener('DOMContentLoaded', () => {
  new ParticleSystem('particles');
  new Navbar('nav');
  new RoleToggle();
  new PasswordToggle();
  new Ripple('.btn');
  new FormHandler();
});
