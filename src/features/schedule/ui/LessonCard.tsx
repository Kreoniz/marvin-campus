import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import Sheet from '../../../shared/ui/Sheet.tsx';
import { Popover } from 'unlikely-ui/popover';
import { Badge } from 'unlikely-ui/badge';
import { Button } from 'unlikely-ui/button';
import {
  eventMemberLessons,
  type LessonBlock,
} from '../../../lib/lesson-layout.ts';
import { lessonColor, type GroupColors } from '../../../lib/colors.ts';
import { isMilitaryPreparation, lessonKind } from '../../../lib/lesson-kind.ts';
import { lessonGroupLabel } from '../../../lib/subgroups.ts';
import { lessonKey } from '../../../lib/domain.ts';
import type {
  Lesson,
  Selection,
  Subgroup,
  ScheduleKind,
} from '../../../lib/types.ts';
import {
  isGroup,
  scheduleKey,
  selectionKind,
  kindLabel,
  kindIcon,
} from '../../../lib/schedule-ref.ts';
import { timeLabel } from '../../../lib/dates.ts';
import { track } from '../../../lib/analytics.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import { participantClasses } from './participant-style.ts';
import { compactAudience } from '../model/lesson-audience.ts';
import {
  LessonRoom,
  LessonTeachers,
  LessonTeacherSources,
} from '../../resources/LessonResources.tsx';
import { useResourceInspector } from '../../resources/ResourceInspector.tsx';
import LessonDocument from '../../resources/LessonDocument.tsx';
import MilitaryPreview from '../../resources/MilitaryPreview.tsx';
import MilitaryInline from '../../resources/MilitaryInline.tsx';

interface LessonCardProps {
  block: LessonBlock;
  colors: GroupColors;
  subgroupCatalog?: Record<number, Subgroup[]>;
  style: CSSProperties;
  spotlightIds?: string[];
  hiddenKinds?: ScheduleKind[];
  presentationOwner?: Selection;
  compact?: boolean;
  headed?: boolean;
  axisStart?: boolean;
  eventKey?: string;
  face?: ReactNode;
  linkedTo?: string;
  sheet?: boolean;
  timing?: 'Сейчас' | 'Далее';
}

const lessonDate = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const compactPopupQuery =
  '(max-width: 700px), (max-width: 1000px) and (max-height: 500px)';

