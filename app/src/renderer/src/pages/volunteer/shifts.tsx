/** My shifts: everything coming up, a group per week, with cancel and add to calendar on each row. */
import { useRef, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { CalendarDays } from 'lucide-react'
import { CalendarButton, SignupButton } from '@/components/activity'
import { ShiftContact } from '@/components/contact'
import { EmptyState, Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { fmtCount, fmtRange } from '@/lib/format'
import { useKeepFocus, useQuery } from '@/lib/hooks'
import { Group, Masthead, Page, Row, Rows, groupBy, standing, weekName, weekOf, weekRange } from '@/components/kit'

export function MyShifts(): React.JSX.Element {
  const q = useQuery('signups.mine')
  const count = q.data?.length
  const booked = q.data?.filter((a) => a.mySignup === 'confirmed').length ?? 0
  const waiting = q.data?.filter((a) => a.mySignup === 'waitlisted').length ?? 0
  const shifts = (n: number): string => `${fmtCount(n)} ${n === 1 ? 'shift' : 'shifts'}`
  const list = useRef<HTMLDivElement>(null)
  useKeepFocus(list, q.loading, () => document.querySelector<HTMLElement>('#main h1'))
  return (
    <Page>
      <Masthead title="My shifts" sub={`${booked && waiting ? `You’re also on the waitlist for ${fmtCount(waiting)} more. ` : ''}You can cancel a sign-up or leave the waitlist before a shift starts.`} actions={count !== 0 && (
        <>
          <Button variant="ghost" asChild><Link to="/hours">My hours</Link></Button>
          <Button asChild><Link to="/activities">Find more</Link></Button>
        </>
      )}>
        {booked ? `${shifts(booked)} coming up` : waiting ? `On the waitlist for ${shifts(waiting)}` : 'My shifts'}
      </Masthead>
      <Loader query={q} skeleton="table">
        {(all) => all.length === 0 ? (
          <EmptyState icon={<CalendarDays />} title="You have no upcoming shifts"
            description="Find one that fits your free times."
            action={<Button asChild><Link to="/activities">Find a shift</Link></Button>}
          />
        ) : (
          <div ref={list} className="slide-groups space-y-8">{groupBy(all, (a) => weekOf(a.startAt)).map(([week, items]) => (
            <div key={week} style={{ '--group-head': `head-${week}`, '--group-panel': `panel-${week}` } as CSSProperties}><Group title={weekName(week)} note={weekName(week) !== weekRange(week) && weekRange(week)}>
              <Rows>
                {items.map((a) => (
                  <Row key={a.id} type={a.type} stamp={a.startAt} title={a.title} to={`/activities/${a.id}`} name={`shift-${a.id}`}
                    // A small window puts the buttons on their own line, under the title.
                    className="max-lg:flex-wrap max-lg:gap-y-3 max-lg:[&>div:last-child]:w-full max-lg:[&>div:last-child]:pl-19"
                    meta={<><p>{fmtRange(a.startAt, a.endAt)}</p><p>{a.location}</p></>}
                  >
                    <span className="mr-2 font-semibold">{standing(a)}</span>
                    {a.mySignup !== 'cancelled' && <CalendarButton activityId={a.id} />}
                    <SignupButton activity={a} onChange={q.reload} size="sm" />
                  </Row>
                ))}
              </Rows>
            </Group></div>
          ))}
            {booked > 0 && <ShiftContact />}
          </div>
        )}
      </Loader>
    </Page>
  )
}
