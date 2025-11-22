import { deleteCookie } from 'cookies-next';

export const logout = () => {
  // Clear localStorage tokens
  if (typeof window !== 'undefined') {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }
  
  // Clear cookies
  deleteCookie('accessToken');
  deleteCookie('refreshToken');
};