# Smart Content Management System - Architecture Plan

## Project Overview

We're building a Smart Content Management System with AI capabilities using the T3 stack (Next.js, tRPC, Prisma, PostgreSQL, TailwindCSS). The system will focus on content summarization and key point extraction from long-form content, with custom authentication and authorization.

## Core Features

1. **User Authentication & Authorization**
   - Custom JWT-based authentication system
   - Session management with access and refresh tokens
   - Role-based permissions
   - Secure cookie handling

2. **Content Management**
   - Content creation, editing, and publishing
   - Rich text editing capabilities
   - Version history and revision tracking
   - Media management

3. **AI-Powered Capabilities**
   - Content summarization
   - Key point extraction
   - Reading time estimation
   - Content quality analysis

4. **Organization & Discovery**
   - Tagging and categorization
   - Search functionality
   - Content recommendations

## System Architecture

### 1. Frontend (Next.js)

The frontend will be built with Next.js and TailwindCSS, implementing a modern, responsive UI.

```mermaid
flowchart TB
    subgraph Frontend
    A[Pages] --> B[Components]
    B --> C[Layouts]
    A --> D[API Integration]
    D --> E[tRPC Client]
    end
```

Key components:
- Page layouts and responsive design
- Component library for consistent UI
- Form handling and validation
- Client-side data fetching via tRPC
- State management

### 2. Backend (tRPC & Next.js API Routes)

The backend will use tRPC for type-safe API development, with all server-side logic implemented in tRPC procedures rather than Next.js server actions.

```mermaid
flowchart TB
    subgraph Backend
    A[tRPC Router] --> B[Procedures]
    B --> C[Services]
    C --> D[Database Access]
    C --> E[AI Processing]
    end
```

Key components:
- tRPC routers and procedures for all backend operations
- Authentication middleware
- API rate limiting and security measures
- Error handling and logging

### 3. Database (PostgreSQL & Prisma)

Data management using Prisma ORM with a PostgreSQL database.

```mermaid
flowchart TB
    subgraph Database
    A[PostgreSQL] --> B[Prisma Client]
    B --> C[Schema]
    C --> D[Migrations]
    end
```

### 4. Authentication System

Custom authentication system using JWT, cookies, sessions, and token refresh mechanism.

```mermaid
flowchart TB
    subgraph Auth
    A[Login/Register] --> B[JWT Generation]
    B --> C[Session Creation]
    D[Access Token] --> E[Token Verification]
    F[Refresh Token] --> G[Token Refresh]
    end
```

### 5. AI Processing Service

Integration with AI services for content processing.

```mermaid
flowchart TB
    subgraph AI_Processing
    A[Content Input] --> B[Text Processing]
    B --> C[Summarization]
    B --> D[Key Point Extraction]
    C --> E[Results Storage]
    D --> E
    end
```

## Database Schema

### Users
- id (UUID, primary key)
- email (string, unique)
- passwordHash (string)
- firstName (string)
- lastName (string)
- role (enum: ADMIN, EDITOR, VIEWER)
- createdAt (DateTime)
- updatedAt (DateTime)

### Sessions
- id (UUID, primary key)
- userId (UUID, foreign key)
- token (string)
- expires (DateTime)
- createdAt (DateTime)

### RefreshTokens
- id (UUID, primary key)
- token (string)
- userId (UUID, foreign key)
- expires (DateTime)
- createdAt (DateTime)

### Content
- id (UUID, primary key)
- title (string)
- content (text)
- authorId (UUID, foreign key)
- status (enum: DRAFT, PUBLISHED, ARCHIVED)
- publishedAt (DateTime, nullable)
- createdAt (DateTime)
- updatedAt (DateTime)

### ContentAnalysis
- id (UUID, primary key)
- contentId (UUID, foreign key)
- summary (text)
- keyPoints (JSON)
- readingTimeMinutes (integer)
- createdAt (DateTime)
- updatedAt (DateTime)

### Tags
- id (UUID, primary key)
- name (string)
- createdAt (DateTime)

### ContentTags
- contentId (UUID, foreign key)
- tagId (UUID, foreign key)
- primary key (contentId, tagId)

## API Structure (tRPC)

### Auth Router
- register
- login
- logout
- refreshToken
- getCurrentUser

### Users Router
- getUsers
- getUserById
- updateUser
- deleteUser
- changePassword

### Content Router
- createContent
- getContentById
- updateContent
- deleteContent
- publishContent
- unpublishContent
- getContentByAuthor
- searchContent

### Analysis Router
- analyzeContent
- getSummary
- getKeyPoints
- getAnalysisHistory

### Tags Router
- createTag
- getTags
- addTagToContent
- removeTagFromContent

## Authentication Flow

1. **Registration**
   - User submits registration form
   - Server validates input
   - Password is hashed
   - User record is created in database
   - JWT access token and refresh token are generated
   - Tokens are sent back to client (access token in HTTP-only cookie, refresh token in secure cookie)

2. **Login**
   - User submits login credentials
   - Server validates credentials
   - JWT access token and refresh token are generated
   - Tokens are sent back to client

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

5. **Logout**
   - Client sends logout request
   - Server invalidates tokens
   - Cookies are cleared

## Implementation Approach

### Phase 1: Project Foundation
- Set up Next.js project with TypeScript
- Configure Prisma and PostgreSQL
- Set up TailwindCSS
- Configure tRPC

### Phase 2: Authentication System
- Implement user registration and login
- Develop JWT generation and validation
- Create token refresh mechanism
- Set up session management

### Phase 3: Content Management
- Create content models and migrations
- Develop content CRUD operations
- Implement content status management
- Build rich text editor integration

### Phase 4: AI Integration
- Set up AI processing service
- Implement content summarization
- Develop key point extraction
- Build analysis storage and retrieval

### Phase 5: Frontend Development
- Create responsive layouts
- Develop component library
- Build content management interface
- Create content analytics dashboard

### Phase 6: Testing & Optimization
- Write unit and integration tests
- Implement security best practices
- Optimize performance
- Prepare for deployment

## Technology Stack Details

- **Frontend**: Next.js, TypeScript, TailwindCSS, React Query
- **Backend**: tRPC, Node.js
- **Database**: PostgreSQL, Prisma ORM
- **Authentication**: Custom JWT implementation, cookie-based sessions
- **AI Processing**: Integration with AI text processing APIs

## Security Considerations

1. **Authentication Security**
   - Secure password hashing with bcrypt
   - HTTP-only cookies for access tokens
   - Short-lived access tokens with refresh mechanism
   - CSRF protection

2. **Data Security**
   - Input validation and sanitization
   - Protection against SQL injection via Prisma
   - XSS prevention
   - Rate limiting

3. **API Security**
   - Authorization middleware
   - Request validation
   - Error handling to prevent information disclosure