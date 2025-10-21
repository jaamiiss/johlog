const express = require('express');
const path = require('path');
const { Pool } = require('pg');
const fs = require('fs');
require('dotenv').config();

// Demo mode configuration
const DEMO_MODE = process.env.DEMO_MODE === 'true';
const DEMO_USE_JSON = process.env.DEMO_USE_JSON === 'true';
const DEMO_DATABASE_URL = process.env.DEMO_DATABASE_URL || process.env.DATABASE_URL;

// Use demo database if in demo mode
const DATABASE_URL = DEMO_MODE ? DEMO_DATABASE_URL : process.env.DATABASE_URL;

// Table name based on mode and environment variables
const TABLE_NAME = process.env.TABLE_NAME || 'Jobs';
const DEMO_TABLE_NAME = process.env.DEMO_TABLE_NAME || 'jobs_demo';
const ACTIVE_TABLE_NAME = DEMO_MODE ? DEMO_TABLE_NAME : TABLE_NAME;

// Application configuration
const APP_NAME = process.env.APP_NAME || 'Job Hunt Log';
const APP_VERSION = process.env.APP_VERSION || '1.0.0';
const APP_DESCRIPTION = process.env.APP_DESCRIPTION || 'A modern job application tracking system';
const LOG_LEVEL = process.env.LOG_LEVEL || 'info';

// Demo data management
let demoJobs = [];
let nextDemoId = 10; // Next ID for new demo jobs
let usingFallbackData = false; // Track if we're using fallback data

// Load demo data from JSON file
function loadDemoData() {
  try {
    console.log('📁 Loading demo data...');
    
    // Try multiple possible paths and filenames
    const possiblePaths = [
      './demo-data.json',
      path.join(__dirname, 'demo-data.json'),
      path.resolve('./demo-data.json'),
    ];
    
    let data = null;
    let usedPath = null;
    
    for (const filePath of possiblePaths) {
      try {
        data = fs.readFileSync(filePath, 'utf8');
        usedPath = filePath;
        break;
      } catch (pathError) {
        // Silent fail for individual paths
      }
    }
    
    if (!data) {
      throw new Error('Could not find demo-data.json in any expected location');
    }
    
    demoJobs = JSON.parse(data);
    usingFallbackData = false;
    console.log(`✅ Loaded ${demoJobs.length} demo jobs from JSON file`);
  } catch (error) {
    console.log('⚠️ JSON file not found, using fallback data');
    demoJobs = getFallbackDemoData();
    usingFallbackData = true;
  }
}

// Fallback demo data if JSON file is not available
function getFallbackDemoData() {
  console.log('🔄 Using fallback demo data (3 jobs)');
  return [
    {
      id: 1,
      company: 'Google',
      position: 'Software Engineer',
      status: 'Applied',
      applied_date: '2024-10-15',
      job_url: 'https://careers.google.com/jobs/results/123456',
      platform: 'LinkedIn',
      tags: 'Remote work, Competitive salary, Great team culture',
      favorite: true,
      created_at: '2024-10-15T10:00:00Z'
    },
    {
      id: 2,
      company: 'Microsoft',
      position: 'Product Manager',
      status: 'Interview',
      applied_date: '2024-10-10',
      job_url: 'https://careers.microsoft.com/us/en/job/123456',
      platform: 'Company Website',
      tags: 'Product strategy, User experience, Cross-functional team',
      favorite: true,
      created_at: '2024-10-10T09:30:00Z'
    },
    {
      id: 3,
      company: 'OpenAI',
      position: 'AI Research Engineer',
      status: 'Interview',
      applied_date: '2024-10-20',
      job_url: 'https://openai.com/careers/123456',
      platform: 'Company Website',
      tags: 'Machine learning, Deep learning, AI research, Python',
      favorite: true,
      created_at: '2024-10-20T15:30:00Z'
    }
  ];
}

// Environment validation
const requiredEnvVars = ['DATABASE_URL'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

console.log('🔧 Configuration:');
console.log(`   App: ${APP_NAME} v${APP_VERSION}`);
console.log(`   Mode: ${DEMO_MODE ? 'DEMO' : 'LIVE'}`);
console.log(`   JSON Mode: ${DEMO_USE_JSON ? 'Enabled' : 'Disabled'}`);
console.log(`   Live Table: ${TABLE_NAME}`);
console.log(`   Demo Table: ${DEMO_TABLE_NAME}`);
console.log(`   Active Table: ${ACTIVE_TABLE_NAME}`);
console.log(`   Port: ${process.env.PORT || 3003}`);
console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`   Log Level: ${LOG_LEVEL}`);
console.log('');

