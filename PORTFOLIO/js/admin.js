// Global state
let allProjects = [];
let currentTags = [];
let profilePhotoDataUrl = '';

document.addEventListener('DOMContentLoaded', async ()=>{
  // Load projects on page load
  await loadProjects();
  await loadProfilePhoto();
    loadSettings();
  renderList();

  // Navigation
  document.querySelectorAll('.sidebar .nav-link').forEach(link=>{
    link.addEventListener('click', e=>{
      e.preventDefault();
      const section = link.dataset.section;
      switchSection(section);
      document.querySelectorAll('.sidebar .nav-link').forEach(l=>l.classList.remove('active'));
      link.classList.add('active');
    });
  });

  // Tag input enter key
  const tagInput = document.getElementById('tagInput');
  if(tagInput) tagInput.addEventListener('keypress', e=>{
    if(e.key==='Enter'){ e.preventDefault(); addTag(); }
  });
});

  // Load settings
  function loadSettings(){
    const ep = localStorage.getItem('contactEndpoint');
    if(ep){
      const el = document.getElementById('formspreeEndpoint');
      if(el) el.value = ep;
    }
  }

  // Save settings
  function saveSettings(){
    const el = document.getElementById('formspreeEndpoint');
    if(!el) return;
    const val = el.value.trim();
    if(val){
      localStorage.setItem('contactEndpoint', val);
      alert('Settings saved. Contact form will use the configured endpoint.');
    } else {
      localStorage.removeItem('contactEndpoint');
      alert('Settings cleared. Contact form will use mailto fallback.');
    }
  }

  function clearSettings(){
    localStorage.removeItem('contactEndpoint');
    const el = document.getElementById('formspreeEndpoint'); if(el) el.value='';
    alert('Settings cleared.');
  }

// Load profile photo from localStorage
async function loadProfilePhoto(){
  const stored = localStorage.getItem('portfolioProfilePhoto');
  if(stored){
    profilePhotoDataUrl = stored;
    document.getElementById('currentProfile').src = stored;
  }
}

// Upload profile photo
function uploadProfilePhoto(){
  const file = document.getElementById('photoInput').files[0];
  if(!file){
    alert('Please select a photo.');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e)=>{
    profilePhotoDataUrl = e.target.result;
    localStorage.setItem('portfolioProfilePhoto', profilePhotoDataUrl);
    document.getElementById('currentProfile').src = profilePhotoDataUrl;
    alert('✓ Profile photo saved! Refresh the portfolio to see changes.');
  };
  reader.readAsDataURL(file);
}

// Apply data URL directly
function applyDataUrl(){
  const dataUrl = document.getElementById('photoDataUrl').value.trim();
  if(!dataUrl){
    alert('Please paste a data URL.');
    return;
  }
  if(!dataUrl.startsWith('data:image')){
    alert('Invalid image data URL. Must start with "data:image"');
    return;
  }
  profilePhotoDataUrl = dataUrl;
  localStorage.setItem('portfolioProfilePhoto', profilePhotoDataUrl);
  document.getElementById('currentProfile').src = profilePhotoDataUrl;
  document.getElementById('photoDataUrl').value = '';
  alert('✓ Profile photo saved! Refresh the portfolio to see changes.');
}

// Load projects from JSON
async function loadProjects(){
  try{
    const res = await fetch('data/projects.json');
    if(!res.ok) throw new Error('Failed to load projects');
    allProjects = await res.json();
  }catch(err){
    console.error('Error loading projects:', err);
    allProjects = [];
  }
}

// Save projects to localStorage (simulate backend save)
function saveToStorage(){
  localStorage.setItem('portfolioProjects', JSON.stringify(allProjects));
  // In production, you'd send this to a backend API
  alert('Projects updated locally. (Note: Refresh to see changes in the main portfolio.)');
}

// Switch sections
function switchSection(section){
  document.querySelectorAll('.section').forEach(s=>s.classList.add('d-none'));
  const el = document.getElementById(section);
  if(el) el.classList.remove('d-none');
  if(section==='new') resetForm();
  if(section==='list') renderList();
}

