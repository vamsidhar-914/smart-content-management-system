# Smart Content Management System - Technical Specification

## System Requirements

### Functional Requirements

1. **User Authentication & Management**
   - User registration with email verification
   - Secure login with rate limiting
   - Password reset functionality
   - User profile management
   - Role-based access control (Admin, Editor, Viewer)

2. **Content Management**
   - Create, edit, and delete content
   - Rich text editing capabilities
   - Content versioning and history
   - Draft saving and publishing workflow
   - Media uploads and management

3. **AI Content Processing**
   - Automatic content summarization
   - Key point extraction
   - Reading time estimation
   - Content quality analysis

4. **Content Organization**
   - Custom tagging system
   - Categorization
   - Advanced search functionality
   - Content filtering

5. **Dashboard & Analytics**
   - Content performance metrics
   - User engagement statistics
   - AI analysis insights
   - Admin dashboard

### Non-Functional Requirements

1. **Performance**
   - Page load time < 2 seconds
   - API response time < 500ms
   - Support for concurrent users

2. **Security**
   - Secure authentication using JWT
   - Protection against common web vulnerabilities
   - Data encryption
   - Input validation and sanitization

3. **Scalability**
   - Horizontal scaling capability
   - Efficient database queries
   - Optimized asset loading

4. **Usability**
   - Responsive design
   - Intuitive user interface
   - Accessibility compliance
   - Cross-browser compatibility
## Technical Implementation

### 1. Project Setup

#### Next.js Configuration

```typescript
// next.config.js
module.exports = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    domains: ['localhost'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ];
  },
};
```

#### tRPC Setup

```typescript
// src/server/trpc.ts
import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import { Context } from './context';

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape }) {
    return shape;
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

const isAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(isAuthed);
```

#### Prisma Configuration

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

### 2. Database Schema Implementation

```prisma
// User model
model User {
  id            String    @id @default(uuid())
  email         String    @unique
  passwordHash  String
  firstName     String
  lastName      String
  role          Role      @default(VIEWER)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  contents      Content[]
  sessions      Session[]
  refreshTokens RefreshToken[]

  @@map("users")
}

enum Role {
  ADMIN
  EDITOR
  VIEWER
}

// Session model
model Session {
  id        String   @id @default(uuid())
  userId    String
  token     String   @unique
  expires   DateTime
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("sessions")
}

// RefreshToken model
model RefreshToken {
  id        String   @id @default(uuid())
  token     String   @unique
  userId    String
  expires   DateTime
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("refresh_tokens")
}

// Content model
model Content {
  id            String          @id @default(uuid())
  title         String
  content       String          @db.Text
  authorId      String
  status        ContentStatus   @default(DRAFT)
  publishedAt   DateTime?
  createdAt     DateTime        @default(now())
  updatedAt     DateTime        @updatedAt
  author        User            @relation(fields: [authorId], references: [id])
  analysis      ContentAnalysis?
  contentTags   ContentTag[]


### 4. tRPC API Implementation

#### Auth Router

```typescript
// src/server/routers/auth.ts
import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from '../trpc';
import { 
  registerUser, 
  loginUser, 
  refreshAccessToken, 
  logoutUser 
} from '../services/authService';

export const authRouter = router({
  register: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(8),
        firstName: z.string().min(1),
        lastName: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      return registerUser(input.email, input.password, input.firstName, input.lastName);
    }),

  login: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      return loginUser(input.email, input.password);
    }),

  refresh: publicProcedure
    .input(
      z.object({
        refreshToken: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      return refreshAccessToken(input.refreshToken);
    }),

  logout: protectedProcedure
    .input(
      z.object({
        refreshToken: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return logoutUser(ctx.user.id, input.refreshToken);
    }),

  me: protectedProcedure
    .query(async ({ ctx }) => {
      return {
        user: ctx.user,
      };
    }),
});
```

#### Content Router

```typescript
// src/server/routers/content.ts
import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { prisma } from '../db/client';
import { TRPCError } from '@trpc/server';
import { analyzeContent } from '../services/aiService';

