import { uid } from './ids';
import { tonightLayout } from './layouts';
import type { AppData, Course, Dish, Guest } from './types';

/** Entirely fictional test data. Loaded only on explicit request and flagged isSample. */
export function sampleDinner(): AppData {
  const dish = (course: Course, name: string): Dish => ({ id: uid('dish'), course, name });
  const dishes = [
    dish('starter', 'Leek & potato soup'),
    dish('starter', 'Prawn cocktail'),
    dish('starter', 'Melon & berries'),
    dish('main', 'Roast chicken'),
    dish('main', 'Baked salmon'),
    dish('main', 'Mushroom risotto'),
    dish('dessert', 'Sticky toffee pudding'),
    dish('dessert', 'Lemon tart'),
    dish('dessert', 'Fruit salad'),
  ];
  const [soup, prawn, melon, chicken, salmon, risotto, pudding, tart, fruit] = dishes.map((d) => d.id);
  const layout = tonightLayout();
  const seat = (label: string) => layout.seats.find((s) => s.label === label)!.id;

  const g = (p: Partial<Guest> & { name: string; room: string }): Guest => ({
    id: uid('guest'),
    starter: null,
    main: null,
    dessert: null,
    dietary: '',
    allergyStatus: 'unknown',
    allergyDetails: '',
    requests: '',
    seatId: null,
    ...p,
  });

  const guests: Guest[] = [
    g({ name: 'Margaret Example', room: '101', starter: soup, main: chicken, dessert: pudding, allergyStatus: 'none', seatId: seat('A1') }),
    g({ name: 'Arthur Example', room: '101', starter: prawn, main: salmon, dessert: tart, allergyStatus: 'none', seatId: seat('A2') }),
    g({ name: 'Edith Sample', room: '104', starter: melon, main: risotto, dessert: fruit, dietary: 'Vegetarian', allergyStatus: 'recorded', allergyDetails: 'Tree nuts (severe)', seatId: seat('A3') }),
    g({ name: 'Harold Sample', room: '104', starter: soup, main: chicken, dessert: 'none', requests: 'Small portion', allergyStatus: 'none' }),
    g({ name: 'Margery Test', room: '112', starter: 'none', main: salmon, dessert: tart, allergyStatus: 'unknown' }),
    g({ name: 'Walter Test', room: '112', starter: soup, main: null, dessert: pudding, allergyStatus: 'recorded', allergyDetails: 'Shellfish', seatId: seat('B1') }),
    g({ name: 'Dorothy Fictional', room: '118', starter: melon, main: risotto, dessert: fruit, dietary: 'Gluten-free', allergyStatus: 'recorded', allergyDetails: 'Coeliac – gluten', seatId: seat('B2') }),
    g({ name: 'Frank Fictional', room: '118', starter: prawn, main: chicken, dessert: pudding, allergyStatus: 'none' }),
    g({ name: 'Joan Placeholder', room: '120', starter: soup, main: chicken, dessert: tart, requests: 'Prefers seat near entrance', allergyStatus: 'none', seatId: seat('D1') }),
    g({ name: 'Stanley Placeholder', room: '120', starter: null, main: null, dessert: null }),
    g({ name: 'Irene Demo', room: '203', starter: melon, main: salmon, dessert: fruit, dietary: 'No red meat', allergyStatus: 'none' }),
    g({ name: '', room: '207', starter: soup, main: risotto, dessert: pudding, requests: 'Name not on sheet', allergyStatus: 'unknown' }),
    g({ name: 'Vera Demo', room: '210', starter: prawn, main: chicken, dessert: tart, allergyStatus: 'recorded', allergyDetails: 'Dairy', seatId: seat('C1') }),
    g({ name: 'Leonard Mock', room: '210', starter: soup, main: salmon, dessert: pudding, allergyStatus: 'none', seatId: seat('C2') }),
    g({ name: 'Mabel Mock', room: '215', starter: melon, main: chicken, dessert: 'none', dietary: 'Soft food', allergyStatus: 'unknown' }),
    g({ name: 'Cyril Mock', room: '215', starter: soup, main: chicken, dessert: tart, allergyStatus: 'none' }),
  ];

  return {
    dinner: { label: 'SAMPLE – fictional test dinner', date: '', isSample: true },
    dishes,
    guests,
    layout,
  };
}
