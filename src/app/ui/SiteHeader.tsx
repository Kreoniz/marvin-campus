import type { ReactNode } from 'react';

export default function SiteHeader({
  vucOnly = false,
  viewControl,
  settingsControl,
  dates,
}: {
  vucOnly?: boolean;
  viewControl?: ReactNode;
  settingsControl: ReactNode;
  dates?: ReactNode;
}) {
  return (
    <header className="site-header mb-2 flex items-center gap-3 compact:sticky compact:top-0 compact:z-20 compact:-mx-3 compact:-mt-1 compact:mb-0 compact:min-h-11 compact:flex-nowrap compact:gap-0 compact:border-b compact:border-u-line-soft compact:bg-[var(--u-canvas)] compact:px-1 compact:py-0">
      <a
        className="brand flex items-center gap-2 no-underline compact:gap-1 compact:min-h-11 compact:min-w-9 compact:justify-center"
        href="/"
        aria-label="Кампус, главная"
      >
        <img
          className="brand-avatar size-10 shrink-0 object-contain compact:size-7"
          src="/assets/mascot-mint-head-v1.webp"
          width="60"
          height="60"
          alt=""
        />
        <span className="flex items-center gap-3 compact:max-[490px]:hidden">
          <span className="brand-name whitespace-nowrap text-[22px] font-extrabold tracking-[-1px] compact:text-lg compact:tracking-[-0.7px]">
            Кампус
          </span>
        </span>
      </a>
      <nav
        className="ml-2 flex items-center gap-3 text-sm max-[1000px]:hidden"
        aria-label="Разделы расписаний"
      >
        <a
          href="/"
          aria-current={!vucOnly ? 'page' : undefined}
          className={!vucOnly ? 'font-semibold' : 'text-u-muted'}
        >
          Расписания
        </a>
        <a
          href="/vuc"
          aria-current={vucOnly ? 'page' : undefined}
          className={vucOnly ? 'font-semibold' : 'text-u-muted'}
        >
          ВУЦ
        </a>
      </nav>
      <div className="ml-auto flex shrink-0 items-center compact:mr-auto">
        {viewControl}
      </div>
      <div className="header-actions flex shrink-0 items-center gap-0">
        {settingsControl}
      </div>
      {dates}
    </header>
  );
}