export const contentRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1),
        content: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check if user has permission to create content
      if (!['ADMIN', 'EDITOR'].includes(ctx.user.role)) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to create content',
        });
      }

      // Create content
      const content = await prisma.content.create({
         {
          title: input.title,
          content: input.content,
          authorId: ctx.user.id,
        },
      });

      // Analyze content (if it's long enough)
      if (input.content.length > 100) {
        await analyzeContent(content.id, input.content);
      }

      return content;
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const content = await prisma.content.findUnique({
        where: { id: input.id },
        include: {
          author: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          analysis: true,
          contentTags: {
            include: {
              tag: true,
            },
          },
        },
      });

      if (!content) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Content not found',
        });
      }

      // Check if user has permission to view content
      if (
        content.status !== 'PUBLISHED' &&
        content.authorId !== ctx.user.id &&
        !['ADMIN'].includes(ctx.user.role)
      ) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to view this content',
        });
      }

      return content;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        title: z.string().min(1).optional(),
        content: z.string().min(1).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Find content
      const content = await prisma.content.findUnique({
        where: { id: input.id },
      });

      if (!content) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Content not found',
        });
      }

      // Check if user has permission to update content
      if (
        content.authorId !== ctx.user.id &&
        !['ADMIN'].includes(ctx.user.role)
      ) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to update this content',
        });
      }

      // Update content
      const updatedContent = await prisma.content.update({
        where: { id: input.id },
         {
          title: input.title,
          content: input.content,
        },
      });

      // Re-analyze content if it was updated
      if (input.content && input.content.length > 100) {
        await analyzeContent(updatedContent.id, input.content);
      }

      return updatedContent;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Find content
      const content = await prisma.content.findUnique({
        where: { id: input.id },
      });

      if (!content) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Content not found',
        });
      }

      // Check if user has permission to delete content
      if (
        content.authorId !== ctx.user.id &&
        !['ADMIN'].includes(ctx.user.role)
      ) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to delete this content',
        });
      }

      // Delete content
      await prisma.content.delete({
        where: { id: input.id },
      });

      return true;
    }),

  publish: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Find content
      const content = await prisma.content.findUnique({


### 5. AI Processing Service

```typescript
// src/server/services/aiService.ts
import { prisma } from '../db/client';
import { TRPCError } from '@trpc/server';

// Helper function to count reading time (average 200 words per minute)
function calculateReadingTime(text: string): number {
  const words = text.trim().split(/\s+/).length;
  const readingTimeMinutes = Math.ceil(words / 200);
  return Math.max(1, readingTimeMinutes); // Minimum 1 minute
}

// Extract key points from text
function extractKeyPoints(text: string): string[] {
  // In a real implementation, this would use an AI service or NLP library
  // For now, we'll use a simple implementation
  
  // Split text into paragraphs
  const paragraphs = text.split('\n\n');
  
  // Filter out short paragraphs and take the first sentence from each remaining paragraph
  const keyPoints = paragraphs
    .filter(p => p.trim().length > 100)
    .map(p => {
      const sentences = p.split(/[.!?]/).filter(s => s.trim().length > 0);
      return sentences[0].trim() + '.';
    })
    .slice(0, 5); // Maximum 5 key points
  
  return keyPoints;
}

// Generate summary from text
function generateSummary(text: string): string {
  // In a real implementation, this would use an AI service or NLP library
  // For now, we'll use a simple implementation
  
  // Split text into paragraphs
  const paragraphs = text.split('\n\n');
  
  // Take the first paragraph as summary if it's long enough
  if (paragraphs[0] && paragraphs[0].length > 100) {
    return paragraphs[0].trim();
  }
  
  // Otherwise, concatenate first sentences of first few paragraphs
  const firstSentences = paragraphs
    .slice(0, 3)
    .map(p => {
      const sentences = p.split(/[.!?]/).filter(s => s.trim().length > 0);
      return sentences[0] ? sentences[0].trim() + '.' : '';
    })
    .filter(s => s.length > 0);
  
  return firstSentences.join(' ');
}

// Main analysis function
export async function analyzeContent(contentId: string, text: string) {
  try {
    // Calculate reading time
    const readingTimeMinutes = calculateReadingTime(text);
    
    // Extract key points
    const keyPoints = extractKeyPoints(text);
    
    // Generate summary
    const summary = generateSummary(text);
    
    // Check if analysis already exists
    const existingAnalysis = await prisma.contentAnalysis.findUnique({
      where: { contentId },
    });
    
    if (existingAnalysis) {
      // Update existing analysis
      return await prisma.contentAnalysis.update({
        where: { id: existingAnalysis.id },
         {
          summary,
          keyPoints: keyPoints,
          readingTimeMinutes,
        },
      });
    } else {
      // Create new analysis
      return await prisma.contentAnalysis.create({
         {
          contentId,
          summary,
          keyPoints: keyPoints,
          readingTimeMinutes,
        },
      });
    }
  } catch (error) {
    console.error('Error analyzing content:', error);
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to analyze content',
    });
  }
}

// Function to get analysis for a specific content
export async function getContentAnalysis(contentId: string) {
  try {
    const analysis = await prisma.contentAnalysis.findUnique({
      where: { contentId },
    });
    
    if (!analysis) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Analysis not found for this content',
      });
    }
    
    return analysis;
  } catch (error) {
    console.error('Error getting content analysis:', error);
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to get content analysis',
    });
  }
}
```

### 6. Frontend Components

#### Authentication Components

```tsx
// src/components/auth/LoginForm.tsx
import { useState } from 'react';
import { useRouter } from 'next/router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { trpc } from '@/utils/trpc';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  
  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });
  
  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: (data) => {
      // Store tokens in cookies/localStorage
      // For HTTP-only cookies, this would be handled by the server
      localStorage.setItem('refreshToken', data.refreshToken);
      
      // Redirect to dashboard
      router.push('/dashboard');
    },
    onError: (error) => {
      setError(error.message);
    },
  });
  
  const onSubmit = ( LoginFormData) => {
    loginMutation.mutate(data);
  };
  
  return (
    <div className="max-w-md mx-auto mt-8 p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-semibold mb-6 text-center">Login</h2>
      
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="mb-4">
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            id="email"
            type="email"
            {...register('email')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
          )}
        </div>
        
        <div className="mb-6">
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
            Password
          </label>
          <input
            id="password"
            type="password"
            {...register('password')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {errors.password && (
            <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
          )}
        </div>
        
        <button
          type="submit"
          disabled={loginMutation.isLoading}
          className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
        >
          {loginMutation.isLoading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
}
```

#### Content Management Components

```tsx
// src/components/content/ContentEditor.tsx
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { trpc } from '@/utils/trpc';
import dynamic from 'next/dynamic';

// Dynamically import rich text editor to prevent SSR issues
const RichTextEditor = dynamic(() => import('@/components/ui/RichTextEditor'), {
  ssr: false,
});

const contentSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
});

type ContentFormData = z.infer<typeof contentSchema>;

interface ContentEditorProps {
  initialData?: {
    id: string;
    title: string;
    content: string;
  };
  onSuccess?: (contentId: string) => void;
}

export function ContentEditor({ initialData, onSuccess }: ContentEditorProps) {
  const [error, setError] = useState<string | null>(null);
  const isEditing = !!initialData;
  
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm<ContentFormData>({
    resolver: zodResolver(contentSchema),
    defaultValues: initialData || {
      title: '',
      content: '',
    },
  });
  
  const createMutation = trpc.content.create.useMutation({
    onSuccess: (data) => {
      onSuccess?.(data.id);
    },
    onError: (error) => {
      setError(error.message);
    },
  });
  
  const updateMutation = trpc.content.update.useMutation({
    onSuccess: (data) => {
      onSuccess?.(data.id);
    },
    onError: (error) => {
      setError(error.message);
    },
  });
  
  const onSubmit = ( ContentFormData) => {
    if (isEditing && initialData) {
      updateMutation.mutate({
        id: initialData.id,
        title: data.title,
        content: data.content,
      });
    } else {
      createMutation.mutate(data);
    }
  };
  
  const handleEditorChange = (value: string) => {
    setValue('content', value, { shouldValidate: true });
  };
  
  const isLoading = createMutation.isLoading || updateMutation.isLoading;
  
  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="mb-4">
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
            Title
          </label>
          <input
            id="title"
            type="text"
            {...register('title')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {errors.title && (
            <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
          )}
        </div>
        
        <div className="mb-6">
          <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-1">
            Content
          </label>
          <RichTextEditor
            value={watch('content')}
            onChange={handleEditorChange}
          />
          {errors.content && (
            <p className="mt-1 text-sm text-red-600">{errors.content.message}</p>
          )}
        </div>
        
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            className="py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Save as Draft
          </button>
          
          <button
            type="submit"
            disabled={isLoading}
-6">
          <div className="flex flex-wrap gap-2 mb-6">
            {data.contentTags.map((contentTag) => (
              <span 
                key={contentTag.tagId} 
                className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded"
              >
                {contentTag.tag.name}
              </span>
            ))}
          </div>
        )}
        
        {/* Main Content */}
        <div 
          className="prose max-w-none" 
          dangerouslySetInnerHTML={{ __html: data.content }} 
        />
        
        {/* AI Analysis */}
        {data.analysis && (
          <div className="mt-8 bg-gray-50 p-4 rounded-md">
            <h3 className="text-lg font-semibold mb-3">AI Summary</h3>
            <p className="text-gray-700 mb-4">{data.analysis.summary}</p>
            
            {data.analysis.keyPoints && data.analysis.keyPoints.length > 0 && (
              <>
                <h4 className="text-md font-semibold mb-2">Key Points</h4>
                <ul className="list-disc pl-5 space-y-1">
                  {(data.analysis.keyPoints as string[]).map((point, index) => (
                    <li key={index} className="text-gray-700">{point}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
```

### 7. Implementation Plan

#### Phase 1: Project Foundation (Weeks 1-2)
- Set up Next.js project with TypeScript
- Configure Prisma ORM and PostgreSQL database
- Initialize tRPC API
- Set up TailwindCSS
- Create project structure and base configurations

#### Phase 2: Authentication System (Weeks 2-3)
- Implement database schema for users, sessions, and refresh tokens
- Create JWT utility functions
- Build authentication service
- Develop tRPC auth router
- Create login and registration pages

#### Phase 3: Content Management (Weeks 3-5)
- Implement database schema for content and related entities
- Build content CRUD operations in tRPC
- Develop rich text editor integration
- Create content display components
- Build content organization features (tags, categories)

#### Phase 4: AI Integration (Weeks 5-7)
- Implement AI processing service
- Build content summarization functionality
- Develop key point extraction
- Create reading time estimation
- Integrate AI analysis with content display

#### Phase 5: Frontend Development (Weeks 7-9)
- Create responsive layouts and navigation
- Build dashboard components
- Implement content management interface
- Develop user management screens
- Create analytics visualizations

#### Phase 6: Testing, Security & Optimization (Weeks 9-10)
- Write unit tests for critical components
- Implement security best practices
- Add rate limiting and protection
- Optimize performance
- Prepare deployment configuration

### 8. Conclusion

This technical specification outlines the implementation details for a Smart Content Management System built with the T3 stack. The system provides content creators with AI-powered tools for content analysis, summarization, and organization, with a focus on security, performance, and scalability.

The custom authentication system ensures secure access control, while the tRPC API provides type-safe communication between the frontend and backend. The Prisma ORM integration with PostgreSQL provides a robust database layer, and TailwindCSS enables responsive and modern UI design.

By following this implementation plan, we can build a complete, production-ready CMS with AI capabilities that meets the requirements specified in the architecture document.
            className="py-2 px-4 bg-blue-600 hover:bg-blue-700 border border-transparent rounded-md shadow-sm text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
          >
            {isLoading ? 'Saving...' : isEditing ? 'Update Content' : 'Publish Content'}
          </button>
        </div>
      </form>
    </div>
  );
}
```

#### Content Display Components

```tsx
// src/components/content/ContentView.tsx
import { trpc } from '@/utils/trpc';
import { format } from 'date-fns';

