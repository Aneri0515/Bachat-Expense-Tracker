import { Budgets, Subscription, Transaction } from '../types';
import {
  addDaysISO,
  getMonthKey,
  makeClampedDateISO,
  parseISODate,
  shiftMonthKey,
} from './dates';
import { createId } from './format';

export interface DemoPayload {
  transactions: Transaction[];
  subscriptions: Subscription[];
  budgets: Budgets;
}

export function buildDemoData(appDate: string): DemoPayload {
  const curMonth = getMonthKey(appDate);
  const prevMonth = shiftMonthKey(curMonth, -1);
  const twoMonthsAgo = shiftMonthKey(curMonth, -2);
  const { day: currentDay } = parseISODate(appDate);

  // Helper to place current-month dates cleanly <= currentDay (so dashboard feels live)
  const curDay = (preferred: number) =>
    makeClampedDateISO(curMonth, Math.min(Math.max(1, preferred), Math.max(1, currentDay)));

  const transactions: Transaction[] = [
    // Two months ago (under budget -> generates positive carry-over!)
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 1), type: 'income', category: 'Income', amount: 18000, note: 'Monthly pocket money from home' },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 2), type: 'expense', category: 'Rent', amount: 7500, note: 'PG room rent & water', isRecurring: true },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 4), type: 'expense', category: 'Bills', amount: 299, note: 'Jio 5G student prepaid recharge', isRecurring: true },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 6), type: 'expense', category: 'Food', amount: 1450, note: 'Hostel mess fee share' },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 9), type: 'expense', category: 'Travel', amount: 500, note: 'Metro card recharge' },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 12), type: 'expense', category: 'Food', amount: 820, note: 'Zomato biryani & snacks with roommates' },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 15), type: 'expense', category: 'Bills', amount: 450, note: 'ACT Fibernet Wi-Fi split', isRecurring: true },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 18), type: 'expense', category: 'Shopping', amount: 1299, note: 'College fest kurta & tote bag' },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 21), type: 'expense', category: 'Food', amount: 940, note: 'Canteen chai, poha & rolls' },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 23), type: 'expense', category: 'Travel', amount: 420, note: 'Rapido & auto rides to campus' },
    { id: createId('tx'), date: makeClampedDateISO(twoMonthsAgo, 26), type: 'expense', category: 'Other', amount: 650, note: 'Lab printouts, spiral binding & laundry' },

    // Last month (slightly over/under to showcase carry-over math)
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 1), type: 'income', category: 'Income', amount: 18000, note: 'Monthly pocket money from home' },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 2), type: 'expense', category: 'Rent', amount: 7500, note: 'PG room rent & water', isRecurring: true },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 3), type: 'income', category: 'Income', amount: 4500, note: 'Freelance UI design micro-gig' },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 5), type: 'expense', category: 'Bills', amount: 299, note: 'Jio 5G prepaid plan', isRecurring: true },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 7), type: 'expense', category: 'Food', amount: 1500, note: 'Mess coupon booklet' },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 10), type: 'expense', category: 'Travel', amount: 680, note: 'Metro pass & station auto' },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 13), type: 'expense', category: 'Food', amount: 1120, note: 'Swiggy late-night study orders' },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 15), type: 'expense', category: 'Bills', amount: 450, note: 'Flat Wi-Fi bill split', isRecurring: true },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 17), type: 'expense', category: 'Shopping', amount: 1850, note: 'Semester textbooks & Casio calculator' },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 19), type: 'expense', category: 'Other', amount: 520, note: 'Haircut & monthly pharmacy essentials' },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 22), type: 'expense', category: 'Food', amount: 660, note: 'Tapri chai & samosas with friends' },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 24), type: 'expense', category: 'Travel', amount: 790, note: 'IRCTC train ticket home (round trip)' },
    { id: createId('tx'), date: makeClampedDateISO(prevMonth, 27), type: 'expense', category: 'Other', amount: 600, note: 'Cricket turf booking share' },

    // Current month (anchored <= appDate; Food > 80%, Shopping near/over to show live alerts)
    { id: createId('tx'), date: curDay(1), type: 'income', category: 'Income', amount: 18000, note: 'Monthly pocket money from parents' },
    { id: createId('tx'), date: curDay(2), type: 'expense', category: 'Rent', amount: 7500, note: 'PG room rent & maintenance', isRecurring: true },
    { id: createId('tx'), date: curDay(3), type: 'income', category: 'Income', amount: 3000, note: 'Coding club tutoring stipend' },
    { id: createId('tx'), date: curDay(4), type: 'expense', category: 'Bills', amount: 299, note: 'Jio prepaid recharge', isRecurring: true },
    { id: createId('tx'), date: curDay(5), type: 'expense', category: 'Food', amount: 1600, note: 'Hostel mess advance payment' },
    { id: createId('tx'), date: curDay(7), type: 'expense', category: 'Travel', amount: 600, note: 'Metro smart card top-up' },
    { id: createId('tx'), date: curDay(9), type: 'expense', category: 'Food', amount: 1290, note: 'Swiggy & Zomato exam week orders' },
    { id: createId('tx'), date: curDay(12), type: 'expense', category: 'Shopping', amount: 2150, note: 'Myntra sneakers & cotton tees' },
    { id: createId('tx'), date: curDay(14), type: 'expense', category: 'Bills', amount: 450, note: 'Broadband Wi-Fi share', isRecurring: true },
    { id: createId('tx'), date: curDay(16), type: 'expense', category: 'Food', amount: 1080, note: 'Cafe outing & birthday cake split' },
    { id: createId('tx'), date: curDay(18), type: 'expense', category: 'Travel', amount: 480, note: 'Uber & Rapido rides' },
    { id: createId('tx'), date: curDay(20), type: 'expense', category: 'Other', amount: 420, note: 'Assignment printouts & stationery' },
    { id: createId('tx'), date: curDay(22), type: 'expense', category: 'Food', amount: 460, note: 'Evening chai, maggi & juice' },
  ];

  const subscriptions: Subscription[] = [
    {
      id: createId('sub'),
      name: 'Spotify Student',
      amount: 59,
      billingCycle: 'Monthly',
      category: 'Bills',
      nextRenewalDate: addDaysISO(appDate, 2),
      status: 'Active',
    },
    {
      id: createId('sub'),
      name: 'Local Campus Gym',
      amount: 799,
      billingCycle: 'Monthly',
      category: 'Other',
      nextRenewalDate: addDaysISO(appDate, 5),
      status: 'Active',
    },
    {
      id: createId('sub'),
      name: 'Netflix Mobile',
      amount: 149,
      billingCycle: 'Monthly',
      category: 'Bills',
      nextRenewalDate: addDaysISO(appDate, 14),
      status: 'Active',
    },
    {
      id: createId('sub'),
      name: 'YouTube Premium Student',
      amount: 89,
      billingCycle: 'Monthly',
      category: 'Bills',
      nextRenewalDate: addDaysISO(appDate, 19),
      status: 'Active',
    },
    {
      id: createId('sub'),
      name: 'Amazon Prime Student',
      amount: 749,
      billingCycle: 'Yearly',
      category: 'Shopping',
      nextRenewalDate: addDaysISO(appDate, 118),
      status: 'Active',
    },
    {
      id: createId('sub'),
      name: 'iCloud+ 50GB',
      amount: 75,
      billingCycle: 'Monthly',
      category: 'Bills',
      nextRenewalDate: addDaysISO(appDate, 24),
      status: 'Paused',
    },
  ];

  const budgets: Budgets = {
    overallMonthlyBudget: 18000,
    categoryBudgets: {
      Food: 4800,
      Travel: 1500,
      Rent: 7500,
      Shopping: 2000,
      Bills: 1200,
      Other: 1000,
    },
  };

  return { transactions, subscriptions, budgets };
}