export default function LessonCard({
  block,
  colors,
  subgroupCatalog = {},
  style,
  spotlightIds = [],
  hiddenKinds = [],
  presentationOwner,
  compact = false,
  headed = false,
  axisStart = false,
  eventKey,
  face,
  linkedTo,
  sheet = false,
  timing,
}: LessonCardProps) {
  const { lesson } = block;
  const { openResource, presentation } = useResourceInspector();
  const { label: sourceLabel, orderedMembers } = presentation;
  const members = orderedMembers(block.members);
  const cardTrigger = useRef<HTMLButtonElement>(null);
  const renderedIdentity = useRef(block.identity);
  useLayoutEffect(() => {
    const changed = renderedIdentity.current !== block.identity;
    renderedIdentity.current = block.identity;
    if (!changed || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    const animation = cardTrigger.current?.animate(
      [{ opacity: 0.78 }, { opacity: 1 }],
      { duration: 150, easing: 'ease-out' },
    );
    return () => animation?.cancel();
  }, [block.identity]);
  const popover = useRef<HTMLDivElement>(null);
  const resourceAction = useRef(false);
  const focusLeft = useRef(false);
  const surfaceMembers = members.filter(
    (member) => !hiddenKinds.includes(selectionKind(member)),
  );
  const primaryMember =
    presentationOwner ?? surfaceMembers[0] ?? block.members[0];
  const resourceKind = selectionKind(primaryMember);
  const resourceSurface =
    resourceKind === 'lecturer' || resourceKind === 'auditorium';
  const shared = surfaceMembers.length > 1;
  const sharedEvent = members.length > 1;
  const allGroups = members.every(isGroup);
  const hasGroup = members.some(isGroup);
  const events = block.parallel ?? [lesson];
  const military =
    hasGroup && events.some((event) => isMilitaryPreparation(event.subject));
  const audience = compactAudience(events);
  const badges = [
    ...new Map(
      events.flatMap((event) => {
        const kind = lessonKind(event.kind);
        return kind ? [[kind.label, kind] as const] : [];
      }),
    ).values(),
  ];
  const room = (event: Lesson) =>
    event.remote ? 'Онлайн' : event.room.trim() || 'Аудитория не указана';
  const place = [...new Set(events.map(room))].join(' / ');
  function groupLabel(group: Selection, event?: Lesson) {
    return lessonGroupLabel(
      group,
      eventMemberLessons(block, scheduleKey(group), event),
      isGroup(group) ? (subgroupCatalog[group.id] ?? []) : [],
    );
  }
  const savedMember = (group: Selection) =>
    block.staleMembers.includes(scheduleKey(group));
  function chipStyle(group: Selection, inCard = false) {
    return {
      '--chip': lessonColor(
        colors[scheduleKey(group)] ?? 0,
        memberDimmed(group, inCard),
      ),
    } as CSSProperties;
  }
  const labels = members
    .map(
      (group) =>
        `${group.kind === 'vuc' ? sourceLabel(group) : groupLabel(group)}${savedMember(group) ? ' (сохранённые данные)' : ''}`,
    )
    .join(', ');
  const saved = block.staleMembers.length > 0;
  const allSaved = surfaceMembers.every(savedMember);
  const spotlights = surfaceMembers.filter((member) =>
    spotlightIds.includes(scheduleKey(member)),
  );
  const spotlight = spotlights.length > 0;
  const long = lesson.end - lesson.start >= 240;
  const [memberCapacity, setMemberCapacity] = useState(1);
  const [memberColumns, setMemberColumns] = useState(1);
  const [inlineEntries, setInlineEntries] = useState(0);
  // Use the selected lecturer's identity, not free-form teacher metadata.
  const lecturer =
    !block.parallel && !military
      ? surfaceMembers.find((m) => m.kind === 'lecturer')
      : undefined;
  const group = lecturer ? surfaceMembers.find(isGroup) : undefined;
  const lecturerAudience = group ? groupLabel(group) : audience;
  const repeatsHeading =
    headed && group && lecturerAudience === sourceLabel(primaryMember);
  const extra = surfaceMembers.length - (group ? 2 : 1);
  const needsSectors = !face && shared && !lecturer;
  const memberMetrics = needsSectors
    ? surfaceMembers.map((member) => ({
        label: groupLabel(member),
        saved: savedMember(member),
        group: isGroup(member),
      }))
    : [];
  const metricsKey = needsSectors ? JSON.stringify(memberMetrics) : '';
  useLayoutEffect(() => {
    const trigger = cardTrigger.current;
    if (!trigger || !needsSectors) return;
    const metrics: typeof memberMetrics = JSON.parse(metricsKey);
    const context = document.createElement('canvas').getContext('2d');
    const measure = () => {
      if (!trigger.isConnected) return;
      const width = trigger.clientWidth - 10;
      const height = trigger.clientHeight;
      if (context)
        context.font = `600 11px ${getComputedStyle(trigger).fontFamily}`;
      // Names own full-width sectors. Short group codes may wrap at the
      // hyphen; long resource names get wider sectors, with all members in details.
      const minimum = Math.max(
        44,
        ...metrics
          .slice(0, 3)
          .map((member) =>
            member.group
              ? Math.min(
                  64,
                  Math.ceil(
                    Math.max(
                      ...member.label
                        .split(/[-\s]/u)
                        .map(
                          (part) =>
                            context?.measureText(part).width ?? part.length * 7,
                        ),
                    ),
                  ) +
                    6 +
                    (member.saved ? 10 : 0),
                )
              : 72,
          ),
      );
      const columns = Math.max(
        1,
        Math.min(3, metrics.length, Math.floor(width / minimum)),
      );
      const rows = height >= 440 ? 2 : 1;
      const slots = columns * rows;
      setMemberColumns(columns);
      setMemberCapacity(
        Math.max(
          1,
          Math.min(metrics.length, slots - (metrics.length > slots ? 1 : 0)),
        ),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(trigger);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [needsSectors, metricsKey]);
  const visibleMembers = surfaceMembers.slice(0, memberCapacity);
  const dimmed = spotlightIds.length > 0 && !spotlight;
  const hiddenMembers = surfaceMembers.filter(
    (member) => !visibleMembers.includes(member),
  );
  const hiddenSaved = hiddenMembers.some(savedMember);
  const remote = events.every((event) => event.remote);
  const groupCard =
    !shared && !military && !long && !block.parallel && isGroup(primaryMember);
  const cardLabel = groupCard ? groupLabel(primaryMember) : '';
  const repeatLabel = headed && cardLabel === sourceLabel(primaryMember);
  const showEnd = axisStart && lesson.end - lesson.start !== 90;
  const kindInHeading = axisStart && !showEnd;
  const accessibleLabel = `${timing ? timing + '. ' : ''}${lessonDate.format(new Date(lesson.date))} ${sharedEvent ? (allGroups ? 'Общая пара: ' : 'Одно занятие в нескольких расписаниях: ') : ''}${labels}, ${events.map((event) => `${event.subject}, ${event.kind || 'Тип занятия не указан'}, ${room(event)}`).join('; ')}, ${timeLabel(lesson.start)}–${timeLabel(lesson.end)}${block.parallel ? '. Одновременные занятия одного расписания.' : ''}${spotlight ? `. Подсветка: ${spotlights.map((member) => member.label).join(', ')}.` : ''}`;
  const background = dimmed
    ? block.parallel
      ? 'bg-[repeating-linear-gradient(135deg,var(--lesson-stripe-base)_0_9px,var(--lesson-stripe-accent)_9px_18px)]'
      : shared
        ? 'bg-u-surface'
        : allSaved
          ? 'bg-[color-mix(in_srgb,var(--chip)_90%,var(--u-well))]'
          : 'bg-(--chip)'
    : block.parallel
      ? 'bg-[repeating-linear-gradient(135deg,var(--lesson-stripe-base)_0_9px,var(--lesson-stripe-accent)_9px_18px)]'
      : shared
        ? 'bg-u-surface'
        : allSaved
          ? 'bg-[color-mix(in_srgb,var(--chip)_25%,var(--u-well))]'
          : 'bg-(--chip)';
  const border = dimmed
    ? 'border-u-line'
    : remote
      ? allSaved
        ? 'border-[color-mix(in_srgb,var(--u-muted)_70%,var(--u-well))]'
        : shared
          ? 'border-u-line'
          : 'border-u-ink'
      : allSaved
        ? shared
          ? 'border-[color-mix(in_srgb,var(--u-line)_55%,var(--u-line-soft))]'
          : 'border-(--u-line-soft)'
        : shared
          ? 'border-u-line'
          : 'border-[color-mix(in_srgb,var(--chip)_65%,var(--u-ink))]';
  const memberDimmed = (group: Selection, inCard: boolean) =>
    inCard &&
    spotlightIds.length > 0 &&
    !spotlightIds.includes(scheduleKey(group));
  const participantBackground = (group: Selection, inCard = false) =>
    participantClasses(savedMember(group), memberDimmed(group, inCard));
  const [open, setOpen] = useState(false);
  const [compactPopup, setCompactPopup] = useState(false);
  const [hoverSide, setHoverSide] = useState<'left' | 'right'>();
  useLayoutEffect(() => {
    if (!open) return;
    const size = matchMedia(compactPopupQuery);
    const resize = () => setCompactPopup(size.matches);
    resize();
    size.addEventListener('change', resize);
    return () => size.removeEventListener('change', resize);
  }, [open]);
  // A bundle may split when another source joins one of its events. Keep the
  // user's logical event focused, unless they have moved to another control.
  useLayoutEffect(() => {
    const trigger = cardTrigger.current;
    const content = popover.current;
    return () => {
      if (
        !trigger ||
        resourceAction.current ||
        (document.activeElement !== trigger &&
          !content?.contains(document.activeElement))
      )
        return;
      const region = trigger.closest<HTMLElement>(
        '[data-lesson-region], [role="region"]',
      );
      const keys: string[] = JSON.parse(trigger.dataset.lessonKeys ?? '[]');
      requestAnimationFrame(() => {
        if (
          trigger.isConnected ||
          (document.activeElement !== document.body &&
            document.activeElement?.isConnected)
        )
          return;
        const cards = Array.from(
          region?.querySelectorAll<HTMLButtonElement>('[data-lesson-keys]') ??
            [],
        );
        const matches = (card: HTMLButtonElement, key: string) =>
          (JSON.parse(card.dataset.lessonKeys ?? '[]') as string[]).includes(
            key,
          );
        const next = cards.find((card) =>
          keys.some((key) => matches(card, key)),
        );
        (
          next ??
          region ??
          document.querySelector<HTMLButtonElement>('.add-group')
        )?.focus({ preventScroll: true });
      });
    };
  }, [open]);

  const [hovering, setHovering] = useState(false);
  const pinned = useRef(false);
  function participants(event?: Lesson) {
    return (
      <div className="popover-participants my-2 flex flex-wrap items-center gap-[3px]">
        {members.map((group) => (
          <span
            key={scheduleKey(group)}
            className={`participant-chip inline-flex items-center gap-[3px] rounded-[3px] px-[3px] py-px text-xs leading-[1.2] font-[650] whitespace-nowrap ${participantBackground(group)}`}
            style={chipStyle(group)}
          >
            <Icon name={kindIcon(selectionKind(group))} size={12} />
            {kindLabel(selectionKind(group))}:{' '}
            {group.kind === 'vuc'
              ? sourceLabel(group)
              : groupLabel(group, event)}
            {savedMember(group) && (
              <>
                <Icon name="clock" size={12} />
                <span className="sr-only"> — сохранённые данные</span>
              </>
            )}
          </span>
        ))}
      </div>
    );
  }
  const title = sharedEvent
    ? allGroups
      ? 'Общая пара'
      : group && lecturer && members.length === 2
        ? 'Группа и преподаватель'
        : 'Общее занятие'
    : groupLabel(primaryMember);
  function details() {
    return (
      <>
        {' '}
        <p className="lesson-time my-1 text-base font-bold">
          {timeLabel(lesson.start)}–{timeLabel(lesson.end)}
        </p>
        {events.map((event, index) => (
          <div
            key={`${lessonKey(event)}:${index}`}
            className={`lesson-description ${index > 0 ? 'mt-2 border-t border-(--u-line-soft) pt-2' : ''}`}
          >
            <h3 className="mt-0 mb-[5px] text-[15px] font-[750]">
              {event.subject}
            </h3>
            {block.parallel && participants(event)}
            {(event.audiences?.length || event.audience) && (
              <p className="my-1 text-xs text-u-muted">
                {event.audiences?.join('; ') || event.audience}
              </p>
            )}
            {event.metadataWarnings?.map((warning) => (
              <p className="my-1 text-xs text-u-muted" key={warning}>
                {warning}
              </p>
            ))}
            <p className="my-1">
              {event.kind || 'Тип занятия не указан'} ·{' '}
              <LessonRoom
                lesson={event}
                onOpen={(resource, _trigger, date) => {
                  resourceAction.current = true;
                  setHovering(false);
                  setOpen(false);
                  openResource(resource, cardTrigger.current, date, {
                    eventKey: lessonKey(event),
                    region:
                      cardTrigger.current?.closest<HTMLElement>(
                        '[data-lesson-region], [role="region"]',
                      ) ?? null,
                    popup: popover.current,
                  });
                }}
              />
            </p>
            {(event.teacher || event.teachers?.length) && (
              <p className="my-1">
                <LessonTeachers
                  lesson={event}
                  onOpen={(resource, _trigger, date) => {
                    resourceAction.current = true;
                    setHovering(false);
                    setOpen(false);
                    openResource(resource, cardTrigger.current, date, {
                      eventKey: lessonKey(event),
                      region:
                        cardTrigger.current?.closest<HTMLElement>(
                          '[data-lesson-region], [role="region"]',
                        ) ?? null,
                      popup: popover.current,
                    });
                  }}
                />
              </p>
            )}
            <LessonTeacherSources
              entry={{
                ...block,
                lesson: event,
                memberLessons: Object.fromEntries(
                  block.members.map((member) => [
                    scheduleKey(member),
                    eventMemberLessons(block, scheduleKey(member), event),
                  ]),
                ),
              }}
            />
            <LessonDocument lesson={event} />
          </div>
        ))}
        {military && (
          <MilitaryPreview
            date={lesson.date}
            entriesMode={inlineEntries > 0 ? 'collapsed' : 'open'}
          />
        )}
        {!block.parallel && participants()}
        {saved && (
          <p className="saved-lesson-note mt-2 mb-1 flex items-baseline gap-1 text-[11px] text-u-muted">
            <Icon name="clock" size={13} />
            По сохранённым данным:{' '}
            {block.members
              .filter(savedMember)
              .map((group) => group.label)
              .join(', ')}
            .
          </p>
        )}
        {block.parallel && (
          <p className="common-label my-1 border-t border-(--u-line-soft) pt-2 text-[11px] text-u-muted">
            {events.length} отдельных занятий одного расписания идут
            одновременно. Подробности каждого занятия указаны выше.
          </p>
        )}
        {block.common ? (
          <p className="common-label my-1 border-t border-(--u-line-soft) pt-2 text-[11px] text-u-muted">
            {allGroups
              ? 'Общая пара всех выбранных групп'
              : 'Одно занятие в выбранных расписаниях'}
          </p>
        ) : (
          sharedEvent && (
            <p className="common-label my-1 border-t border-(--u-line-soft) pt-2 text-[11px] text-u-muted">
              {allGroups
                ? `Общая пара ${block.members.length} групп.`
                : `Одно занятие в ${block.members.length} выбранных расписаниях.`}
            </p>
          )
        )}
      </>
    );
  }
  function returnTo() {
    return resourceAction.current || focusLeft.current
      ? false
      : (cardTrigger.current ?? true);
  }
  return (
    <div
      className={`lesson-position absolute z-[2] [container-type:size] ${face || members.every((member) => member.kind === 'vuc') ? '' : 'motion-safe:animate-lesson-appear'}`}
      style={style}
      data-event-key={eventKey}
      data-motion={face ? eventKey : undefined}
      data-source-member={
        presentationOwner ? scheduleKey(presentationOwner) : undefined
      }
      data-popup-open={open ? '' : undefined}
      data-spotlight={spotlight ? '' : undefined}
      data-dimmed={dimmed ? '' : undefined}
    >
      <Popover.Root
        open={!sheet && open}
        onOpenChange={(next, details) => {
          if (sheet) return;
          if (next && !open) setHoverSide(undefined);
          if (details.reason === 'focus-out') focusLeft.current = true;
          if (details.reason === 'trigger-press') {
            // The first click on a hover preview pins it; the second closes it.
            if (!next && !pinned.current) {
              pinned.current = true;
              setHovering(false);
              // Keep controlled open, but accept the press interaction so Base
              // UI enables its focus manager after a patient hover click.
              return;
            }
            pinned.current = next;
            setHovering(false);
          } else if (details.reason === 'trigger-hover') {
            if (!next && pinned.current) {
              details.cancel();
              return;
            }
            if (next) {
              if (
                matchMedia(compactPopupQuery).matches &&
                matchMedia('(hover: hover) and (pointer: fine)').matches
              ) {
                const anchor = cardTrigger.current?.getBoundingClientRect();
                const width = Math.min(440, innerWidth - 24);
                const side =
                  anchor && innerWidth - anchor.right - 23 >= width
                    ? 'right'
                    : anchor && anchor.left - 23 >= width
                      ? 'left'
                      : undefined;
                // A hover preview must leave its press target exposed. When
                // neither side fits, an explicit press uses the bounded popup.
                if (!side) {
                  details.cancel();
                  return;
                }
                setHoverSide(side);
              }
              setHovering(true);
              pinned.current = false;
            }
          }
          if (next) {
            resourceAction.current = false;
            focusLeft.current = false;
          } else {
            setHovering(false);
            pinned.current = false;
          }
          setOpen(next);
        }}
      >
        <Popover.Trigger
          ref={cardTrigger}
          openOnHover={!sheet}
          delay={100}
          closeDelay={120}
          data-lesson-keys={JSON.stringify(
            events.filter((event) => event.id).map(lessonKey),
          )}
          render={
            <button
              type="button"
              aria-label={
                linkedTo
                  ? 'Общая пара с ' + linkedTo + '. ' + accessibleLabel
                  : accessibleLabel
              }
            />
          }
          style={
            {
              ...chipStyle(lecturer ?? primaryMember, true),
              ...(!face && block.parallel
                ? {
                    '--lesson-stripe-base':
                      dimmed || !allSaved
                        ? 'var(--chip)'
                        : 'color-mix(in srgb,var(--chip) 25%,var(--u-well))',
                    '--lesson-stripe-accent': dimmed
                      ? 'color-mix(in srgb,var(--chip) 80%,var(--u-well))'
                      : allSaved
                        ? 'var(--u-well)'
                        : 'color-mix(in srgb,var(--chip) 78%,var(--u-ink))',
                  }
                : {}),
            } as CSSProperties
          }
          data-upcoming={
            !saved &&
            timing === 'Далее' &&
            !remote &&
            lesson.room.trim() &&
            !(shared && !lecturer && resourceKind === 'auditorium')
              ? ''
              : undefined
          }
          data-group-card={groupCard && !face ? '' : undefined}
          data-resource-kind={lecturer ? 'lecturer' : resourceKind}
          className={`lesson-card relative flex size-full cursor-pointer flex-col items-stretch justify-start gap-0.5 overflow-hidden rounded-[4px] ${compact ? 'p-1' : 'p-[5px]'} [@container(height<36px)]:px-[3px] [@container(height<36px)]:py-0 text-left text-[11px] leading-[1.2] motion-safe:transition-[background-color,border-color,color,--lesson-stripe-base,--lesson-stripe-accent] motion-safe:duration-300 motion-safe:ease-out hover:shadow-[0_0_0_1px_var(--u-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--u-ink) ${face ? '' : (resourceSurface || lecturer) && !block.parallel ? `resource-card resource-${lecturer ? 'lecturer' : resourceKind} bg-u-surface text-u-ink` : `${background} ${dimmed || shared || allSaved ? 'text-u-ink' : 'text-(--u-category-ink)'}`} ${border} ${remote ? 'remote-lesson border-2 border-dashed' : 'border'} ${shared ? 'shared-card' : ''} ${block.parallel ? 'parallel-card' : ''} ${allSaved ? 'saved-card' : ''}`}
          onClick={() => {
            setHovering(false);
            if (sheet) {
              resourceAction.current = false;
              focusLeft.current = false;
              setOpen(true);
            }
            track('lesson_opened', { remote: lesson.remote });
          }}
          onKeyDown={(event) => {
            if (event.key === 'Tab' && !event.shiftKey && open && hovering) {
              // A hover preview has no focus manager until it is activated.
              event.preventDefault();
              event.currentTarget.click();
            }
          }}
        >
          {face ?? (
            <>
              {lecturer ? (
                <>
                  <span className="card-heading relative min-w-0 truncate text-xs leading-[15px] font-bold [@container(height<34px)]:hidden">
                    {lesson.subject || 'Занятие'}
                  </span>
                  <span
                    data-member-id={scheduleKey(lecturer)}
                    style={chipStyle(lecturer)}
                    data-selected={
                      spotlightIds.includes(scheduleKey(lecturer))
                        ? ''
                        : undefined
                    }
                    title={labels}
                    className="lecturer-line relative flex min-w-0 shrink-0 items-center gap-1 font-bold"
                  >
                    <Icon name="teacher" size={13} />
                    <span className="min-w-0 truncate">{lecturer.label}</span>
                    {extra > 0 && <span className="shrink-0">+{extra}</span>}
                    {saved && <Icon name="clock" size={11} />}
                  </span>
                  <span className="relative flex min-w-0 items-center gap-1 text-[11px] leading-[14px] [@container(height<50px)]:hidden [@container(width<110px)]:gap-0.5 [@container(width<110px)]:text-[10px]">
                    <span
                      className={`min-w-0 flex-1 truncate font-semibold ${repeatsHeading ? '[@container(width<130px)]:hidden' : ''}`}
                      data-member-id={group ? scheduleKey(group) : undefined}
                    >
                      {lecturerAudience}
                    </span>
                    <strong className="card-room ml-auto max-w-[52%] truncate text-xs [@container(width<130px)]:order-last [@container(width<130px)]:max-w-full [@container(width<110px)]:text-[11px]">
                      {place}
                    </strong>
                    {badges[0] && (
                      <span
                        className={`shrink-0 rounded-[3px] border border-current/60 px-0.5 text-[9px] ${!repeatsHeading ? '[@container(width<130px)]:hidden' : ''}`}
                      >
                        {badges[0].label}
                      </span>
                    )}
                  </span>
                </>
              ) : groupCard ? (
                <>
                  <span className="card-subject min-w-0 text-xs leading-[13px] font-bold">
                    {lesson.subject || 'Занятие'}
                  </span>
                  <span className="week-time flex w-full items-baseline justify-between gap-1 font-medium tabular-nums">
                    {axisStart ? (
                      <span>
                        {showEnd
                          ? 'до ' + timeLabel(lesson.end)
                          : badges[0]?.label}
                      </span>
                    ) : (
                      <time>
                        {timeLabel(lesson.start)}
                        <span className="hidden [@container(width>=156px)]:inline">
                          –{timeLabel(lesson.end)}
                        </span>
                      </time>
                    )}
                    <strong className="card-room min-w-0 truncate text-[13px]">
                      {place}
                    </strong>
                  </span>
                  {(!repeatLabel || saved || !kindInHeading) && (
                    <span className="week-label flex min-w-0 items-center gap-1 text-[11px] leading-3">
                      {saved && <Icon name="clock" size={11} />}
                      {!repeatLabel && (
                        <span
                          className="truncate"
                          data-member-id={scheduleKey(primaryMember)}
                        >
                          {headed && cardLabel === primaryMember.label
                            ? 'Вся группа'
                            : cardLabel}
                        </span>
                      )}
                      {!kindInHeading && badges[0]?.label}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="card-heading relative z-[1] flex min-w-0 flex-none items-start gap-1">
                    {resourceSurface && (
                      <span
                        className="shrink-0"
                        title={kindLabel(resourceKind)}
                      >
                        <Icon name={kindIcon(resourceKind)} size={12} />
                      </span>
                    )}
                    <span
                      className={`card-subject min-w-0 flex-1 truncate ${presentationOwner && !compact ? 'text-xs' : 'text-[11px]'} font-bold ${!block.parallel ? '[@container(height>=74px)]:line-clamp-2 [@container(height>=74px)]:whitespace-normal' : ''}`}
                    >
                      {block.parallel
                        ? `${events.length} занятия`
                        : lesson.subject || 'Занятие'}
                    </span>
                  </span>
                  {(military || long || (presentationOwner && !compact)) && (
                    <span className="card-time relative z-[1] text-[10px] [@container(height<38px)]:hidden">
                      {timeLabel(lesson.start)}–{timeLabel(lesson.end)}
                    </span>
                  )}
                  {!shared && resourceKind === 'auditorium' && audience && (
                    <span
                      className="card-audience relative z-[1] truncate text-[10px] font-semibold [@container(height<52px)]:hidden"
                      title={events
                        .map(
                          (event) =>
                            event.audiences?.join('; ') || event.audience,
                        )
                        .filter(Boolean)
                        .join('; ')}
                    >
                      {audience}
                    </span>
                  )}
                  {shared || resourceKind !== 'auditorium' ? (
                    <span
                      className={`participant-sectors relative z-[1] min-w-0 flex-none [@container(height<42px)]:hidden ${shared ? 'shared-sectors grid' : 'flex items-center font-semibold'}`}
                      style={
                        shared
                          ? {
                              gridTemplateColumns:
                                memberColumns === 1 && hiddenMembers.length > 0
                                  ? 'minmax(0, 1fr) max-content'
                                  : `repeat(${memberColumns}, minmax(0, 1fr))`,
                            }
                          : undefined
                      }
                    >
                      {(shared ? visibleMembers : [primaryMember]).map(
                        (member) => {
                          const label = groupLabel(member);
                          const code =
                            shared && isGroup(member)
                              ? /^([^-]+)-(\d.*)$/u.exec(label)
                              : null;
                          return (
                            <span
                              key={scheduleKey(member)}
                              data-member-id={scheduleKey(member)}
                              data-dimmed={
                                memberDimmed(member, true) ? '' : undefined
                              }
                              data-spotlight={
                                spotlightIds.includes(scheduleKey(member))
                                  ? ''
                                  : undefined
                              }
                              className={`participant-sector inline-flex min-w-0 max-w-full items-center justify-center gap-0.5 px-0.5 py-px leading-3 ${shared ? `text-[11px] font-semibold ${participantBackground(member, true)}` : 'text-[10px]'}`}
                              style={chipStyle(member, true)}
                              title={groupLabel(member)}
                            >
                              <span
                                className={
                                  shared
                                    ? 'line-clamp-2 text-center wrap-anywhere'
                                    : 'truncate'
                                }
                              >
                                {code ? (
                                  <>
                                    {code[1]}
                                    <span className="member-code-tail">
                                      <span className="member-code-dash">
                                        -
                                      </span>
                                      {code[2]}
                                    </span>
                                  </>
                                ) : (
                                  label
                                )}
                              </span>
                              {savedMember(member) && (
                                <Icon name="clock" size={10} />
                              )}
                            </span>
                          );
                        },
                      )}
                      {hiddenMembers.length > 0 && shared && (
                        <span
                          className="more-participants inline-flex min-w-0 items-center justify-center gap-0.5 bg-u-well px-0.5 py-px text-[11px] font-semibold"
                          title={labels}
                          data-spotlight={
                            hiddenMembers.some((member) =>
                              spotlightIds.includes(scheduleKey(member)),
                            )
                              ? ''
                              : undefined
                          }
                        >
                          +{hiddenMembers.length}
                          {hiddenMembers.some((member) =>
                            spotlightIds.includes(scheduleKey(member)),
                          ) && (
                            <span className="sr-only">
                              {' '}
                              — есть выделенные расписания
                            </span>
                          )}
                          {hiddenSaved && (
                            <>
                              <Icon name="clock" size={10} />
                              <span className="sr-only">
                                {' '}
                                — есть сохранённые данные
                              </span>
                            </>
                          )}
                        </span>
                      )}
                    </span>
                  ) : null}
                  <span
                    className={`card-meta relative z-[1] flex min-w-0 flex-none items-center gap-[3px] text-[10px] [@container(height<52px)]:hidden`}
                  >
                    <span className="card-room min-w-0 flex-1 truncate text-xs font-bold">
                      {shared && resourceKind === 'auditorium'
                        ? audience
                        : place}
                    </span>
                    {presentationOwner && !shared && saved && (
                      <Icon name="clock" size={10} />
                    )}
                    <span className="kind-badges flex shrink-0 gap-0.5">
                      {badges.map((kind) => (
                        <Badge
                          key={kind.label}
                          className={`kind-badge min-h-0 rounded-[3px] border px-0.5 py-px text-[9px] leading-none font-semibold ${dimmed || resourceSurface || allSaved || shared ? 'border-u-line bg-u-surface text-u-ink' : 'border-current/40 bg-u-surface text-u-ink'}`}
                          data-kind={kind.tone}
                          title={kind.title}
                        >
                          {kind.label}
                        </Badge>
                      ))}
                    </span>
                  </span>
                  {military && (
                    <MilitaryInline
                      date={lesson.date}
                      onVisibleEntriesChange={setInlineEntries}
                    />
                  )}
                  {shared && (
                    <span
                      className="short-participant-stripe absolute inset-x-0 bottom-0 hidden h-[3px] [@container(height<42px)]:flex"
                      aria-hidden="true"
                    >
                      {surfaceMembers.slice(0, 3).map((member) => (
                        <span
                          key={scheduleKey(member)}
                          data-short-member={scheduleKey(member)}
                          data-dimmed={
                            memberDimmed(member, true) ? '' : undefined
                          }
                          data-spotlight={
                            spotlightIds.includes(scheduleKey(member))
                              ? ''
                              : undefined
                          }
                          className={`flex-1 ${participantBackground(member, true)}`}
                          style={chipStyle(member, true)}
                        />
                      ))}
                      {surfaceMembers.length > 3 && (
                        <span className="flex-1 bg-u-muted" />
                      )}
                    </span>
                  )}
                </>
              )}
            </>
          )}
        </Popover.Trigger>
        {sheet ? (
          <Sheet
            title={title}
            open={open}
            onClose={() => setOpen(false)}
            contentRef={popover}
            returnTo={returnTo}
            closeLabel="Закрыть подробности"
            className="lesson-sheet"
          >
            {details()}
          </Sheet>
        ) : (
          <Popover.Content
            ref={popover}
            className="lesson-popover motion-safe:duration-100 max-h-[min(calc(100dvh-24px),var(--available-height))] w-[min(340px,calc(100vw-28px))] overflow-y-auto overscroll-contain text-xs leading-[1.4] compact:w-[min(440px,calc(100vw-24px))] compact:p-4"
            positionerProps={{
              sideOffset: 7,
              side: hoverSide,
              // Press-opened compact popups may overlap tall anchors; mouse
              // previews stay beside the card, including after the pinning click.
              collisionAvoidance: hoverSide
                ? { side: 'flip', align: 'shift', fallbackAxisSide: 'none' }
                : compactPopup
                  ? { side: 'shift', align: 'shift' }
                  : undefined,
            }}
            initialFocus={hovering ? false : undefined}
            onPointerDownCapture={() => {
              pinned.current = true;
              setHovering(false);
            }}
            finalFocus={returnTo}
          >
            <div className="popover-heading mb-[5px] flex items-center justify-between gap-2.5">
              <Popover.Title className="m-0 text-sm">{title}</Popover.Title>
              <Popover.Close
                render={
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Закрыть подробности"
                  />
                }
              >
                <Icon name="close" size={16} />
              </Popover.Close>
            </div>
            {details()}
          </Popover.Content>
        )}
      </Popover.Root>
    </div>
  );
}
