# Smart Content Management System

A modern, AI-powered CMS built with the T3 stack (Next.js, tRPC, Prisma, PostgreSQL, TailwindCSS) featuring custom authentication and content summarization capabilities.

## 🌟 Features

### Content Management
- Create, edit, and publish content with a rich text editor
- Content versioning and history tracking
- Media uploads and management
- Advanced tagging and categorization

### AI-Powered Capabilities
- Automatic content summarization
- Key point extraction
- Reading time estimation
- Content quality analysis

### Authentication & Authorization
- Custom JWT-based authentication system
- Role-based access control (Admin, Editor, Viewer)
- Secure session management with refresh tokens
- Password hashing and security best practices

### User Experience
- Responsive, modern UI with TailwindCSS
- Dashboard with content analytics
- Advanced search and filtering
- Intuitive content organization

## 🛠️ Technology Stack

- **Frontend**: Next.js, TypeScript, TailwindCSS, React Query
- **API Layer**: tRPC for end-to-end type safety
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Custom JWT implementation with refresh tokens
- **Styling**: TailwindCSS for responsive design

## 📋 Requirements

- Node.js (v18.0.0 or higher)
- npm (v8.0.0 or higher) or yarn (v1.22.0 or higher)
- PostgreSQL (v14.0 or higher)

## 🚀 Getting Started

1. Clone the repository
```bash
git clone https://github.com/yourusername/smart-cms.git
cd smart-cms
```

2. Install dependencies
```bash
npm install
# or
yarn
```

3. Set up environment variables
```bash
cp .env.example .env
# Edit .env with your database credentials and JWT secret
```

4. Set up the database
```bash
npx prisma migrate dev
npx prisma db seed
```

5. Start the development server
```bash
npm run dev
# or
yarn dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## 📁 Project Structure

The project follows a clean architecture pattern with clear separation of concerns:

```
/src
  /components    # React components
  /lib           # Utility libraries
  /pages         # Next.js pages
  /server        # Server-side code (tRPC, API)
  /styles        # Global styles
  /types         # TypeScript types
  /utils         # Utility functions
```

## 🔐 Authentication Flow

1. **Registration**
   - User submits registration form
   - Password is securely hashed
   - User record is created in database
   - Access and refresh tokens are generated

2. **Login**
   - User submits login credentials
   - Credentials are verified
   - Access and refresh tokens are generated

3. **Authentication**
   - Client includes access token with each request
   - Server validates token
   - If valid, request is processed
   - If invalid, client uses refresh token to get new access token

4. **Token Refresh**
   - Client sends refresh token to server
   - Server validates refresh token
   - If valid, new access token is generated and sent to client
   - If invalid, user is redirected to login

## 🌐 API Structure

The API is built with tRPC and organized into routers:

- **Auth Router**: User registration, login, token refresh
- **Users Router**: User management operations
- **Content Router**: Content CRUD operations
- **Analysis Router**: AI analysis operations
- **Tags Router**: Tag management

## 🧩 AI Processing Flow

1. User creates or updates content
2. If content is long enough, it's sent for analysis
3. System processes content to extract key points
4. System generates a summary of the content
5. Reading time is calculated
6. Analysis results are stored and associated with content

## 📚 Documentation

Detailed documentation is available in the following files:

- [Architecture Document](./architecture.md)
- [Technical Specification](./technical-specification.md)
- [Setup Guide](./setup-guide.md)

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.