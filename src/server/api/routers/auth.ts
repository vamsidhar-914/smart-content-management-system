import { z } from "zod";
import { 
  registerUser, 
  loginUser, 
  refreshAccessToken, 
  logoutUser 
} from "../../services/authService";
import { router, publicProcedure, protectedProcedure } from "../trpc";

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
    const foundUser = await ctx.db.user.findFirst({
        where: { id: ctx.user.id }
    })
    
      return {
        user: foundUser ?? ctx.user,
      };
    }),
});