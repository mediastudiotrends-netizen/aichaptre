import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { Toaster } from "sonner";
import { Cat } from "lucide-react";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-primary/10 text-primary">
          <Cat className="h-14 w-14" />
        </div>
        <h1 className="mt-4 text-3xl font-bold">404</h1>
        <p className="mt-2 text-muted-foreground">بنسون لم يجد هذه الصفحة</p>
        <a href="/" className="mt-6 inline-flex rounded-full bg-primary px-5 py-2.5 text-primary-foreground">الرئيسية</a>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "root" }); }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="text-6xl">😿</div>
        <h1 className="mt-4 text-xl font-semibold">حدث خطأ</h1>
        <button onClick={() => { router.invalidate(); reset(); }} className="mt-4 rounded-full bg-primary px-5 py-2.5 text-primary-foreground">حاول مرة أخرى</button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "AI chaptr — منصة الذكاء الاصطناعي الآمنة للأطفال" },
      { name: "description", content: "AI chaptr: منصة ذكاء اصطناعي آمنة للأطفال. دردش مع بنسون، أنشئ صوراً، تعلّم بالمرح. بدون تتبع، محمي للأسرة." },
      { property: "og:title", content: "AI chaptr — منصة الذكاء الاصطناعي الآمنة للأطفال" },
      { property: "og:description", content: "AI chaptr: منصة ذكاء اصطناعي آمنة للأطفال. دردش مع بنسون، أنشئ صوراً، تعلّم بالمرح. بدون تتبع، محمي للأسرة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "AI chaptr — منصة الذكاء الاصطناعي الآمنة للأطفال" },
      { name: "twitter:description", content: "AI chaptr: منصة ذكاء اصطناعي آمنة للأطفال. دردش مع بنسون، أنشئ صوراً، تعلّم بالمرح. بدون تتبع، محمي للأسرة." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/72de5ae6-97de-4e73-95b9-f893351a5380/id-preview-7ec6e9d6--d98d2578-a9fc-4807-bea5-5c0df6c6e782.lovable.app-1784129976500.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/72de5ae6-97de-4e73-95b9-f893351a5380/id-preview-7ec6e9d6--d98d2578-a9fc-4807-bea5-5c0df6c6e782.lovable.app-1784129976500.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;600;700;800&family=Comic+Neue:wght@400;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <I18nProvider>
          <Outlet />
          <Toaster position="top-center" richColors />
        </I18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
