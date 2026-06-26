// Import utilities
import { userUtils } from '/js/user-utils.js';
import { courseLessons } from '/data/lessons.js';

// Global variables
let instructorData = null;
let currentPage = 'overview';
let editingCourseId = null;
let tempLessons = [];

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  userUtils.initUserData();
  
  const userEmail = localStorage.getItem('loggedInUser');
  if (!userEmail) {
    window.location.href = '/html/index.html';
    return;
  }
  
  const instructors = JSON.parse(localStorage.getItem('instructors')) || {};
  instructorData = instructors[userEmail];
  
  if (!instructorData || instructorData.status !== 'approved') {
    window.location.href = '/instructor/index.html';
    return;
  }
  
  updateSidebarUser();
  loadPage('overview');
  setupEventListeners();
});

function setupEventListeners() {
  // Sidebar navigation
  document.querySelectorAll('.sidebar-nav a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      if (page) {
        document.querySelectorAll('.sidebar-nav a').forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        loadPage(page);
      }
    });
  });
  
  // Mobile menu toggle
  const mobileToggle = document.getElementById('mobileMenuToggle');
  const sidebar = document.getElementById('sidebar');
  if (mobileToggle && sidebar) {
    mobileToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }
  
  // Logout
  document.getElementById('logout')?.addEventListener('click', () => {
    localStorage.removeItem('loggedInUser');
    window.location.href = '/html/index.html';
  });
}

function updateSidebarUser() {
  document.getElementById('instructorName').textContent = instructorData.name || 'Instructor';
  document.getElementById('instructorAvatar').src = instructorData.image || 'https://via.placeholder.com/80';
}

function loadPage(page) {
  currentPage = page;
  const mainContent = document.getElementById('mainContent');
  
  switch(page) {
    case 'overview':
      renderOverview();
      break;
    case 'courses':
      renderCourses();
      break;
    case 'create':
      renderCreateCourse();
      break;
    case 'students':
      renderStudents();
      break;
    case 'earnings':
      renderEarnings();
      break;
    case 'youtube':
      renderYouTube();
      break;
    case 'settings':
      renderSettings();
      break;
  }
}

