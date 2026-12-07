import AlumniSqlForm from "@/components/forms/AlumniSqlForm";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";

export default function AlumniRegistrationPage() {
  return (
    <div className="min-h-screen w-full bg-white dark:bg-gray-950">
      <div className="fixed bottom-5 right-5 z-50 rounded-full shadow-lg ring-1 ring-black/5 dark:ring-white/10 sm:bottom-6 sm:right-6">
        <ThemeToggleButton />
      </div>
      <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
        <AlumniSqlForm excludeAdminStep={true} />
      </div>
    </div>
  );
}
