# Setup Guide for Smart Content Management System

This guide provides step-by-step instructions for setting up the Smart Content Management System project using the T3 stack.

## Prerequisites

- Node.js (v18.0.0 or higher)
- npm (v8.0.0 or higher) or yarn (v1.22.0 or higher)
- PostgreSQL (v14.0 or higher)

## Initial Project Setup

### 1. Create T3 App

The easiest way to start a T3 stack project is by using the `create-t3-app` CLI:

```bash
# Using npm
npx create-t3-app@latest smart-cms

# Using yarn
yarn create t3-app smart-cms
```

During the setup, select the following options:
- TypeScript ✅
- NextAuth.js ❌ (we'll implement custom auth)
- Prisma ✅
- TailwindCSS ✅
- tRPC ✅

### 2. Set Up Database Connection

1. Create a new PostgreSQL database for the project
2. Update the `.env` file with your database connection string:

```
DATABASE_URL="postgresql://username:password@localhost:5432/smart_cms"
```

3. Generate Prisma client:

```bash
npx prisma generate
```

## Project Structure

Organize your project with the following structure:

```
/src
  /components
    /auth
      LoginForm.tsx
      RegisterForm.tsx
    /content
      ContentEditor.tsx
      ContentView.tsx
    /layout
      Header.tsx
      Sidebar.tsx
  /lib
    jwt.ts
    cookies.ts
  /pages
    /api
      /trpc/[trpc].ts
    /auth
      login.tsx
      register.tsx
    /content
      /[id].tsx
      /create.tsx
      /edit/[id].tsx
    /dashboard
      index.tsx
    _app.tsx
    index.tsx
  /server
    /db
      client.ts
    /routers
      auth.ts
      content.ts
      index.ts
    /services
      authService.ts
      aiService.ts
    context.ts
    trpc.ts
  /styles
    globals.css
  /types
    index.ts
  /utils
    trpc.ts
```

## Configuration Steps

### 1. Set Up Environment Variables

Create a `.env` file with the following variables:

```
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/smart_cms"

# Authentication
JWT_SECRET="your-super-secret-jwt-key"
ACCESS_TOKEN_EXPIRY="15m"
REFRESH_TOKEN_EXPIRY="7d"

# Next.js
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 2. Configure Prisma

Update the `prisma/schema.prisma` file with the schema from the technical specification.

### 3. Set Up tRPC

1. Configure the tRPC context in `src/server/context.ts`:

```typescript
import { inferAsyncReturnType } from '@trpc/server';
import { CreateNextContextOptions } from '@trpc/server/adapters/next';
import { verifyToken } from '../lib/jwt';

/**
 * Creates context for an incoming request
 * @link https://trpc.io/docs/context
 */
export async function createContext(opts: CreateNextContextOptions) {
  const { req, res } = opts;
  
  // Get the authorization header
  const authHeader = req.headers.authorization;
  let user: { id: string; email: string; role: string } | null = null;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    // Extract token from header
    const token = authHeader.substring(7);
    
    // Verify token
    const payload = verifyToken(token);
    if (payload) {
      user = {
        id: payload.userId,
        email: payload.email,
        role: payload.role,
      };
    }
  }
  
  return {
    req,
    res,
    user,
  };
}

export type Context = inferAsyncReturnType<typeof createContext>;
```

2. Set up your tRPC procedures and routers as described in the technical specification.

### 4. Configure Next.js API Route for tRPC

Create `src/pages/api/trpc/[trpc].ts`:

```typescript
import { createNextApiHandler } from '@trpc/server/adapters/next';
import { appRouter } from '@/server/routers';
import { createContext } from '@/server/context';

// export API handler
export default createNextApiHandler({
  router: appRouter,
  createContext,
  onError:
    process.env.NODE_ENV === 'development'
      ? ({ path, error }) => {
          console.error(`❌ tRPC failed on ${path}: ${error}`);
        }
      : undefined,
});
```

## Database Setup

### 1. Run Initial Migration

```bash
npx prisma migrate dev --name init
```

### 2. Seed the Database

Create a seed script for initial 

1. Update `package.json`:

```json
{
  "prisma": {
    "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
  }
}
```

2. Create `prisma/seed.ts`:

```typescript
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const passwordHash = await bcrypt.hash('admin123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      passwordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
    },
  });
  
  console.log({ admin });
  
  // Create sample tags
  const tags = [
    'Technology',
    'Business',
    'Health',
    'Science',
    'Education',
  ];
  
  for (const tagName of tags) {
    await prisma.tag.upsert({
      where: { name: tagName },
      update: {},
      create: { name: tagName },
    });
  }
  
  console.log('Database seeded!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

3. Run the seed script:

```bash
npx prisma db seed
```

## Running the Application

Start the development server:

```bash
npm run dev
# or
yarn dev
```

The application will be available at [http://localhost:3000](http://localhost:3000).

## Next Steps

After completing the initial setup, you can proceed with implementing the features as described in the architecture document and technical specification:

1. Authentication system
2. Content management
3. AI processing service
4. Frontend components

## Troubleshooting

### Common Issues

1. **Database Connection Issues**
   - Verify your PostgreSQL service is running
   - Check the `DATABASE_URL` in your `.env` file
   - Make sure your PostgreSQL user has the necessary permissions

2. **Prisma Client Generation Errors**
   - Make sure your Prisma schema is valid
   - Run `npx prisma generate` after making changes to the schema

3. **NextAuth.js Integration**
   - If you need to integrate with NextAuth.js later, consult the T3 documentation for guidance