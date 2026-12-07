export type CategoryId = 'phone' | 'laptop' | 'tablet' | 'watch';
export type FaultId = 'display' | 'battery' | 'board' | 'camera' | 'body' | 'port' | 'cleaning';

type Fault = { id: FaultId; name: string; price: number; time: string };
type Device = { id: CategoryId; name: string; models: { name: string; brand: string; adjustment: number }[]; faults: Fault[] };

export const devices: Device[] = [
  {
    id: 'phone', name: 'Смартфоны',
    models: [
      { name: 'iPhone 15 Pro', brand: 'Apple', adjustment: 0 },
      { name: 'iPhone 15', brand: 'Apple', adjustment: -1600 },
      { name: 'iPhone 14 Pro', brand: 'Apple', adjustment: -1000 },
      { name: 'iPhone 13', brand: 'Apple', adjustment: -2200 },
      { name: 'Samsung Galaxy S24', brand: 'Samsung', adjustment: -700 },
      { name: 'Google Pixel 8', brand: 'Google', adjustment: -1200 },
    ],
    faults: [
      { id: 'display', name: 'Замена дисплея', price: 12900, time: '1–2 часа' },
      { id: 'battery', name: 'Замена аккумулятора', price: 4900, time: '45–60 минут' },
      { id: 'board', name: 'Ремонт системной платы', price: 7900, time: '1–3 дня' },
      { id: 'camera', name: 'Замена блока камер', price: 8900, time: '1–2 часа' },
      { id: 'body', name: 'Замена корпуса', price: 10900, time: '2–3 часа' },
      { id: 'port', name: 'Ремонт разъёма зарядки', price: 4500, time: '1–2 часа' },
    ],
  },
  {
    id: 'laptop', name: 'Ноутбуки',
    models: [
      { name: 'MacBook Air 13″ M2', brand: 'Apple', adjustment: 0 },
      { name: 'MacBook Pro 14″ M3', brand: 'Apple', adjustment: 6000 },
      { name: 'Lenovo ThinkPad T14', brand: 'Lenovo', adjustment: -1800 },
      { name: 'ASUS Zenbook 14', brand: 'ASUS', adjustment: -1200 },
    ],
    faults: [
      { id: 'display', name: 'Замена матрицы', price: 18900, time: '1–2 дня' },
      { id: 'battery', name: 'Замена аккумулятора', price: 9500, time: '2–4 часа' },
      { id: 'board', name: 'Ремонт системной платы', price: 11900, time: '2–4 дня' },
      { id: 'port', name: 'Ремонт разъёма зарядки', price: 6500, time: '1–2 дня' },
      { id: 'cleaning', name: 'Чистка и обслуживание', price: 3900, time: '1–2 часа' },
    ],
  },
  {
    id: 'tablet', name: 'Планшеты',
    models: [
      { name: 'iPad Air 11″ M2', brand: 'Apple', adjustment: 0 },
      { name: 'iPad 10-го поколения', brand: 'Apple', adjustment: -1800 },
      { name: 'iPad Pro 11″ M4', brand: 'Apple', adjustment: 4800 },
      { name: 'Samsung Galaxy Tab S9', brand: 'Samsung', adjustment: -1000 },
    ],
    faults: [
      { id: 'display', name: 'Замена дисплея', price: 11900, time: '2–4 часа' },
      { id: 'battery', name: 'Замена аккумулятора', price: 6900, time: '2–3 часа' },
      { id: 'board', name: 'Ремонт системной платы', price: 8900, time: '1–3 дня' },
      { id: 'port', name: 'Ремонт разъёма зарядки', price: 4900, time: '2–3 часа' },
    ],
  },
  {
    id: 'watch', name: 'Смарт-часы',
    models: [
      { name: 'Apple Watch Series 9', brand: 'Apple', adjustment: 0 },
      { name: 'Apple Watch SE 2', brand: 'Apple', adjustment: -700 },
      { name: 'Apple Watch Ultra 2', brand: 'Apple', adjustment: 2200 },
      { name: 'Samsung Galaxy Watch6', brand: 'Samsung', adjustment: -500 },
      { name: 'Garmin Venu 3', brand: 'Garmin', adjustment: 600 },
    ],
    faults: [
      { id: 'display', name: 'Замена дисплея', price: 8900, time: '2–3 часа' },
      { id: 'battery', name: 'Замена аккумулятора', price: 4500, time: '1–2 часа' },
      { id: 'body', name: 'Замена корпуса', price: 7200, time: '1 день' },
    ],
  },
];

export const phone = devices[0];

export function getBrands(device: Device) {
  return [...new Set(device.models.map(model => model.brand))];
}

export const parts = [
  { id: 'display', name: 'Дисплей' },
  { id: 'battery', name: 'Аккумулятор' },
  { id: 'board', name: 'Системная плата' },
  { id: 'camera', name: 'Камеры' },
  { id: 'body', name: 'Корпус' },
] as const;

export type PartId = (typeof parts)[number]['id'];

export const services: { id: FaultId; title: string; description: string }[] = [
  { id: 'display', title: 'Экран и стекло', description: 'Трещины, полосы на экране, проблемы с сенсором' },
  { id: 'battery', title: 'Аккумулятор', description: 'Быстрый разряд, внезапное выключение' },
  { id: 'board', title: 'Системная плата', description: 'Устройство не включается или пострадало от влаги' },
  { id: 'port', title: 'Разъёмы и зарядка', description: 'Кабель выпадает или устройство перестало заряжаться' },
  { id: 'camera', title: 'Камеры', description: 'Смазанное изображение, сбои фокусировки' },
  { id: 'body', title: 'Корпус', description: 'Вмятины, повреждение рамки или задней панели' },
  { id: 'cleaning', title: 'Чистка и обслуживание', description: 'Ноутбук перегревается или вентилятор сильно шумит' },
];

export function formatPrice(price: number) {
  return new Intl.NumberFormat('ru-RU').format(price) + ' ₽';
}

export function adjustmentFor(fault: Fault, adjustment: number) {
  return Math.round((fault.price + adjustment * (fault.id === 'display' ? 1 : 0.4)) / 100) * 100;
}
