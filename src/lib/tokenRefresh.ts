import { api } from "~/trpc/react";

/**
 * Token refresh utility
 * 
 * This function handles refreshing an expired access token using the refresh token.
 * It returns a new access token if successful, or null if the refresh failed.
 */
export const refreshAccessToken = async (): Promise<string | null> => {
  try {
    const refreshToken = localStorage.getItem("refreshToken");
    
    if (!refreshToken) {
      console.error("No refresh token available");
      return null;
    }
    
    // Use the correct method for mutations in tRPC
    const response = await fetch('/api/trpc/auth.refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        json: { refreshToken }
      })
    });
    
    const result = await response.json();
    
    if (result.result?.data?.json?.accessToken) {
      const newAccessToken = result.result.data.json.accessToken;
      localStorage.setItem("accessToken", newAccessToken);
      return newAccessToken;
    }
    
    return null;
  } catch (error) {
    console.error("Failed to refresh access token:", error);
    return null;
  }
};

/**
 * Get authentication headers for API requests
 * 
 * This function retrieves the current access token from localStorage
 * and returns it in the format needed for authorization headers.
 */
export const getAuthHeaders = (): Headers => {
  const headers = new Headers();
  
  const accessToken = localStorage.getItem("accessToken");
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  
  return headers;
};