interface ContentViewProps {
  contentId: string;
}

export function ContentView({ contentId }: ContentViewProps) {
  const { data, isLoading, error } = trpc.content.getById.useQuery({ id: contentId });
  
  if (isLoading) {
    return <div className="flex justify-center p-8">Loading content...</div>;
  }
  
  if (error) {
    return (
      <div className="bg-red-50 p-4 rounded-md">
        <p className="text-red-700">Error: {error.message}</p>
      </div>
    );
  }
  
  if (!data) {
    return (
      <div className="bg-yellow-50 p-4 rounded-md">
        <p className="text-yellow-700">Content not found</p>
      </div>
    );
  }
  
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="p-6">
        <h1 className="text-3xl font-bold mb-4">{data.title}</h1>
        
        <div className="flex items-center text-gray-600 text-sm mb-6">
          <span>By {data.author.firstName} {data.author.lastName}</span>
          <span className="mx-2">•</span>
          {data.publishedAt ? (
            <span>Published {format(new Date(data.publishedAt), 'MMM d, yyyy')}</span>
          ) : (
            <span className="text-yellow-600">Draft</span>
          )}
          
          {data.analysis?.readingTimeMinutes && (
            <>
              <span className="mx-2">•</span>
              <span>{data.analysis.readingTimeMinutes} min read</span>
            </>
          )}
        </div>
        
        {/* Content Tags */}
        {data.contentTags && data.contentTags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb
        where: { id: input.id },
      });

      if (!content) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Content not found',
        });
      }

      // Check if user has permission to publish content
      if (
        content.authorId !== ctx.user.id &&
        !['ADMIN', 'EDITOR'].includes(ctx.user.role)
      ) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to publish this content',
        });
      }

      // Update content status
      const updatedContent = await prisma.content.update({
        where: { id: input.id },
         {
          status: 'PUBLISHED',
          publishedAt: new Date(),
        },
      });

      return updatedContent;
    }),

  getAll: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(10),
        cursor: z.string().nullish(),
        status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { limit, cursor, status } = input;

      const contents = await prisma.content.findMany({
        take: limit + 1,
        cursor: cursor ? { id: cursor } : undefined,
        orderBy: {
          updatedAt: 'desc',
        },
        where: {
          OR: [
            { authorId: ctx.user.id },
            { status: 'PUBLISHED' },
            {
              status,
              AND: {
                author: {
                  role: {
                    in: ['ADMIN'],
                  },
                },
              },
            },
          ],
        },
        include: {
          author: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      let nextCursor: typeof cursor = undefined;
      if (contents.length > limit) {
        const nextItem = contents.pop();
        nextCursor = nextItem!.id;
      }

      return {
        contents,
        nextCursor,
      };
    }),
});
```
  @@map("contents")
}

enum ContentStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}

// ContentAnalysis model
model ContentAnalysis {
  id                String   @id @default(uuid())
  contentId         String   @unique
  summary           String   @db.Text
  keyPoints         Json
  readingTimeMinutes Int
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  content           Content  @relation(fields: [contentId], references: [id], onDelete: Cascade)

  @@map("content_analyses")
}

// Tag model
model Tag {
  id          String       @id @default(uuid())
  name        String       @unique
  createdAt   DateTime     @default(now())
  contentTags ContentTag[]

  @@map("tags")
}

// ContentTag join model
model ContentTag {
  contentId String
  tagId     String
  content   Content @relation(fields: [contentId], references: [id], onDelete: Cascade)
  tag       Tag     @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([contentId, tagId])
  @@map("content_tags")
}
```
### 3. Authentication System

