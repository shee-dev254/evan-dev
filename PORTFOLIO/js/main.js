// Initialize AOS (Animate On Scroll)
document.addEventListener('DOMContentLoaded', function () {
  if (window.AOS) AOS.init({duration:700, once:true});

  // Set current year in footer
  const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();

  // Load profile photo
  const storedPhoto = localStorage.getItem('portfolioProfilePhoto');
  if(storedPhoto){
    const profileImg = document.getElementById('profileImg');
    if(profileImg) profileImg.src = storedPhoto;
  }

  // Smooth scroll for nav links
  document.querySelectorAll('a.nav-link[href^="#"]').forEach(a=>{
    a.addEventListener('click', function(e){
      e.preventDefault(); const target=document.querySelector(this.getAttribute('href'));
      if(target) target.scrollIntoView({behavior:'smooth',block:'start'});
    });
  });
  // Portfolio filter setup (will be called after projects load)
  function setupFilters(){
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn=>btn.addEventListener('click', ()=>{
      filterBtns.forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      const projects = document.querySelectorAll('.project');
      projects.forEach(p=>{
        if(filter==='all' || p.dataset.category===filter) p.style.display='block'; else p.style.display='none';
      });
    }));
  }

  // Load projects from JSON and create cards + modals
  let projectsLoaded = false;
  let loadedItems = [];

  async function loadProjects(){
    try{
      // Try localStorage first (for admin edits), fall back to JSON
      let items = [];
      const stored = localStorage.getItem('portfolioProjects');
      if(stored){
        items = JSON.parse(stored);
      }else{
        const res = await fetch('data/projects.json');
        if(!res.ok) throw new Error('Failed to load projects.json');
        items = await res.json();
      }
      const container = document.getElementById('projects');
      const modals = document.getElementById('projectModals');
      if(!container) return;
      items.forEach((p, i)=>{
        const col = document.createElement('div');
        col.className = 'col-sm-6 col-lg-4 project';
        col.dataset.category = p.category;
        col.setAttribute('data-aos','fade-up');
        col.innerHTML = `
          <div class="card h-100 shadow-sm project-card">
            <img src="${p.image}" class="card-img-top" alt="${p.title}">
            <div class="card-body d-flex flex-column">
              <h5 class="card-title">${p.title}</h5>
              <p class="card-text">${p.shortDesc}</p>
              <div class="mt-auto d-flex justify-content-between align-items-center">
                <button class="btn btn-sm btn-outline-primary" data-bs-toggle="modal" data-bs-target="#projectModal-${p.id}">Details</button>
                <small class="text-muted">${new Date(p.date).getFullYear()}</small>
              </div>
            </div>
          </div>
        `;
        container.appendChild(col);

        // create modal
        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = `projectModal-${p.id}`;
        modal.tabIndex = -1;

        // build gallery HTML if available
        let galleryHtml = '';
        if(Array.isArray(p.gallery) && p.gallery.length){
          galleryHtml = `
            <div id="carousel-${p.id}" class="carousel slide mb-3" data-bs-ride="carousel">
              <div class="carousel-inner">
                ${p.gallery.map((img, idx)=>`<div class="carousel-item ${idx===0? 'active':''}"><img src="${img}" class="d-block w-100 rounded" alt="${p.title} image ${idx+1}"></div>`).join('')}
              </div>
              <button class="carousel-control-prev" type="button" data-bs-target="#carousel-${p.id}" data-bs-slide="prev"><span class="carousel-control-prev-icon" aria-hidden="true"></span><span class="visually-hidden">Previous</span></button>
              <button class="carousel-control-next" type="button" data-bs-target="#carousel-${p.id}" data-bs-slide="next"><span class="carousel-control-next-icon" aria-hidden="true"></span><span class="visually-hidden">Next</span></button>
            </div>
          `;
        }

        modal.innerHTML = `
          <div class="modal-dialog modal-lg modal-dialog-centered">
            <div class="modal-content">
              <div class="modal-header">
                <h5 class="modal-title">${p.title}</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
              </div>
              <div class="modal-body">
                ${galleryHtml || `<img src="${p.image}" alt="${p.title}" class="img-fluid mb-3 rounded">`}
                <p>${p.longDesc}</p>
                <div class="mb-2"><strong>Tags:</strong> ${p.tags? p.tags.map(t=>`<span class="badge bg-secondary me-1">${t}</span>`).join('') : ''}</div>
              </div>
              <div class="modal-footer">
                <a class="btn btn-primary" href="${p.link}" target="_blank" rel="noopener">Open Project</a>
                <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
              </div>
            </div>
          </div>
        `;
        modals.appendChild(modal);
        
        // For dynamically added modals, attach click listener to Details button
        const detailsBtn = col.querySelector('button[data-bs-toggle="modal"]');
        if(detailsBtn && window.bootstrap){
          detailsBtn.addEventListener('click', ()=>{
            const m = new window.bootstrap.Modal(modal);
            m.show();
          });
        }
      });

      // After DOM insertion refresh AOS and setup filters
      if(window.AOS && AOS.refresh) AOS.refresh();
      setupFilters();
      // mark loaded and cache items
      loadedItems = items;
      projectsLoaded = true;
      return items;
    }catch(err){
      console.warn('Could not load projects:', err);
      try{ if(typeof showRuntimeError==='function') showRuntimeError(err); }catch(e){ console.error(e); }
    }
  }

  // initialize loading of projects
  loadProjects();

  // Highlight a handful of project cards briefly to show examples
  function highlightProjects(count = 3, duration = 2200){
    const projects = Array.from(document.querySelectorAll('.project'));
    if(!projects.length) return;
    const targets = projects.slice(0, count);
    targets.forEach(el=> el.classList.add('project-highlight'));
    // remove highlight after duration
    setTimeout(()=>{
      targets.forEach(el=> el.classList.remove('project-highlight'));
    }, duration);
  }

  // View Work button: ensure projects loaded, scroll to portfolio, and show examples
  const viewBtn = document.getElementById('viewWorkBtn');
  if(viewBtn){
    viewBtn.addEventListener('click', async function(e){
      e.preventDefault();
      try{
        if(!projectsLoaded) await loadProjects();
        // ensure 'All' filter active if present
        const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
        if(allBtn) allBtn.click();
        const section = document.getElementById('portfolio');
        if(section) section.scrollIntoView({behavior:'smooth', block:'start'});
        // highlight first few project cards after a short delay so they are visible
        setTimeout(()=> highlightProjects(3, 2400), 600);
      }catch(err){
        console.warn('Error showing work examples:', err);
      }
    });
  }

  // Contact form simple handler
  const form = document.getElementById('contactForm');
  if(form){
    form.addEventListener('submit', async function(e){
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const message = document.getElementById('message').value.trim();
      if(!name||!email||!message){alert('Please complete all fields.');return}

      // Try to send via configured Formspree endpoint (set in admin), otherwise fallback to mailto
      const endpoint = localStorage.getItem('contactEndpoint');
      const statusEl = document.getElementById('contactStatus');
      if(endpoint){
        try{
          const payload = new FormData();
          payload.append('name', name);
          payload.append('_replyto', email);
          payload.append('_subject', document.getElementById('contactSubject').value || 'Website contact');
          payload.append('message', message);
          // POST to Formspree
          const res = await fetch(endpoint, { method: 'POST', body: payload, headers: { 'Accept': 'application/json' } });
          if(res.ok){
            if(statusEl){ statusEl.style.display = 'inline-block'; statusEl.textContent = 'Message sent ✓'; }
            form.reset();
          } else {
            const data = await res.json().catch(()=>null);
            const err = data && data.error ? data.error : 'Failed to send message';
            alert('Error: ' + err);
          }
        }catch(err){
          console.warn('Form submission error', err);
          alert('Could not send message. Please try again or use the admin to set a contact endpoint.');
        }
        return;
      }

      // Fallback: open mail client
      const subject = encodeURIComponent('Project inquiry from ' + name);
      const body = encodeURIComponent(message + '\n\n— ' + name + ' (' + email + ')');
      window.location.href = `mailto:hello@evan.example?subject=${subject}&body=${body}`;
    });
  }
});

// Show runtime error overlay helper (adds visible error message on page)
function showRuntimeError(err){
  try{
    const box = document.getElementById('runtimeError');
    const msg = document.getElementById('runtimeErrorMsg');
    if(box && msg){
      let text = '';
      if(err instanceof Error) text = err.stack || err.message || String(err);
      else text = typeof err === 'object' ? JSON.stringify(err,null,2) : String(err);
      msg.textContent = text;
      box.style.display = 'block';
    } else {
      console.error(err);
    }
  }catch(e){ console.error('Error showing runtime error', e); }
}

window.addEventListener('error', function(ev){
  showRuntimeError(ev.error || ev.message || 'Runtime error');
});

window.addEventListener('unhandledrejection', function(ev){
  showRuntimeError(ev.reason || 'Unhandled promise rejection');
});
