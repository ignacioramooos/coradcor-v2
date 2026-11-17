import { RouteMeta } from "@/components/echo/RouteMeta";
import { Suspense, lazy } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useThemeInit } from "@/hooks/use-theme-init";
import RoleRedirect from "./components/echo/RoleRedirect.tsx";
import ProtectedRoute from "./components/echo/ProtectedRoute.tsx";
import ErrorBoundary from "./components/echo/ErrorBoundary.tsx";
import OAuthRedirectGuard from "./components/echo/OAuthRedirectGuard.tsx";
import Index from "./pages/Index.tsx";

const Philosophy = lazy(() => import("./pages/Philosophy.tsx"));
const About = lazy(() => import("./pages/About.tsx"));
const AuraChat = lazy(() => import("./pages/AuraChat.tsx"));
const AuthCallback = lazy(() => import("./pages/AuthCallback.tsx"));
const Breathe = lazy(() => import("./pages/Breathe.tsx"));
const ChatNew = lazy(() => import("./pages/ChatNew.tsx"));
const ChatRoom = lazy(() => import("./pages/ChatRoom.tsx"));
const DashboardRoom = lazy(() => import("./pages/DashboardRoom.tsx"));
const Formation = lazy(() => import("./pages/Formation.tsx"));
const Journal = lazy(() => import("./pages/Journal.tsx"));
const Letters = lazy(() => import("./pages/Letters.tsx"));
const ListenerDashboard = lazy(() => import("./pages/ListenerDashboard.tsx"));
const ListenerSignup = lazy(() => import("./pages/ListenerSignup.tsx"));
const ListenQueue = lazy(() => import("./pages/ListenQueue.tsx"));
const Login = lazy(() => import("./pages/Login.tsx"));
const MemoryShelfPage = lazy(() => import("./pages/MemoryShelf.tsx"));
const Moderation = lazy(() => import("./pages/Moderation.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const Onboarding = lazy(() => import("./pages/Onboarding.tsx"));
const PatternsPage = lazy(() => import("./pages/Patterns.tsx"));
const Privacy = lazy(() => import("./pages/Privacy.tsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.tsx"));
const SeekerDashboard = lazy(() => import("./pages/SeekerDashboard.tsx"));
const SeekerSignup = lazy(() => import("./pages/SeekerSignup.tsx"));
const Settings = lazy(() => import("./pages/Settings.tsx"));
const Terms = lazy(() => import("./pages/Terms.tsx"));
const Why = lazy(() => import("./pages/Why.tsx"));
const Report2026 = lazy(() => import("./pages/Report2026.tsx"));
const Resources = lazy(() => import("./pages/Resources.tsx"));
const Invite = lazy(() => import("./pages/Invite.tsx"));
const ThankYou = lazy(() => import("./pages/ThankYou.tsx"));

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-background px-4">
    <div className="echo-paper w-full max-w-sm rounded-[28px] border border-border px-6 py-7 text-center">
      <p className="font-display text-[30px] italic text-foreground">Cor ad Cor</p>
      <p className="mt-2 font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
        Opening the room
      </p>
    </div>
  </div>
);

const AppInner = () => {
  useThemeInit();

  return (
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Suspense fallback={<RouteFallback />}>
          <OAuthRedirectGuard />
          <RouteMeta />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/about" element={<About />} />
            <Route path="/why" element={<Why />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/informe-2026" element={<Report2026 />} />
            <Route path="/informe" element={<Navigate to="/informe-2026" replace />} />
            <Route path="/recursos" element={<Resources />} />
            <Route path="/philosophy" element={<Philosophy />} />
            <Route path="/filosofia" element={<Navigate to="/philosophy" replace />} />
            <Route path="/resources" element={<Navigate to="/recursos" replace />} />
            <Route path="/thanks" element={<ThankYou />} />
            <Route path="/invite" element={<ProtectedRoute><Invite /></ProtectedRoute>} />

            <Route path="/signup/seeker" element={<SeekerSignup />} />
            <Route path="/signup/listener" element={<ListenerSignup />} />
            <Route path="/signup" element={<Navigate to="/signup/seeker" replace />} />
            <Route path="/listener-signup" element={<Navigate to="/signup/listener" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/onboarding" element={<Onboarding />} />

            <Route path="/dashboard/seeker" element={<ProtectedRoute allow={["seeker"]}><SeekerDashboard /></ProtectedRoute>} />
            <Route path="/dashboard/listener" element={<ProtectedRoute allow={["listener"]}><ListenerDashboard /></ProtectedRoute>} />
            <Route path="/dashboard/room" element={<ProtectedRoute><DashboardRoom /></ProtectedRoute>} />
            <Route path="/dashboard/journal" element={<ProtectedRoute><Journal /></ProtectedRoute>} />
            <Route path="/dashboard/letters" element={<ProtectedRoute><Letters /></ProtectedRoute>} />
            <Route path="/dashboard/shelf" element={<ProtectedRoute><MemoryShelfPage /></ProtectedRoute>} />
            <Route path="/dashboard/patterns" element={<ProtectedRoute><PatternsPage /></ProtectedRoute>} />
            <Route path="/dashboard/breathe" element={<ProtectedRoute><Breathe /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><RoleRedirect /></ProtectedRoute>} />

            {/* Legacy / shorthand aliases */}
            <Route path="/letters" element={<Navigate to="/dashboard/letters" replace />} />
            <Route path="/journal" element={<Navigate to="/dashboard/journal" replace />} />
            <Route path="/shelf" element={<Navigate to="/dashboard/shelf" replace />} />
            <Route path="/memory-shelf" element={<Navigate to="/dashboard/shelf" replace />} />
            <Route path="/patterns" element={<Navigate to="/dashboard/patterns" replace />} />
            <Route path="/breathe" element={<Navigate to="/dashboard/breathe" replace />} />
            <Route path="/room" element={<Navigate to="/dashboard/room" replace />} />

            <Route path="/formation" element={<ProtectedRoute allow={["listener"]}><Formation /></ProtectedRoute>} />
            <Route path="/listen" element={<ProtectedRoute allow={["listener"]}><ListenQueue /></ProtectedRoute>} />

            <Route path="/chat/new" element={<ProtectedRoute><ChatNew /></ProtectedRoute>} />
            <Route path="/chat/:sessionId" element={<ProtectedRoute><ChatRoom /></ProtectedRoute>} />
            <Route path="/aura" element={<ProtectedRoute><AuraChat /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/mod" element={<ProtectedRoute allow={["listener"]}><Moderation /></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  );
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AppInner />
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
