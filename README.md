# Job Hunt Log (JohLog)

A responsive job application tracking system built with Node.js, HTMX, and Supabase. Track your job applications with style and efficiency.

## ✨ Features

- 📝 **Smart Job Forms**: Pre-filled forms with realistic examples for faster data entry
- 📊 **Real-time Statistics**: View total applications, interviews, and offers with live updates
- 🔍 **Advanced Search**: Search across all job fields with real-time filtering
- 📄 **Intelligent Pagination**: Navigate through jobs with clean Previous/Next pagination (15 items per page)
- 🔄 **Live Updates**: Change job status, favorites, and manage applications instantly
- ⭐ **Favorites System**: Mark important applications as favorites with priority sorting
- 🗑️ **Easy Management**: Delete applications with confirmation and loading states
- 📱 **Responsive Design**: Works perfectly on desktop, tablet, and mobile devices
- ⚡ **Fast & Lightweight**: HTMX for dynamic updates, no complex JavaScript frameworks
- 🎨 **Modern UI**: Clean, professional design with smooth animations and transitions
- 🌙 **Dark Mode**: Toggle between light and dark themes with smooth transitions
- ⌨️ **Keyboard Shortcuts**: Quick actions with Ctrl+N (new job) and Ctrl+D (dark mode)
- 🔔 **Toast Notifications**: Success and error messages with beautiful animations
- 📈 **Smart Sorting**: Sort by any column with visual indicators and persistent state
- 🎯 **Platform Dropdown**: Quick selection from common job platforms (LinkedIn, Indeed, etc.)
- 🎭 **Demo Modes**: Multiple deployment options for personal use, demos, and open source sharing

## 🚀 Quick Start

### Option 1: Live Mode (Full Setup)

