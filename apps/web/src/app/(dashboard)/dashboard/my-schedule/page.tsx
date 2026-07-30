import { Metadata } from 'next';
import MyScheduleClient from './MyScheduleClient';

export const metadata: Metadata = {
  title: 'ساعت کاری من | بیوتی‌هاب',
};

export default function MySchedulePage() {
  return <MyScheduleClient />;
}