// Skip database validation if using JSON demo mode
if (DEMO_MODE && DEMO_USE_JSON) {
  console.log('🌐 Demo mode: Using JSON data (no database required)');
  loadDemoData();
} else if (missingVars.length > 0) {
  console.error('❌ Missing required environment variables:', missingVars.join(', '));
  console.error('Please check your .env file and ensure all required variables are set.');
  process.exit(1);
}

// Determine actual data source AFTER loading data
let actualDataSource = '';
let actualTable = '';
if (DEMO_MODE && DEMO_USE_JSON) {
  if (usingFallbackData) {
    actualDataSource = 'JSON demo mode - Fallback data (3 jobs)';
    actualTable = 'N/A (In-memory)';
  } else {
    actualDataSource = 'JSON demo mode - File data (9 jobs)';
    actualTable = 'N/A (JSON file)';
  }
} else if (DEMO_MODE) {
  actualDataSource = 'PostgreSQL database (jobs_demo table)';
  actualTable = 'jobs_demo';
} else {
  actualDataSource = 'PostgreSQL database (Jobs table)';
  actualTable = 'Jobs';
}

console.log('✅ Environment validation passed');
console.log(`📊 Data Source: ${actualDataSource}`);
console.log('');

const app = express();
const PORT = process.env.PORT || 3003;

// Database connection pool configuration (skip if using JSON demo)
let pool = null;
if (!(DEMO_MODE && DEMO_USE_JSON)) {
  console.log('🔌 Connecting to database...');
  pool = new Pool({
    connectionString: DATABASE_URL,
    min: parseInt(process.env.DB_POOL_MIN) || 2,
    max: parseInt(process.env.DB_POOL_MAX) || 10,
    idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT) || 30000,
    ssl: {
      rejectUnauthorized: false
    }
  });

  // Database connection events
  pool.on('connect', () => {
    console.log('✅ Database connected');
  });

  pool.on('error', (err) => {
    console.error('❌ Database error:', err);
  });
} else {
  console.log('📄 Skipping database connection (JSON mode)');
}

