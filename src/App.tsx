import { Suspense, lazy } from "react";
import { Analytics } from "@vercel/analytics/react";
import { AppProvider, useRoute } from "./store";
import { SiteNav } from "./components/site";
import Landing from "./pages/Landing";

const PublicProfile = lazy(() => import("./pages/PublicProfile"));
const About = lazy(() => import("./pages/About"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Dashboard = lazy(() => import("./pages/dashboard/Dashboard"));
const Auth = lazy(() => import("./pages/Auth"));

function PageFallback() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#EEF3F6]">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#0A1424]/20 border-t-[#0A1424]" />
    </div>
  );
}

function Router() {
  const route = useRoute();
  const [first, second] = route.segments;

  if (first === "dashboard") {
    return (
      <Suspense fallback={<PageFallback />}>
        <Dashboard section={second ?? "overview"} />
      </Suspense>
    );
  }
  if (first === "login") {
    return (
      <Suspense fallback={<PageFallback />}>
        <Auth initialMode="login" />
      </Suspense>
    );
  }
  if (first === "signup") {
    return (
      <Suspense fallback={<PageFallback />}>
        <Auth initialMode="signup" />
      </Suspense>
    );
  }
  if (first === "u" && second && route.segments.length === 2) {
    return (
      <Suspense fallback={<PageFallback />}>
        <PublicProfile handle={second} />
      </Suspense>
    );
  }

  if (first === "about") {
    return (
      <div className="min-h-screen">
        <SiteNav current="/about" />
        <main className="-mt-[76px]">
          <Suspense fallback={<PageFallback />}>
            <About />
          </Suspense>
        </main>
      </div>
    );
  }

  if (first === "privacy") {
    return (
      <div className="min-h-screen">
        <SiteNav current="/privacy" />
        <main className="-mt-[76px]">
          <Suspense fallback={<PageFallback />}>
            <Privacy />
          </Suspense>
        </main>
      </div>
    );
  }

  // Direct username profile route: https://shoblink.me/rafi
  if (first) {
    const rawHandle = route.segments.length === 1 ? first : route.segments.join("/");
    return (
      <Suspense fallback={<PageFallback />}>
        <PublicProfile handle={rawHandle} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen">
      <SiteNav current="/" />
      <main className="-mt-[76px]">
        <Landing />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Router />
      <Analytics />
    </AppProvider>
  );
}
