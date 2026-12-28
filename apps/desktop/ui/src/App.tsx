import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { ToastProvider } from "@/components/ui/Toast";
import { ApprovalQueuePage } from "@/pages/ApprovalQueuePage";
import { DevComponentsPage } from "@/pages/DevComponentsPage";
import { HomePage } from "@/pages/HomePage";
import { ListingPage } from "@/pages/ListingPage";
import { ProductsProfitPage } from "@/pages/ProductsProfitPage";
import { QuestionsPage } from "@/pages/QuestionsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { SetupWizardPage } from "@/pages/SetupWizardPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/kurulum" element={<SetupWizardPage />} />
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/urunler" element={<ProductsProfitPage />} />
              <Route path="/listeleme" element={<ListingPage />} />
              <Route path="/sorular" element={<QuestionsPage />} />
              <Route path="/onay-kuyrugu" element={<ApprovalQueuePage />} />
              <Route path="/ayarlar" element={<SettingsPage />} />
              {import.meta.env.DEV && (
                <Route path="/dev/bilesenler" element={<DevComponentsPage />} />
              )}
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
