import { ArrowLeft } from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';

interface UpcomingModulePageProps {
  title: string;
  phase: string;
  summary: string;
  plannedFeatures: string[];
  databaseTables: string[];
}

export const UpcomingModulePage: React.FC<UpcomingModulePageProps> = ({
  title,
  phase,
  summary,
  plannedFeatures,
  databaseTables,
}) => {
  return (
    <div className="rounded-xl border border-[#E4E7E4] bg-white p-8">
      <div className="text-xs font-medium text-[#15803D]">{phase}</div>
      <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#18221B]">
        {title}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5C665E]">
        {summary}
      </p>

      <div className="mt-6 grid gap-6 border-t border-[#E4E7E4] pt-6 sm:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold text-[#18221B]">
            Cakupan Fitur yang Dijadwalkan
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-sm text-[#3A443D] list-disc list-inside">
            {plannedFeatures.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#18221B]">
            Tabel SQLite yang Sudah Disiapkan
          </h3>
          <ul className="mt-2.5 space-y-1.5 font-mono text-xs text-[#3A443D]">
            {databaseTables.map((tbl) => (
              <li key={tbl}>{tbl}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-8 border-t border-[#E4E7E4] pt-5">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
};
