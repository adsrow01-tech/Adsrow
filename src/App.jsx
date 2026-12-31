import React, { Suspense } from "react";
import { matchPath, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { applyMetadata } from "./lib/routeHead.mjs";
import Layout from "./components/Layout";
import LoadingScreen from "./components/LoadingScreen";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { getCurrentPath } from "./lib/redirect";
import { lazyRoute } from "./lib/lazyRoute";
import { isCurrentUserAdmin } from "./lib/adminData";
import "./styles/non-home-mobile.css";

const HomePage = lazyRoute(() => import("./pages/HomePage"));
const AboutPage = lazyRoute(() => import("./pages/AboutPage"));
const Marketplace = lazyRoute(() => import("./pages/Marketplace"));
const NetworkPage = lazyRoute(() => import("./pages/NetworkPage"));
const HowItWorksPage = lazyRoute(() => import("./pages/HowItWorksPage"));
const WhyAdsrowPage = lazyRoute(() => import("./pages/WhyAdsrowPage"));
const FaqsPage = lazyRoute(() => import("./pages/FaqsPage"));
const HostAScreenPage = lazyRoute(() => import("./pages/HostAScreenPage"));
const ContactPage = lazyRoute(() => import("./pages/ContactPage"));
const LoginPage = lazyRoute(() => import("./pages/AuthPages").then(({ LoginPage: component }) => ({ default: component })));
const SignupPage = lazyRoute(() => import("./pages/AuthPages").then(({ SignupPage: component }) => ({ default: component })));
const OAuthCallbackPage = lazyRoute(() => import("./pages/OAuthCallbackPage"));
const ForgotPasswordPage = lazyRoute(() => import("./pages/AuthRecoveryPages").then(({ ForgotPasswordPage: component }) => ({ default: component })));
const ResetPasswordPage = lazyRoute(() => import("./pages/AuthRecoveryPages").then(({ ResetPasswordPage: component }) => ({ default: component })));
const PrivacyPage = lazyRoute(() => import("./pages/LegalPages").then(({ PrivacyPage: component }) => ({ default: component })));
const RefundPolicyPage = lazyRoute(() => import("./pages/LegalPages").then(({ RefundPolicyPage: component }) => ({ default: component })));
const TermsPage = lazyRoute(() => import("./pages/LegalPages").then(({ TermsPage: component }) => ({ default: component })));
const DashboardPage = lazyRoute(() => import("./pages/DashboardPage"));
const NotFoundPage = lazyRoute(() => import("./pages/NotFoundPage"));
const BlogArticlePage = lazyRoute(() => import("./pages/BlogPage").then(({ BlogArticlePage: component }) => ({ default: component })));
const BlogPage = lazyRoute(() => import("./pages/BlogPage").then(({ BlogPage: component }) => ({ default: component })));
const AdminPage = lazyRoute(() => import("./pages/AdminPages").then(({ ProtectedAdminPage: component }) => ({ default: component })));

class AppErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="loading-screen" role="alert">
        <div className="loading-screen-content">
          <img className="loading-screen-logo" src="/brand/adsrow-logo-primary.png" alt="Adsrow" width={180} height={39} />
          <p className="loading-screen-error">We couldn't load Adsrow right now.</p>
          <button className="loading-screen-retry" type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </div>
    );
  }
}

function LegacyPartnerFormRedirect() {
  const location = useLocation();
  return <Navigate to={`/contact${location.search}`} replace />;
}

function LegacyLocationsRedirect() {
  const location = useLocation();
  return <Navigate to={`/network${location.search}`} replace />;
}

function LegacyAdvertiseRedirect() {
  const location = useLocation();
  return <Navigate to={`/contact${location.search || "?type=advertiser"}`} replace />;
}

function LegacyPackagesRedirect() {
  const location = useLocation();
  return <Navigate to={`/properties${location.search}${location.hash}`} replace />;
}

// Wait for session restoration only on account routes. Authorization stays
// in the protected pages, independently of this initialization boundary.
function SessionBoundary() {
  const { loading } = useAuth();
  return loading ? <LoadingScreen /> : <Outlet />;
}

function ProtectedDashboardPage() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [isAdmin, setIsAdmin] = React.useState(null);
  React.useEffect(() => {
    if (!user?.id || !user.email_confirmed_at) {
      setIsAdmin(null);
      return undefined;
    }
    let current = true;
    isCurrentUserAdmin().then((result) => { if (current) setIsAdmin(result); });
    return () => { current = false; };
  }, [user?.id, user?.email_confirmed_at]);
  if (loading) return <section className="section"><div className="container"><p>Checking your account…</p></div></section>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(getCurrentPath(location))}`} replace />;
  if (!user.email_confirmed_at) return <Navigate to={`/login?message=${encodeURIComponent("Please verify your email before opening the dashboard.")}`} replace />;
  if (isAdmin === null) return <section className="section"><div className="container"><p>Checking your account…</p></div></section>;
  if (isAdmin) return <Navigate to="/admin" replace />;
  return <DashboardPage />;
}

export default function App() {
  return (
    <AppErrorBoundary>
      {/* Keep session updates inside the hydrating boundary so they cannot
          replace the static DOM while the initial route chunk loads. */}
      <Suspense fallback={<LoadingScreen />}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </Suspense>
    </AppErrorBoundary>
  );
}

function AppRoutes() {
  const { pathname } = useLocation();
  React.useLayoutEffect(() => {
    // The article component owns its data-dependent head, including pending state.
    if (!matchPath("/blog/:slug", pathname)) applyMetadata(pathname);
  }, [pathname]);

  return (
      <Routes>
        <Route element={<SessionBoundary />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>
        <Route path="/partner-form" element={<LegacyPartnerFormRedirect />} />
        <Route element={<Layout />}>
        <Route element={<SessionBoundary />}>
          <Route path="/auth/callback" element={<OAuthCallbackPage />} />
          <Route path="/dashboard" element={<ProtectedDashboardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/packages" element={<LegacyPackagesRedirect />} />
        <Route path="/properties/:slug" element={<Navigate replace to="/properties/" />} />
        {["/properties", "/cart"].map(path => <Route key={path} path={path} element={<Marketplace />} />)}
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogArticlePage />} />
        <Route path="/package-comparison" element={<LegacyPackagesRedirect />} />
        <Route path="/network" element={<NetworkPage />} />
        <Route path="/locations" element={<LegacyLocationsRedirect />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/why-adsrow" element={<WhyAdsrowPage />} />
        <Route path="/faqs" element={<FaqsPage />} />
        <Route path="/advertise" element={<LegacyAdvertiseRedirect />} />
        <Route path="/advertise/enquiry" element={<LegacyPartnerFormRedirect />} />
        <Route path="/host-a-screen" element={<HostAScreenPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/refund-policy" element={<RefundPolicyPage />} />
        <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
  );
}

const lazyRoutes = [
  HomePage, AboutPage, Marketplace, NetworkPage, HowItWorksPage,
  WhyAdsrowPage, FaqsPage, HostAScreenPage, ContactPage, LoginPage, SignupPage,
  ForgotPasswordPage, ResetPasswordPage, PrivacyPage, RefundPolicyPage, OAuthCallbackPage,
  TermsPage, DashboardPage, NotFoundPage, BlogArticlePage, BlogPage, AdminPage,
];

export function preloadAppRoutes() {
  return Promise.all(lazyRoutes.map((route) => route.preload()));
}