// Render projects list
function renderList(){
  const list = document.getElementById('projectsList');
  list.innerHTML = '';
  if(allProjects.length===0){
    list.innerHTML = '<p class="text-muted">No projects yet. <a href="#" onclick="switchSection(\'new\'); return false;">Add one.</a></p>';
    return;
  }
  allProjects.forEach(p=>{
    const item = document.createElement('div');
    item.className = 'project-item';
    item.innerHTML = `
      <div class="d-flex justify-content-between align-items-start mb-2">
        <div>
          <h5>${p.title}</h5>
          <p class="text-muted small mb-2">${p.shortDesc}</p>
          <div>
            <span class="badge bg-primary">${p.category}</span>
            ${p.tags? p.tags.map(t=>`<span class="badge bg-secondary">${t}</span>`).join(''):''}
          </div>
        </div>
        <div style="display:flex; gap: 0.5rem;">
          <button class="btn btn-sm btn-outline-primary" onclick="editProject('${p.id}')">Edit</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteProject('${p.id}')">Delete</button>
        </div>
      </div>
      <small class="text-muted">ID: <code>${p.id}</code> | Date: ${p.date}</small>
    `;
    list.appendChild(item);
  });
}

// Add tag
function addTag(){
  const input = document.getElementById('tagInput');
  const val = input.value.trim();
  if(!val) return;
  if(!currentTags.includes(val)){
    currentTags.push(val);
    renderTags();
  }
  input.value = '';
}

// Remove tag
function removeTag(tag){
  currentTags = currentTags.filter(t=>t!==tag);
  renderTags();
}

// Render tags
function renderTags(){
  const container = document.getElementById('tagsList');
  container.innerHTML = currentTags.map(t=>`
    <div class="tag-badge">
      ${t}
      <button type="button" onclick="removeTag('${t}')">×</button>
    </div>
  `).join('');
}

// Save project
function saveProject(e){
  e.preventDefault();
  const id = document.getElementById('projId').value.trim();
  const title = document.getElementById('projTitle').value.trim();
  const category = document.getElementById('projCategory').value;
  const shortDesc = document.getElementById('projShortDesc').value.trim();
  const longDesc = document.getElementById('projLongDesc').value.trim();
  const image = document.getElementById('projImage').value.trim();
  const link = document.getElementById('projLink').value.trim();
  const date = document.getElementById('projDate').value;
  const galleryText = document.getElementById('projGallery').value.trim();
  const gallery = galleryText? galleryText.split('\n').filter(x=>x.trim()):[]; 

  if(!id || !title || !category || !shortDesc || !longDesc || !image || !date){
    alert('Please fill all required fields.');
    return;
  }

  // Check if ID already exists (for new projects)
  if(!document.getElementById('editingId') && allProjects.find(p=>p.id===id)){
    alert('Project ID already exists.');
    return;
  }

  const newProj = {id, title, category, shortDesc, longDesc, image, link, date, tags: currentTags};
  if(gallery.length) newProj.gallery = gallery;

  const editingId = document.getElementById('editingId').value;
  if(editingId){
    // Update existing
    const idx = allProjects.findIndex(p=>p.id===editingId);
    if(idx>=0) allProjects[idx] = newProj;
  }else{
    // Add new
    allProjects.push(newProj);
  }

  saveToStorage();
  resetForm();
  switchSection('list');
}

// Edit project
function editProject(id){
  const proj = allProjects.find(p=>p.id===id);
  if(!proj) return;
  document.getElementById('projId').value = proj.id;
  document.getElementById('projId').disabled = true;
  document.getElementById('projTitle').value = proj.title;
  document.getElementById('projCategory').value = proj.category;
  document.getElementById('projShortDesc').value = proj.shortDesc;
  document.getElementById('projLongDesc').value = proj.longDesc;
  document.getElementById('projImage').value = proj.image;
  document.getElementById('projLink').value = proj.link || '#';
  document.getElementById('projDate').value = proj.date;
  document.getElementById('projGallery').value = (proj.gallery||[]).join('\n');
  currentTags = proj.tags? [...proj.tags]:[];
  renderTags();
  document.getElementById('editingId').value = id;
  switchSection('new');
  document.querySelector('.project-form h2').textContent = 'Edit Project: ' + proj.title;
}

// Delete project
function deleteProject(id){
  if(confirm('Delete this project? This cannot be undone.')){
    allProjects = allProjects.filter(p=>p.id!==id);
    saveToStorage();
    renderList();
  }
}

// Reset form
function resetForm(){
  document.getElementById('projectForm').reset();
  document.getElementById('editingId').value = '';
  document.getElementById('projId').disabled = false;
  document.querySelector('.project-form h2').textContent = 'Add New Project';
  currentTags = [];
  renderTags();
}

// Hidden field for edit mode (injected into DOM)
if(!document.getElementById('editingId')){
  const hidden = document.createElement('input');
  hidden.type = 'hidden';
  hidden.id = 'editingId';
  document.getElementById('projectForm').appendChild(hidden);
}
