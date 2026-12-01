/* Role-tailored, one-page, ATS-friendly resume generator.
 * Facts (experience, education, skills, projects, certifications) are read from the
 * live page at click time, so editing index.html updates the resume automatically.
 * This file only holds the role presets (headline, summary, ordering) and the layout. */
(function () {
  'use strict';

  var JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var NAME = 'Riya Kumari';
  var CONTACT = {
    email: 'riyavaishkiyar79799@gmail.com',
    phone: '+91 79799 30486',
    linkedin: 'linkedin.com/in/riya-kumari-9b04a2361',
    github: 'https://github.com/Riya79799',
    portfolio: ''
  };

  var BASE = 'Results-oriented Data Analyst with 2 years of experience at Accenture. ';
  
  var ROLES = [
    {
      id: 'data-analyst', title: 'Data Analyst',
      summary: BASE + 'Skilled in SQL, Python, Power BI, and Excel. Experienced in data cleaning, transformation, ETL, exploratory data analysis, dashboard development, and KPI reporting. Strong ability to analyze large datasets, optimize SQL queries, and translate business requirements into actionable insights in Agile environments.',
      cats: ['Languages & Querying', 'BI & Visualization', 'Data Techniques', 'Tools & Platforms'],
      boost: ['sql', 'python', 'power bi', 'pandas', 'excel', 'etl', 'data cleaning', 'dax'],
      projects: ['EAF Steel Manufacturing Analytics', 'Blinkit E-Commerce Grocery Sales Analytics Dashboard'],
      certs: ['Generative AI Mastermind Program', 'Data Analytics Bootcamp']
    },
    {
      id: 'data-engineer', title: 'Data Analytics Engineer',
      summary: BASE + 'Focused on building robust ETL pipelines, data cleaning, and validation workflows. Proficient in Python (Pandas, NumPy) and advanced SQL (CTEs, window functions, multi-table joins) to transform structured and unstructured datasets, improving reporting turnaround time and data accuracy.',
      cats: ['Data Techniques', 'Languages & Querying', 'Tools & Platforms', 'BI & Visualization'],
      boost: ['etl', 'sql', 'python', 'pandas', 'data cleaning', 'data validation', 'window functions', 'git'],
      projects: ['EAF Steel Manufacturing Analytics', 'Blinkit E-Commerce Grocery Sales Analytics Dashboard'],
      certs: ['Data Analytics Bootcamp', 'Generative AI Mastermind Program']
    }
  ];

  // Resume-length project bullets, keyed by project title. 
  // Unknown (newly added) projects fall back to the first sentences of the card description.
  var PROJECT_BULLETS = {
    'EAF Steel Manufacturing Analytics': [
      'Analyzed Electric Arc Furnace (EAF) manufacturing data containing 55+ process variables related to production, energy consumption, furnace operations, and shift performance.',
      'Created a structured data dictionary and column-mapping reference covering 55+ variables, reducing onboarding time for new team members analyzing manufacturing data.',
      'Used Python and Pandas for data cleaning, preprocessing, validation, and exploratory analysis of production datasets, improving data readiness for downstream analysis.'
    ],
    'Blinkit E-Commerce Grocery Sales Analytics Dashboard': [
      'Processed and transformed multi-attribute grocery e-commerce data using Power Query, including data cleaning, schema validation, transformation, and data type standardization across multiple product categories and outlets.',
      'Developed a structured Power BI data model to support analysis of products, outlets, locations, sales performance, and customer satisfaction, enabling faster, self-serve reporting for stakeholders.',
      'Created DAX measures for Total Revenue, Average Order Value, Item Volume, and Customer Satisfaction Rating, giving stakeholders real-time visibility into key sales metrics.'
    ]
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var text = function (el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };

  // Standard PDF fonts only cover Latin-1/WinAnsi, so normalise typography.
  function clean(s) {
    return String(s)
      .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/\u00D7/g, 'x')
      .replace(/\s*\u00B7\s*/g, ', ').replace(/\u00A0/g, ' ')
      .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '').replace(/\s+/g, ' ').trim();
  }

  function scrape() {
    var d = { experience: [], projects: [], skills: {}, education: [], certs: [] };

    // Scrape Experience
    $$('#experience .tl-item').forEach(function (it) {
      d.experience.push({
        role: clean(text($('.tl-role', it))),
        org: clean(text($('.tl-org', it))),
        date: clean(text($('.tl-badge-date', it)).replace(/\s*\u00B7.*$/, '')),
        kind: clean(text($('.tl-badge-loc', it))),
        bullets: $$('.tl-list li', it).map(function (li) { return clean(text(li)); })
      });
    });

    // Scrape Projects
    $$('#projects .proj-card').forEach(function (c) {
      var title = clean(text($('.proj-title', c)));
      var url = c.href || '';
      var desc = clean(text($('.proj-desc', c)));
      
      d.projects.push({
        title: title, 
        url: url,
        tags: $$('.proj-footer .p-tag', c).map(function (t) { return clean(text(t)); }),
        bullets: PROJECT_BULLETS[title] || (desc.match(/[^.]+\.(\s|$)/g) || [desc]).slice(0, 3).map(function (s) { return s.trim(); })
      });
    });

    // Scrape Skills
    $$('#skills .skills-wrap .glass-card').forEach(function (c) {
      var catTitle = clean(text($('.card-title', c)));
      d.skills[catTitle] = $$('.p-tag', c).map(function (t) { return clean(text(t)); });
    });

    // Scrape Education
    $$('#education .edu-card').forEach(function (c) {
      d.education.push({
        title: clean(($('.edu-title', c).innerHTML || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')),
        org: clean(text($('.edu-org', c))),
        extra: clean(text($('.edu-year', c)).replace(/^Graduation:\s*/i, 'Graduated '))
      });
    });

    // Scrape Certifications
    $$('#certificates .cert-card').forEach(function (c) {
      d.certs.push({ title: clean(text($('.cert-title', c))), issuer: clean(text($('.cert-issuer', c))) });
    });
    
    return d;
  }

  function orderBy(list, keyFn, priority) {
    var rank = function (x) {
      var val = keyFn(x).toLowerCase();
      var i = priority.findIndex(function (p) { return val.indexOf(p.toLowerCase()) !== -1; });
      return i === -1 ? 999 : i;
    };
    return list.map(function (x, i) { return { x: x, i: i, r: rank(x) }; })
      .sort(function (a, b) { return a.r - b.r || a.i - b.i; })
      .map(function (o) { return o.x; });
  }

  function skillLines(d, role) {
    var cats = role.cats.filter(function (c) { return d.skills[c]; });
    Object.keys(d.skills).forEach(function (c) { if (cats.indexOf(c) === -1) cats.push(c); });
    return cats.map(function (c) {
      var items = d.skills[c].slice().sort(function (a, b) {
        var ra = role.boost.indexOf(a.toLowerCase()), rb = role.boost.indexOf(b.toLowerCase());
        return (ra === -1 ? 999 : ra) - (rb === -1 ? 999 : rb);
      });
      return { label: c, items: items.join(', ') };
    });
  }

  // Progressively tighter versions of the same resume until it fits on one page.
  var LEVELS = [
    { projects: 2, bullets: 3, expBullets: 4, certs: 2, edu: 1 },
    { projects: 2, bullets: 2, expBullets: 3, certs: 2, edu: 1 },
    { projects: 1, bullets: 3, expBullets: 3, certs: 2, edu: 1 },
    { projects: 1, bullets: 2, expBullets: 3, certs: 1, edu: 1 }
  ];

  function layout(doc, d, role, lv, fs, draw) {
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    var mx = 34, top = 34, bottom = 28, cw = W - 2 * mx, y = top;
    var lh = fs * 1.27;
    var ink = [20, 24, 33], muted = [75, 85, 99], accent = [14, 71, 128];

    function font(style, size) { doc.setFont('helvetica', style); doc.setFontSize(size || fs); }
    function color(c) { doc.setTextColor(c[0], c[1], c[2]); }
    function para(str, x, width, style, size, c) {
      font(style, size); color(c || ink);
      var lines = doc.splitTextToSize(str, width);
      lines.forEach(function (ln) { if (draw) doc.text(ln, x, y + (size || fs) * 0.9); y += (size || fs) * 1.27; });
      return lines.length;
    }
    function section(title) {
      y += fs * 0.55;
      font('bold', fs + 0.6); color(accent);
      if (draw) {
        doc.text(title.toUpperCase(), mx, y + fs * 0.9);
        doc.setDrawColor(accent[0], accent[1], accent[2]); doc.setLineWidth(0.6);
        doc.line(mx, y + fs * 1.18, W - mx, y + fs * 1.18);
      }
      y += fs * 1.55;
    }
    function bullet(str, indent) {
      var bx = mx + (indent || 0), tx = bx + 9;
      font('normal'); color(ink);
      var lines = doc.splitTextToSize(str, cw - (tx - mx));
      lines.forEach(function (ln, i) {
        if (draw) { if (i === 0) doc.text('-', bx + 1.5, y + fs * 0.9); doc.text(ln, tx, y + fs * 0.9); }
        y += lh;
      });
    }

    // Header
    font('bold', 22); color(ink);
    if (draw) doc.text(NAME, mx, y + 20);
    y += 25;
    font('bold', 11.5); color(accent);
    if (draw) doc.text(role.title, mx, y + 10);
    y += 15;
    
    // Dynamic Contact Info Rendering
    var contactParts = [];
    if (CONTACT.email) contactParts.push({ text: CONTACT.email, link: 'mailto:' + CONTACT.email });
    if (CONTACT.phone) contactParts.push({ text: CONTACT.phone, link: 'tel:' + CONTACT.phone.replace(/\s/g, '') });
    if (CONTACT.linkedin) contactParts.push({ text: CONTACT.linkedin, link: 'https://' + CONTACT.linkedin });
    if (CONTACT.github) contactParts.push({ text: CONTACT.github.replace(/^https?:\/\/(www\.)?github\.com\//, ''), link: CONTACT.github });
    if (CONTACT.portfolio) contactParts.push({ text: CONTACT.portfolio.replace(/^https?:\/\//, '').replace(/\/$/, ''), link: CONTACT.portfolio });

    font('normal', fs - 0.2); color(muted);
    if (draw) {
      var cx = mx;
      contactParts.forEach(function (c, i) {
        doc.textWithLink(c.text, cx, y + fs * 0.9, { url: c.link });
        cx += doc.getTextWidth(c.text);
        if (i < contactParts.length - 1) { 
          doc.text('  |  ', cx, y + fs * 0.9); 
          cx += doc.getTextWidth('  |  '); 
        }
      });
    }
    y += lh;

    section('Summary');
    para(clean(role.summary), mx, cw, 'normal');

    section('Technical Skills');
    skillLines(d, role).forEach(function (s) {
      font('bold'); var lw = doc.getTextWidth(s.label + ': ');
      font('normal');
      var lines = doc.splitTextToSize(s.items, cw - lw);
      var first = true;
      lines.forEach(function (ln) {
        if (draw) {
          if (first) { font('bold'); color(ink); doc.text(s.label + ':', mx, y + fs * 0.9); }
          font('normal'); color(ink); doc.text(ln, mx + lw, y + fs * 0.9);
        }
        first = false; y += lh;
      });
    });

    section('Experience');
    d.experience.forEach(function (e, idx) {
      var kind = e.kind ? ' (' + e.kind + ')' : '';
      font('bold'); color(ink);
      var head = e.role;
      if (draw) {
        doc.text(head, mx, y + fs * 0.9);
        var hw = doc.getTextWidth(head);
        font('normal'); color(muted);
        doc.text('| ' + e.org + kind, mx + hw + 4, y + fs * 0.9);
        doc.text(e.date, W - mx, y + fs * 0.9, { align: 'right' });
      }
      y += lh;
      e.bullets.slice(0, idx === 0 ? lv.expBullets : lv.expBullets - 1).forEach(function (b) { bullet(b); });
      y += 2;
    });

    section('Projects');
    d._projects.slice(0, lv.projects).forEach(function (p) {
      font('bold'); color(ink);
      var title = p.title;
      if (draw) {
        doc.text(title, mx, y + fs * 0.9);
        var tw = doc.getTextWidth(title);
        font('normal'); color(muted);
        var tags = '| ' + p.tags.slice(0, 4).join(', ');
        var avail = cw - tw;
        doc.text(doc.splitTextToSize(tags, avail)[0], mx + tw + 4, y + fs * 0.9);
      }
      y += lh;
      p.bullets.slice(0, lv.bullets).forEach(function (b) { bullet(b); });
      if (draw && p.url) {
        font('normal', fs - 0.6); color(muted);
        var linkText = p.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
        doc.textWithLink(linkText, mx + 9, y + fs * 0.9, { url: p.url });
      }
      y += lh - 1;
    });

    section('Education');
    d.education.slice(0, lv.edu).forEach(function (e) {
      font('bold'); color(ink);
      var t = e.title;
      if (draw) {
        doc.text(t, mx, y + fs * 0.9);
        var tw = doc.getTextWidth(t);
        font('normal'); color(muted);
        doc.text('| ' + e.org + (e.extra && !/^Graduated/.test(e.extra) ? ', ' + e.extra : ''), mx + tw + 4, y + fs * 0.9);
        if (/^Graduated/.test(e.extra)) doc.text(e.extra, W - mx, y + fs * 0.9, { align: 'right' });
      }
      y += lh;
    });

    section('Certifications');
    d._certs.slice(0, lv.certs).forEach(function (c) { 
      bullet(c.title + (c.issuer ? ' - ' + c.issuer : '')); 
    });

    return y + bottom <= H;
  }

  function build(jsPDF, roleId) {
    var role = ROLES.filter(function (r) { return r.id === roleId; })[0] || ROLES[0];
    var d = scrape();
    d._projects = orderBy(d.projects, function (p) { return p.title; }, role.projects);
    d._certs = orderBy(d.certs, function (c) { return c.title; }, role.certs);

    for (var li = 0; li < LEVELS.length; li++) {
      for (var fs = 9.4; fs >= 8.3; fs -= 0.1) {
        var probe = new jsPDF({ unit: 'pt', format: 'a4' });
        if (layout(probe, d, role, LEVELS[li], fs, false)) {
          var doc = new jsPDF({ unit: 'pt', format: 'a4' });
          doc.setProperties({ title: NAME + ' - Resume - ' + role.title, author: NAME, subject: role.title + ' resume', keywords: role.title });
          layout(doc, d, role, LEVELS[li], fs, true);
          return { doc: doc, role: role };
        }
      }
    }
    throw new Error('Content does not fit on one page');
  }

  var loading;
  function loadPdfLib() {
    if (window.jspdf) return Promise.resolve(window.jspdf.jsPDF);
    if (!loading) {
      loading = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = JSPDF_URL; s.async = true;
        s.onload = function () { resolve(window.jspdf.jsPDF); };
        s.onerror = function () { loading = null; reject(new Error('Could not load the PDF library')); };
        document.head.appendChild(s);
      });
    }
    return loading;
  }

  function init() {
    var select = document.getElementById('resumeRole');
    var btn = document.getElementById('resumeBtn');
    var status = document.getElementById('resumeStatus');
    if (!select || !btn) return;
    
    select.innerHTML = ''; // Clear existing options
    ROLES.forEach(function (r) {
      var o = document.createElement('option'); o.value = r.id; o.textContent = r.title; select.appendChild(o);
    });
    
    btn.addEventListener('click', function () {
      var label = btn.innerHTML;
      btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Building...';
      status.textContent = '';
      loadPdfLib().then(function (jsPDF) {
        var out = build(jsPDF, select.value);
        var safeRole = out.role.title.replace(/[^A-Za-z0-9]+/g, '_').replace(/_$/, '');
        out.doc.save('Riya_Kumari_Resume_' + safeRole + '.pdf');
        status.textContent = 'Downloaded: ' + out.role.title + ' resume (1 page, ATS-friendly PDF).';
      }).catch(function (err) {
        status.textContent = 'Sorry, the resume could not be generated (' + err.message + '). Please email me for a copy.';
      }).then(function () { btn.disabled = false; btn.innerHTML = label; });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();