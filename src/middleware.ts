import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/letterhead(.*)",
  "/labs(.*)",
  "/projects(.*)",
  "/clients(.*)",
  "/employees(.*)",
  "/documents(.*)",
  "/activity(.*)",
  "/settings(.*)",
  "/api/me(.*)",
  "/api/clients(.*)",
  "/api/employees(.*)",
  "/api/projects(.*)",
  "/api/tasks(.*)",
  "/api/documents(.*)",
  "/api/notifications(.*)",
  "/api/activity(.*)",
  "/api/settings(.*)",
  "/api/labs",
  "/api/letterheads(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