#### JWT Utilities

```typescript
// src/lib/jwt.ts
import jwt from 'jsonwebtoken';
import { User } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'default_secret_change_this_in_production';
const ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutes
const REFRESH_TOKEN_EXPIRY = '7d'; // 7 days

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
}

export function generateAccessToken(user: User): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

export function generateRefreshToken(user: User): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
}
```

#### Authentication Service

```typescript
// src/server/services/authService.ts
import { prisma } from '../db/client';
import bcrypt from 'bcrypt';
import { TRPCError } from '@trpc/server';
import { generateAccessToken, generateRefreshToken } from '../../lib/jwt';
import { addDays } from 'date-fns';

export async function registerUser(email: string, password: string, firstName: string, lastName: string) {
  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'User with this email already exists',
    });
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  // Create user
  const user = await prisma.user.create({
     {
      email,
      passwordHash,
      firstName,
      lastName,
      role: 'VIEWER', // Default role
    },
  });

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Save refresh token to database
  await prisma.refreshToken.create({
     {
      token: refreshToken,
      userId: user.id,
      expires: addDays(new Date(), 7),
    },
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
    accessToken,
    refreshToken,
  };
}

export async function loginUser(email: string, password: string) {
  // Find user
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'User not found',
    });
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Invalid password',
    });
  }

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Save refresh token to database
  await prisma.refreshToken.create({
     {
      token: refreshToken,
      userId: user.id,
      expires: addDays(new Date(), 7),
    },
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
    accessToken,
    refreshToken,
  };
}

export async function refreshAccessToken(token: string) {
  // Find refresh token in database
  const refreshTokenRecord = await prisma.refreshToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!refreshTokenRecord) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Invalid refresh token',
    });
  }

  // Check if token is expired
  if (new Date() > refreshTokenRecord.expires) {
    // Delete expired token
    await prisma.refreshToken.delete({
      where: { id: refreshTokenRecord.id },
    });
    
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Refresh token expired',
    });
  }

  // Generate new access token
  const accessToken = generateAccessToken(refreshTokenRecord.user);

  return {
    accessToken,
  };
}

export async function logoutUser(userId: string, refreshToken: string) {
  // Delete refresh token from database
  await prisma.refreshToken.deleteMany({
    where: {
      userId,
      token: refreshToken,
    },
  });

  return true;
}
```