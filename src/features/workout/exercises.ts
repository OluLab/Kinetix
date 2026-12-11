import type { Exercise, WorkoutRoute, WorkoutStep } from '../../types';

export const DEFAULT_EXERCISES: Exercise[] = [
  { id: 'burpee', name: 'Burpees', defaultMode: 'reps', defaultReps: 10, cue: 'Chest to the floor, then jump with arms overhead.' },
  { id: 'pushup', name: 'Push-ups', defaultMode: 'reps', defaultReps: 20, cue: 'Body in one line, chest almost to the floor.' },
  { id: 'squat', name: 'Squats', defaultMode: 'reps', defaultReps: 30, cue: 'Thighs parallel to the floor, knees track over toes.' },
  { id: 'mountain-climber', name: 'Mountain climbers', defaultMode: 'reps', defaultReps: 40, cue: 'Hands stay planted, hips low, drive knees fast.' },
  { id: 'plank', name: 'Plank', defaultMode: 'time', defaultSeconds: 60, cue: 'Squeeze glutes, ribs down, don’t let hips sag.' },
  { id: 'lunge', name: 'Lunges (alternating)', defaultMode: 'reps', defaultReps: 20, cue: 'Back knee just above the floor, torso tall.' },
  { id: 'glute-bridge', name: 'Glute bridges', defaultMode: 'reps', defaultReps: 15, cue: 'Drive through heels, squeeze at the top for 1s.' },
  { id: 'superman', name: 'Superman hold', defaultMode: 'time', defaultSeconds: 30, cue: 'Lift arms + legs, look at the floor, breathe.' },
  { id: 'wall-sit', name: 'Wall sit', defaultMode: 'time', defaultSeconds: 45, cue: 'Thighs parallel, back flat against the wall.' },
  { id: 'jumping-jack', name: 'Jumping jacks', defaultMode: 'time', defaultSeconds: 45, cue: 'Light on the balls of your feet.' },
  { id: 'dead-bug', name: 'Dead bugs', defaultMode: 'reps', defaultReps: 12, cue: 'Lower back glued to the floor.' },
  { id: 'side-plank', name: 'Side plank (each side)', defaultMode: 'time', defaultSeconds: 30, cue: 'Stack feet, hips high.' },
  { id: 'knee-pushup', name: 'Knee push-ups', defaultMode: 'reps', defaultReps: 10, cue: 'Easier push-up: hips in line with knees and shoulders.' },
  { id: 'high-knees', name: 'High knees', defaultMode: 'time', defaultSeconds: 30, cue: 'Knees to hip height, pump arms.' },
];

let n = 0;
export const uid = () => `${Date.now().toString(36)}-${(n++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const reps = (exerciseId: string, r: number): WorkoutStep => ({ id: uid(), exerciseId, mode: 'reps', reps: r });
const secs = (exerciseId: string, s: number): WorkoutStep => ({ id: uid(), exerciseId, mode: 'time', seconds: s });

/** Built-in circuits. Editable by the user; "Restore default circuits" in Settings brings them back. */
export function defaultWorkouts(): WorkoutRoute[] {
  const now = Date.now();
  return [
    {
      name: 'Soldier Circuit',
      description: 'From the reel: 300 reps, no equipment. Not there yet? Start with 1 round and add one each week.',
      steps: [reps('burpee', 10), reps('pushup', 20), reps('squat', 30), reps('mountain-climber', 40), secs('plank', 60)],
      rounds: 3, restBetweenStepsS: 0, restBetweenRoundsS: 60, builtIn: true, updatedAt: now + 3,
    },
    {
      name: 'Full Body Beginner',
      description: 'Gentle full-body base builder.',
      steps: [reps('pushup', 10), reps('squat', 15), secs('plank', 30)],
      rounds: 3, restBetweenStepsS: 20, restBetweenRoundsS: 60, builtIn: true, updatedAt: now + 2,
    },
    {
      name: 'Core & Glutes',
      description: 'Midline + posterior chain.',
      steps: [reps('glute-bridge', 15), reps('dead-bug', 12), secs('side-plank', 30), secs('superman', 30), secs('wall-sit', 45)],
      rounds: 3, restBetweenStepsS: 15, restBetweenRoundsS: 60, builtIn: true, updatedAt: now + 1,
    },
    {
      name: 'Quick 15-min',
      description: 'Short and spicy — about 15 minutes.',
      steps: [secs('jumping-jack', 40), reps('squat', 15), reps('pushup', 10), reps('lunge', 16), secs('high-knees', 30), secs('plank', 40)],
      rounds: 3, restBetweenStepsS: 15, restBetweenRoundsS: 45, builtIn: true, updatedAt: now,
    },
  ];
}
