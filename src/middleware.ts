import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Define routes that are accessible without authentication
const publicRoutes = [
  '/auth/login',
  '/auth/register',
  '/api/trpc/auth.login',
  '/api/trpc/auth.register',
  '/api/trpc/auth.refresh',
  '/'
];

// Define routes that should be explicitly protected
const protectedRoutes = [
  '/dashboard',
  '/content',
  '/profile',
  '/admin'
];

// Define routes that are only accessible for non-authenticated users (redirect to dashboard if logged in)
const authRoutes = ['/auth/login', '/auth/register'];

export async function middleware(request: NextRequest) {
  // Get the path from the request
  const path = request.nextUrl.pathname;

  // Skip middleware for all API routes except specific auth-related ones we want to protect
  if (path.startsWith('/api/') && !path.startsWith('/api/trpc/protected.')) {
    return NextResponse.next();
  }

  // Check if the path is a public route (accessible to all)
  const isPublicRoute = publicRoutes.some(route => path.startsWith(route));
  
  // Check if it's an auth route (only for non-authenticated users)
  const isAuthRoute = authRoutes.includes(path);
  
  // Get the token from cookies
  const token = request.cookies.get('accessToken')?.value;
  
  let isAuthenticated = false;
  
  // Verify token if exists
  if (token) {
    try {
      // Get JWT secret from environment variables
      const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'your-super-secret-jwt-key');
      
      // Verify the token
      await jwtVerify(token, JWT_SECRET);
      isAuthenticated = true;
    } catch (error) {
      // Token verification failed, user is not authenticated
      isAuthenticated = false;
    }
  }
  
  // Handle route protection based on authentication status
  
  // Check if path is explicitly a protected route or not a public route
  const isProtectedRoute = protectedRoutes.some(route => path.startsWith(route));
  
  // Case 1: User is not authenticated and tries to access a protected route
  if (!isAuthenticated && (isProtectedRoute || !isPublicRoute)) {
    console.log(`Redirecting unauthenticated user from ${path} to login`);
    // Redirect to login
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }
  
  // Case 2: User is authenticated and tries to access an auth route (like login/register)
  if (isAuthenticated && isAuthRoute) {
    // Redirect to dashboard
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  
  // Allow the request to proceed
  return NextResponse.next();
}

// Configure which routes should be checked by the middleware
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * We need to allow api/trpc specifically as the matcher will be applied before
     * our manual exemptions in the middleware function
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};