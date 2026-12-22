import { Card, CardContent, CardTitle } from '../../components/ui/Card';

export type JourneyStep = {
  title: string;
  description: string;
  completed?: boolean;
};

export const JOURNEY_STEPS: JourneyStep[] = [
  {
    title: 'Empathise & Discover',
    description: 'Understanding the user and the real problem through research and interviews.',
    completed: false,
  },
  {
    title: 'Define the Problem',
    description: 'Converting user insights into a clear problem statement and requirements.',
    completed: false,
  },
  {
    title: 'Brainstorm & Prioritize',
    description: 'Exploring ideas, evaluating options, and selecting the best solution approach.',
    completed: false,
  },
  {
    title: 'Customer Journey Mapping',
    description: 'Mapping user touchpoints from problem awareness to advocacy.',
    completed: false,
  },
  {
    title: 'Requirements & Specifications',
    description: 'Defining functional and non-functional requirements, data models, and architecture.',
    completed: false,
  },
  {
    title: 'Model the System',
    description: 'Designing the system architecture, data flows, and API contracts.',
    completed: false,
  },
  {
    title: 'Digital Ace MVP — Build, Test & Validate',
    description: 'Developing the functional prototype, user testing, and deployment.',
    completed: false,
  },
];

export function JourneySteps({ showCompleted = false }: { showCompleted?: boolean } = {}) {
  const steps = JOURNEY_STEPS.map((step, index) => {
    const isCompleted = step.completed || showCompleted;
    const status = isCompleted ? 'completed' : 'pending';
    return (
      <Card key={index} className="border-t border-border last:border-0 pb-4">
        <CardContent className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-primary/10 text-emerald-primary flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-[16px]">
              {status === 'completed' ? 'check_circle' : 'remove'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <CardTitle size="sm" className="font-title text-title-sm text-text">
              {step.title}
            </CardTitle>
            <p className="text-body-xs text-muted font-label line-clamp-2">
              {step.description}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  });

  return <>{steps}</>;
}
