import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function PageHeader({
  title,
  titleNote,
  description,
  backHref,
  actions,
}: {
  title: string;
  /** Next to the title, smaller: the dates the page is about */
  titleNote?: string;
  description?: string;
  backHref?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="space-y-3">
      {backHref && (
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900">
          <ArrowLeft className="size-4" aria-hidden /> Back
        </Link>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl">
            {title}
            {titleNote && <span className="ml-2 text-base font-normal whitespace-nowrap text-gray-500 sm:text-lg">({titleNote})</span>}
          </h1>
          {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2 sm:max-w-[75%] sm:justify-end">{actions}</div>}
      </div>
    </header>
  );
}
