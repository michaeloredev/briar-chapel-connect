import type { LucideIcon } from 'lucide-react';
import { Users, GraduationCap, PawPrint, Activity, Palette, Briefcase } from 'lucide-react';

export type GroupType = {
  value: string;
  label: string;
  colorClasses: { bg: string; icon: string };
  /** The type as a pill: same recipe as the event and news category chips. */
  chip: string;
  icon: LucideIcon;
};

export const GROUP_TYPES: GroupType[] = [
  { value: 'community',           label: 'Community',            colorClasses: { bg: 'bg-purple-100 dark:bg-purple-900',       icon: 'text-purple-600 dark:text-purple-400' },       chip: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200', icon: Users },
  { value: 'family-education',    label: 'Family & Education',   colorClasses: { bg: 'bg-blue-100 dark:bg-blue-900',           icon: 'text-blue-600 dark:text-blue-400' },           chip: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200', icon: GraduationCap },
  { value: 'pets',                label: 'Pets',                 colorClasses: { bg: 'bg-pink-100 dark:bg-pink-900',           icon: 'text-pink-600 dark:text-pink-400' },           chip: 'bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-200', icon: PawPrint },
  { value: 'health-outdoors',     label: 'Health & Outdoors',    colorClasses: { bg: 'bg-teal-100 dark:bg-teal-900',         icon: 'text-teal-600 dark:text-teal-400' },         chip: 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200', icon: Activity },
  { value: 'hobbies',             label: 'Hobbies',              colorClasses: { bg: 'bg-amber-100 dark:bg-amber-900',         icon: 'text-amber-600 dark:text-amber-400' },         chip: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200', icon: Palette },
  { value: 'local-professionals', label: 'Local Professionals',  colorClasses: { bg: 'bg-slate-100 dark:bg-slate-700',         icon: 'text-slate-600 dark:text-slate-400' },         chip: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200', icon: Briefcase },
];