// Demo data seeding function
async function seedDemoData() {
  if (!DEMO_MODE || DEMO_USE_JSON) return; // Skip if using JSON mode
  
  try {
    // Check if demo data already exists
    const result = await pool.query(`SELECT COUNT(*) FROM "${ACTIVE_TABLE_NAME}"`);
    const count = parseInt(result.rows[0].count);
    
    if (count > 0) {
      console.log('📊 Demo data already exists, skipping seed');
      return;
    }
    
    console.log('🌱 Seeding demo data...');
    
    const demoJobs = [
      {
        company: 'Google',
        position: 'Software Engineer',
        status: 'Applied',
        applied_date: new Date('2024-10-15'),
        job_url: 'https://careers.google.com/jobs/results/123456',
        platform: 'LinkedIn',
        tags: 'Remote work, Competitive salary, Great team culture',
        favorite: true
      },
      {
        company: 'Microsoft',
        position: 'Product Manager',
        status: 'Interview',
        applied_date: new Date('2024-10-10'),
        job_url: 'https://careers.microsoft.com/us/en/job/123456',
        platform: 'Company Website',
        tags: 'Product strategy, User experience, Cross-functional team',
        favorite: true
      },
      {
        company: 'Apple',
        position: 'iOS Developer',
        status: 'Applied',
        applied_date: new Date('2024-10-12'),
        job_url: 'https://jobs.apple.com/en-us/details/123456',
        platform: 'Indeed',
        tags: 'Swift, UIKit, SwiftUI, Mobile development',
        favorite: false
      },
      {
        company: 'Netflix',
        position: 'Frontend Engineer',
        status: 'Rejected',
        applied_date: new Date('2024-09-28'),
        job_url: 'https://jobs.netflix.com/jobs/123456',
        platform: 'AngelList',
        tags: 'React, TypeScript, Streaming platform',
        favorite: false
      },
      {
        company: 'Spotify',
        position: 'Backend Engineer',
        status: 'Offer',
        applied_date: new Date('2024-09-20'),
        job_url: 'https://jobs.spotify.com/jobs/123456',
        platform: 'LinkedIn',
        tags: 'Node.js, Microservices, Music streaming',
        favorite: true
      },
      {
        company: 'Airbnb',
        position: 'Full Stack Developer',
        status: 'Interview',
        applied_date: new Date('2024-10-05'),
        job_url: 'https://careers.airbnb.com/positions/123456',
        platform: 'Company Website',
        tags: 'React, Node.js, Travel industry',
        favorite: false
      },
      {
        company: 'Uber',
        position: 'Data Scientist',
        status: 'Applied',
        applied_date: new Date('2024-10-18'),
        job_url: 'https://www.uber.com/careers/123456',
        platform: 'Glassdoor',
        tags: 'Machine learning, Python, Transportation',
        favorite: false
      },
      {
        company: 'Tesla',
        position: 'DevOps Engineer',
        status: 'Accepted',
        applied_date: new Date('2024-09-15'),
        job_url: 'https://www.tesla.com/careers/123456',
        platform: 'LinkedIn',
        tags: 'AWS, Kubernetes, Electric vehicles',
        favorite: true
      },
      {
        company: 'OpenAI',
        position: 'AI Research Engineer',
        status: 'Interview',
        applied_date: new Date('2024-10-20'),
        job_url: 'https://openai.com/careers/123456',
        platform: 'Company Website',
        tags: 'Machine learning, Deep learning, AI research, Python',
        favorite: true
      }
    ];
    for (const job of demoJobs) {
      await pool.query(
        `INSERT INTO "${ACTIVE_TABLE_NAME}" (company, position, status, applied_date, job_url, platform, tags, favorite, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
        [job.company, job.position, job.status, job.applied_date, job.job_url, job.platform, job.tags, job.favorite]
      );
    }
    
    console.log(`✅ Seeded ${demoJobs.length} demo jobs`);
  } catch (error) {
    console.error('❌ Error seeding demo data:', error);
  }
}

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '10mb' }));
// Serve static files with proper MIME types
app.use(express.static('public', {
  setHeaders: (res, path) => {
    if (path.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css');
    } else if (path.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript');
    } else if (path.endsWith('.svg')) {
      res.setHeader('Content-Type', 'image/svg+xml');
    } else if (path.endsWith('.json')) {
      res.setHeader('Content-Type', 'application/json');
    }
  }
}));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Input validation middleware
const validateJobInput = (req, res, next) => {
  const { company, position, status, jobUrl, platform, notes } = req.body;
  
  // Required fields validation
  if (!company || !position) {
    return res.status(400).json({ error: 'Company and position are required' });
  }
  
  // Length validation
  if (company.length > 100) {
    return res.status(400).json({ error: 'Company name too long (max 100 characters)' });
  }
  
  if (position.length > 100) {
    return res.status(400).json({ error: 'Position too long (max 100 characters)' });
  }
  
  if (notes && notes.length > 500) {
    return res.status(400).json({ error: 'Notes too long (max 500 characters)' });
  }
  
  if (platform && platform.length > 50) {
    return res.status(400).json({ error: 'Platform too long (max 50 characters)' });
  }
  
  // URL validation
  if (jobUrl && jobUrl.length > 0) {
    try {
      new URL(jobUrl);
    } catch (error) {
      return res.status(400).json({ error: 'Invalid job URL format' });
    }
  }
  
  // Status validation
  const validStatuses = ['none', 'Applied', 'Interview', 'Rejected', 'Offer', 'Accepted'];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value' });
  }
  
  next();
};

// Error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error('❌ Server Error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString()
  });
  
  // Don't leak error details in production
  const isDevelopment = process.env.NODE_ENV !== 'production';
  
  res.status(500).json({
    error: 'Internal server error',
    ...(isDevelopment && { details: err.message })
  });
};

// 404 handler
const notFoundHandler = (req, res) => {
  res.status(404).json({ error: 'Route not found' });
};

// Helper function to transform job data
const transformJob = (job) => ({
  id: job.id,
  company: job.company || 'Unknown Company',
  position: job.position || 'Unknown Position',
  status: job.status || 'Applied',
  dateApplied: job.applied_date ? new Date(job.applied_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  notes: job.tags || '',
  jobUrl: job.job_url || '',
  platform: job.platform || '',
  favorite: job.favorite || false,
  createdAt: job.created_at,
  updatedAt: job.created_at
});

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Get demo mode status
app.get('/api/demo-status', (req, res) => {
  res.json({ 
    demoMode: DEMO_MODE,
    message: DEMO_MODE ? 'This is a demo version with sample data' : 'Personal job hunt log'
  });
});

// Get all jobs
app.get('/api/jobs', async (req, res) => {
  try {
    if (DEMO_MODE && DEMO_USE_JSON) {
      // Return JSON demo data
      console.log('📄 API: Fetching jobs from JSON demo data');
      const transformedJobs = demoJobs.map(transformJob);
      res.json(transformedJobs);
    } else {
      // Use database
      console.log(`🗄️ API: Fetching jobs from database (${ACTIVE_TABLE_NAME})`);
      const result = await pool.query(
        `SELECT * FROM "${ACTIVE_TABLE_NAME}" ORDER BY favorite DESC, created_at DESC`
      );
      
      const transformedJobs = result.rows.map(transformJob);
      res.json(transformedJobs);
    }
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// Add new job
app.post('/api/jobs', validateJobInput, async (req, res) => {
  const { company, position, status, dateApplied, notes, jobUrl, platform, favorite } = req.body;

  try {
    if (DEMO_MODE && DEMO_USE_JSON) {
      // Add to JSON demo data (simulate database behavior)
      const newJob = {
        id: nextDemoId++,
        company,
        position,
        status: status || 'Applied',
        applied_date: dateApplied || new Date().toISOString().split('T')[0],
        job_url: jobUrl || '',
        platform: platform || '',
        tags: notes || '',
        favorite: favorite === 'true' || favorite === true,
        created_at: new Date().toISOString()
      };
      
      demoJobs.unshift(newJob); // Add to beginning
      const transformedJob = transformJob(newJob);
      res.status(201).json(transformedJob);
    } else {
      // Use database
      const result = await pool.query(
        `INSERT INTO "${ACTIVE_TABLE_NAME}" (company, position, status, applied_date, tags, job_url, platform, favorite) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
         RETURNING *`,
        [
          company, 
          position, 
          status || 'Applied', 
          dateApplied ? new Date(dateApplied) : new Date(), 
          notes || '', 
          jobUrl || '', 
          platform || '',
          favorite === 'true' || favorite === true
        ]
      );
      
      const transformedJob = transformJob(result.rows[0]);
      res.status(201).json(transformedJob);
    }
  } catch (error) {
    console.error('Error creating job:', error);
    res.status(500).json({ error: 'Failed to create job' });
  }
});

// Toggle favorite status
app.put('/api/jobs/:id/favorite', async (req, res) => {
  const id = parseInt(req.params.id);
  const { favorite } = req.body;
  
  try {
    const result = await pool.query(
      `UPDATE "${ACTIVE_TABLE_NAME}" 
       SET favorite = $1
       WHERE id = $2 
       RETURNING *`,
      [favorite === 'true' || favorite === true, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    const transformedJob = transformJob(result.rows[0]);
    res.json(transformedJob);
  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ error: 'Failed to update favorite status' });
  }
});

// Update job
app.put('/api/jobs/:id', validateJobInput, async (req, res) => {
  const id = parseInt(req.params.id);
  const { company, position, status, dateApplied, notes, jobUrl, platform, favorite } = req.body;
  
  try {
    const result = await pool.query(
      `UPDATE "${ACTIVE_TABLE_NAME}" 
       SET company = COALESCE($1, company),
           position = COALESCE($2, position),
           status = COALESCE($3, status),
           applied_date = COALESCE($4, applied_date),
           tags = COALESCE($5, tags),
           job_url = COALESCE($6, job_url),
           platform = COALESCE($7, platform),
           favorite = COALESCE($8, favorite)
       WHERE id = $9 
       RETURNING *`,
      [
        company, 
        position, 
        status, 
        dateApplied ? new Date(dateApplied) : null, 
        notes, 
        jobUrl, 
        platform, 
        favorite === 'true' || favorite === true,
        id
      ]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    const transformedJob = transformJob(result.rows[0]);
    res.json(transformedJob);
  } catch (error) {
    console.error('Error updating job:', error);
    res.status(500).json({ error: 'Failed to update job' });
  }
});

// Delete job
app.delete('/api/jobs/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  
  try {
    const result = await pool.query(
      `DELETE FROM "${ACTIVE_TABLE_NAME}" WHERE id = $1 RETURNING id`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (error) {
    console.error('Error deleting job:', error);
    res.status(500).json({ error: 'Failed to delete job' });
  }
});

// Get job form (for HTMX)
app.get('/job-form', (req, res) => {
  // Randomize pre-filled data
  const companies = ['Google', 'Microsoft', 'Apple', 'Netflix', 'Spotify', 'Airbnb', 'Uber', 'Tesla', 'Meta', 'Amazon'];
  const positions = ['Software Engineer', 'Product Manager', 'Data Scientist', 'UX Designer', 'DevOps Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Mobile Developer', 'QA Engineer'];
  const platforms = ['LinkedIn', 'Indeed', 'Company Website', 'Glassdoor', 'AngelList', 'Remote.co', 'We Work Remotely'];
  const sampleNotes = [
    'Remote work, Competitive salary, Great team culture',
    'Fast-paced environment, Learning opportunities, Stock options',
    'Work-life balance, Flexible hours, Professional development',
    'Innovative projects, Collaborative team, Modern tech stack',
    'Startup culture, Equity participation, Growth opportunities'
  ];
  
  const randomCompany = companies[Math.floor(Math.random() * companies.length)];
  const randomPosition = positions[Math.floor(Math.random() * positions.length)];
  const randomPlatform = platforms[Math.floor(Math.random() * platforms.length)];
  const randomNotes = sampleNotes[Math.floor(Math.random() * sampleNotes.length)];
  
  res.send(`
    <form hx-post="/api/jobs" hx-target="#jobs-list" hx-swap="afterbegin" class="job-form">
      <div class="form-group">
        <label for="company"><strong>Company</strong></label>
        <input type="text" id="company" name="company" value="${randomCompany}" placeholder="e.g., Google, Microsoft, Apple" required>
      </div>
      <div class="form-group">
        <label for="position"><strong>Position</strong></label>
        <input type="text" id="position" name="position" value="${randomPosition}" placeholder="e.g., Software Engineer, Product Manager" required>
      </div>
      <div class="form-group">
        <label for="status"><strong>Status</strong></label>
        <select id="status" name="status">
          <option value="none">None</option>
          <option value="Applied" selected>Applied</option>
          <option value="Interview">Interview</option>
          <option value="Rejected">Rejected</option>
          <option value="Offer">Offer</option>
          <option value="Accepted">Accepted</option>
        </select>
      </div>
      <div class="form-group">
        <label for="dateApplied"><strong>Date Applied</strong></label>
        <input type="date" id="dateApplied" name="dateApplied" value="${new Date().toISOString().split('T')[0]}">
      </div>
      <div class="form-group">
        <label for="jobUrl"><strong>Job URL</strong></label>
        <input type="url" id="jobUrl" name="jobUrl" value="https://careers.${randomCompany.toLowerCase()}.com/jobs/results/" placeholder="https://company.com/careers/job-123">
      </div>
      <div class="form-group">
        <label for="platform"><strong>Platform</strong></label>
        <select id="platform" name="platform">
          <option value="">Select Platform</option>
          <option value="${randomPlatform}" selected>${randomPlatform}</option>
          <option value="Indeed">Indeed</option>
          <option value="Company Website">Company Website</option>
          <option value="AngelList">AngelList</option>
          <option value="Glassdoor">Glassdoor</option>
          <option value="ZipRecruiter">ZipRecruiter</option>
          <option value="Dice">Dice</option>
          <option value="Monster">Monster</option>
          <option value="Other">Other</option>
        </select>
      </div>
      <div class="form-group">
        <label for="notes"><strong>Notes</strong></label>
        <textarea id="notes" name="notes" rows="3" placeholder="Remote work, $120k salary, Great team culture, React/Node.js stack">${randomNotes}</textarea>
      </div>
      <div class="form-group">
        <label>
          <input type="checkbox" id="favorite" name="favorite" value="true"> Mark as Favorite
        </label>
      </div>
      <div class="form-group">
        <button type="submit" class="btn btn-primary">
          <span class="btn-text">Add Job</span>
        </button>
        <button type="button" onclick="clearJobForm()" class="btn btn-outline">
          <span class="btn-text">Clear Fields</span>
        </button>
        <button type="button" onclick="document.getElementById('form-container').innerHTML = '';" class="btn btn-secondary">
          <span class="btn-text">Cancel</span>
        </button>
      </div>
    </form>
  `);
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

// For Vercel deployment, export the app
module.exports = app;

// For local development, start the server
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, async () => {
    console.log('');
    console.log('=================================');
    console.log(`   ${APP_NAME} Server running`);
    console.log(`   🚀 http://localhost:${PORT}`);
    console.log('=================================');
    console.log('');
    
    // Seed demo data if in demo mode
    if (DEMO_MODE) {
      await seedDemoData();
    }
  });
}