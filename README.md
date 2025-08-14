# LMS TRACKER

A smart assignment management system for Bahria University students that automatically syncs assignments from the official CMS/LMS system.

## 🚀 Features

- **Auto-Sync**: Automatically syncs your assignments every 30 minutes
- **Smart Dashboard**: Real-time updates with assignment status and deadlines
- **Advanced Filtering**: Filter by status, course, and search functionality
- **Secure Authentication**: Encrypted credential storage with JWT tokens
- **Responsive Design**: Works perfectly on desktop and mobile devices
- **Status Tracking**: Real-time sync status with error handling
- **Manual Sync**: On-demand assignment updates

## 🛠️ Setup Instructions

### Prerequisites
- Node.js 18+ installed
- MongoDB running on localhost:27017
- Chrome/Chromium browser (for web automation)

### Installation

1. **Clone and Install**
   \`\`\`bash
   git clone <repository-url>
   cd lms-tracker
   npm install
   \`\`\`

2. **Database Setup**
   - Ensure MongoDB is running on `mongodb://localhost:27017`
   - The app will automatically create the `LMS` database

3. **Environment Configuration**
   - Copy `.env.local` and update if needed
   - The default configuration should work for local development

4. **Start the Application**
   \`\`\`bash
   npm run dev
   \`\`\`

5. **Access the App**
   - Open http://localhost:3000
   - Login with your Bahria University CMS credentials

## 📱 How It Works

### Authentication Flow
1. Select your campus from the dropdown
2. Enter your Bahria University enrollment ID and password
3. App securely logs into CMS and navigates to LMS
4. Fetches all assignments from your enrolled courses
5. Stores data securely for auto-sync

### Auto-Sync Process
1. **Secure Connection**: Establishes encrypted connection to university systems
2. **Authentication**: Verifies student credentials securely
3. **Portal Access**: Navigates to student dashboard
4. **LMS Entry**: Connects to Learning Management System
5. **Course Scanning**: Analyzes all enrolled courses for assignments
6. **Data Processing**: Organizes deadlines, submissions, and grades
7. **Dashboard Prep**: Prepares personalized assignment overview

### Data Stored
- Assignment title, course, deadline, status
- Marks and submission information
- Sync logs and error tracking
- Encrypted authentication tokens

## 🔧 Technical Architecture

### Backend (Node.js + Next.js)
- **MongoDB**: User data and assignments storage
- **Puppeteer**: Web automation for data extraction
- **JWT**: Secure authentication system
- **Auto-sync Service**: Background synchronization

### Frontend (React + Next.js)
- **Responsive UI**: Modern design with Tailwind CSS
- **Real-time Updates**: Auto-refreshing dashboard
- **Advanced Filtering**: Status, course, and search filters
- **Status Indicators**: Visual feedback for sync status

### Security Features
- Password encryption with bcrypt
- HTTP-only JWT cookies
- Stealth web automation
- Rate limiting and error handling
- Secure credential storage

## 📊 Dashboard Features

### Statistics Cards
- Total assignments count
- Due soon (within 3 days)
- Overdue assignments
- Submitted assignments

### Assignment Table
- Color-coded status badges
- Deadline countdown
- Course-wise organization
- Marks and submission status

### Filters & Search
- Status filter (All, Due Soon, Overdue, Submitted)
- Course filter dropdown
- Real-time search functionality

## 🔄 Auto-Sync System

The app includes a sophisticated auto-sync system that:

- Runs every 30 minutes automatically
- Handles session timeouts and verification scenarios
- Provides real-time status updates
- Logs all sync attempts for reliability
- Supports manual sync with password verification

## 🚨 Error Handling

- **Verification Required**: Alerts when verification is needed
- **Session Timeout**: Automatic re-authentication
- **Network Errors**: Retry logic with exponential backoff
- **Invalid Credentials**: Clear error messages
- **Sync Failures**: Detailed logging and user notifications

## 🔒 Security & Privacy

- Passwords are encrypted and never stored in plain text
- JWT tokens expire after 30 days
- All API routes are protected with authentication
- Web automation uses stealth techniques
- No sensitive information is exposed in logs or UI

## 📱 Mobile Support

The application is fully responsive and works seamlessly on:
- Desktop browsers
- Mobile phones
- Tablets
- Progressive Web App (PWA) ready

## 🛠️ Development

### Project Structure
\`\`\`
├── app/
│   ├── api/          # API routes
│   ├── dashboard/    # Dashboard page
│   └── page.tsx      # Login page
├── components/       # React components
├── lib/             # Utilities and services
│   ├── mongodb.ts   # Database connection
│   ├── scraper.ts   # Web automation logic
│   ├── auto-fetch.ts # Auto-sync service
│   └── auth.ts      # Authentication utilities
└── types/           # TypeScript definitions
\`\`\`

### Key Components
- `LoginForm`: Authentication interface with campus selection
- `AssignmentDashboard`: Main dashboard with filtering and search
- `FetchLoader`: Animated loading interface with progress phases
- `BahriaLMSScraper`: Web automation service
- `AutoFetchService`: Background synchronization manager

## 🐛 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running on localhost:27017
   - Check if the LMS database exists

2. **Web Automation Issues**
   - Install Chrome/Chromium browser
   - Check if running in headless mode

3. **Login Failures**
   - Verify CMS credentials are correct
   - Check for verification requirements
   - Ensure network connectivity

4. **Auto-sync Not Working**
   - Check server logs for errors
   - Verify the auto-sync service is running
   - Look for session timeout issues

## 📈 Future Enhancements

- Email notifications for due assignments
- Assignment submission tracking
- Grade analytics and trends
- Multi-university support
- Mobile app version
- Assignment calendar view
- Export to PDF/CSV functionality

## 📄 License

This project is for educational purposes only. Please respect Bahria University's terms of service when using this application.

## ⚠️ Disclaimer

This application is not officially affiliated with Bahria University. Use responsibly and in accordance with university policies.

---

**Made with ❤️ for Bahria University Students**
