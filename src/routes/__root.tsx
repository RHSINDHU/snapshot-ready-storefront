import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, useLocation, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CartProvider } from "@/lib/cart";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { CartDrawer } from "@/components/store/CartDrawer";
import { Toaster } from "@/components/ui/sonner";
import { CatalogProvider, catalogOptions } from '@/lib/catalog';
import { supabase } from '@/integrations/supabase/client';

function NotFoundComponent() {
  return (
    <main className="flex min-h-[65vh] items-center justify-center px-6 py-24 text-center">
      <div className="max-w-lg">
        <p className="eyebrow text-gold">404 · A little lost</p>
        <h1 className="editorial-title mt-5 text-6xl sm:text-7xl">This page has slipped away.</h1>
        <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-muted-foreground">The page you’re looking for doesn’t exist or has moved. Let us take you somewhere beautiful instead.</p>
        <Link to="/" className="luxury-button mt-8">Return home</Link>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return (
    <main className="flex min-h-[65vh] items-center justify-center px-6 py-24 text-center">
      <div className="max-w-lg">
        <p className="eyebrow text-gold">A moment, please</p>
        <h1 className="editorial-title mt-5 text-5xl">This page didn’t load beautifully.</h1>
        <p className="mt-5 text-sm leading-7 text-muted-foreground">Something went wrong on our end. Please try again or return home.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button onClick={() => { router.invalidate(); reset(); }} className="luxury-button">Try again</button>
          <Link to="/" className="luxury-button-outline">Go home</Link>
        </div>
      </div>
    </main>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogOptions()).then(() => undefined),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ALORII | Everyday Elegance, Beautifully Curated" },
      { name: "description", content: "Discover timeless jewellery, accessories and lifestyle pieces, thoughtfully curated by ALORII." },
      { name: "author", content: "ALORII" },
      { property: "og:title", content: "ALORII | Everyday Elegance" },
      { property: "og:description", content: "Timeless pieces designed to elevate your everyday style." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Manrope:wght@400;500;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="en"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const path = useLocation({ select: location => location.pathname });
  const admin = path === '/auth' || path === '/admin' || path.startsWith('/admin/');
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (!['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED'].includes(event)) return;
      if (event === 'SIGNED_OUT') { void queryClient.cancelQueries(); queryClient.clear(); }
      void router.invalidate();
      if (event !== 'SIGNED_OUT') void queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient, router]);
  return (
    <QueryClientProvider client={queryClient}>
      <CatalogProvider><CartProvider>
        {!admin && <Header />}
        <Outlet />
        {!admin && <Footer />}
        {!admin && <CartDrawer />}
        <Toaster position="bottom-center" />
      </CartProvider></CatalogProvider>
    </QueryClientProvider>
  );
}