function renderOverview() {
  const courses = instructorData.courses || [];
  const totalStudents = courses.reduce((sum, c) => sum + (c.students || 0), 0);
  const totalEarnings = instructorData.totalEarnings || 0;
  const avgRating = courses.length > 0 ? (courses.reduce((sum, c) => sum + (c.rating || 0), 0) / courses.length).toFixed(1) : 0;
  const pendingCourses = courses.filter(c => c.status === 'pending').length;
  
  document.getElementById('mainContent').innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon"><i class="bi bi-journal-bookmark-fill"></i></div>
        <div class="stat-info">
          <h3>${courses.length}</h3>
          <p>Total Courses</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="bi bi-people-fill"></i></div>
        <div class="stat-info">
          <h3>${totalStudents}</h3>
          <p>Total Students</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="bi bi-star-fill"></i></div>
        <div class="stat-info">
          <h3>${avgRating}</h3>
          <p>Avg Rating</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="bi bi-cash-stack"></i></div>
        <div class="stat-info">
          <h3>$${totalEarnings}</h3>
          <p>Total Earnings</p>
        </div>
      </div>
    </div>
    
    <div class="section-header">
      <h2>Recent Courses</h2>
      <button class="btn-primary" onclick="loadPage('create')">+ New Course</button>
    </div>
    <div class="courses-grid">
      ${courses.slice(0, 3).map(course => renderCourseCard(course)).join('') || '<p style="grid-column: 1/-1; text-align: center;">No courses yet. Create your first course!</p>'}
    </div>
    
    <div class="section-header" style="margin-top: 30px;">
      <h2>Pending Tasks</h2>
    </div>
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon"><i class="bi bi-clock-history"></i></div>
        <div class="stat-info">
          <h3>${pendingCourses}</h3>
          <p>Pending Review</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="bi bi-chat-dots"></i></div>
        <div class="stat-info">
          <h3>0</h3>
          <p>Unread Messages</p>
        </div>
      </div>
    </div>
  `;
}

function renderCourseCard(course) {
  return `
    <div class="course-card">
      <div class="course-image" style="background-image: url('${course.image || 'https://via.placeholder.com/320x160?text=Course'}')">
        <span class="course-status status-${course.status || 'draft'}">${course.status || 'Draft'}</span>
      </div>
      <div class="course-info">
        <h3>${course.title}</h3>
        <p>${course.description?.substring(0, 80)}${course.description?.length > 80 ? '...' : ''}</p>
        <div class="course-stats">
          <span><i class="bi bi-people"></i> ${course.students || 0} students</span>
          <span><i class="bi bi-star"></i> ${course.rating || 0} (${course.reviews || 0})</span>
        </div>
        <div class="course-actions">
          <button class="btn-outline btn-sm" onclick="editCourse('${course.id}')">Edit</button>
          <button class="btn-outline btn-sm" onclick="manageLessons('${course.id}')">Lessons</button>
          <button class="btn-danger btn-sm" onclick="deleteCourse('${course.id}')">Delete</button>
        </div>
      </div>
    </div>
  `;
}

function renderCourses() {
  const courses = instructorData.courses || [];
  document.getElementById('mainContent').innerHTML = `
    <div class="section-header">
      <h2>My Courses</h2>
      <button class="btn-primary" onclick="loadPage('create')">+ New Course</button>
    </div>
    <div class="courses-grid">
      ${courses.map(course => renderCourseCard(course)).join('') || '<p style="grid-column: 1/-1; text-align: center;">No courses yet. Create your first course!</p>'}
    </div>
  `;
}

function renderCreateCourse() {
  document.getElementById('mainContent').innerHTML = `
    <div class="section-header">
      <h2>Create New Course</h2>
    </div>
    <div style="max-width: 700px;">
      <div class="form-group">
        <label>Course Title *</label>
        <input type="text" id="newCourseTitle" placeholder="e.g., Advanced JavaScript Mastery">
      </div>
      <div class="form-group">
        <label>Category *</label>
        <select id="newCourseCategory">
          <option value="web">Web Development</option>
          <option value="python">Python Programming</option>
          <option value="data">Data Science</option>
          <option value="ai">Artificial Intelligence</option>
          <option value="mobile">Mobile Development</option>
          <option value="design">UI/UX Design</option>
          <option value="game">Game Development</option>
        </select>
      </div>
      <div class="form-group">
        <label>Course Description *</label>
        <textarea id="newCourseDesc" rows="4" placeholder="What will students learn?"></textarea>
      </div>
      <div class="form-group">
        <label>Course Image URL</label>
        <input type="url" id="newCourseImage" placeholder="https://...">
      </div>
      <div class="form-group">
        <label>Price ($)</label>
        <input type="number" id="newCoursePrice" value="0" step="10">
      </div>
      <div class="form-group">
        <label>Lessons (minimum 3 required) *</label>
        <div id="newLessonsList"></div>
        <button type="button" class="btn-outline btn-sm" onclick="addNewLesson()" style="margin-top: 10px;">
          <i class="bi bi-plus"></i> Add Lesson
        </button>
      </div>
      <div class="form-actions" style="margin-top: 20px; display: flex; gap: 12px;">
        <button class="btn-primary" onclick="createCourse()">Create Course</button>
        <button class="btn-secondary" onclick="loadPage('courses')">Cancel</button>
      </div>
    </div>
  `;
  
  window.newLessons = [];
  renderNewLessonsList();
}

function renderNewLessonsList() {
  const container = document.getElementById('newLessonsList');
  if (!container) return;
  
  if (window.newLessons.length === 0) {
    container.innerHTML = '<p style="color: #999; padding: 20px; text-align: center;">No lessons added yet. Add at least 3 lessons.</p>';
    return;
  }
  
  container.innerHTML = window.newLessons.map((lesson, index) => `
    <div class="lesson-item">
      <div class="lesson-info">
        <h4>${index + 1}. ${lesson.title}</h4>
        <p>${lesson.duration}</p>
      </div>
      <div>
        <button class="btn-outline btn-sm" onclick="editNewLesson(${index})">Edit</button>
        <button class="btn-danger btn-sm" onclick="removeNewLesson(${index})">Remove</button>
      </div>
    </div>
  `).join('');
}

function addNewLesson() {
  openNewLessonEditor(null);
}

function editNewLesson(index) {
  openNewLessonEditor(index);
}

function removeNewLesson(index) {
  window.newLessons.splice(index, 1);
  renderNewLessonsList();
}

function openNewLessonEditor(lessonIndex) {
  const modal = document.getElementById('lessonModal');
  document.getElementById('lessonModalTitle').textContent = lessonIndex !== null ? 'Edit Lesson' : 'Add Lesson';
  document.getElementById('lessonIndex').value = lessonIndex !== null ? lessonIndex : '';
  
  if (lessonIndex !== null && window.newLessons[lessonIndex]) {
    const lesson = window.newLessons[lessonIndex];
    document.getElementById('lessonTitle').value = lesson.title;
    document.getElementById('lessonDuration').value = lesson.duration;
    document.getElementById('lessonVideo').value = lesson.video;
    document.getElementById('lessonDownload').value = lesson.download || '';
  } else {
    document.getElementById('lessonTitle').value = '';
    document.getElementById('lessonDuration').value = '';
    document.getElementById('lessonVideo').value = '';
    document.getElementById('lessonDownload').value = '';
  }
  
  modal.classList.add('active');
}

function saveNewLesson() {
  const lessonIndex = document.getElementById('lessonIndex').value;
  const lessonData = {
    title: document.getElementById('lessonTitle').value,
    duration: document.getElementById('lessonDuration').value,
    video: document.getElementById('lessonVideo').value,
    download: document.getElementById('lessonDownload').value || '#'
  };
  
  if (!lessonData.title || !lessonData.duration || !lessonData.video) {
    alert('Please fill in all required fields');
    return;
  }
  
  if (lessonIndex !== '') {
    window.newLessons[parseInt(lessonIndex)] = lessonData;
  } else {
    window.newLessons.push(lessonData);
  }
  
  renderNewLessonsList();
  closeLessonModal();
}

function createCourse() {
  const title = document.getElementById('newCourseTitle').value.trim();
  const category = document.getElementById('newCourseCategory').value;
  const description = document.getElementById('newCourseDesc').value.trim();
  const image = document.getElementById('newCourseImage').value.trim();
  const price = parseInt(document.getElementById('newCoursePrice').value) || 0;
  
  if (!title || !description) {
    alert('Please fill in all required fields');
    return;
  }
  
  if (window.newLessons.length < 3) {
    alert('Please add at least 3 lessons');
    return;
  }
  
  const newCourse = {
    id: 'course_' + Date.now(),
    title: title,
    category: category,
    description: description,
    image: image || 'https://via.placeholder.com/320x160?text=Course',
    price: price,
    status: 'draft',
    students: 0,
    rating: 0,
    reviews: 0,
    createdDate: Date.now(),
    lessons: window.newLessons
  };
  
  if (!instructorData.courses) instructorData.courses = [];
  instructorData.courses.push(newCourse);
  
  // Add to courseLessons for lesson page
  courseLessons[newCourse.id] = window.newLessons.map((lesson, idx) => ({
    lessonId: idx + 1,
    title: lesson.title,
    duration: lesson.duration,
    video: lesson.video,
    download: lesson.download || '#'
  }));
  
  const instructors = JSON.parse(localStorage.getItem('instructors')) || {};
  instructors[instructorData.email] = instructorData;
  localStorage.setItem('instructors', JSON.stringify(instructors));
  
  alert('Course created successfully! It will be reviewed before publishing.');
  loadPage('courses');
}

function editCourse(courseId) {
  const course = instructorData.courses.find(c => c.id === courseId);
  if (!course) return;
  
  editingCourseId = courseId;
  tempLessons = [...(course.lessons || [])];
  
  document.getElementById('courseModalTitle').textContent = 'Edit Course';
  document.getElementById('courseId').value = course.id;
  document.getElementById('courseTitle').value = course.title;
  document.getElementById('courseCategory').value = course.category;
  document.getElementById('courseDesc').value = course.description;
  document.getElementById('courseImage').value = course.image || '';
  document.getElementById('coursePrice').value = course.price || 0;
  
  renderLessonsList();
  document.getElementById('courseModal').classList.add('active');
}

function manageLessons(courseId) {
  const course = instructorData.courses.find(c => c.id === courseId);
  if (!course) return;
  
  editingCourseId = courseId;
  tempLessons = [...(course.lessons || [])];
  
  document.getElementById('courseModalTitle').textContent = `Manage Lessons: ${course.title}`;
  document.getElementById('courseId').value = course.id;
  document.getElementById('courseTitle').value = course.title;
  document.getElementById('courseCategory').value = course.category;
  document.getElementById('courseDesc').value = course.description;
  document.getElementById('courseImage').value = course.image || '';
  document.getElementById('coursePrice').value = course.price || 0;
  
  renderLessonsList();
  document.getElementById('courseModal').classList.add('active');
}

function renderLessonsList() {
  const container = document.getElementById('lessonsList');
  if (!container) return;
  
  if (tempLessons.length === 0) {
    container.innerHTML = '<p style="color: #999; padding: 20px; text-align: center;">No lessons yet. Add your first lesson.</p>';
    return;
  }
  
  container.innerHTML = tempLessons.map((lesson, index) => `
    <div class="lesson-item">
      <div class="lesson-info">
        <h4>${index + 1}. ${lesson.title}</h4>
        <p>${lesson.duration}</p>
      </div>
      <div>
        <button class="btn-outline btn-sm" onclick="editTempLesson(${index})">Edit</button>
        <button class="btn-danger btn-sm" onclick="removeTempLesson(${index})">Remove</button>
      </div>
    </div>
  `).join('');
}

function openLessonEditor() {
  const modal = document.getElementById('lessonModal');
  document.getElementById('lessonModalTitle').textContent = 'Add Lesson';
  document.getElementById('lessonIndex').value = '';
  document.getElementById('lessonTitle').value = '';
  document.getElementById('lessonDuration').value = '';
  document.getElementById('lessonVideo').value = '';
  document.getElementById('lessonDownload').value = '';
  modal.classList.add('active');
}

function editTempLesson(index) {
  const modal = document.getElementById('lessonModal');
  document.getElementById('lessonModalTitle').textContent = 'Edit Lesson';
  document.getElementById('lessonIndex').value = index;
  
  const lesson = tempLessons[index];
  document.getElementById('lessonTitle').value = lesson.title;
  document.getElementById('lessonDuration').value = lesson.duration;
  document.getElementById('lessonVideo').value = lesson.video;
  document.getElementById('lessonDownload').value = lesson.download || '';
  
  modal.classList.add('active');
}

function removeTempLesson(index) {
  if (confirm('Remove this lesson?')) {
    tempLessons.splice(index, 1);
    renderLessonsList();
  }
}

function saveLesson() {
  const lessonIndex = document.getElementById('lessonIndex').value;
  const lessonData = {
    title: document.getElementById('lessonTitle').value,
    duration: document.getElementById('lessonDuration').value,
    video: document.getElementById('lessonVideo').value,
    download: document.getElementById('lessonDownload').value || '#'
  };
  
  if (!lessonData.title || !lessonData.duration || !lessonData.video) {
    alert('Please fill in all required fields');
    return;
  }
  
  if (lessonIndex !== '') {
    tempLessons[parseInt(lessonIndex)] = lessonData;
  } else {
    tempLessons.push(lessonData);
  }
  
  renderLessonsList();
  closeLessonModal();
}

function saveCourse() {
  const courseId = document.getElementById('courseId').value;
  const courseIndex = instructorData.courses.findIndex(c => c.id === courseId);
  
  if (courseIndex !== -1) {
    instructorData.courses[courseIndex] = {
      ...instructorData.courses[courseIndex],
      title: document.getElementById('courseTitle').value,
      category: document.getElementById('courseCategory').value,
      description: document.getElementById('courseDesc').value,
      image: document.getElementById('courseImage').value,
      price: parseInt(document.getElementById('coursePrice').value) || 0,
      lessons: tempLessons
    };
    
    // Update courseLessons
    courseLessons[courseId] = tempLessons.map((lesson, idx) => ({
      lessonId: idx + 1,
      title: lesson.title,
      duration: lesson.duration,
      video: lesson.video,
      download: lesson.download || '#'
    }));
    
    const instructors = JSON.parse(localStorage.getItem('instructors')) || {};
    instructors[instructorData.email] = instructorData;
    localStorage.setItem('instructors', JSON.stringify(instructors));
    
    alert('Course saved successfully!');
  }
  
  closeCourseModal();
  loadPage(currentPage);
}

function deleteCourse(courseId) {
  if (confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
    instructorData.courses = instructorData.courses.filter(c => c.id !== courseId);
    delete courseLessons[courseId];
    
    const instructors = JSON.parse(localStorage.getItem('instructors')) || {};
    instructors[instructorData.email] = instructorData;
    localStorage.setItem('instructors', JSON.stringify(instructors));
    
    alert('Course deleted successfully!');
    loadPage(currentPage);
  }
}

function closeCourseModal() {
  document.getElementById('courseModal').classList.remove('active');
  editingCourseId = null;
  tempLessons = [];
}

function closeLessonModal() {
  document.getElementById('lessonModal').classList.remove('active');
}

function renderStudents() {
  const courses = instructorData.courses || [];
  const allStudents = [];
  
  courses.forEach(course => {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('enrolled_')) {
        const email = key.replace('enrolled_', '');
        const enrolledCourses = JSON.parse(localStorage.getItem(key)) || [];
        const enrolled = enrolledCourses.find(c => c.courseId === course.id);
        if (enrolled) {
          const userData = JSON.parse(localStorage.getItem('user-' + email) || '{}');
          allStudents.push({
            name: userData.name || email.split('@')[0],
            email: email,
            course: course.title,
            progress: enrolled.progress || 0,
            lastAccessed: enrolled.lastAccessed
          });
        }
      }
    }
  });
  
  document.getElementById('mainContent').innerHTML = `
    <div class="section-header">
      <h2>My Students (${allStudents.length})</h2>
    </div>
    <div style="overflow-x: auto;">
      <table class="data-table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Email</th>
            <th>Course</th>
            <th>Progress</th>
            <th>Last Active</th>
          </tr>
        </thead>
        <tbody>
          ${allStudents.map(s => `
            <tr>
              <td><strong>${s.name}</strong></td>
              <td>${s.email}</td>
              <td>${s.course}</td>
              <td>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${s.progress}%"></div>
                </div>
                <span style="font-size: 12px;">${s.progress}%</span>
              </td>
              <td>${s.lastAccessed ? new Date(s.lastAccessed).toLocaleDateString() : 'N/A'}</td>
            </tr>
          `).join('') || '<tr><td colspan="5" style="text-align: center; padding: 40px;">No students enrolled yet</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

function renderEarnings() {
  const courses = instructorData.courses || [];
  const totalEarnings = instructorData.totalEarnings || 0;
  const availablePayout = Math.round(totalEarnings * 0.7);
  
  document.getElementById('mainContent').innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon"><i class="bi bi-cash-stack"></i></div>
        <div class="stat-info">
          <h3>$${totalEarnings}</h3>
          <p>Total Earnings</p>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="bi bi-wallet2"></i></div>
        <div class="stat-info">
          <h3>$${availablePayout}</h3>
          <p>Available for Payout</p>
        </div>
      </div>
    </div>
    
    <div class="section-header">
      <h2>Course Earnings Breakdown</h2>
    </div>
    <div style="overflow-x: auto;">
      <table class="data-table">
        <thead>
          <tr>
            <th>Course</th>
            <th>Students</th>
            <th>Price</th>
            <th>Revenue</th>
            <th>Your Share (70%)</th>
          </tr>
        </thead>
        <tbody>
          ${courses.map(c => {
            const revenue = (c.students || 0) * (c.price || 0);
            const instructorShare = Math.round(revenue * 0.7);
            return `
              <tr>
                <td><strong>${c.title}</strong></td>
                <td>${c.students || 0}</td>
                <td>$${c.price || 0}</td>
                <td>$${revenue}</td>
                <td>$${instructorShare}</td>
              </tr>
            `;
          }).join('') || '<tr><td colspan="5" style="text-align: center; padding: 40px;">No courses yet</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

function renderYouTube() {
  const youtubeData = instructorData.youtube || null;
  
  document.getElementById('mainContent').innerHTML = `
    <div class="section-header">
      <h2>YouTube Integration</h2>
    </div>
    
    <div class="youtube-card">
      <div class="youtube-header">
        <i class="bi bi-youtube"></i>
        <h3>Connect Your YouTube Channel</h3>
      </div>
      <div id="youtubeConnectArea">
        ${youtubeData ? `
          <div class="youtube-connected">
            <img src="${youtubeData.avatar || 'https://via.placeholder.com/60'}" alt="Channel">
            <div>
              <strong>${youtubeData.channelName}</strong>
              <p>${youtubeData.subscribers || 0} subscribers • Connected ${new Date(youtubeData.connectedDate).toLocaleDateString()}</p>
            </div>
            <button class="btn-danger" onclick="disconnectYouTube()">Disconnect</button>
          </div>
        ` : `
          <div>
            <p>Connect your YouTube channel to:</p>
            <ul style="margin: 15px 0; padding-left: 20px;">
              <li>✅ Import your YouTube videos as lessons</li>
              <li>✅ Get verified instructor badge</li>
              <li>✅ Cross-promote your courses</li>
              <li>✅ Increase your visibility</li>
            </ul>
            <button class="btn-primary" onclick="connectYouTube()">
              <i class="bi bi-youtube"></i> Connect YouTube Channel
            </button>
          </div>
        `}
      </div>
    </div>
  `;
}

function connectYouTube() {
  const channelName = prompt('Enter your YouTube channel name:', instructorData.name + ' Channel');
  if (channelName) {
    instructorData.youtube = {
      channelName: channelName,
      channelId: 'UC' + Math.random().toString(36).substring(7),
      subscribers: Math.floor(Math.random() * 10000) + 100,
      avatar: 'https://via.placeholder.com/60?text=YT',
      connectedDate: Date.now()
    };
    
    const instructors = JSON.parse(localStorage.getItem('instructors')) || {};
    instructors[instructorData.email] = instructorData;
    localStorage.setItem('instructors', JSON.stringify(instructors));
    
    renderYouTube();
    alert('YouTube channel connected successfully!');
  }
}

function disconnectYouTube() {
  if (confirm('Are you sure you want to disconnect your YouTube channel?')) {
    delete instructorData.youtube;
    const instructors = JSON.parse(localStorage.getItem('instructors')) || {};
    instructors[instructorData.email] = instructorData;
    localStorage.setItem('instructors', JSON.stringify(instructors));
    renderYouTube();
    alert('YouTube channel disconnected.');
  }
}

function renderSettings() {
  document.getElementById('mainContent').innerHTML = `
    <div class="section-header">
      <h2>Instructor Settings</h2>
    </div>
    <div style="max-width: 600px;">
      <div class="form-group">
        <label>Display Name</label>
        <input type="text" id="instName" value="${instructorData.name || ''}">
      </div>
      <div class="form-group">
        <label>Bio</label>
        <textarea id="instBio" rows="4">${instructorData.bio || ''}</textarea>
      </div>
      <div class="form-group">
        <label>Expertise Area</label>
        <select id="instExpertise">
          <option value="web" ${instructorData.expertise === 'web' ? 'selected' : ''}>Web Development</option>
          <option value="data" ${instructorData.expertise === 'data' ? 'selected' : ''}>Data Science</option>
          <option value="ai" ${instructorData.expertise === 'ai' ? 'selected' : ''}>AI/ML</option>
          <option value="mobile" ${instructorData.expertise === 'mobile' ? 'selected' : ''}>Mobile Development</option>
        </select>
      </div>
      <div class="form-group">
        <label>Payment Email</label>
        <input type="email" id="instPaymentEmail" value="${instructorData.paymentEmail || instructorData.email || ''}">
      </div>
      <div class="form-group">
        <label>Profile Image URL</label>
        <input type="url" id="instImage" value="${instructorData.image || ''}">
      </div>
      <div class="form-actions" style="margin-top: 20px;">
        <button class="btn-primary" onclick="saveSettings()">Save Changes</button>
      </div>
    </div>
  `;
}

function saveSettings() {
  instructorData.name = document.getElementById('instName').value;
  instructorData.bio = document.getElementById('instBio').value;
  instructorData.expertise = document.getElementById('instExpertise').value;
  instructorData.paymentEmail = document.getElementById('instPaymentEmail').value;
  instructorData.image = document.getElementById('instImage').value;
  
  const instructors = JSON.parse(localStorage.getItem('instructors')) || {};
  instructors[instructorData.email] = instructorData;
  localStorage.setItem('instructors', JSON.stringify(instructors));
  
  updateSidebarUser();
  alert('Settings saved successfully!');
}

// Make functions global for HTML onclick
window.loadPage = loadPage;
window.editCourse = editCourse;
window.manageLessons = manageLessons;
window.deleteCourse = deleteCourse;
window.editNewLesson = editNewLesson;
window.removeNewLesson = removeNewLesson;
window.openLessonEditor = openLessonEditor;
window.editTempLesson = editTempLesson;
window.removeTempLesson = removeTempLesson;
window.saveLesson = saveLesson;
window.saveCourse = saveCourse;
window.closeCourseModal = closeCourseModal;
window.closeLessonModal = closeLessonModal;
window.connectYouTube = connectYouTube;
window.disconnectYouTube = disconnectYouTube;
window.saveSettings = saveSettings;
window.createCourse = createCourse;
window.addNewLesson = addNewLesson;