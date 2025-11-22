import { db } from "../db";
import bcrypt from "bcrypt";
import { TRPCError } from "@trpc/server";
import { generateAccessToken, generateRefreshToken } from "~/lib/jwt";
import { addDays } from "date-fns";

/**
 * Register a new user
 */
export async function registerUser(email: string, password: string, firstName: string, lastName: string) {
  // Check if user already exists
  const existingUser = await db.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "User with this email already exists",
    });
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  // Create user
  const user = await db.user.create({
    data: {
      email,
      passwordHash,
      firstName,
      lastName,
      role: "VIEWER", // Default role
    },
  });

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Save refresh token to database
  await db.refreshToken.create({
     data: {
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

/**
 * Login a user
 */
export async function loginUser(email: string, password: string) {
  // Find user
  const user = await db.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User not found",
    });
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid password",
    });
  }

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Save refresh token to database
  await db.refreshToken.create({
    data:  {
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

/**
 * Refresh access token
 */
export async function refreshAccessToken(token: string) {
  // Find refresh token in database
  const refreshTokenRecord = await db.refreshToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!refreshTokenRecord) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid refresh token",
    });
  }

  // Check if token is expired
  if (new Date() > refreshTokenRecord.expires) {
    // Delete expired token
    await db.refreshToken.delete({
      where: { id: refreshTokenRecord.id },
    });
    
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Refresh token expired",
    });
  }

  // Generate new access token
  const accessToken = generateAccessToken(refreshTokenRecord.user);

  return {
    accessToken,
  };
}

/**
 * Logout a user
 */
export async function logoutUser(userId: string, refreshToken: string) {
  // Delete refresh token from database
  await db.refreshToken.deleteMany({
    where: {
      userId,
      token: refreshToken,
    },
  });

  return true;
}

/**
 * Get user by id
 */
export async function getUserById(id: string) {
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User not found",
    });
  }

  return user;
}

/**
 * Update user
 */
export async function updateUser(id: string, data: { firstName?: string; lastName?: string }) {
  const user = await db.user.update({
    where: { id },
    data,
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      createdAt: true,
    },
  });

  return user;
}

/**
 * Change password
 */
export async function changePassword(id: string, currentPassword: string, newPassword: string) {
  // Get user
  const user = await db.user.findUnique({
    where: { id },
  });

  if (!user) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User not found",
    });
  }

  // Verify current password
  const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);

  if (!isPasswordValid) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid current password",
    });
  }

  // Hash new password
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(newPassword, salt);

  // Update password
  await db.user.update({
    where: { id },
    data: {
      passwordHash
    }
  });

  return true;
}