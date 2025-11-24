# 🎓 Automated School Report Generation System

A comprehensive web application for automating school report generation, parent communications, and academic data management built with Next.js, TypeScript, and Supabase.

<!-- Golden Chart Branch - Testing Vercel Deployment -->

## 🌟 Features

### 👨‍🏫 Teacher Portal
- **Student Management**: Add, edit, and manage student information
- **Report Generation**: Create comprehensive academic reports with automated calculations
- **Email Notifications**: Send professional parent notification emails
- **Class Settings**: Configure default calculation parameters
- **Dashboard**: Modern glassmorphism UI with statistics and quick actions

### 👨‍👩‍👧‍👦 Parent Portal
- **Email-based Authentication**: Secure login using parent email addresses
- **Report Access**: View and download children's academic reports
- **Multi-child Support**: Manage multiple children from one account
- **Responsive Design**: Mobile-friendly interface

### 👨‍💼 Admin Panel
- **School Settings**: Configure school information and branding
- **Class Management**: Create and manage class levels
- **Report Oversight**: Monitor all generated reports
- **User Management**: Oversee teacher and parent access

### 📊 Report Features
- **PDF Generation**: Professional PDF reports with school branding
- **Passport Photos**: Embedded student photos in reports
- **Automated Calculations**: Position in class, attendance, grades
- **Customizable Parameters**: Flexible class/exam score weightings
- **Digital Signatures**: Headteacher signature integration

### 📧 Email System
- **Professional Templates**: Beautiful, responsive email designs
- **SMTP Integration**: Gmail SMTP support with app passwords
- **Parent Notifications**: Automated report availability alerts
- **Multi-parent Support**: Send to both primary and secondary emails

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Supabase account
- Gmail account (for email notifications)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Martinosb/Automated_Report_Generation.git
   cd Automated_Report_Generation
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env.local
   ```
   
   Update `.env.local` with your configurations:
   ```env
   # Supabase Configuration
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   
   # Email Configuration
   GMAIL_APP_PASSWORD=your_gmail_app_password
   
   # App URL
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

4. **Database Setup**
   - Create a new Supabase project
   - Run the database migrations (see `database/add_parent_emails.sql`)
   - Set up the required tables and relationships

5. **Gmail Setup**
   - Enable 2-Factor Authentication on your Gmail account
   - Generate an App Password for email sending
   - Update the `GMAIL_APP_PASSWORD` in your environment file

6. **Start the development server**
   ```bash
   npm run dev
   ```

7. **Access the application**
   - Open [http://localhost:3000](http://localhost:3000)
   - Use the different login portals for testing

## 📚 Documentation

- **[Email Setup Guide](EMAIL_SETUP.md)** - Complete guide for configuring email functionality
- **[Email Testing Guide](EMAIL_TESTING_GUIDE.md)** - Step-by-step testing instructions
- **[Passport Upload Feature](PASSPORT_UPLOAD_FEATURE.md)** - Student photo management
- **[Project TODOs](TODOS.md)** - Development roadmap and tasks

## 🏗️ Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **Styling**: Tailwind CSS, Framer Motion
- **Backend**: Next.js API Routes, Supabase
- **Database**: PostgreSQL (via Supabase)
- **PDF Generation**: @react-pdf/renderer
- **Email**: Nodemailer with Gmail SMTP
- **Authentication**: Session-based with Supabase
- **File Storage**: Supabase Storage

## 🎨 UI/UX Features

- **Glassmorphism Design**: Modern frosted glass UI elements
- **Responsive Layout**: Mobile-first design approach
- **Smooth Animations**: Framer Motion transitions
- **Professional Branding**: School logo and signature integration
- **Accessibility**: WCAG compliant interface elements

## 🔐 Authentication System

### Three-tier Access Control:
1. **Admin**: Full system access and school settings
2. **Teacher**: Class-specific student and report management
3. **Parent**: View-only access to children's reports

### Security Features:
- Session-based authentication
- Email-based parent verification
- Password-protected class access
- Secure file storage and access

## 📊 Database Schema

### Core Tables:
- `admin_auth` - Administrator credentials
- `class_levels` - Class information and settings
- `student_report` - Student academic records
- `school_settings` - Institution configuration

### Key Features:
- Foreign key relationships
- JSONB for flexible data structures
- Automated timestamps
- Calculation parameter storage

## 🚀 Deployment

### Vercel Deployment
1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy with automatic builds on push

### Other Platforms
- Compatible with any Node.js hosting platform
- Requires PostgreSQL database connection
- SMTP server for email functionality

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Open an issue on GitHub
- Check the documentation files
- Review the testing guides

## 🚧 Development Status

This is an active project with ongoing development. See [TODOS.md](TODOS.md) for planned features and improvements.

## 📸 Screenshots

### Teacher Dashboard
Modern glassmorphism interface with student management tools and email functionality.

### Parent Portal
Clean, responsive design for accessing children's academic reports.

### PDF Reports
Professional report generation with school branding and student photos.

### Email Templates
Beautiful, responsive email notifications for parent communications.

---

**Built with ❤️ for educational institutions seeking to modernize their academic reporting systems.**
