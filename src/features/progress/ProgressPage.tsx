import { ProgressMetrics } from './ProgressMetrics';
import { WeeklyActivityChart, useMockWeeklyData } from './WeeklyActivityChart';
import { RecentlyCompleted, useMockCompletedItems } from './RecentlyCompleted';
import { JourneySteps } from './JourneySteps';
import { Button } from '../../components/ui/Button';

export function ProgressPage() {
  const metrics = [
    {
      label: 'Completed skills',
      value: '5',
      description: 'Excel, Basic SQL, Python',
    },
    {
      label: 'Total learning hours',
      value: '34.5 hrs',
      description: '8.5 hrs logged this week',
    },
    {
      label: 'Roadmap completion',
      value: '42%',
      description: 'Data Analyst Track',
    },
    {
      label: 'Current streak',
      value: '9 days',
      description: 'Best: 14 days',
      highlight: true,
    },
  ];

  const { data: weeklyData, totalHours } = useMockWeeklyData();
  const completedItems = useMockCompletedItems();

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-headline-lg font-bold text-text">Progress Tracker</h1>
        <p className="text-body-md text-muted">
          Your personal study consistency, logged learning hours, and completed roadmap milestones.
        </p>
      </header>

      <ProgressMetrics metrics={metrics} />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <WeeklyActivityChart data={weeklyData} totalHours={totalHours} />
        </div>
        <div className="lg:col-span-5">
          <RecentlyCompleted items={completedItems} />
        </div>
      </section>

      <JourneySteps showCompleted />

      {/* Reset Roadmap button */}
      <div className="mt-6">
        <Button
          variant="danger"
          size="sm"
          onClick={async () => {
        await fetch('/api/progress/reset', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        // refresh the page to see reset progress
        window.location.reload();
      }}
        >
          Reset roadmap progress
        </Button>
      </div>
    </div>
  );
}