#### 1. Set up Supabase Database
- Create a new project in [Supabase](https://supabase.com)
- Go to Settings > Database to get your connection string
- Copy `env.example` to `.env` and fill in your database credentials

#### 2. Create Jobs Table
Open Supabase SQL Editor and run this SQL:

```sql
CREATE TABLE IF NOT EXISTS "Jobs" (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  company TEXT NOT NULL,
  position TEXT NOT NULL,
  status TEXT DEFAULT 'Applied',
  applied_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  job_url TEXT,
  platform TEXT,
  tags TEXT,
  favorite BOOLEAN DEFAULT FALSE
);
```

#### 3. Install Dependencies & Start
```bash
npm install
npm start
```

#### 4. Open Your Browser
Navigate to `http://localhost:3003`

### Option 2: JSON Demo Mode (Zero-Setup)

```bash
npm install
DEMO_MODE=true DEMO_USE_JSON=true npm start
```

Navigate to `http://localhost:3003` - **Ready to use with sample data!**

### Option 3: Database Demo Mode

1. Set up Supabase Database (same as Live Mode)
2. Create Demo Table:
```sql
CREATE TABLE IF NOT EXISTS "jobs_demo" (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  company TEXT NOT NULL,
  position TEXT NOT NULL,
  status TEXT DEFAULT 'Applied',
  applied_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  job_url TEXT,
  platform TEXT,
  tags TEXT,
  favorite BOOLEAN DEFAULT FALSE
);
```
3. Start Demo Server:
```bash
DEMO_MODE=true npm start
```

## 📖 Usage

### Adding a New Job
1. Click the "➕ Add New Job" button
2. The form comes pre-filled with helpful examples
3. Modify the pre-filled values as needed
4. Click "Add Job" to save

### Managing Applications
- **Search**: Use the search bar to filter jobs by any field with real-time results
- **Sort**: Click column headers to sort by company, position, status, platform, notes, date, or favorites
- **Edit**: Click the edit button to modify job details inline with pre-filled values
- **Toggle Favorite**: Click the star icon to mark/unmark favorites (golden when favorited)
- **View Job**: Click the external link icon to open the job posting in a new tab
- **Delete**: Click the delete button to remove an application with confirmation
- **Pagination**: Use Previous/Next buttons to navigate through pages (15 jobs per page)

### Statistics Dashboard
- **Applied Jobs**: Count of jobs with "Applied" status
- **Interviews**: Count of jobs with "Interview" status  
- **Offers**: Count of jobs with "Offer" or "Accepted" status

### Dark Mode & Keyboard Shortcuts
- **Dark Mode**: Click the sun/moon toggle button or press `Ctrl+D`
- **New Job**: Press `Ctrl+N` to quickly add a new job
- **Theme Persistence**: Your theme preference is saved and restored

## 🛠️ Technology Stack

- **Backend**: Node.js with Express
- **Database**: PostgreSQL (Supabase) with connection pooling
- **Frontend**: HTML5, CSS3, HTMX
- **Styling**: Modern CSS with CSS variables, dark mode, and responsive design
- **Icons**: SVG icons for clean, scalable graphics
- **Animations**: CSS transitions, loading spinners, and smooth theme changes
- **JavaScript**: Vanilla JS for enhanced UX and real-time features

## 🔧 Configuration

### Environment Variables

#### **Core Configuration**
- `DEMO_MODE`: Enable/disable demo mode (true/false)
- `DEMO_USE_JSON`: Use JSON data instead of database (true/false)
- `DATABASE_URL`: Primary database connection string
- `DEMO_DATABASE_URL`: Demo database connection string (optional)

#### **Table Configuration**
- `TABLE_NAME`: Table name for live mode (default: Jobs)
- `DEMO_TABLE_NAME`: Table name for demo mode (default: jobs_demo)

#### **Application Settings**
- `APP_NAME`: Application name (default: Job Hunt Log)
- `APP_VERSION`: Application version (default: 1.0.0)
- `APP_DESCRIPTION`: Application description
- `PORT`: Server port (default: 3003)
- `NODE_ENV`: Environment (development/production)

#### **Database Pool Settings**
- `DB_POOL_MIN`: Minimum connections in pool (default: 2)
- `DB_POOL_MAX`: Maximum connections in pool (default: 10)
- `DB_POOL_IDLE_TIMEOUT`: Idle timeout in milliseconds (default: 30000)

#### **Logging & Security**
- `LOG_LEVEL`: Logging level (info/debug/error)
- `LOG_FORMAT`: Log format (combined/short/tiny)
- `SESSION_SECRET`: Session secret key
- `CORS_ORIGIN`: CORS origin setting

#### **Performance & Caching**
- `ENABLE_COMPRESSION`: Enable response compression (default: true)
- `CACHE_MAX_AGE`: Cache control max age in seconds (default: 3600)
- `ENABLE_DB_CACHE`: Enable database query caching (default: false)
- `CACHE_TTL`: Cache time to live in seconds (default: 300)
- `ENABLE_GZIP`: Enable response compression (default: true)

#### **Feature Flags**
- `DEFAULT_DARK_MODE`: Default dark mode setting (default: false)
- `ENABLE_KEYBOARD_SHORTCUTS`: Enable keyboard shortcuts (default: true)
- `SHOW_DEMO_INDICATOR`: Show demo indicator (default: true)
- `SHOW_GITHUB_LINK`: Show GitHub link in footer (default: true)

## 🔌 API Endpoints

- `GET /` - Main application page
- `GET /api/jobs` - Get all job applications (JSON, sorted by favorites first)
- `POST /api/jobs` - Add new job application (HTMX)
- `PUT /api/jobs/:id` - Update job application (JSON)
- `PUT /api/jobs/:id/favorite` - Toggle favorite status (JSON)
- `DELETE /api/jobs/:id` - Delete job application (JSON)
- `GET /job-form` - Get job form HTML with pre-filled values (HTMX)

## 📦 Dependencies

- **express**: Web framework with built-in body parsing and static file serving
- **pg**: PostgreSQL client for Supabase with connection pooling and SSL support
- **dotenv**: Environment variable management for secure configuration

## 🚀 Deployment

This application has been deployed on:
- **Vercel**: [Live Demo](https://johlog.vercel.app/) - JSON Demo Mode

## 🔒 Security Features

- **Input Validation**: Server-side validation for all job data
- **SQL Injection Protection**: Parameterized queries
- **Security Headers**: X-Content-Type-Options, X-Frame-Options, X-XSS-Protection
- **Environment Variables**: Sensitive data stored securely

## 🎯 Keyboard Shortcuts

- `Ctrl+N`: Add new job
- `Ctrl+D`: Toggle dark mode
- `Escape`: Close modals or clear search

## 📄 License

MIT License - feel free to use and modify as needed!

---

**Built with ❤️ using Node.js, HTMX, and Supabase**

*Track your job hunt journey with style and efficiency!*